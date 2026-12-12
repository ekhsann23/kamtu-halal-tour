import { test } from "node:test";
import assert from "node:assert/strict";
import { posterDrafts, globalRelatedReviews } from "../../src/data/poster-drafts";
import { importPosterDraft, importPosterDrafts } from "../../src/lib/poster-import";
import { packageSchema } from "../../src/lib/validation";
import { departureDays } from "../../src/lib/departures";
import { publicPackage } from "../../src/lib/public-content";
import { seedPackages } from "../../src/data/seed";
import type { Repository } from "../../src/lib/data/repository";
import type { ReviewItem, TourPackage } from "../../src/lib/types";

function memRepo(initial: TourPackage[] = []) {
  const packages = [...initial];
  const reviews: ReviewItem[] = [];
  const repo = {
    async slugExists(_t: string, slug: string) { return packages.some((p) => p.slug === slug); },
    async getPackageBySlug(slug: string) { return packages.find((p) => p.slug === slug) ?? null; },
    async savePackage(p: TourPackage) { const i = packages.findIndex((x) => x.id === p.id); if (i >= 0) packages[i] = p; else packages.push(p); },
    async listReviewItems(id?: string) { return reviews.filter((r) => !id || r.package_id === id); },
    async saveReviewItem(r: ReviewItem) { reviews.push(r); },
  } as unknown as Repository;
  return { repo, packages, reviews };
}
const fakeRead = async () => Buffer.from("RIFF....WEBPVP8 ");

test("5 draf poster: draf, tanpa itinerary, jadwal & harga per jadwal sesuai poster", () => {
  assert.equal(posterDrafts.length, 5);
  const days: Record<string, number[]> = { "umrah-garuda": [8, 8, 8], "umrah-oman": [9, 9], "korea-brunei": [6], "brunei-jan-feb": [3, 3, 3, 3], "uk-brunei-maret": [11] };
  for (const d of posterDrafts) {
    assert.equal(d.pkg.status, "draft");
    assert.equal(d.pkg.is_promoted, false);
    assert.deepEqual(d.pkg.itinerary, []);
    assert.equal(d.pkg.duration_days, null, "durasi tidak dikarang");
    assert.equal(d.pkg.departure_city, "", "kota keberangkatan tidak dikarang");
    assert.equal(d.pkg.flight_info, "");
    assert.deepEqual(d.pkg.departures.map(departureDays), days[d.key]);
    for (const x of d.pkg.departures) {
      assert.equal(x.price, d.pkg.price_from, "harga disimpan per jadwal");
      assert.equal(x.status, null, "status kursi tidak dikarang");
    }
    const parsed = packageSchema.safeParse({ ...d.pkg, gallery: [{ url: "/media/x.webp", alt: d.posterAlt, caption: "", kind: "poster", is_public: false }] });
    assert.ok(parsed.success, JSON.stringify(parsed.success ? "" : parsed.error.issues));
  }
  const byKey = Object.fromEntries(posterDrafts.map((d) => [d.key, d.pkg]));
  assert.equal(byKey["umrah-garuda"].price_from, 35_950_000);
  assert.equal(byKey["umrah-garuda"].price_original, 52_000_000);
  assert.equal(byKey["umrah-oman"].baggage, "Bagasi 30 kg");
  assert.equal(byKey["korea-brunei"].price_original, 18_500_000);
  assert.equal(byKey["brunei-jan-feb"].departures.length, 4);
  assert.equal(byKey["uk-brunei-maret"].price_original, null, "harga coret UK bertentangan (46,9 vs 45,9) → dikosongkan");
  assert.match(byKey["uk-brunei-maret"].payment_terms, /DP Rp8,5 juta/);
});

test("klaim PPIU, ulasan Google, dan nomor WA dari poster tidak masuk data publik", () => {
  for (const d of posterDrafts) {
    const pub = JSON.stringify(d.pkg) + d.posterAlt;
    assert.ok(!/PPIU|03062200430040002|Google|350\+|0857|0813/i.test(pub), `${d.key} memuat klaim/nomor di data publik`);
  }
  assert.ok(posterDrafts.filter((d) => d.key.startsWith("umrah")).every((d) => d.reviews.some((r) => r.includes("PPIU"))));
  assert.ok(posterDrafts.filter((d) => ["korea-brunei", "brunei-jan-feb"].includes(d.key)).every((d) => d.reviews.some((r) => r.includes("Google"))));
});

test("slug draf unik dan tidak menimpa paket lama", () => {
  const slugs = posterDrafts.map((d) => d.pkg.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of seedPackages.map((p) => p.slug)) assert.ok(!slugs.includes(s), `bentrok dengan paket lama ${s}`);
});

test("impor: unggah poster → draf dengan poster tersembunyi + catatan; diulang tidak menggandakan", async () => {
  const { repo, packages, reviews } = memRepo(seedPackages.map((p) => ({ ...p })));
  const uploads: File[] = [];
  const upload = async (f: File) => { uploads.push(f); return `https://contoh.supabase.co/storage/v1/object/public/media/2026-12/${f.name}`; };
  const res = await importPosterDrafts(posterDrafts.map((d) => d.key), { repo, upload, readPoster: fakeRead });
  assert.deepEqual(res.map((r) => r.outcome), ["dibuat", "dibuat", "dibuat", "dibuat", "dibuat"]);
  assert.equal(uploads.length, 5);
  assert.ok(uploads.every((f) => f.type === "image/webp" && f.size > 0));
  const drafts = packages.filter((p) => posterDrafts.some((d) => d.pkg.slug === p.slug));
  assert.equal(drafts.length, 5);
  for (const p of drafts) {
    assert.equal(p.status, "draft");
    assert.equal(p.gallery.length, 1);
    assert.equal(p.gallery[0].kind, "poster");
    assert.equal(p.gallery[0].is_public, false);
    assert.match(p.gallery[0].url, /^https:\/\/contoh\.supabase\.co\/storage\/v1\/object\/public\/media\//);
    assert.ok(p.start_date, "tanggal ringkas diturunkan dari jadwal");
    assert.equal(publicPackage(p).gallery.length, 0, "poster belum disetujui tidak tampil publik");
  }
  // Paket lama tidak diubah, hanya diberi catatan tinjauan
  for (const old of seedPackages) assert.deepEqual(packages.find((p) => p.id === old.id), old);
  const japan = seedPackages.find((p) => p.slug === globalRelatedReviews[0].slug)!;
  assert.equal(reviews.filter((r) => r.package_id === japan.id).length, 1);
  const count = reviews.length;
  const again = await importPosterDrafts(posterDrafts.map((d) => d.key), { repo, upload, readPoster: fakeRead });
  assert.ok(again.every((r) => r.outcome === "sudah-ada"));
  assert.equal(uploads.length, 5, "tidak mengunggah ulang");
  assert.equal(reviews.length, count, "catatan tidak digandakan");
});

test("impor: unggah gagal → tidak ada draf yang dibuat", async () => {
  const { repo, packages } = memRepo();
  const r = await importPosterDraft(posterDrafts[0], { repo, upload: async () => { throw new Error("Gagal mengunggah: new row violates row-level security policy"); }, readPoster: fakeRead });
  assert.equal(r.outcome, "gagal");
  assert.match(r.message!, /row-level security/);
  assert.equal(packages.length, 0);
});

test("gambar disetujui tampil publik; yang disembunyikan/tanpa alt tidak", () => {
  const p = { ...seedPackages[0], gallery: [
    { url: "/media/a.webp", alt: "Poster Brunei", caption: "", kind: "poster" as const, is_public: true },
    { url: "/media/b.webp", alt: "Poster rahasia", caption: "", kind: "poster" as const, is_public: false },
  ] };
  assert.deepEqual(publicPackage(p).gallery.map((g) => g.url), ["/media/a.webp"]);
  const bad = packageSchema.safeParse({ ...seedPackages[0], gallery: [{ url: "/media/a.webp", alt: "", caption: "", kind: "foto", is_public: true }] });
  assert.ok(!bad.success, "gambar publik tanpa alt harus ditolak");
});

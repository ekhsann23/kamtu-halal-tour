import { promises as fs } from "node:fs";
import path from "node:path";
import type { Repository } from "@/lib/data/repository";
import type { ReviewItem, TourPackage } from "@/lib/types";
import { globalRelatedReviews, posterDrafts, type PosterDraft } from "@/data/poster-drafts";
import { deriveDates } from "@/lib/departures";
import { newId } from "@/lib/format";

export const POSTER_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "src", "data", "poster-import");

export type ImportResult = { key: string; title: string; outcome: "dibuat" | "sudah-ada" | "gagal"; message?: string; id?: string };

export interface ImportDeps {
  repo: Repository;
  /** Mengunggah gambar ke penyimpanan situs (Supabase Storage di produksi) dan mengembalikan URL publiknya. */
  upload: (file: File) => Promise<string>;
  readPoster?: (file: string) => Promise<Buffer>;
  now?: () => Date;
}

async function addReviews(repo: Repository, packageId: string, texts: string[], source: string, now: Date) {
  const existing = new Set((await repo.listReviewItems(packageId)).map((r) => r.text));
  let i = 0;
  for (const text of texts) {
    if (existing.has(text)) continue; // tidak menggandakan catatan saat impor diulang
    const item: ReviewItem = { id: newId(), package_id: packageId, text, done: false, source, created_at: new Date(now.getTime() + i++).toISOString() };
    await repo.saveReviewItem(item);
  }
}

/**
 * Membuat SATU draf paket dari poster: unggah poster → simpan paket berstatus DRAF → catatan tinjauan.
 * Tidak pernah menimpa: bila slug sudah ada, dilewati. Tidak mengubah paket lama (hanya menambah
 * catatan tinjauan khusus admin pada paket lama yang terkait).
 */
export async function importPosterDraft(d: PosterDraft, deps: ImportDeps): Promise<ImportResult> {
  const { repo, upload } = deps;
  const now = deps.now?.() ?? new Date();
  const read = deps.readPoster ?? ((f: string) => fs.readFile(path.join(POSTER_DIR, f)));
  if (await repo.slugExists("packages", d.pkg.slug)) {
    const existing = await repo.getPackageBySlug(d.pkg.slug, { includeUnpublished: true });
    return { key: d.key, title: d.pkg.title, outcome: "sudah-ada", id: existing?.id };
  }
  let url: string;
  try {
    const buf = await read(d.file);
    url = await upload(new File([new Uint8Array(buf)], d.file, { type: "image/webp" }));
  } catch (e) {
    return { key: d.key, title: d.pkg.title, outcome: "gagal", message: e instanceof Error ? e.message : "Gagal mengunggah poster." };
  }
  const id = newId();
  const pkg: TourPackage = deriveDates({
    ...d.pkg,
    id,
    status: "draft",
    gallery: [{ url, alt: d.posterAlt, caption: "Poster promosi Kamtu.", kind: "poster", is_public: false }],
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  });
  try {
    await repo.savePackage(pkg);
  } catch (e) {
    return { key: d.key, title: d.pkg.title, outcome: "gagal", message: (e instanceof Error ? e.message : "Gagal menyimpan draf.") + " (Poster sudah terunggah: " + url + ")" };
  }
  await addReviews(repo, id, d.reviews, "poster", now);
  for (const rel of [...d.relatedReviews, ...globalRelatedReviews]) {
    const old = await repo.getPackageBySlug(rel.slug, { includeUnpublished: true });
    if (old) await addReviews(repo, old.id, [rel.text], "poster", now);
  }
  return { key: d.key, title: d.pkg.title, outcome: "dibuat", id };
}

export async function importPosterDrafts(keys: string[], deps: ImportDeps): Promise<ImportResult[]> {
  const out: ImportResult[] = [];
  for (const d of posterDrafts.filter((x) => keys.includes(x.key))) out.push(await importPosterDraft(d, deps));
  return out;
}

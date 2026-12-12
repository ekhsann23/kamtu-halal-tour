import { test } from "node:test";
import assert from "node:assert/strict";
import { seedArticles, seedFaqs, seedPackages, seedSettings } from "../../src/data/seed";
import { CONFIRM } from "../../src/lib/types";
import {
  articleIsPublic, faqIsPublic, isPlaceholder, itineraryIsPublic, packageGaps, pendingPackageTopics, publicPackage, publicSettings, settingsGaps,
} from "../../src/lib/public-content";
import { packageWaMessage } from "../../src/lib/whatsapp";

test("penanda konfirmasi & contoh dikenali", () => {
  assert.ok(isPlaceholder(`Hotel ${CONFIRM}`));
  assert.ok(isPlaceholder("[CONTOH] Checklist"));
  assert.ok(isPlaceholder("[contoh] huruf kecil"));
  assert.ok(!isPlaceholder("Royal Brunei Airlines"));
  assert.ok(!isPlaceholder(""));
});

test("paket publik tidak memuat penanda apa pun & itinerary contoh disembunyikan", () => {
  for (const p of seedPackages) {
    const pub = publicPackage(p);
    assert.ok(!JSON.stringify(pub).includes(CONFIRM), `${p.slug} masih memuat penanda`);
    assert.equal(pub.itinerary.length, 0, "itinerary contoh tidak boleh tampil");
    assert.equal(pub.itinerary_is_sample, true, "publik diberi tahu itinerary sedang difinalkan");
    // Data nyata dari poster tetap tampil
    assert.equal(pub.title, p.title);
    assert.equal(pub.price_from, p.price_from);
    assert.deepEqual(pub.cities, p.cities);
    assert.ok(pendingPackageTopics(p).length > 0);
  }
});

test("itinerary final (bukan contoh, tanpa penanda) tetap tampil", () => {
  const p = { ...seedPackages[0], itinerary_is_sample: false, itinerary: [{ id: "d1", title: "Tiba", date_label: "", activities: [{ id: "a", time: "08.00", text: "Sarapan" }] }] };
  assert.ok(itineraryIsPublic(p));
  assert.equal(publicPackage(p).itinerary.length, 1);
  assert.equal(publicPackage(p).itinerary_is_sample, false);
  const withMark = { ...p, itinerary: [{ ...p.itinerary[0], title: `Tiba ${CONFIRM}` }] };
  assert.equal(publicPackage(withMark).itinerary.length, 0);
});

test("pengaturan publik tanpa penanda; data nyata tetap", () => {
  const s = publicSettings(seedSettings);
  assert.ok(!JSON.stringify(s).includes(CONFIRM));
  assert.equal(s.brand_name, seedSettings.brand_name);
  assert.equal(s.booking_steps.length, seedSettings.booking_steps.length, "judul tahapan tetap tampil");
});

test("artikel [CONTOH] & FAQ bertanda tidak tampil ke publik", () => {
  assert.ok(seedArticles.filter((a) => a.title.startsWith("[CONTOH]")).every((a) => !articleIsPublic(a)));
  assert.ok(seedFaqs.filter((f) => f.answer.includes(CONFIRM)).every((f) => !faqIsPublic(f)));
  assert.ok(seedFaqs.some(faqIsPublic), "FAQ tanpa penanda tetap tampil");
});

test("daftar kesiapan konten mencakup WA, alamat, itinerary", () => {
  const sg = settingsGaps({ ...seedSettings, whatsapp_number: "" }, false);
  assert.ok(sg.some((g) => g.item === "Nomor WhatsApp" && g.level === "kritis"));
  assert.ok(sg.some((g) => g.item === "Alamat kantor"));
  assert.ok(packageGaps(seedPackages[0]).some((g) => g.item === "Itinerary final"));
});

test("pesan WA minta itinerary memuat nama paket & URL", () => {
  const m = packageWaMessage(seedSettings, seedPackages[0], { ask: "Mohon dikirimkan itinerary lengkap." });
  assert.ok(m.includes(seedPackages[0].title));
  assert.ok(m.includes(`/paket/${seedPackages[0].slug}`));
  assert.ok(m.endsWith("Mohon dikirimkan itinerary lengkap."));
});

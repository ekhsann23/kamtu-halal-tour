import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDateRange, formatJuta, formatIDR, daysBetweenInclusive, slugify } from "../../src/lib/format";
import { packageWaMessage, waLink, waNumber } from "../../src/lib/whatsapp";
import { applyFilters, parseFilters } from "../../src/lib/filters";
import { leadSchema, normalizeWhatsapp, packageSchema, settingsSchema } from "../../src/lib/validation";
import { seedPackages, seedSettings } from "../../src/data/seed";
import { createSessionToken, readSessionToken, verifyPassword } from "../../src/lib/auth/local-session";
import { scryptSync } from "node:crypto";

test("format harga & tanggal", () => {
  assert.equal(formatJuta(6150000), "6,15 jt");
  assert.equal(formatJuta(28900000), "28,9 jt");
  assert.equal(formatIDR(6150000), "Rp6.150.000");
  assert.equal(formatDateRange("2027-03-19", "2027-03-21"), "19–21 Maret 2027");
  assert.equal(formatDateRange("2027-03-30", "2027-04-02"), "30 Maret – 2 April 2027");
  assert.equal(daysBetweenInclusive("2027-03-20", "2027-03-30"), 11);
  assert.equal(slugify("Japan + Brunei Darussalam — Tokyo"), "japan-brunei-darussalam-tokyo");
});

test("tautan WhatsApp: nomor kosong → null, nomor valid → wa.me dengan pesan paket", () => {
  assert.equal(waLink({ ...seedSettings, whatsapp_number: "" }, "x"), null);
  assert.equal(waNumber({ whatsapp_number: "0812345678" }), ""); // diawali 0 ditolak
  const s = { ...seedSettings, whatsapp_number: "6281234567890" };
  const msg = packageWaMessage(s, seedPackages[0]);
  assert.match(msg, /Brunei Darussalam/);
  assert.match(msg, /\/paket\/brunei-darussalam-edisi-lebaran-open-house-maret-2027/);
  const link = waLink(s, msg)!;
  assert.ok(link.startsWith("https://wa.me/6281234567890?text="));
  assert.equal(decodeURIComponent(link.split("text=")[1]), msg);
});

test("filter paket", () => {
  const f = (q: Record<string, string>) => applyFilters(seedPackages, parseFilters(q)).map((p) => p.slug);
  assert.equal(f({}).length, 3);
  assert.deepEqual(f({ q: "london" }), ["united-kingdom-brunei-edisi-lebaran-maret-2027"]);
  assert.deepEqual(f({ destinasi: "Jepang" }), ["japan-brunei-tokyo-april-2027"]);
  assert.equal(f({ bulan: "2027-03" }).length, 2);
  assert.deepEqual(f({ durasi: "pendek" }), ["brunei-darussalam-edisi-lebaran-open-house-maret-2027"]);
  assert.deepEqual(f({ durasi: "panjang" }), ["united-kingdom-brunei-edisi-lebaran-maret-2027"]);
  assert.equal(parseFilters({ bulan: "bukan-bulan" }).bulan, "");
});

test("validasi formulir minat", () => {
  assert.equal(normalizeWhatsapp("0812-3456 7890"), "6281234567890");
  const ok = leadSchema.safeParse({ kind: "minat", name: "Budi", whatsapp: "081234567890", participants: "2", package_id: "", message: "", consent: true, source_url: "", utm_source: "", utm_medium: "", utm_campaign: "" });
  assert.ok(ok.success);
  const bad = leadSchema.safeParse({ kind: "minat", name: "B", whatsapp: "abc", participants: "0", package_id: "", message: "", consent: false, source_url: "", utm_source: "", utm_medium: "", utm_campaign: "" });
  assert.ok(!bad.success);
  const paths = bad.error!.issues.map((i) => i.path[0]);
  for (const k of ["name", "whatsapp", "participants", "consent"]) assert.ok(paths.includes(k), k);
});

test("data awal lolos validasi skema paket & pengaturan", () => {
  for (const p of seedPackages) {
    const r = packageSchema.safeParse(p);
    assert.ok(r.success, p.slug + " " + JSON.stringify(r.error?.issues));
  }
  assert.ok(settingsSchema.safeParse(seedSettings).success);
  const wrongDates = packageSchema.safeParse({ ...seedPackages[0], start_date: "2027-03-21", end_date: "2027-03-19" });
  assert.ok(!wrongDates.success);
});

test("sesi admin lokal: hash & token bertanda tangan", () => {
  process.env.SESSION_SECRET = "x".repeat(40);
  process.env.LOCAL_ADMIN_EMAIL = "admin@contoh.test";
  const salt = Buffer.from("00112233445566778899aabbccddeeff", "hex");
  const hash = `scrypt:${salt.toString("hex")}:${scryptSync("rahasia-panjang-123", salt, 64).toString("hex")}`;
  assert.ok(verifyPassword("rahasia-panjang-123", hash));
  assert.ok(!verifyPassword("salah", hash));
  const { token } = createSessionToken("admin@contoh.test");
  assert.deepEqual(readSessionToken(token), { email: "admin@contoh.test" });
  const tampered = token.slice(0, -2) + (token.endsWith("A") ? "BB" : "AA");
  assert.equal(readSessionToken(tampered), null);
  process.env.SESSION_SECRET = "y".repeat(40);
  assert.equal(readSessionToken(token), null);
});

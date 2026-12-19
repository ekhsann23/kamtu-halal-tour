import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDateRange, formatJuta, formatIDR, daysBetweenInclusive, slugify } from "../../src/lib/format";
import { packageWaMessage, waLink, waNumber } from "../../src/lib/whatsapp";
import { applyFilters, filterOptions, parseFilters } from "../../src/lib/filters";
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
  assert.deepEqual(readSessionToken(token), { email: "admin@contoh.test", v: 0 });
  const tampered = token.slice(0, -2) + (token.endsWith("A") ? "BB" : "AA");
  assert.equal(readSessionToken(tampered), null);
  process.env.SESSION_SECRET = "y".repeat(40);
  assert.equal(readSessionToken(token), null);
});

// ---------------- Jadwal keberangkatan (tahap 2) ----------------
import {
  applyScheduleFilters,
  deriveDates,
  effectivePrice,
  nextDeparture,
  normalizePackage,
  parseScheduleFilters,
  scheduleOptions,
  scheduleRows,
  visibleStatus,
} from "../../src/lib/departures";
import { departureSchema } from "../../src/lib/validation";
import type { Departure, TourPackage } from "../../src/lib/types";

const dep = (id: string, start: string, end: string, extra: Partial<Departure> = {}): Departure => ({
  id, start_date: start, end_date: end, price: null, price_original: null, status: null, status_verified: false, seats_note: "", note: "", ...extra,
});

test("status jadwal hanya tampil bila diisi DAN diverifikasi", () => {
  assert.equal(visibleStatus(dep("a", "2027-01-01", "2027-01-02")), null);
  assert.equal(visibleStatus(dep("a", "2027-01-01", "2027-01-02", { status: "penuh" })), null);
  assert.equal(visibleStatus(dep("a", "2027-01-01", "2027-01-02", { status: "penuh", status_verified: true }))?.label, "Penuh");
});

test("jadwal terdekat, tanggal turunan & harga per jadwal", () => {
  const base = seedPackages[0];
  const p: TourPackage = {
    ...base,
    price_from: 6_150_000,
    price_original: 7_200_000,
    departures: [dep("x", "2027-06-01", "2027-06-03", { price: 6_500_000 }), dep("y", "2026-01-01", "2026-01-03"), dep("z", "2027-03-19", "2027-03-21")],
  };
  const today = "2026-12-11";
  assert.equal(nextDeparture(p, today)?.id, "z");
  const d = deriveDates(p, today);
  assert.equal(d.start_date, "2027-03-19");
  assert.equal(d.end_date, "2027-03-21");
  // Jadwal tanpa harga sendiri memakai harga paket (termasuk harga coret paket)
  assert.deepEqual(effectivePrice(p, p.departures[2]), { price: 6_150_000, original: 7_200_000 });
  // Jadwal dengan harga sendiri tidak memakai harga coret paket
  assert.deepEqual(effectivePrice(p, p.departures[0]), { price: 6_500_000, original: null });
  // Jadwal lampau tidak tampil di daftar
  assert.equal(scheduleRows([p], today).length, 2);
});

test("paket lama tanpa daftar jadwal dinormalisasi menjadi satu jadwal", () => {
  const legacy = { ...seedPackages[0], departures: undefined } as unknown as TourPackage;
  const n = normalizePackage(legacy);
  assert.equal(n.departures.length, 1);
  assert.equal(n.departures[0].start_date, legacy.start_date);
  assert.equal(n.departures[0].status, null);
});

test("filter jadwal: destinasi, bulan, tahun, durasi, harga, jenis", () => {
  const today = "2026-12-11";
  const rows = scheduleRows(seedPackages, today);
  assert.equal(rows.length, 3);
  const f = (q: Record<string, string>) => applyScheduleFilters(rows, parseScheduleFilters(q)).map((r) => r.pkg.slug);
  assert.equal(f({ bulan: "03" }).length, 2);
  assert.equal(f({ bulan: "04", tahun: "2027" }).length, 1);
  assert.equal(f({ tahun: "2030" }).length, 0);
  assert.equal(f({ harga: "lt10" }).length, 1);
  assert.equal(f({ harga: "gt20" }).length, 1);
  assert.equal(f({ durasi: "panjang" }).length, 1);
  assert.equal(f({ destinasi: "Jepang" }).length, 1);
  // Nilai tidak valid diabaikan
  assert.equal(f({ bulan: "13", harga: "x" }).length, 3);
  assert.equal(f({ jenis: "tidak-ada" }).length, 0);
});

test("validasi jadwal & pesan WA dengan jadwal pilihan", () => {
  assert.equal(departureSchema.safeParse({ ...dep("a", "2027-03-21", "2027-03-19") }).success, false);
  assert.equal(departureSchema.safeParse({ ...dep("a", "2027-03-19", "2027-03-21") }).success, true);
  const msg = packageWaMessage(seedSettings, seedPackages[0], { departure: dep("a", "2027-03-19", "2027-03-21") });
  assert.match(msg, /19–21 Maret 2027/);
});

test("filter paket per bulan memakai semua jadwal", () => {
  const p: TourPackage = { ...seedPackages[0], departures: [dep("a", "2027-03-19", "2027-03-21"), dep("b", "2027-08-10", "2027-08-12")] };
  assert.equal(applyFilters([p], parseFilters({ bulan: "2027-08" })).length, 1);
  assert.equal(applyFilters([p], parseFilters({ bulan: "2027-05" })).length, 0);
});

test("filter destinasi menggabungkan nama berketerangan & bulan hanya yang punya jadwal", () => {
  const today = "2026-12-11";
  const rows = scheduleRows(seedPackages, today);
  const opts = scheduleOptions(rows);
  // "Inggris (United Kingdom)" tampil sebagai satu opsi "Inggris"
  assert.ok(opts.destinations.includes("Inggris"));
  assert.ok(!opts.destinations.some((d) => d.includes("(")));
  assert.deepEqual(opts.months, ["03", "04"]);
  // Memilih "Inggris" juga menemukan paket bertanda "Inggris (United Kingdom)", di jadwal maupun katalog
  const slugs = applyScheduleFilters(rows, parseScheduleFilters({ destinasi: "Inggris" })).map((r) => r.pkg.slug);
  assert.deepEqual(slugs, ["united-kingdom-brunei-edisi-lebaran-maret-2027"]);
  assert.deepEqual(applyFilters(seedPackages, parseFilters({ destinasi: "Inggris" })).map((p) => p.slug), ["united-kingdom-brunei-edisi-lebaran-maret-2027"]);
  // Tautan lama dengan nama lengkap tetap berfungsi
  assert.equal(applyFilters(seedPackages, parseFilters({ destinasi: "Inggris (United Kingdom)" })).length, 1);
  assert.ok(filterOptions(seedPackages).destinations.includes("Inggris"));
});

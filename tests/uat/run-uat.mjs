/**
 * UAT otomatis (Playwright). Menjalankan skenario pada server yang SUDAH berjalan.
 *
 *   BASE_URL=http://localhost:3000 UAT_ADMIN_EMAIL=... UAT_ADMIN_PASSWORD=... npm run uat
 *
 * PERINGATAN: skrip ini MENGUBAH data (membuat/menghapus paket uji, mengisi nomor WA uji).
 * Jalankan hanya pada data lokal/uji, JANGAN pada situs produksi.
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require("@playwright/test"); }
const { chromium, devices } = pw;

const BASE = process.env.BASE_URL || "http://localhost:3000";
const EMAIL = process.env.UAT_ADMIN_EMAIL;
const PASS = process.env.UAT_ADMIN_PASSWORD;
const OUT = "uat-artifacts";
mkdirSync(OUT, { recursive: true });
if (!EMAIL || !PASS) {
  console.error("Isi UAT_ADMIN_EMAIL dan UAT_ADMIN_PASSWORD.");
  process.exit(2);
}

const results = [];
async function scenario(id, name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ id, name, status: "LULUS", ms: Date.now() - t0 });
    console.log(`✔ ${id} ${name}`);
  } catch (e) {
    results.push({ id, name, status: "GAGAL", ms: Date.now() - t0, error: String(e?.message || e).split("\n")[0] });
    console.log(`✘ ${id} ${name}\n    ${String(e?.message || e).split("\n").slice(0, 3).join("\n    ")}`);
  }
}
function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

const TEST_WA = "6281200000000"; // nomor UJI, bukan nomor Kamtu
const browser = await chromium.launch();
const mobile = await browser.newContext({ ...devices["iPhone 13"] });
const desktop = await browser.newContext({ viewport: { width: 1366, height: 900 } });
const admin = await browser.newContext({ viewport: { width: 1366, height: 900 } });

const consoleErrors = [];
for (const ctx of [mobile, desktop]) {
  ctx.on("page", (p) => p.on("console", (m) => m.type() === "error" && consoleErrors.push(`${p.url()}: ${m.text()}`)));
}

// ---------------- PUBLIK: PONSEL ----------------
await scenario("P1", "Ponsel: beranda tampil, menu bisa dibuka, tanpa scroll horizontal", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/");
  await p.getByRole("heading", { level: 1 }).waitFor();
  expect(await p.getByRole("link", { name: "Lihat Paket" }).isVisible(), "Tombol Lihat Paket tidak terlihat");
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow <= 1, `Halaman melebar ${overflow}px`);
  await p.getByRole("button", { name: "Buka menu" }).click();
  await p.locator("#menu-mobile").getByRole("link", { name: "Paket Tour" }).click();
  await p.waitForURL(/\/paket$/);
  expect(!(await p.locator("#menu-mobile").isVisible().catch(() => false)), "Menu tidak tertutup setelah navigasi");
  await p.screenshot({ path: `${OUT}/ponsel-paket.png` });
  await p.close();
});

await scenario("P2", "Ponsel: filter durasi & pencarian paket", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/paket");
  await p.selectOption("#durasi", "panjang");
  await p.getByRole("button", { name: "Terapkan" }).click();
  await p.waitForURL(/durasi=panjang/);
  expect((await p.getByRole("status").textContent()).includes("1 paket"), "Filter durasi panjang harus 1 paket");
  await p.goto(BASE + "/paket?q=tokyo");
  expect((await p.getByRole("status").textContent()).includes("1 paket"), "Cari 'tokyo' harus 1 paket");
  await p.goto(BASE + "/paket?q=zzzz");
  await p.getByText("Belum ada paket yang cocok.").waitFor();
  await p.close();
});

await scenario("P3", "Ponsel: detail paket, tombol tetap di bawah layar terlihat", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/paket/united-kingdom-brunei-edisi-lebaran-maret-2027");
  await p.getByRole("heading", { level: 1, name: /United Kingdom/ }).waitFor();
  await p.mouse.wheel(0, 2500);
  const bar = p.locator("div.fixed.bottom-0 a");
  expect(await bar.isVisible(), "Tombol tetap (sticky) tidak terlihat setelah scroll");
  const box = await bar.boundingBox();
  const vh = p.viewportSize().height;
  expect(box && box.y + box.height <= vh && box.y > vh - 120, "Tombol tetap tidak berada di bawah layar");
  await p.screenshot({ path: `${OUT}/ponsel-detail.png` });
  await p.close();
});

await scenario("P4", "Formulir minat: validasi menampilkan pesan kesalahan", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/paket/brunei-darussalam-edisi-lebaran-open-house-maret-2027#daftar");
  const form = p.locator("#daftar form");
  await form.getByRole("button", { name: "Kirim data minat" }).click();
  await form.getByRole("alert").waitFor();
  const text = await form.textContent();
  for (const m of ["Nama wajib diisi", "Nomor WhatsApp tidak valid", "menyetujui penggunaan data"]) expect(text.includes(m), `Pesan '${m}' tidak muncul`);
  expect((await form.locator('[aria-invalid="true"]').count()) >= 2, "Field tidak ditandai aria-invalid");
  await p.close();
});

await scenario("P5", "Formulir minat: kirim berhasil (dengan UTM iklan)", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/paket/brunei-darussalam-edisi-lebaran-open-house-maret-2027?utm_source=instagram&utm_campaign=lebaran2027");
  const form = p.locator("#daftar form");
  await form.getByLabel("Nama lengkap").fill("UAT Pengunjung Ponsel");
  await form.getByLabel("Nomor WhatsApp", { exact: true }).fill("0812-3456-7890");
  await form.getByLabel("Jumlah peserta").fill("4");
  await form.getByLabel("Pertanyaan").fill("=HYPERLINK(\"x\") apakah ada kamar keluarga?");
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Kirim data minat" }).click();
  await p.locator("#daftar").getByText("Berhasil terkirim").waitFor();
  await p.screenshot({ path: `${OUT}/ponsel-form-sukses.png` });
  await p.close();
});

await scenario("P6", "Formulir kontak (desktop): kirim berhasil", async () => {
  const p = await desktop.newPage();
  await p.goto(BASE + "/kontak");
  await p.getByLabel("Nama lengkap").fill("UAT Kontak Desktop");
  await p.getByLabel("Nomor WhatsApp", { exact: true }).fill("+62 813 0000 1111");
  await p.getByLabel(/Pesan/).fill("Halo, ada paket Turki?");
  await p.getByRole("checkbox").check();
  await p.getByRole("button", { name: "Kirim pesan" }).click();
  await p.getByText("Berhasil terkirim").waitFor();
  await p.close();
});

await scenario("P7", "Desktop: beranda menampilkan 3 paket promo, tanpa testimoni fiktif", async () => {
  const p = await desktop.newPage();
  await p.goto(BASE + "/");
  const cards = p.locator('section[aria-labelledby="h-paket"] article');
  expect((await cards.count()) === 3, `Jumlah kartu ${await cards.count()}`);
  expect((await p.getByRole("heading", { name: "Cerita jamaah" }).count()) === 0, "Bagian testimoni tampil padahal kosong");
  await p.screenshot({ path: `${OUT}/desktop-beranda.png`, fullPage: true });
  await p.close();
});

await scenario("P8", "Aksesibilitas dasar: alt gambar, label input, satu h1, lang=id", async () => {
  const p = await desktop.newPage();
  for (const u of ["/", "/paket", "/paket/japan-brunei-tokyo-april-2027", "/kontak"]) {
    await p.goto(BASE + u);
    const r = await p.evaluate(() => {
      const noAlt = [...document.images].filter((i) => !i.hasAttribute("alt")).length;
      const unlabeled = [...document.querySelectorAll("input:not([type=hidden]),select,textarea")]
        .filter((el) => !el.closest("[aria-hidden=true]"))
        .filter((el) => !(el.labels && el.labels.length) && !el.getAttribute("aria-label")).length;
      return { noAlt, unlabeled, h1: document.querySelectorAll("h1").length, lang: document.documentElement.lang };
    });
    expect(r.noAlt === 0, `${u}: ${r.noAlt} gambar tanpa alt`);
    expect(r.unlabeled === 0, `${u}: ${r.unlabeled} input tanpa label`);
    expect(r.h1 === 1, `${u}: jumlah h1 = ${r.h1}`);
    expect(r.lang === "id", `${u}: lang=${r.lang}`);
  }
  // navigasi keyboard: Tab pertama memunculkan tautan "Lewati ke konten"
  await p.goto(BASE + "/");
  await p.keyboard.press("Tab");
  expect((await p.evaluate(() => document.activeElement?.textContent)).includes("Lewati ke konten"), "Skip link tidak menerima fokus pertama");
  await p.close();
});

// ---------------- ADMIN ----------------
await scenario("A1", "Admin terlindungi: /admin & ekspor CSV dialihkan ke login; sandi salah ditolak", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/paket");
  await p.waitForURL(/\/admin\/login$/);
  const res = await p.request.get(BASE + "/admin/minat/export", { maxRedirects: 0 });
  expect([307, 401].includes(res.status()), `Ekspor CSV tanpa login berstatus ${res.status()}`);
  await p.getByLabel("Email").fill(EMAIL);
  await p.getByLabel("Kata sandi").fill("sandi-salah-sekali");
  await p.getByRole("button", { name: "Masuk" }).click();
  await p.getByRole("alert").filter({ hasText: "salah" }).waitFor();
  await p.close();
});

await scenario("A2", "Admin login berhasil", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/login");
  await p.getByLabel("Email").fill(EMAIL);
  await p.getByLabel("Kata sandi").fill(PASS);
  await p.getByRole("button", { name: "Masuk" }).click();
  await p.waitForURL(/\/admin$/);
  await p.getByRole("heading", { name: "Dasbor" }).waitFor();
  await p.close();
});

await scenario("A3", "Data minat: tampil dengan UTM, status diubah, CSV aman diunduh", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/minat");
  const row = p.getByTestId("lead-row").filter({ hasText: "UAT Pengunjung Ponsel" });
  await row.waitFor();
  const t = await row.textContent();
  expect(t.includes("6281234567890") && t.includes("4 orang") && t.includes("instagram / lebaran2027"), "Data minat tidak lengkap: " + t);
  await row.getByLabel("Status tindak lanjut").selectOption("dihubungi");
  await row.getByLabel("Catatan admin").fill("Sudah di-chat (UAT)");
  await row.getByRole("button", { name: "Simpan" }).click();
  await p.waitForTimeout(800);
  await p.goto(BASE + "/admin/minat?status=dihubungi");
  await p.getByTestId("lead-row").filter({ hasText: "UAT Pengunjung Ponsel" }).waitFor();
  const csvRes = await p.request.get(BASE + "/admin/minat/export");
  expect(csvRes.status() === 200, "CSV status " + csvRes.status());
  const csv = await csvRes.text();
  expect(csv.charCodeAt(0) === 0xfeff, "CSV tanpa BOM UTF-8");
  expect(csv.includes("UAT Pengunjung Ponsel") && csv.includes("dihubungi"), "CSV tidak memuat data");
  expect(csv.includes(`"'=HYPERLINK`), "Formula di CSV tidak dinetralkan");
  writeFileSync(`${OUT}/contoh-ekspor.csv`, csv);
  await p.close();
});

await scenario("A4", "Pengaturan: nomor WhatsApp diisi → tombol WA berisi pesan paket + URL", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/pengaturan");
  await p.getByLabel("Nomor WhatsApp (format internasional)").fill("abc");
  await p.getByRole("button", { name: "Simpan pengaturan" }).click();
  await p.getByRole("alert").filter({ hasText: "perlu diperbaiki" }).waitFor();
  await p.getByLabel("Nomor WhatsApp (format internasional)").fill("0812-0000-0000");
  await p.getByLabel("Nomor yang ditampilkan").fill("0812-0000-0000 (UJI)");
  await p.getByRole("button", { name: "Simpan pengaturan" }).click();
  await p.getByRole("status").filter({ hasText: "Pengaturan tersimpan" }).waitFor();

  const m = await mobile.newPage();
  await m.goto(BASE + "/paket/japan-brunei-tokyo-april-2027");
  const href = await m.locator("div.fixed.bottom-0 a").getAttribute("href");
  expect(href.startsWith(`https://wa.me/${TEST_WA}?text=`), "Link WA salah: " + href);
  const msg = decodeURIComponent(href.split("text=")[1]);
  expect(msg.includes("Japan + Brunei Darussalam") && msg.includes("/paket/japan-brunei-tokyo-april-2027"), "Pesan WA tidak memuat nama paket/URL: " + msg);
  expect((await m.locator("div.fixed.bottom-0 a").textContent()).includes("Tanya Paket Ini via WhatsApp"), "Label tombol tetap salah");
  expect((await m.locator("div.fixed.bottom-0 a").getAttribute("target")) === "_blank", "WA tidak dibuka di tab baru");
  await m.close();
  await p.close();
});

await scenario("A5", "Itinerary: tambah hari & aktivitas, urutkan, hapus, simpan → tampil di publik", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/paket");
  await p.getByTestId("admin-package-row").filter({ hasText: "Japan + Brunei" }).getByRole("link", { name: "Edit" }).click();
  await p.waitForURL(/\/admin\/paket\/[0-9a-f-]+$/);
  const days = p.getByTestId("itin-day");
  const before = await days.count();
  await p.getByRole("button", { name: "+ Tambah hari" }).click();
  const newDay = days.nth(before);
  await newDay.getByLabel(`Judul hari ${before + 1}`).fill("UAT Hari Disneysea Halal");
  await newDay.getByLabel("Jam aktivitas 1").fill("09.00");
  await newDay.getByLabel("Aktivitas 1", { exact: true }).fill("UAT aktivitas kedua");
  await newDay.getByRole("button", { name: "+ Tambah aktivitas" }).click();
  await newDay.getByLabel("Aktivitas 2", { exact: true }).fill("UAT aktivitas pertama");
  await newDay.getByRole("button", { name: "Naikkan aktivitas 2" }).click();
  await newDay.getByRole("button", { name: "+ Tambah aktivitas" }).click();
  await newDay.getByLabel("Aktivitas 3", { exact: true }).fill("UAT dihapus");
  await newDay.getByRole("button", { name: "Hapus aktivitas 3" }).click();
  await p.getByRole("button", { name: `Pindahkan hari ${before + 1} ke atas` }).click(); // jadi hari ke-(before)
  // pratinjau sebelum simpan
  await p.getByRole("tab", { name: "Pratinjau" }).click();
  await p.getByText("Pratinjau — belum tersimpan").waitFor();
  await p.getByText("UAT Hari Disneysea Halal").waitFor();
  await p.getByRole("tab", { name: "Edit" }).click();
  await p.getByRole("button", { name: /Simpan & tetap terbit/ }).click();
  await p.getByRole("status").filter({ hasText: "Tersimpan" }).waitFor();

  const d = await desktop.newPage();
  await d.goto(BASE + "/paket/japan-brunei-tokyo-april-2027");
  const items = d.locator("#itinerary ol > li");
  expect((await items.count()) === before + 1, "Jumlah hari publik salah");
  const target = items.nth(before - 1);
  const txt = await target.textContent();
  expect(txt.includes(`Hari ${before}`) && txt.includes("UAT Hari Disneysea Halal"), "Urutan hari tidak sesuai: " + txt);
  expect(txt.indexOf("UAT aktivitas pertama") < txt.indexOf("UAT aktivitas kedua"), "Urutan aktivitas tidak sesuai");
  expect(!txt.includes("UAT dihapus"), "Aktivitas yang dihapus masih tampil");
  await d.close();

  // validasi: judul hari kosong ditolak
  await p.goto(p.url());
  await p.getByRole("button", { name: "+ Tambah hari" }).click();
  await p.getByRole("button", { name: /Simpan & tetap terbit/ }).click();
  await p.getByRole("alert").filter({ hasText: "perlu diperbaiki" }).waitFor();
  await p.close();
});

const NEW_TITLE = "UAT Paket Istanbul Cappadocia";
const NEW_SLUG = "uat-paket-istanbul-cappadocia";
await scenario("A6", "Publikasi: paket baru draf tidak tampil → pratinjau → terbit → arsip → hapus (dengan konfirmasi)", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/paket/baru");
  await p.getByLabel("Nama paket").fill(NEW_TITLE);
  expect((await p.getByLabel("Slug URL").inputValue()) === NEW_SLUG, "Slug otomatis salah");
  await p.getByLabel("Ringkasan singkat").fill("Paket uji otomatis.");
  await p.locator("#pkg-start").fill("2027-05-10");
  await p.locator("#pkg-end").fill("2027-05-18");
  await p.getByLabel("Harga mulai dari (Rp)").fill("19.900.000");
  await p.getByRole("group", { name: "Negara tujuan" }).getByRole("button", { name: "+ Tambah" }).click();
  await p.getByRole("textbox", { name: "Negara tujuan 1" }).fill("Turki");
  await p.getByRole("button", { name: "Simpan sebagai draf" }).click();
  await p.waitForURL(/\/admin\/paket\/[0-9a-f-]+\?baru=1/);
  const editUrl = p.url().split("?")[0];

  let r = await p.request.get(BASE + "/paket/" + NEW_SLUG);
  expect(r.status() === 404, "Draf bisa diakses publik: " + r.status());

  await p.goto(editUrl + "/pratinjau");
  await p.getByRole("heading", { level: 1, name: NEW_TITLE }).waitFor();
  await p.getByRole("button", { name: "Terbitkan sekarang" }).click();
  await p.waitForTimeout(800);
  r = await p.request.get(BASE + "/paket/" + NEW_SLUG);
  expect(r.status() === 200, "Paket terbit tidak bisa diakses: " + r.status());
  const list = await (await p.request.get(BASE + "/paket?destinasi=Turki")).text();
  expect(list.includes(NEW_TITLE), "Paket terbit tidak muncul di daftar/filter destinasi");

  await p.goto(BASE + "/admin/paket");
  const row = p.getByTestId("admin-package-row").filter({ hasText: NEW_TITLE });
  await row.getByRole("button", { name: "Arsipkan" }).click();
  await p.waitForTimeout(800);
  r = await p.request.get(BASE + "/paket/" + NEW_SLUG);
  expect(r.status() === 404, "Paket arsip masih tampil");

  await p.goto(BASE + "/admin/paket");
  const row2 = p.getByTestId("admin-package-row").filter({ hasText: NEW_TITLE });
  await row2.getByRole("button", { name: "Hapus" }).click();
  const dlg = p.getByRole("dialog");
  await dlg.waitFor();
  await dlg.getByRole("button", { name: "Batal" }).click(); // batal dulu
  expect(await row2.isVisible(), "Paket hilang padahal dibatalkan");
  await row2.getByRole("button", { name: "Hapus" }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Ya, hapus" }).click();
  await p.waitForURL(/dihapus=1/);
  expect((await p.getByTestId("admin-package-row").filter({ hasText: NEW_TITLE }).count()) === 0, "Paket tidak terhapus");
  await p.close();
});

await scenario("A7", "Artikel: buat draf → terbitkan → tampil publik", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/artikel/baru");
  await p.getByLabel("Judul", { exact: true }).fill("UAT Tips Membawa Perlengkapan Salat");
  await p.getByLabel("Isi artikel").fill("Paragraf pembuka.\n## Subjudul\n- poin satu\n- poin dua");
  await p.getByRole("button", { name: "Simpan draf" }).click();
  await p.waitForURL(/\/admin\/artikel\/[0-9a-f-]+\?baru=1/);
  let r = await p.request.get(BASE + "/artikel/uat-tips-membawa-perlengkapan-salat");
  expect(r.status() === 404, "Draf artikel tampil publik");
  await p.getByRole("button", { name: "Simpan & terbitkan" }).click();
  await p.getByRole("status").filter({ hasText: "Tersimpan" }).waitFor();
  const d = await desktop.newPage();
  await d.goto(BASE + "/artikel/uat-tips-membawa-perlengkapan-salat");
  await d.getByRole("heading", { level: 2, name: "Subjudul" }).waitFor();
  expect((await d.locator(".prose-simple li").count()) === 2, "Poin artikel tidak dirender");
  await d.close();
  await p.close();
});

await scenario("A8", "Testimoni: wajib konfirmasi keaslian sebelum terbit; tampil di beranda", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/testimoni");
  const form = p.locator("section form").first();
  await form.getByLabel("Nama").fill("UAT Pelanggan");
  await form.getByLabel("Isi testimoni").fill("Testimoni uji otomatis.");
  await form.getByLabel("Tampilkan di situs").check();
  await form.getByRole("button", { name: "Tambah testimoni" }).click();
  await form.getByRole("alert").filter({ hasText: "konfirmasi" }).waitFor();
  await form.getByLabel(/Testimoni ini nyata/).check();
  await form.getByRole("button", { name: "Tambah testimoni" }).click();
  await form.getByRole("status").filter({ hasText: "tersimpan" }).waitFor();
  const d = await desktop.newPage();
  await d.goto(BASE + "/");
  await d.getByRole("heading", { name: "Cerita jamaah" }).waitFor();
  await d.close();
  // bersihkan
  await p.reload();
  const item = p.locator("li.card").filter({ has: p.locator('input[value="UAT Pelanggan"]') });
  await item.getByRole("button", { name: "Hapus" }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Ya, hapus" }).click();
  await p.waitForTimeout(800);
  await p.close();
});

await scenario("A9", "Logout menutup akses admin", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin");
  await p.getByRole("button", { name: "Keluar" }).click();
  await p.waitForURL(/\/admin\/login$/);
  await p.goto(BASE + "/admin/minat");
  await p.waitForURL(/\/admin\/login$/);
  await p.close();
});

await browser.close();

const relevantErrors = consoleErrors.filter((e) => !e.includes("favicon"));
const passed = results.filter((r) => r.status === "LULUS").length;
const report = [
  `# Hasil UAT otomatis — ${new Date().toISOString()}`,
  `Target: ${BASE}`,
  "",
  "| ID | Skenario | Hasil | Durasi |",
  "|---|---|---|---|",
  ...results.map((r) => `| ${r.id} | ${r.name} | ${r.status}${r.error ? ` — ${r.error.replace(/\|/g, "/")}` : ""} | ${r.ms} ms |`),
  "",
  `**${passed}/${results.length} lulus.** Error konsol browser di halaman publik: ${relevantErrors.length}`,
  ...relevantErrors.slice(0, 10).map((e) => `- ${e}`),
].join("\n");
writeFileSync(`${OUT}/hasil-uat.md`, report);
console.log(`\n${passed}/${results.length} skenario lulus. Error konsol: ${relevantErrors.length}. Laporan: ${OUT}/hasil-uat.md`);
process.exit(passed === results.length ? 0 : 1);

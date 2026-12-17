/**
 * UAT otomatis (Playwright). Menjalankan skenario pada server yang SUDAH berjalan.
 *
 *   BASE_URL=http://localhost:3000 UAT_ADMIN_EMAIL=... UAT_ADMIN_PASSWORD=... npm run uat
 *
 * PERINGATAN: skrip ini MENGUBAH data (membuat/menghapus paket uji, mengisi nomor WA uji).
 * Jalankan hanya pada data lokal/uji, JANGAN pada situs produksi.
 */
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, existsSync, writeFileSync } from "node:fs";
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
// Pengaturan: hasil simpan tampil sebagai pop-up (<dialog>) — tunggu, lalu tutup dengan OK.
async function tutupPopupSimpan(p, text) {
  const dlg = p.getByRole("dialog").filter({ hasText: text });
  await dlg.waitFor();
  await dlg.getByRole("button", { name: "OK" }).click();
  await dlg.waitFor({ state: "hidden" });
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
  expect(await p.getByTestId("hero-cta").getByRole("link", { name: "Lihat Paket" }).isVisible(), "Tombol Lihat Paket tidak terlihat");
  // Bar ajakan tetap di bawah layar ponsel (Lihat Paket + WhatsApp/Hubungi Kami).
  expect(await p.getByTestId("cta-bar").isVisible(), "Bar ajakan bawah layar tidak terlihat");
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
  const first = await p.getByTestId("package-card").first().boundingBox();
  expect(first && first.y < p.viewportSize().height, "Kartu paket pertama tidak terlihat di layar pertama ponsel");
  await p.getByRole("button", { name: /Filter destinasi/ }).click();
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
  expect((await p.getByRole("heading", { name: "Cerita peserta" }).count()) === 0, "Bagian testimoni tampil padahal kosong");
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
  await p.getByRole("heading", { level: 1, name: "Ringkasan" }).waitFor();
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
  await tutupPopupSimpan(p, "perlu diperbaiki");
  await p.getByRole("alert").filter({ hasText: "perlu diperbaiki" }).waitFor();
  await p.getByLabel("Nomor WhatsApp (format internasional)").fill("0812-0000-0000");
  await p.getByLabel("Nomor yang ditampilkan").fill("0812-0000-0000 (UJI)");
  await p.getByRole("button", { name: "Simpan pengaturan" }).click();
  await tutupPopupSimpan(p, "Pengaturan tersimpan");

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
  // Finalisasi: hapus penanda konfirmasi & centang "contoh" — itinerary contoh tidak tampil ke publik
  for (let i = 1; i <= before + 1; i++) {
    const inp = p.getByLabel(`Judul hari ${i}`, { exact: true });
    const v = await inp.inputValue();
    if (v.includes("[PERLU DIKONFIRMASI]")) await inp.fill(v.replace("[PERLU DIKONFIRMASI]", "").trim());
  }
  await p.getByLabel(/Itinerary masih contoh/).uncheck();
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
  await p.getByRole("button", { name: "+ Tambah jadwal" }).click();
  await p.getByLabel("Berangkat 1").fill("2027-05-10");
  await p.getByLabel("Pulang 1").fill("2027-05-18");
  await p.getByRole("button", { name: "+ Tambah jadwal" }).click();
  await p.getByLabel("Berangkat 2").fill("2027-09-01");
  await p.getByLabel("Pulang 2").fill("2027-09-09");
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
  const sept = await (await p.request.get(BASE + "/jadwal?destinasi=Turki&bulan=09&tahun=2027")).text();
  expect(sept.includes(NEW_TITLE) && sept.replace(/<!-- -->/g, "").includes("1 jadwal ditemukan"), "Jadwal ke-2 paket baru tidak muncul di /jadwal");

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
  await d.getByRole("heading", { name: "Cerita peserta" }).waitFor();
  await d.close();
  // bersihkan
  await p.reload();
  const item = p.locator("li.card").filter({ has: p.locator('input[value="UAT Pelanggan"]') });
  await item.getByRole("button", { name: "Hapus" }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Ya, hapus" }).click();
  await p.waitForTimeout(800);
  await p.close();
});


// ---------------- TAHAP 2: jadwal, galeri, konten kepercayaan, konversi ----------------
const UK = "/paket/united-kingdom-brunei-edisi-lebaran-maret-2027";

await scenario("B1", "Halaman informasi tampil: /jadwal, /tentang, /faq, /ketentuan, /galeri (+ sitemap)", async () => {
  const p = await desktop.newPage();
  for (const [path, h1] of [["/jadwal", /Jadwal keberangkatan/], ["/tentang", /Tentang/], ["/faq", /Pertanyaan umum/], ["/ketentuan", /pembayaran/i], ["/galeri", /Galeri/]]) {
    const r = await p.goto(BASE + path);
    expect(r.status() === 200, `${path} status ${r.status()}`);
    await p.getByRole("heading", { level: 1, name: h1 }).waitFor();
    expect((await p.locator("h1").count()) === 1, `${path}: h1 tidak tunggal`);
  }
  const sm = await (await p.request.get(BASE + "/sitemap.xml")).text();
  expect(["/jadwal", "/tentang", "/faq", "/ketentuan", "/galeri"].every((x) => sm.includes(x + "<")), "Sitemap belum memuat halaman baru");
  // Tidak ada klaim legalitas otomatis bila admin belum mengisi
  const about = await (await p.request.get(BASE + "/tentang")).text();
  expect(!about.includes("Izin usaha"), "Izin usaha tampil padahal kosong");
  await p.close();
});

await scenario("B2", "Jadwal: filter destinasi, bulan, tahun, durasi, harga, jenis; status belum diverifikasi tidak tampil", async () => {
  const p = await desktop.newPage();
  await p.goto(BASE + "/jadwal");
  const count = async () => Number((await p.getByRole("status").filter({ hasText: "jadwal ditemukan" }).textContent()).match(/\d+/)[0]);
  const all = await count();
  expect(all >= 3, "Jadwal awal kurang dari 3: " + all);
  expect((await p.getByTestId("departure-status").count()) === 0, "Status tampil padahal belum diverifikasi");
  await p.selectOption("#bulan", "03");
  await p.getByRole("button", { name: "Terapkan" }).click();
  await p.waitForURL(/bulan=03/);
  expect((await count()) === 2, "Filter bulan Maret harus 2 jadwal");
  await p.selectOption("#harga", "lt10");
  await p.getByRole("button", { name: "Terapkan" }).click();
  await p.waitForURL(/harga=lt10/);
  expect((await count()) === 1, "Filter Maret + < Rp10 jt harus 1 jadwal");
  await p.goto(BASE + "/jadwal?tahun=2027&durasi=panjang");
  expect((await count()) === 1, "Filter tahun + durasi panjang harus 1");
  await p.goto(BASE + "/jadwal?destinasi=Jepang&jenis=Open%20Trip");
  expect((await count()) <= 1, "Filter destinasi + jenis tidak menyaring");
  await p.goto(BASE + "/jadwal?tahun=2031");
  await p.getByText("Belum ada jadwal yang cocok.").waitFor();
  await p.screenshot({ path: `${OUT}/desktop-jadwal.png`, fullPage: false });
  await p.close();
});

await scenario("B3", "Admin jadwal: tambah → status tanpa verifikasi tersembunyi → verifikasi tampil → hapus (konfirmasi)", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/jadwal");
  const add = p.getByRole("form", { name: "Tambah jadwal" });
  await add.getByRole("button", { name: "Tambah jadwal" }).click();
  await add.getByRole("alert").waitFor(); // validasi: paket & tanggal wajib
  await add.getByLabel("Paket").selectOption({ label: "United Kingdom + Brunei Darussalam — Edisi Lebaran + Open House" });
  await add.getByLabel("Tanggal berangkat").fill("2027-10-05");
  await add.getByLabel("Tanggal pulang").fill("2027-10-15");
  await add.getByLabel("Harga (Rp, opsional)").fill("31900000");
  await add.getByLabel("Status", { exact: true }).selectOption("hampir_penuh");
  await add.getByRole("button", { name: "Tambah jadwal" }).click();
  await add.getByRole("status").filter({ hasText: "Jadwal tersimpan" }).waitFor();

  let html = await (await p.request.get(BASE + "/jadwal?bulan=10&tahun=2027")).text();
  expect(html.includes("5–15 Oktober 2027"), "Jadwal baru tidak tampil di /jadwal");
  expect(!html.includes("Hampir penuh"), "Status belum diverifikasi ikut tampil");

  await p.reload();
  const item = p.getByTestId("admin-departure").filter({ hasText: "5–15 Oktober 2027" });
  await item.getByText("status belum diverifikasi").waitFor();
  await item.getByLabel(/Status sudah diverifikasi/).check();
  await item.getByLabel("Info kursi (opsional)").fill("sisa 4 kursi (UAT)");
  await item.getByRole("button", { name: "Simpan jadwal" }).click();
  await item.getByRole("status").filter({ hasText: "Jadwal tersimpan" }).waitFor();

  const m = await mobile.newPage();
  await m.goto(BASE + "/jadwal?bulan=10&tahun=2027");
  const card = m.getByTestId("schedule-card").filter({ hasText: "5–15 Oktober 2027" });
  await card.getByTestId("departure-status").filter({ hasText: "Hampir penuh" }).waitFor();
  const waHref = await card.getByRole("link", { name: /Tanya jadwal/ }).getAttribute("href");
  const waMsg = decodeURIComponent(waHref.split("text=")[1]);
  expect(waMsg.includes("United Kingdom") && waMsg.includes("5–15 Oktober 2027"), "Pesan WA jadwal tidak memuat paket/tanggal: " + waMsg);
  await m.goto(BASE + UK + "#jadwal");
  const row = m.getByTestId("detail-departure").filter({ hasText: "5–15 Oktober 2027" });
  await row.getByText("Hampir penuh").waitFor();
  expect((await row.textContent()).includes("Rp31.900.000"), "Harga jadwal tidak tampil di detail");
  await m.screenshot({ path: `${OUT}/ponsel-detail-jadwal.png` });
  await m.close();

  await p.reload();
  const item2 = p.getByTestId("admin-departure").filter({ hasText: "5–15 Oktober 2027" });
  await item2.getByRole("button", { name: "Hapus jadwal" }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Ya, hapus" }).click();
  await p.waitForTimeout(800);
  html = await (await p.request.get(BASE + "/jadwal?bulan=10&tahun=2027")).text();
  expect(!html.includes("5–15 Oktober 2027"), "Jadwal yang dihapus masih tampil");
  await p.close();
});

await scenario("B4", "Admin galeri: tambah foto (alt wajib) → tampil di /galeri → hapus", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/galeri");
  const form = p.locator("form").filter({ has: p.getByRole("button", { name: "Tambah foto" }) });
  await form.getByRole("button", { name: "Tambah foto" }).click();
  await form.getByRole("alert").waitFor();
  await form.getByLabel("Foto", { exact: true }).fill("/images/destinasi/generic.svg");
  await form.getByLabel("Teks alternatif (deskripsi foto)").fill("Ilustrasi uji galeri UAT");
  await form.getByLabel("Keterangan (opsional)").fill("Galeri UAT");
  await form.getByRole("button", { name: "Tambah foto" }).click();
  await form.getByRole("status").filter({ hasText: "Foto galeri tersimpan" }).waitFor();
  const pub = await desktop.newPage();
  await pub.goto(BASE + "/galeri");
  await pub.getByRole("img", { name: "Ilustrasi uji galeri UAT" }).waitFor();
  await pub.close();
  await p.reload();
  const item = p.getByTestId("admin-gallery-item").filter({ has: p.locator('input[value="Galeri UAT"]') });
  await item.getByRole("button", { name: "Hapus" }).click();
  await p.getByRole("dialog").getByRole("button", { name: "Ya, hapus" }).click();
  await p.waitForTimeout(800);
  const html = await (await p.request.get(BASE + "/galeri")).text();
  expect(!html.includes("Ilustrasi uji galeri UAT"), "Foto galeri yang dihapus masih tampil");
  await p.close();
});

await scenario("B5", "Admin konten promosi & profil: bar promo, ajakan beranda, izin usaha, kebijakan pembayaran", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/pengaturan");
  await p.getByLabel("Teks bar promo").fill("Promo UAT: kuota Lebaran terbatas");
  await p.getByLabel("Tautan bar promo (opsional)").fill("javascript:alert(1)");
  await p.getByRole("button", { name: "Simpan pengaturan" }).click();
  await tutupPopupSimpan(p, "perlu diperbaiki");
  await p.getByRole("alert").filter({ hasText: "perlu diperbaiki" }).waitFor();
  await p.getByLabel("Tautan bar promo (opsional)").fill("/jadwal");
  await p.getByLabel("Judul ajakan di bawah beranda").fill("Ajakan UAT: yuk konsultasi");
  await p.getByLabel("Nomor izin usaha (opsional)").fill("UAT-123");
  await p.getByLabel("Kebijakan pembayaran").fill("- Uang muka UAT 30%");
  await p.getByRole("textbox", { name: "Langkah 1 — judul" }).first().fill("Langkah UAT");
  await p.getByRole("button", { name: "Simpan pengaturan" }).click();
  await tutupPopupSimpan(p, "Pengaturan tersimpan");

  const pub = await desktop.newPage();
  await pub.goto(BASE + "/");
  await pub.getByRole("link", { name: /Promo UAT: kuota Lebaran terbatas/ }).waitFor();
  await pub.getByRole("heading", { name: "Ajakan UAT: yuk konsultasi" }).waitFor();
  await pub.getByRole("heading", { name: "Langkah UAT" }).waitFor();
  await pub.goto(BASE + "/tentang");
  await pub.locator("#konten").getByText("UAT-123").waitFor();
  await pub.goto(BASE + "/ketentuan");
  await pub.getByText("Uang muka UAT 30%").waitFor();

  // Matikan bar promo → hilang; kosongkan izin → tidak tampil
  await p.getByLabel("Tampilkan bar promo di bagian atas situs").uncheck();
  await p.getByLabel("Nomor izin usaha (opsional)").fill("");
  await p.getByRole("button", { name: "Simpan pengaturan" }).click();
  await tutupPopupSimpan(p, "Pengaturan tersimpan");
  await pub.goto(BASE + "/");
  expect(!(await pub.content()).includes("Promo UAT"), "Bar promo masih tampil setelah dimatikan");
  await pub.goto(BASE + "/tentang");
  expect(!(await pub.content()).includes("UAT-123"), "Izin usaha masih tampil setelah dikosongkan");
  await pub.close();
  await p.close();
});

await scenario("B6", "Konversi ponsel: WA mengambang, CTA kartu berisi nama paket, sembunyi di detail (ada tombol tetap)", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/");
  const fl = p.getByTestId("floating-wa");
  expect(await fl.isVisible(), "Tombol WA mengambang tidak terlihat di beranda");
  expect((await fl.getAttribute("href")).startsWith(`https://wa.me/${TEST_WA}`), "Link WA mengambang salah");
  const card = p.getByTestId("package-card").filter({ hasText: "Japan + Brunei" });
  const cta = card.getByRole("link", { name: /Konsultasi WhatsApp/ });
  const msg = decodeURIComponent((await cta.getAttribute("href")).split("text=")[1]);
  expect(msg.includes("Japan + Brunei Darussalam") && msg.includes("/paket/japan-brunei-tokyo-april-2027"), "CTA kartu tanpa nama paket/URL: " + msg);
  await card.getByRole("link", { name: "Detail Paket" }).click();
  await p.waitForURL(/\/paket\/japan-brunei-tokyo-april-2027/);
  expect(!(await p.getByTestId("floating-wa").isVisible()), "WA mengambang menumpuk dengan tombol tetap di detail");
  const stickyDetail = p.getByTestId("sticky-cta");
  expect(await stickyDetail.isVisible(), "Tombol tetap detail tidak terlihat");
  expect((await stickyDetail.getByRole("link", { name: "Lihat Jadwal" }).getAttribute("href")) === "#jadwal", "Tombol Lihat Jadwal tidak menuju #jadwal");
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow <= 1, `Halaman detail melebar ${overflow}px`);
  await p.goto(BASE + "/");
  const o2 = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(o2 <= 1, `Beranda melebar ${o2}px`);
  await p.screenshot({ path: `${OUT}/ponsel-beranda.png`, fullPage: true });
  await p.close();
});

await scenario("B7", "Formulir konsultasi beranda + jadwal pilihan di detail → tercatat di admin & CSV", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + "/#konsultasi");
  const home = p.locator("#konsultasi form");
  await home.getByLabel("Nama lengkap").fill("UAT Konsultasi Beranda");
  await home.getByLabel("Nomor WhatsApp", { exact: true }).fill("081377778888");
  await home.getByLabel("Paket pilihan").selectOption({ label: "Japan + Brunei Darussalam — Tokyo" });
  await home.getByRole("checkbox").check();
  await home.getByRole("button", { name: "Kirim permintaan konsultasi" }).click();
  await p.locator("#konsultasi").getByText("Berhasil terkirim").waitFor();

  await p.goto(BASE + UK + "#daftar");
  const f = p.locator("#daftar form");
  await f.getByLabel("Nama lengkap").fill("UAT Pilih Jadwal");
  await f.getByLabel("Nomor WhatsApp", { exact: true }).fill("081399990000");
  await f.getByLabel("Jadwal pilihan").selectOption({ label: "20–30 Maret 2027" });
  await f.getByRole("checkbox").check();
  await f.getByRole("button", { name: "Kirim data minat" }).click();
  await p.locator("#daftar").getByText("Berhasil terkirim").waitFor();
  const wa = await p.locator("#daftar").getByRole("link", { name: /Lanjutkan chat/ }).getAttribute("href");
  expect(decodeURIComponent(wa).includes("20–30 Maret 2027"), "Pesan WA lanjutan tanpa jadwal pilihan");
  await p.close();

  const a = await admin.newPage();
  await a.goto(BASE + "/admin/minat");
  await a.getByTestId("lead-row").filter({ hasText: "UAT Konsultasi Beranda" }).waitFor();
  const row = a.getByTestId("lead-row").filter({ hasText: "UAT Pilih Jadwal" });
  expect((await row.textContent()).includes("Jadwal: 20–30 Maret 2027"), "Jadwal pilihan tidak tampil di admin");
  const csv = await (await a.request.get(BASE + "/admin/minat/export")).text();
  expect(csv.includes("Jadwal") && csv.includes("20–30 Maret 2027"), "Kolom jadwal tidak ada di CSV");
  await a.close();
});

// ---------------- TAHAP 3: PENGUNJUNG IKLAN & KESIAPAN KONTEN ----------------
const BRUNEI = "/paket/brunei-darussalam-edisi-lebaran-open-house-maret-2027";
await scenario("C1", "Iklan ponsel: ringkasan harga di layar pertama, itinerary contoh disembunyikan, WA membawa nama paket", async () => {
  const p = await mobile.newPage();
  await p.goto(BASE + BRUNEI + "?utm_source=instagram&utm_medium=ads");
  const quick = p.getByTestId("quick-summary");
  const box = await quick.boundingBox();
  const stickyBox = await p.getByTestId("sticky-cta").boundingBox();
  const vh = stickyBox ? stickyBox.y : p.viewportSize().height; // area yang tidak tertutup bar WA tetap
  expect(box && box.y + box.height <= vh, `Ringkasan harga tidak di layar pertama (y=${box?.y}, h=${box?.height}, layar=${vh})`);
  expect(/\d/.test(await quick.textContent()), "Harga/tanggal tidak tampil di ringkasan");
  await p.screenshot({ path: `${OUT}/ponsel-detail-layar-pertama.png` });
  const body = await p.locator("body").innerText();
  expect(!body.includes("[PERLU DIKONFIRMASI]") && !body.includes("[CONTOH]"), "Penanda konfirmasi tampil ke publik");
  const pend = p.getByTestId("itinerary-pending");
  expect(await pend.isVisible(), "Kotak itinerary sedang difinalkan tidak tampil");
  expect(!body.includes("Keberangkatan & tiba di Bandar Seri Begawan"), "Itinerary contoh tampil ke publik");
  const itinMsg = decodeURIComponent((await pend.getByRole("link").getAttribute("href")).split("text=")[1]);
  expect(itinMsg.includes("Brunei Darussalam") && itinMsg.includes(BRUNEI) && /itinerary/i.test(itinMsg), "Pesan WA minta itinerary salah: " + itinMsg);
  expect(await p.getByTestId("pending-topics").isVisible(), "Daftar info yang akan dikonfirmasi tidak tampil");
  const sticky = p.getByTestId("sticky-cta");
  expect(await sticky.isVisible(), "Bar WA tetap tidak terlihat");
  const msg = decodeURIComponent((await sticky.getByRole("link", { name: /Hubungi Kami/ }).getAttribute("href")).split("text=")[1]);
  expect(msg.includes("Brunei Darussalam") && msg.includes(BRUNEI), "Pesan WA bar tetap tanpa nama/URL paket: " + msg);
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow <= 1, `Halaman melebar ${overflow}px`);
  await p.screenshot({ path: `${OUT}/ponsel-detail-brunei.png`, fullPage: true });
  for (const path of ["/", "/paket", "/jadwal", "/tentang", "/ketentuan", "/faq", "/artikel", "/kontak", "/paket/united-kingdom-brunei-edisi-lebaran-maret-2027"]) {
    await p.goto(BASE + path);
    const t = await p.locator("body").innerText();
    expect(!t.includes("[PERLU DIKONFIRMASI]") && !t.includes("[CONTOH]"), `Penanda konfirmasi tampil di ${path}`);
  }
  const r = await p.goto(BASE + "/artikel/contoh-checklist-persiapan-perjalanan-luar-negeri");
  expect(r.status() === 404, "Artikel contoh masih bisa dibuka publik: " + r.status());
  await p.close();
});

await scenario("C2", "Admin: halaman Kesiapan konten & pratinjau menampilkan data yang perlu dilengkapi", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/kesiapan");
  const list = p.getByTestId("gap-list");
  await list.waitFor();
  const t = await list.innerText();
  expect(t.includes("Itinerary final") && t.includes("Brunei"), "Itinerary contoh Brunei tidak terdaftar: " + t.slice(0, 300));
  expect(t.includes("Artikel") || t.includes("[CONTOH]"), "Artikel contoh tidak terdaftar");
  await p.screenshot({ path: `${OUT}/admin-kesiapan.png`, fullPage: true });
  await p.goto(BASE + "/admin/paket");
  await p.getByTestId("admin-package-row").filter({ hasText: "Brunei Darussalam — Edisi" }).getByRole("link", { name: /Pratinjau/ }).first().click();
  await p.getByTestId("gap-list").waitFor();
  expect(await p.getByTestId("itinerary-pending").isVisible(), "Pratinjau tidak sama dengan tampilan publik");
  await p.close();
});

// ---------------- TAHAP 4: POSTER → DRAF → TINJAUAN → TERBIT MANUAL ----------------
const POSTER_SLUGS = [
  "umrah-premium-comfort-pelataran-garuda-indonesia-2027",
  "umrah-premium-comfort-pelataran-oman-air-2027",
  "south-korea-brunei-darussalam-batch-2-januari-2027",
  "brunei-darussalam-bandar-seri-begawan-januari-februari-2027",
  "united-kingdom-brunei-darussalam-13-23-maret-2027",
];
const BRUNEI_JAN = "/paket/brunei-darussalam-bandar-seri-begawan-januari-februari-2027";
const countUploads = () => (existsSync("data/uploads") ? readdirSync("data/uploads").filter((f) => f.endsWith(".webp")).length : 0);

await scenario("D1", "Impor 5 poster: poster terunggah ke penyimpanan, 5 draf dibuat, tidak tampil publik, tidak menimpa data lama", async () => {
  const before = countUploads();
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/impor-poster");
  await p.getByRole("button", { name: /Impor 5 poster/ }).click();
  await p.waitForURL(/impor-poster\?h=/);
  const st = await p.getByRole("status").filter({ hasText: "Draf dibuat" }).textContent();
  expect((st.match(/Draf dibuat & poster terunggah/g) || []).length === 5, "Tidak semua draf dibuat: " + st);
  expect(countUploads() - before === 5, `File poster terunggah: ${countUploads() - before} (harus 5)`);
  expect((await p.getByRole("button", { name: /Impor/ }).count()) === 0, "Tombol impor masih ada setelah impor");
  await p.screenshot({ path: `${OUT}/admin-impor-poster.png`, fullPage: true });
  await p.goto(BASE + "/admin/paket");
  for (const t of ["Umrah Premium Comfort Pelataran — Garuda Indonesia", "Umrah Premium Comfort Pelataran — Oman Air", "South Korea + Brunei Darussalam — Batch 2"]) {
    expect(await p.getByTestId("admin-package-row").filter({ hasText: t }).count() === 1, "Draf tidak ada di daftar admin: " + t);
  }
  // Paket lama tetap ada & terbit
  expect(await p.getByTestId("admin-package-row").filter({ hasText: "United Kingdom + Brunei Darussalam — Edisi" }).count() === 1, "Paket UK lama hilang/berubah");
  await p.close();
  const pub = await desktop.newPage();
  for (const slug of POSTER_SLUGS) {
    const r = await pub.goto(BASE + "/paket/" + slug);
    expect(r.status() === 404, `Draf ${slug} terlihat publik (${r.status()})`);
  }
  await pub.goto(BASE + "/paket");
  const list = await pub.locator("body").innerText();
  expect(!list.includes("Umrah") && !list.includes("South Korea"), "Draf muncul di daftar paket publik");
  await pub.close();
});

await scenario("D2", "Tinjauan & pratinjau ponsel → terbit manual dengan konfirmasi → poster bisa diperbesar, WA membawa paket + jadwal", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin/impor-poster");
  await p.getByTestId("poster-row").filter({ hasText: "Brunei Darussalam — Bandar Seri Begawan" }).getByRole("link", { name: "Tinjau & edit" }).click();
  await p.waitForURL(/\/admin\/paket\/[0-9a-f-]+$/);
  const items = p.getByTestId("review-item");
  expect((await items.count()) >= 8, "Catatan tinjauan dari poster tidak lengkap");
  const panel = await p.getByTestId("review-panel").innerText();
  expect(panel.includes("350+ Google Reviews") && panel.includes("Konflik"), "Catatan klaim ulasan/konflik tidak ada");
  await p.getByRole("button", { name: /^Tandai selesai: Konfirmasi paket & keempat jadwal/ }).click();
  await p.getByRole("button", { name: /^Batalkan centang: Konfirmasi paket & keempat jadwal/ }).waitFor();
  const editUrl = p.url().split("#")[0];

  // Pratinjau ponsel (bingkai iframe): poster belum disetujui → tidak tampil
  await p.goto(editUrl + "/pratinjau?tampilan=ponsel");
  const frame = p.frameLocator('[data-testid="mobile-preview-frame"]');
  await frame.getByTestId("quick-summary").waitFor();
  expect(await frame.getByTestId("facilities-pending").isVisible(), "Fasilitas belum dikonfirmasi tidak tampil di pratinjau ponsel");
  expect((await frame.getByTestId("poster-section").count()) === 0, "Poster yang belum disetujui tampil di pratinjau publik");
  await p.screenshot({ path: `${OUT}/admin-pratinjau-ponsel.png`, fullPage: true });

  // Setujui poster & coba terbitkan tanpa konfirmasi → ditolak
  await p.goto(editUrl);
  await p.getByTestId("gallery-item").first().getByRole("checkbox", { name: "Tampil ke publik" }).check();
  await p.getByLabel("Caption gambar 1 (opsional)").fill("Poster promosi Kamtu — UAT");
  await p.getByRole("button", { name: "Simpan & terbitkan" }).click();
  await p.getByText(/^Masih ada \d+ catatan tinjauan yang belum dicentang/).waitFor();
  const stillDraft = await (await desktop.newPage()).goto(BASE + BRUNEI_JAN);
  expect(stillDraft.status() === 404, "Paket terbit tanpa konfirmasi");
  await p.getByLabel(/Saya sudah meninjau data paket ini/).check();
  await p.getByRole("button", { name: "Simpan & terbitkan" }).click();
  await p.getByRole("status").filter({ hasText: "sudah tampil di situs" }).waitFor();
  await p.close();

  // Publik (ponsel)
  const m = await mobile.newPage();
  const res = await m.goto(BASE + BRUNEI_JAN);
  expect(res.status() === 200, "Paket yang sudah diterbitkan tidak bisa dibuka");
  const body = await m.locator("body").innerText();
  expect(!/PPIU|Google|350\+/.test(body), "Klaim PPIU/ulasan tampil sebagai teks");
  expect(body.includes("Tiket museum") && body.includes("Bagasi 20 kg"), "Fasilitas poster tidak tampil sebagai teks");
  expect(await m.getByTestId("detail-departure").count() === 4, "Jadwal per tanggal tidak lengkap");
  const dep2 = m.getByTestId("detail-departure").nth(1);
  const msg = decodeURIComponent((await dep2.getByRole("link", { name: /Tanya jadwal/ }).getAttribute("href")).split("text=")[1]);
  expect(msg.includes("Brunei Darussalam — Bandar Seri Begawan") && msg.includes("15–17 Januari 2027") && msg.includes(BRUNEI_JAN), "Pesan WA jadwal tidak memuat paket/jadwal/URL: " + msg);
  await m.getByTestId("poster-thumb").first().click();
  const dlg = m.getByTestId("poster-dialog");
  await dlg.locator("img").waitFor();
  await m.waitForFunction(() => { const i = document.querySelector('[data-testid="poster-dialog"] img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 });
  const full = await dlg.getByRole("link", { name: "Buka / unduh gambar" }).getAttribute("href");
  const fr = await m.request.get(BASE + full);
  expect(fr.status() === 200 && (fr.headers()["content-type"] || "").includes("image/webp"), `Poster asli tidak bisa diunduh (${fr.status()})`);
  await m.screenshot({ path: `${OUT}/ponsel-poster-diperbesar.png` });
  await dlg.getByRole("button", { name: "Tutup" }).click();
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow <= 1, `Halaman melebar ${overflow}px`);
  await m.screenshot({ path: `${OUT}/ponsel-paket-poster.png`, fullPage: true });
  await m.close();

  // Desktop: poster tampil
  const d = await desktop.newPage();
  await d.goto(BASE + BRUNEI_JAN);
  expect(await d.getByTestId("poster-section").isVisible(), "Poster tidak tampil di desktop");
  await d.screenshot({ path: `${OUT}/desktop-paket-poster.png`, fullPage: true });
  await d.close();
});

await scenario("E1", "Tampilan admin: menu samping diciutkan & diingat, drawer ponsel, menu akun, tanpa scroll horizontal", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin");
  // Ringkasan memakai angka nyata: jumlah paket terbit = jumlah paket berstatus Terbit di daftar paket.
  const stat = Number(await p.getByRole("link", { name: /^Paket terbit/ }).locator(".adm-stat-value").innerText());
  await p.goto(BASE + "/admin/paket?status=published");
  expect((await p.getByTestId("admin-package-row").count()) === stat, `Angka "Paket terbit" (${stat}) tidak cocok dengan daftar paket`);
  const side = p.locator("#adm-sidebar");
  const sideW = (cond) => p.waitForFunction((c) => { const w = document.getElementById("adm-sidebar").getBoundingClientRect().width; return c === "ciut" ? w < 100 : w > 200; }, cond, { timeout: 5000 });
  expect(await side.getByRole("link", { name: "Paket & itinerary" }).getAttribute("aria-current") === "page", "Menu aktif tidak ditandai");
  await side.getByRole("button", { name: "Ciutkan menu" }).click();
  await sideW("ciut");
  await p.reload();
  await side.getByRole("button", { name: "Lebarkan menu" }).waitFor();
  expect((await side.boundingBox()).width < 100, "Status ciut tidak diingat setelah muat ulang");
  await side.getByRole("button", { name: "Lebarkan menu" }).click();
  await sideW("lebar");
  // Navigasi keyboard: tautan lewati ke konten muncul pertama.
  await p.goto(BASE + "/admin/paket");
  await p.keyboard.press("Tab");
  expect(await p.evaluate(() => document.activeElement?.textContent) === "Lewati ke konten", "Tautan 'Lewati ke konten' bukan fokus pertama");
  // Menu akun: buka, Esc menutup.
  await p.getByRole("button", { name: "Akun" }).click();
  await p.getByTestId("account-menu").getByRole("button", { name: "Keluar" }).waitFor();
  await p.keyboard.press("Escape");
  expect((await p.getByTestId("account-menu").count()) === 0, "Menu akun tidak tertutup dengan Esc");
  // Lonceng = jumlah permintaan baru; pencarian di header membuka daftar paket yang cocok.
  await p.goto(BASE + "/admin");
  const newCount = Number(await p.getByRole("link", { name: /^Permintaan baru/ }).locator(".adm-stat-value").innerText());
  const bell = p.getByRole("button", { name: /^Notifikasi:/ });
  expect((await bell.getAttribute("aria-label")) === (newCount ? `Notifikasi: ${newCount} permintaan konsultasi baru` : "Notifikasi: tidak ada permintaan baru"), "Lonceng tidak cocok dengan angka permintaan baru");
  await bell.click();
  const menu = p.getByTestId("notif-menu");
  await menu.waitFor();
  expect((await menu.getByRole("listitem").count()) === Math.min(newCount, 6), "Isi menu notifikasi tidak sesuai jumlah permintaan baru");
  await p.keyboard.press("Escape");
  expect((await menu.count()) === 0, "Menu notifikasi tidak tertutup dengan Esc");
  await bell.click();
  await menu.getByRole("link", { name: "Lihat semua permintaan" }).click();
  await p.waitForURL(/\/admin\/minat$/);
  await p.goto(BASE + "/admin");
  await p.getByRole("searchbox", { name: "Cari paket" }).first().fill("brunei");
  await p.keyboard.press("Enter");
  await p.waitForURL(/\/admin\/paket\?q=brunei/);
  const rows = p.getByTestId("admin-package-row");
  expect((await rows.count()) > 0 && (await rows.allInnerTexts()).every((t) => /brunei/i.test(t)), "Hasil pencarian paket tidak sesuai");
  // Kalender: navigasi bulan berfungsi.
  await p.goto(BASE + "/admin?bulan=2027-03");
  await p.getByRole("heading", { name: "Maret 2027", exact: true }).waitFor();
  await p.getByRole("link", { name: "Bulan berikutnya" }).click();
  await p.getByRole("heading", { name: "April 2027", exact: true }).waitFor();
  // Urutan kartu paket: harga terendah.
  await p.getByLabel("Urutkan").selectOption("harga");
  await p.waitForURL(/urut=harga/);
  await p.goto(BASE + "/admin");
  await p.screenshot({ path: `${OUT}/admin-ringkasan-desktop.png`, fullPage: true });
  // Ponsel & tablet
  for (const [w, h] of [[390, 844], [820, 1180]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const path of ["/admin", "/admin/paket", "/admin/paket/baru", "/admin/jadwal", "/admin/minat", "/admin/pengaturan", "/admin/impor-poster", "/admin/kesiapan", "/admin/artikel/baru", "/admin/pengguna", "/admin/akun"]) {
      await p.goto(BASE + path);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over <= 1, `${path} melebar ${over}px pada lebar ${w}px`);
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(BASE + "/admin");
  await p.screenshot({ path: `${OUT}/admin-ringkasan-ponsel.png`, fullPage: true });
  await p.getByRole("button", { name: "Buka menu admin" }).click();
  const drawer = p.getByRole("dialog", { name: "Menu admin" });
  await drawer.getByRole("link", { name: "Permintaan konsultasi" }).click();
  await p.waitForURL(/\/admin\/minat$/);
  await p.getByRole("heading", { level: 1, name: "Permintaan konsultasi" }).waitFor();
  expect(!(await drawer.isVisible()), "Drawer tidak tertutup setelah pindah halaman");
  await p.setViewportSize({ width: 1366, height: 900 });
  await p.close();
});

// ---------------- Akun: Admin & Manager, ganti kata sandi ----------------
const MGR_EMAIL = "manager.uat@kamtu.local"; // akun UJI di data lokal, bukan akun asli
const MGR_TEMP = "sementara-uji-" + Date.now().toString(36);
const MGR_PASS1 = "unta biru makan kurma";
const MGR_PASS2 = "kurma manis dari madinah";
async function loginAs(ctx, email, pass) {
  const p = await ctx.newPage();
  await p.goto(BASE + "/admin/login");
  await p.getByLabel("Email").fill(email);
  await p.getByLabel("Kata sandi").fill(pass);
  await p.getByRole("button", { name: "Masuk" }).click();
  return p;
}
await scenario("F1", "Akun: admin menambah Manager, Manager wajib ganti kata sandi, akses terbatas, ganti kata sandi, cabut akses", async () => {
  const a = await admin.newPage();
  // Akun saya (admin .env.local): peran tampil, penggantian lewat .env dijelaskan
  await a.goto(BASE + "/admin");
  await a.getByRole("button", { name: "Akun" }).click();
  await a.getByTestId("account-menu").getByRole("link", { name: "Akun & kata sandi" }).click();
  await a.waitForURL(/\/admin\/akun$/);
  expect((await a.getByTestId("akun-peran").innerText()).trim() === "Admin", "Peran admin tidak tampil");
  await a.getByText("LOCAL_ADMIN_PASSWORD_HASH", { exact: false }).first().waitFor();
  // Tambah Manager dengan kata sandi sementara
  await a.goto(BASE + "/admin/pengguna");
  await a.getByRole("heading", { level: 1, name: "Pengguna" }).waitFor();
  const form = a.getByRole("form", { name: "Tambah pengguna" });
  await form.getByLabel("Email", { exact: true }).fill(MGR_EMAIL);
  await form.getByRole("radio", { name: "Manager" }).check();
  await form.getByLabel("Kata sandi sementara", { exact: true }).fill("pendek");
  await form.getByLabel("Kata sandi sementara", { exact: true }).evaluate((el) => el.removeAttribute("minlength"));
  await form.getByRole("button", { name: "Buat akun" }).click();
  await form.getByText("minimal 10 karakter").first().waitFor();
  await form.getByLabel("Kata sandi sementara", { exact: true }).fill(MGR_TEMP);
  await form.getByRole("button", { name: "Buat akun" }).click();
  await form.getByText(`Akun ${MGR_EMAIL} dibuat sebagai Manager`).waitFor();
  const row = a.getByTestId("baris-pengguna").filter({ hasText: MGR_EMAIL });
  await row.getByText("Belum mengganti kata sandi").waitFor();
  // Email ganda ditolak
  await form.getByLabel("Email", { exact: true }).fill(MGR_EMAIL);
  await form.getByLabel("Kata sandi sementara", { exact: true }).fill(MGR_TEMP);
  await form.getByRole("button", { name: "Buat akun" }).click();
  await form.getByText("sudah terdaftar").first().waitFor();
  // Baris akun sendiri tidak bisa diubah
  await a.getByTestId("baris-pengguna").filter({ hasText: EMAIL }).getByText("tidak bisa diubah").waitFor();

  // Manager login pertama: wajib membuat kata sandi baru
  const mctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const m = await loginAs(mctx, MGR_EMAIL, MGR_TEMP);
  await m.getByRole("heading", { level: 1, name: "Buat kata sandi baru" }).waitFor();
  expect(!(await m.getByRole("navigation", { name: "Menu admin" }).count()), "Menu admin tampil sebelum kata sandi dibuat");
  await m.goto(BASE + "/admin/paket");
  await m.getByRole("heading", { level: 1, name: "Buat kata sandi baru" }).waitFor();
  expect(!(await m.getByLabel("Kata sandi saat ini", { exact: true }).count()), "Akun baru tidak perlu kata sandi saat ini");
  await m.getByLabel("Kata sandi baru", { exact: true }).fill(MGR_PASS1);
  await m.getByLabel("Ulangi kata sandi baru", { exact: true }).fill(MGR_PASS1 + "x");
  await m.getByRole("button", { name: "Simpan kata sandi" }).click();
  await m.getByText("Konfirmasi kata sandi tidak sama").first().waitFor();
  await m.getByLabel("Ulangi kata sandi baru", { exact: true }).fill(MGR_PASS1);
  await m.getByRole("button", { name: "Simpan kata sandi" }).click();
  await m.waitForURL(/\/admin\?sandi=dibuat$/);
  await m.getByText("Kata sandi tersimpan").waitFor();

  // Manager: menu terbatas, halaman khusus Admin ditolak, konten tetap bisa
  const nav = m.getByRole("navigation", { name: "Menu admin" }).first();
  expect(await nav.getByRole("link", { name: "Paket & itinerary" }).count(), "Menu paket hilang untuk Manager");
  expect(!(await nav.getByRole("link", { name: "Pengaturan & kontak" }).count()), "Menu Pengaturan tampil untuk Manager");
  expect(!(await nav.getByRole("link", { name: "Pengguna" }).count()), "Menu Pengguna tampil untuk Manager");
  expect((await m.getByRole("button", { name: "Akun" }).innerText()).includes("Manager"), "Label peran Manager tidak tampil");
  for (const path of ["/admin/pengaturan", "/admin/pengguna"]) {
    await m.goto(BASE + path);
    await m.waitForURL(/\/admin\?akses=terbatas$/);
    await m.getByText("hanya untuk peran Admin").waitFor();
  }
  await m.goto(BASE + "/admin/minat");
  await m.getByRole("heading", { level: 1, name: "Permintaan konsultasi" }).waitFor();
  await m.goto(BASE + "/admin/paket");
  await m.getByRole("heading", { level: 1 }).waitFor();
  expect(!(await m.getByRole("heading", { name: "Buat kata sandi baru" }).count()), "Masih diminta membuat kata sandi");

  // Manager mengganti kata sandinya sendiri
  await m.goto(BASE + "/admin/akun");
  expect((await m.getByTestId("akun-peran").innerText()).trim() === "Manager", "Peran Manager tidak tampil di Akun saya");
  await m.getByLabel("Kata sandi saat ini", { exact: true }).fill("bukan-kata-sandinya");
  await m.getByLabel("Kata sandi baru", { exact: true }).fill(MGR_PASS2);
  await m.getByLabel("Ulangi kata sandi baru", { exact: true }).fill(MGR_PASS2);
  await m.getByRole("button", { name: "Ganti kata sandi" }).click();
  await m.getByText("Kata sandi saat ini salah").first().waitFor();
  await m.getByLabel("Kata sandi saat ini", { exact: true }).fill(MGR_PASS1);
  await m.getByLabel("Kata sandi baru", { exact: true }).fill(MGR_PASS2);
  await m.getByLabel("Ulangi kata sandi baru", { exact: true }).fill(MGR_PASS2);
  await m.getByRole("button", { name: "Ganti kata sandi" }).click();
  await m.getByText("Kata sandi berhasil diganti").waitFor();
  await m.goto(BASE + "/admin/minat"); // sesi yang sedang dipakai tetap berlaku
  await m.getByRole("heading", { level: 1, name: "Permintaan konsultasi" }).waitFor();
  await mctx.close();
  const old = await loginAs(await browser.newContext(), MGR_EMAIL, MGR_PASS1);
  await old.getByText("Email atau kata sandi salah").waitFor();
  const mctx2 = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const m2 = await loginAs(mctx2, MGR_EMAIL, MGR_PASS2);
  await m2.waitForURL(/\/admin$/);

  // Admin: ubah peran lalu cabut akses; sesi Manager langsung berakhir
  await a.reload();
  const row2 = a.getByTestId("baris-pengguna").filter({ hasText: MGR_EMAIL });
  await row2.getByLabel(`Peran ${MGR_EMAIL}`).selectOption("admin");
  await row2.getByRole("button", { name: "Simpan peran" }).click();
  await row2.getByText("Peran diperbarui").waitFor();
  await m2.goto(BASE + "/admin/pengguna");
  await m2.getByRole("heading", { level: 1, name: "Pengguna" }).waitFor(); // kini Admin
  await row2.getByRole("button", { name: "Cabut akses" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Ya, cabut akses" }).click();
  await a.getByText("Akses dicabut").first().waitFor();
  expect(!(await a.getByTestId("baris-pengguna").filter({ hasText: MGR_EMAIL }).count()), "Baris pengguna masih ada");
  await m2.goto(BASE + "/admin/minat");
  await m2.waitForURL(/\/admin\/login$/);
  const gone = await loginAs(await browser.newContext(), MGR_EMAIL, MGR_PASS2);
  await gone.getByText("Email atau kata sandi salah").waitFor();
  await mctx2.close();
  await a.close();
});

await scenario("A9", "Logout menutup akses admin", async () => {
  const p = await admin.newPage();
  await p.goto(BASE + "/admin");
  await p.getByRole("button", { name: "Akun" }).click();
  await p.getByTestId("account-menu").getByRole("button", { name: "Keluar" }).click();
  await p.waitForURL(/\/admin\/login$/);
  await p.goto(BASE + "/admin/minat");
  await p.waitForURL(/\/admin\/login$/);
  await p.close();
});

await browser.close();

// 404 artikel contoh memang diuji (C1), jadi bukan error.
// 404 yang memang diuji: artikel contoh (C1) dan draf poster yang belum terbit (D1).
const expected404 = ["/artikel/contoh-checklist-persiapan-perjalanan-luar-negeri", ...POSTER_SLUGS.map((x) => "/paket/" + x)];
const relevantErrors = consoleErrors.filter((e) => !e.includes("favicon") && !(e.includes("404") && expected404.some((x) => e.includes(x + ":"))));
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

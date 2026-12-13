# Persiapan Google Ads — Kamtu Halal Tour

> **Belum ada kampanye yang dibuat dan tidak ada anggaran yang dipakai.** Dokumen ini adalah rancangan untuk Anda tinjau. Buat kampanye sendiri di akun Google Ads Anda (atau beri persetujuan tertulis dulu bila ingin dibantu), dan mulai **dalam status Paused** sampai semuanya dicek.

## 0. Syarat sebelum iklan berjalan

- [ ] Konversi terpasang & teruji: `generate_lead` (Primary) dan `whatsapp_click` — lihat `docs/SEO-GOOGLE-SETUP.md` bagian 5–6.
- [ ] Auto-tagging Google Ads aktif (agar `gclid` tersimpan di lead).
- [ ] Nomor WhatsApp terisi di Admin → Pengaturan (jika kosong, tombol WA jatuh ke formulir).
- [ ] Paket yang diiklankan **sudah terbit** dan **tidak ada** penanda `[PERLU DIKONFIRMASI]` pada harga, tanggal, dan fasilitas yang disebut di iklan (cek Admin → Kesiapan konten).
- [ ] Kebijakan privasi menyebut Google Analytics/Ads.
- [ ] Bila harga ditulis di iklan: harga di iklan = harga di halaman tujuan. Jika ragu, jangan tulis harga.

Kebijakan Google Ads untuk perjalanan berlaku (informasi menyesatkan, harga, dll.). Sejauh yang saya ketahui tidak ada sertifikasi khusus untuk agen perjalanan biasa, tetapi produk **Umrah/ibadah** dapat terkena aturan tambahan atau verifikasi — cek Pusat Kebijakan Google Ads sebelum mengiklankan paket Umrah.

## 1. Struktur kampanye (Search terlebih dahulu)

| Kampanye | Grup iklan | Landing page | Status |
|---|---|---|---|
| **01 Brand** | Kamtu (brand) | `/` (beranda) | Siap setelah konversi terpasang |
| **02 Open Trip Umum** | Open trip halal · Open trip luar negeri · Paket wisata halal | `/paket` (atau `/destinasi` bila sudah diindeks) | Siap |
| **03 Brunei** | Open trip Brunei · Paket wisata Brunei | `/paket/brunei-darussalam-edisi-lebaran-open-house-maret-2027` atau `/destinasi/brunei-darussalam` | Siap bila data paket terkonfirmasi |
| **04 Inggris/Eropa** | Open trip Inggris · Tour Eropa Muslim | `/paket/united-kingdom-brunei-edisi-lebaran-maret-2027` | Siap bila data paket terkonfirmasi |
| **05 Jepang** | Open trip Jepang · Tour Jepang halal | `/paket/japan-brunei-tokyo-april-2027` | Siap bila data paket terkonfirmasi |
| ~~06 Turki~~ | — | — | **Jangan dibuat**: belum ada paket Turki yang terbit |

Alasan memisahkan per destinasi: kata kunci, iklan, dan landing page saling cocok (Quality Score lebih baik), dan anggaran bisa diatur per destinasi.

**Pengaturan awal yang disarankan**
- Tipe: **Search**, matikan *Display Network* dan (awal) *Search Partners*.
- Lokasi: **Indonesia** (atau kota target Anda) dengan opsi **Presence: People in or regularly in your included locations** — bukan "Presence or interest".
- Bahasa: Indonesia (+ Inggris bila ingin menjangkau pengguna perangkat berbahasa Inggris).
- Bidding awal: **Maximize clicks dengan batas CPC** atau **Manual CPC** selama ±2–4 minggu pertama untuk mengumpulkan data → setelah ±15–30 konversi/bulan, beralih ke **Maximize conversions** / **Target CPA**.
- **Broad match baru dipakai** setelah bidding otomatis berbasis konversi berjalan dan data konversi cukup.
- Anggaran: tentukan sendiri. Dokumen ini tidak menetapkan angka.
- Jadwal iklan: semua jam pada awalnya → setelah 2–4 minggu lihat laporan jam/hari dan kurangi jam yang tidak menghasilkan lead, atau batasi pada jam tim bisa membalas WhatsApp.

## 2. Kata kunci

> **Volume pencarian & CPC tidak dicantumkan** karena saya tidak punya akses ke data Keyword Planner Anda. Cek setiap kata kunci di **Google Ads → Tools → Keyword Planner → Get search volume and forecasts** (lokasi Indonesia) sebelum dipakai, dan hapus yang volumenya nol.

Notasi: `[exact]`, `"phrase"`.

**01 Brand**
```
[kamtu halal tour]   [kamtu tour]   [kamtu tour travel]   [kamtu travel]
[kamtu halal tour indonesia]   [kamtu open trip]
"kamtu halal tour"   "kamtu tour"
```

**02 Open Trip Umum**
```
"open trip halal"   "open trip luar negeri"   "paket wisata halal"
"travel halal indonesia"   "open trip muslim"   "wisata halal luar negeri"
"tour muslim luar negeri"   [open trip luar negeri 2027]   [paket tour halal]
```

**03 Brunei**
```
"open trip brunei"   "paket wisata brunei"   "tour brunei"   "tour brunei darussalam"
"paket tour brunei"   "wisata halal brunei"   [open trip brunei 2027]   [paket brunei lebaran]
```

**04 Inggris/Eropa**
```
"open trip inggris"   "paket wisata inggris"   "tour inggris"   "open trip eropa"
"tour eropa muslim"   "paket tour eropa halal"   "wisata halal eropa"   [tour london muslim]
```

**05 Jepang**
```
"open trip jepang"   "paket wisata jepang"   "tour jepang halal"   "wisata muslim jepang"
"paket tour jepang muslim"   [open trip tokyo]
```

Catatan: kata kunci brand juga bisa ditambahkan sebagai **negatif** di kampanye non-brand agar pencarian brand tidak "dicuri" kampanye yang lebih mahal.

## 3. Kata kunci negatif (daftar awal)

Tambahkan sebagai **Negative keyword list** "Negatif umum" dan terapkan ke semua kampanye. Mulai dengan **phrase match negatif**; tinjau **Search terms** tiap minggu.

```
lowongan        loker          kerja           karyawan        gaji
magang          gratis         pdf             makalah         tugas
skripsi         jurnal         pengertian      contoh          artikel
wikipedia       sejarah        peta            cuaca           kurs
visa kerja      tki            tkw             beasiswa        kuliah
sekolah         download       film            drama           lagu
```

**Jangan** langsung menambahkan kata yang bisa dipakai calon pelanggan, misalnya: `murah`, `harga`, `biaya`, `promo`, `backpacker`, `sendiri` — evaluasi dulu dari Search terms. Contoh lain yang perlu dicek per kasus: `umroh` (bila tidak sedang mengiklankan Umrah), `haji`, nama biro lain.

## 4. Teks iklan (Responsive Search Ads)

Panjang sudah dicek: headline ≤ 30 karakter, deskripsi ≤ 90 karakter. Semua sesuai data paket di situs pada saat penulisan — **cek ulang sebelum dipakai**. Headline bertanda ⚠️ hanya boleh dipakai jika data di halaman sudah dikonfirmasi.

**01 Brand** — headline
`Kamtu Halal Tour` (pin posisi 1) · `Kamtu Halal Tour Resmi` · `Open Trip Halal Luar Negeri` · `Brunei, Asia, Eropa & Turki` · `Konsultasi via WhatsApp` · `Lihat Jadwal & Harga Paket` · `Didampingi Tour Leader` · `Liburan Nyaman, Salat Terjaga` · `Jelajahi Dunia Bersama Kamtu` · `Wisata Luar Negeri Terencana`

Deskripsi
- Situs resmi Kamtu Halal Tour. Lihat jadwal, harga, dan fasilitas open trip luar negeri.
- Open trip ke Brunei, Asia, dan Eropa bersama tour leader. Konsultasi gratis via WhatsApp.
- Perjalanan disusun dengan memperhatikan waktu ibadah. Tanyakan detail paket ke tim kami.

**02 Open Trip Umum** — headline
`Open Trip Halal 2027` · `Open Trip Luar Negeri` · `Paket Wisata Halal` · `Travel Halal Indonesia` · `Open Trip Brunei & Eropa` · `Jadwal Keberangkatan 2027` · `Didampingi Tour Leader` · `Konsultasi via WhatsApp` · `Kamtu Halal Tour` · `Fasilitas Jelas Sejak Awal` · `Bandingkan Paket & Jadwal` · `Wisata Muslim-Friendly`

Deskripsi
- Temukan open trip internasional bersama Kamtu Halal Tour. Lihat jadwal, harga & fasilitas.
- Paket open trip ke Brunei, Inggris, dan Jepang. Didampingi tour leader. Konsultasi via WA.
- Bandingkan tanggal, harga, maskapai, dan fasilitas tiap paket. Isi formulir, kami hubungi.

**03 Brunei** — headline
`Open Trip Brunei 2027` · `Paket Wisata Brunei` · `Tour Brunei Darussalam` · `Brunei Edisi Lebaran 2027` · `Berangkat 19–21 Maret 2027` · `Royal Brunei Airlines` · `Termasuk Tiket & Hotel` · `Didampingi Tour Leader` · `Kamtu Halal Tour` · `Tanya Kursi via WhatsApp` · ⚠️ `Mulai Rp6,15 Juta` (harga promo — catatan harganya masih bertanda konfirmasi di data awal)

Deskripsi
- Open trip Brunei Darussalam Edisi Lebaran 19–21 Maret 2027 bersama Royal Brunei Airlines.
- Termasuk hotel, tiket pesawat, tiket museum, private bus, dan tour leader. Cek di website.
- Tanyakan ketersediaan kursi dan itinerary lengkap via WhatsApp. Konsultasi gratis.

**04 Inggris/Eropa** — headline
`Open Trip Inggris 2027` · `Paket Wisata Inggris` · `Tour Eropa Muslim` · `Inggris + Brunei 11 Hari` · `Edisi Lebaran Maret 2027` · `London, Skotlandia & York` · `Royal Brunei Airlines` · `Didampingi Tour Leader` · `Kamtu Halal Tour` · `Konsultasi via WhatsApp`

Deskripsi
- Open trip Inggris + Brunei 20–30 Maret 2027: London, Inggris Utara, Skotlandia, York.
- Termasuk hotel, tiket pesawat, sarapan, private bus, dan tour leader. Lihat detail paket.
- Konsultasikan rencana perjalanan ke Inggris bersama tim Kamtu Halal Tour via WhatsApp.

**05 Jepang** — headline
`Open Trip Jepang 2027` · `Paket Wisata Jepang` · `Tour Jepang Halal` · `Tokyo + Brunei April 2027` · `Royal Brunei Airlines` · `Didampingi Tour Leader` · `Kamtu Halal Tour` · `Konsultasi via WhatsApp`

Deskripsi
- Open trip Jepang (Tokyo) + Brunei 22–27 April 2027 bersama Royal Brunei Airlines.
- Termasuk hotel, tiket pesawat, bagasi 20 kg, dan tour leader. Lihat jadwal & harga.
- Tanyakan itinerary Tokyo dan info makanan halal langsung ke tim kami via WhatsApp.

> "Tour Jepang Halal" / "Wisata halal" menggambarkan layanan Kamtu untuk wisatawan Muslim. Jangan menulis klaim seperti "semua makanan bersertifikat halal", "terbaik", "termurah", atau "pasti berangkat" kecuali benar dan bisa dibuktikan di halaman tujuan.

## 5. Aset iklan

| Aset | Isi |
|---|---|
| **Sitelink** | Jadwal Keberangkatan → `/jadwal` · Semua Paket → `/paket` · Open Trip Brunei → `/destinasi/brunei-darussalam` · Tentang Kami → `/tentang` · Konsultasi Gratis → `/kontak` · FAQ → `/faq` (deskripsi sitelink 2 baris, ≤ 35 karakter/baris) |
| **Callout** (≤ 25 karakter) | `Didampingi Tour Leader` · `Konsultasi via WhatsApp` · `Jadwal 2027 Dibuka` · `Fasilitas Jelas` · `Open Trip Internasional` |
| **Structured snippet** | Header *Destinations*: Brunei Darussalam, Inggris, Skotlandia, Jepang |
| **Image** | Foto destinasi milik Kamtu/berlisensi (bukan ilustrasi SVG), rasio 1,91:1 dan 1:1, tanpa teks berlebih. Ilustrasi bawaan situs **tidak** cocok untuk aset gambar |
| **Call** | Hanya bila ada nomor bisnis yang aktif menerima telepon |
| **Location** | Hanya bila Google Business Profile dengan alamat kantor valid sudah ada |
| **Lead form** | Opsional; lebih baik formulir situs (data masuk Supabase + atribusi lengkap) |

## 6. URL & pelacakan

Dengan auto-tagging, `gclid` otomatis ditambahkan. Tambahkan juga UTM lewat **Final URL suffix** di level kampanye agar sumber lead terbaca di Admin & CSV:

```
utm_source=google&utm_medium=cpc&utm_campaign={_campaign}&utm_content={_adgroup}&utm_term={keyword}
```
Isi custom parameter `{_campaign}` dan `{_adgroup}` per kampanye/grup, misalnya:

| Kampanye | `_campaign` | contoh `_adgroup` |
|---|---|---|
| 01 Brand | `brand` | `kamtu` |
| 02 Open Trip Umum | `open_trip_umum` | `open_trip_halal` |
| 03 Brunei | `brunei_open_trip` | `search_ad` |
| 04 Inggris/Eropa | `eropa_open_trip` | `inggris` |
| 05 Jepang | `jepang_open_trip` | `tokyo` |

Contoh URL hasil akhir:
`https://<domain>/paket/brunei-darussalam-edisi-lebaran-open-house-maret-2027?utm_source=google&utm_medium=cpc&utm_campaign=brunei_open_trip&utm_content=search_ad&utm_term=open%20trip%20brunei&gclid=…`

URL ber-UTM memiliki canonical ke URL bersih, jadi tidak menimbulkan duplikasi di Google.

## 7. Evaluasi (setelah 2–4 minggu)

| Metrik | Di mana | Tindakan |
|---|---|---|
| Search terms | Google Ads → Insights & reports → Search terms | Tambah negatif / kata kunci baru |
| CPC, CTR | Kampanye / grup | CTR rendah → perbaiki headline; CPC tinggi → cek Quality Score & relevansi landing page |
| Conversion rate, biaya per konversi | Google Ads (kolom Conversions) | Hentikan kata kunci mahal tanpa konversi |
| Lead nyata per kampanye | Admin → SEO & Marketing (utm_campaign), status "Deal" | Bandingkan dengan biaya → biaya per pelanggan |
| Perangkat, lokasi, jam | Google Ads → segmen | Atur bid adjustment / jadwal |

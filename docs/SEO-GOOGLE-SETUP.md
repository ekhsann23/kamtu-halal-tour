# Panduan Setup SEO, Search Console, GA4 & Konversi — Kamtu Halal Tour

Panduan ini untuk pemilik situs. Semua langkah dilakukan di akun Anda sendiri — developer tidak memegang akun Google, Netlify, atau Supabase Anda.

**Status saat dokumen ini ditulis:** kode siap, tetapi **belum ada** yang terhubung: Search Console belum diverifikasi, GA4 belum dibuat/diisi, Google Ads belum ditautkan. Jangan menganggap integrasi berjalan sebelum langkah verifikasi di bawah berhasil.

Urutan yang disarankan:

1. Jalankan migrasi database (5 menit).
2. Buat pull request → tinjau Deploy Preview → merge.
3. Perbarui teks SEO di Admin (judul beranda, deskripsi, paket).
4. Search Console: verifikasi + kirim sitemap.
5. GA4: buat properti → isi Measurement ID di Netlify → deploy → tandai key event.
6. Google Ads: tautkan GA4 → impor konversi → (baru setelah itu) buat kampanye.

---

## 1. Migrasi database (Supabase) — sebelum membuka admin di preview

1. **Backup dulu**: Supabase → **Database → Backups**. Bila paket gratis tidak menyediakan backup terjadwal, ekspor tabel penting (`packages`, `articles`, `leads`, `site_settings`) lewat **Table Editor → Export to CSV**.
2. Supabase → **SQL Editor → New query** → tempel isi `supabase/migrations/20261217000000_seo_marketing.sql` → **Run**.

Migrasi ini **hanya menambah** kolom (tidak menghapus/mengubah data):

| Tabel | Kolom baru | Untuk |
|---|---|---|
| `packages` | `seo_image`, `canonical_url` | gambar Google/berbagi tautan, canonical khusus |
| `articles` | `category`, `author_name` | kategori panduan, penanggung jawab konten |
| `leads` | `utm_content`, `utm_term`, `gclid`, `landing_page`, `referrer` | atribusi iklan & organik |

Fungsi `submit_lead` diperbarui agar menyimpan kolom baru. Batas kirim, kunci formulir, dan RLS **tidak berubah**.

Cek: login admin → buka `/api/status` → `migrasi_seo_marketing: ok`, atau **Admin → SEO & Marketing** → "Migrasi database: sudah dijalankan".

> Jika kode baru ter-deploy sebelum migrasi: situs tetap jalan, formulir tetap tersimpan (kolom baru diabaikan), admin tetap bisa menyimpan paket (field SEO baru dilewati dengan peringatan di log).

---

## 2. Environment variables baru (Netlify)

Netlify → **Site configuration → Environment variables**. Semua opsional — tanpa nilai, fitur terkait tidak aktif dan tidak ada skrip Google yang dimuat.

| Nama | Contoh format | Dari mana | Catatan |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://kamtu-halal-tour.netlify.app` | domain Anda | **Wajib benar**. Dipakai sitemap, robots, canonical, schema. Ganti bila pindah ke domain sendiri |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | `abc123…` (isi `content` saja) | Search Console → metode *HTML tag* | Tidak perlu bila memverifikasi lewat DNS |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `G-XXXXXXXXXX` | GA4 → Admin → Data streams → Web | Jangan pakai ID contoh |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | `AW-XXXXXXXXX` | Google Ads → Goals → Conversions → Tag setup | Opsional |
| `NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL` | `AbCdEf…` | label konversi Ads "Lead formulir" | **Hanya** bila TIDAK mengimpor konversi dari GA4 |
| `NEXT_PUBLIC_GOOGLE_ADS_WA_LABEL` | `AbCdEf…` | label konversi Ads "Klik WhatsApp" | idem |

Variabel `NEXT_PUBLIC_*` dibaca saat **build** → setelah mengubah nilainya, klik **Deploys → Trigger deploy → Deploy site**. ID ini bukan rahasia (memang tampil di HTML), jadi aman di variabel publik.

Saran scope: isi GA/Ads hanya untuk **Production** agar kunjungan Deploy Preview tidak mengotori laporan.

---

## 3. Perbarui teks SEO di Admin (setelah merge)

Pengaturan beranda tersimpan di database, jadi nilai baru di kode **tidak otomatis** menimpa nilai lama.

1. **Admin → Pengaturan & kontak → Brand → Judul situs**: ubah dari `Kamtu Tour Travel | Open Trip Brunei, Asia, Eropa, Turki` menjadi, misalnya:
   `Kamtu Halal Tour | Open Trip Halal Brunei, Asia, Eropa & Turki`
2. **SEO beranda → Meta description beranda**, misalnya (sesuaikan dengan fakta):
   `Kamtu Halal Tour menyediakan open trip internasional ke Brunei, Asia, Eropa, dan Turki dengan perhatian pada kebutuhan wisatawan Muslim. Konsultasi via WhatsApp.`
   Pratinjau hasil pencarian tampil langsung di bawahnya.
3. **Profil perusahaan** (Pengaturan → bagian perusahaan): hapus penanda `[PERLU DIKONFIRMASI]` setelah teksnya benar. Paragraf pertamanya tampil di beranda sebagai "Tentang Kamtu Halal Tour".
4. **Kontak**: isi nomor WhatsApp, email, Instagram/Facebook resmi. Data ini masuk structured data `TravelAgency` (alamat hanya ditulis bila diisi).
5. **Setiap paket → bagian "SEO & berbagi tautan"**: isi judul SEO, meta description (70–160 karakter), gambar SEO 1200×630 (opsional). Admin → **SEO & Marketing** menampilkan paket yang belum lengkap.
6. **Halaman destinasi** (Pengaturan → SEO beranda & halaman destinasi): tambahkan entri per negara (nama sama persis dengan kolom Destinasi paket) dan tulis teks pengantar **orisinal** ≥ 300 karakter — mis. kapan waktu terbaik berkunjung, gambaran kota yang dikunjungi paket, catatan ibadah & makanan halal yang **Anda ketahui benar**. Tanpa teks itu halaman tetap tampil tetapi `noindex`.

---

## 4. Google Search Console

### 4.1 Buat properti & verifikasi

**Pilihan A — Domain sendiri (disarankan bila nanti punya domain, mis. kamtuhalaltour.com):**
1. https://search.google.com/search-console → **Add property → Domain** → ketik `kamtuhalaltour.com`.
2. Salin record **TXT** `google-site-verification=…` → tambahkan di DNS (Netlify DNS: **Domains → DNS settings → Add new record → TXT**; atau di registrar).
3. Klik **Verify** (DNS bisa butuh beberapa menit–jam).

**Pilihan B — Subdomain netlify.app (kondisi sekarang):** properti Domain tidak bisa untuk `netlify.app`, jadi pakai **URL prefix**:
1. **Add property → URL prefix** → `https://kamtu-halal-tour.netlify.app/`.
2. Pilih metode **HTML tag** → salin nilai `content="…"` saja.
3. Netlify → env `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` = nilai tadi → **Trigger deploy**.
4. Cek sumber halaman beranda berisi `<meta name="google-site-verification" …>` → kembali ke Search Console → **Verify**.

Jangan hapus tag/record setelah terverifikasi — verifikasi akan hilang.

### 4.2 Kirim sitemap
Search Console → **Sitemaps** → isi `sitemap.xml` → **Submit**. Status harus "Success". Sitemap diperbarui otomatis setiap paket/artikel diterbitkan atau dijadikan draf.

### 4.3 Periksa & minta indexing
1. **URL Inspection** → tempel URL beranda → **Test live URL** → **View tested page → Screenshot/HTML** untuk memastikan Google melihat konten.
2. Bila "URL is not on Google" → **Request indexing**.
3. Ulangi untuk setiap halaman paket (`/paket/<slug>`) dan halaman destinasi yang sudah berisi teks pengantar.
4. Request indexing ada kuota harian; untuk paket baru biasanya cukup sitemap. Indexing **tidak dijamin** dan bisa makan hari–minggu.

### 4.4 Yang dipantau (mingguan)
| Laporan | Lokasi | Yang dilihat |
|---|---|---|
| Klik, impresi, CTR, posisi rata-rata | **Performance → Search results** | Tab *Queries* (kata kunci), *Pages* (halaman) |
| Pencarian brand | Performance → filter Query berisi `kamtu` | Posisi & CTR untuk "kamtu halal tour" |
| Indexing | **Indexing → Pages** | "Not indexed" — alasan, mis. *Crawled – currently not indexed*, *Duplicate* |
| Core Web Vitals | **Experience → Core Web Vitals** | Butuh cukup trafik sebelum data muncul |
| Rich results | **Enhancements → Breadcrumbs** | Error schema |

Halaman `/paket?q=…`, `/jadwal?…`, dan destinasi tanpa teks sengaja **noindex** → wajar muncul sebagai "Excluded by 'noindex' tag".

---

## 5. Google Analytics 4

### 5.1 Buat properti
1. https://analytics.google.com → **Admin → Create → Property** → nama "Kamtu Halal Tour", zona waktu **Indonesia (Jakarta)**, mata uang **IDR**.
2. **Data streams → Add stream → Web** → URL situs → **Enhanced measurement: ON** (pastikan "Page changes based on browser history events" aktif — dipakai untuk page view).
3. Salin **Measurement ID** (`G-…`) → Netlify env `NEXT_PUBLIC_GA_MEASUREMENT_ID` → Trigger deploy.

### 5.2 Persetujuan & privasi (Consent Mode v2)
- Banner "Terima/Tolak" muncul di situs publik (tidak di admin). Bawaan: **semua penyimpanan ditolak** sampai pengunjung menekan Terima.
- Sebelum ada persetujuan, Google hanya menerima ping tanpa cookie (perilaku Consent Mode). Setelah Terima: `analytics_storage` dan `ad_storage` diizinkan; `ad_personalization` tetap **ditolak** (tidak dipakai untuk remarketing). Bila nanti ingin remarketing, ubah di `src/components/site/Analytics.tsx` dan perbarui kebijakan privasi.
- Event **tidak pernah** berisi nama, nomor WhatsApp, atau isi pesan.
- Perbarui **Kebijakan privasi** (Admin → Pengaturan) agar menyebut penggunaan Google Analytics/Google Ads dan cookie.

### 5.3 Event yang dikirim situs
| Event | Kapan | Parameter |
|---|---|---|
| `page_view` | otomatis (GA4) | — |
| `view_package` | membuka halaman paket | `package_slug`, `package_title`, `destination`, `region` |
| `search_package` | `/paket?q=…` | `search_term`, `results` |
| `filter_package` | filter destinasi/bulan/durasi/jenis | nilai filter, `results` |
| `whatsapp_click` | klik tautan `wa.me` mana pun | `page_path`, `package_slug`, `link_location` |
| `phone_click` | klik `tel:` (bila ada) | `page_path` |
| `consult_click` | klik "Daftar minat"/"Hubungi kami" | `page_path` |
| `form_start` | fokus pertama di formulir | `form_kind` |
| `generate_lead` | **hanya setelah** data formulir berhasil tersimpan di Supabase | `form_kind`, `package_title`, `page_path` |

Klik WhatsApp ≠ lead: `whatsapp_click` hanya berarti tombol diklik (orang bisa batal mengirim pesan). `generate_lead` berarti data benar-benar tersimpan.

### 5.4 Tandai key event & dimensi
1. GA4 → **Admin → Events** → tunggu event muncul (hingga 24 jam), lalu tandai **Key event**: `generate_lead` (utama) dan `whatsapp_click` (utama/sekunder sesuai keputusan Anda).
2. **Admin → Custom definitions → Create custom dimension** (scope Event): `package_slug`, `search_term`, `link_location`, `form_kind` — agar bisa dipakai di laporan.

### 5.5 Uji
GA4 → **Reports → Realtime** (atau **Admin → DebugView** dengan ekstensi Tag Assistant) → buka situs, klik Terima, klik WhatsApp, kirim formulir uji bernama "UJI" → event muncul → hapus lead uji di Admin → Data minat.

**Google Tag Manager tidak dipakai**: event dikirim langsung dari kode (lebih ringan, tidak perlu container terpisah, dan sesuai CSP yang ketat). GTM bisa ditambahkan nanti bila tim marketing butuh mengelola tag sendiri.

---

## 6. Konversi Google Ads

### 6.1 Rekomendasi: impor dari GA4 (satu sumber kebenaran)
1. Google Ads → **Tools → Data manager → Google Analytics (GA4) → Link**. Aktifkan juga **auto-tagging** (Admin → Account settings → Auto-tagging) agar `gclid` terisi.
2. Google Ads → **Goals → Conversions → New conversion action → Import → Google Analytics 4 properties → Web** → pilih `generate_lead` dan `whatsapp_click`.
3. Atur:

| Konversi | Primary/Secondary | Count | Catatan |
|---|---|---|---|
| `generate_lead` (formulir tersimpan) | **Primary** | **One** | Dasar optimasi bidding |
| `whatsapp_click` | Primary *atau* Secondary | **One** | Mulai sebagai Secondary bila klik WA banyak tetapi sedikit yang benar-benar chat; jadikan Primary bila terbukti berkualitas |
| `view_package`, `consult_click` | **Secondary** | One | Hanya observasi, tidak dipakai bidding |

"Count: One" mencegah satu orang dihitung berkali-kali dalam satu klik iklan.

### 6.2 Alternatif: tag Ads langsung
Isi `NEXT_PUBLIC_GOOGLE_ADS_ID` + label. **Jangan** dipakai bersamaan dengan impor GA4 untuk event yang sama — konversi akan terhitung dua kali.

### 6.3 Atribusi di database
Setiap formulir menyimpan `utm_source/medium/campaign/content/term`, `gclid`, halaman pertama, dan domain asal. Admin → **SEO & Marketing** mengelompokkan lead per kanal (Google Ads, Google organik, sosial, dll.); ekspor CSV memuat semua kolom + kanal. Dengan `gclid`, status "Deal" bisa diunggah ke Google Ads sebagai *offline conversion* di kemudian hari.

---

## 7. Netlify — catatan deployment

| Hal | Nilai di proyek ini |
|---|---|
| Build command | `npm run build` (`netlify.toml`) |
| Publish directory | `.next` (adapter Next.js resmi Netlify, otomatis) |
| Node | 22 |
| Routing | Ditangani Next.js (SSR) — **tidak** perlu SPA fallback `/* /index.html 200`. Menambahkannya justru bisa merusak 404 asli |
| Redirect | Tidak ada redirect khusus. Bila nanti pakai domain sendiri: atur domain utama di Netlify → **Domains → Set as primary**; Netlify otomatis mengalihkan `*.netlify.app` ke domain utama (301). Lalu ganti `NEXT_PUBLIC_SITE_URL` + tambah properti Search Console baru |
| Header | Header keamanan & CSP dari `next.config.ts`. Domain Google otomatis ditambahkan ke CSP hanya bila ID GA/Ads diisi |
| HTTPS | Otomatis dari Netlify (HSTS aktif) |
| Deploy Preview | Netlify menambahkan `X-Robots-Tag: noindex` pada preview — cek header di preview untuk memastikan |

Uji di **Deploy Preview** dulu (lihat `docs/DEPLOYMENT.md` → "Preview sebelum dipublikasikan"). Ingat: preview memakai database produksi yang sama.

---

## 8. Panduan monitoring rutin

**Mingguan (15 menit)**
- Search Console → Performance: kueri brand ("kamtu …") — posisi & CTR; 10 kueri non-brand teratas.
- Search Console → Pages: halaman baru sudah terindeks?
- Admin → SEO & Marketing: paket tanpa SEO lengkap, lead per kanal.
- Google Ads (bila aktif): **Search terms** → tambahkan kata kunci negatif yang tidak relevan; cek CPC & biaya per lead.

**Bulanan**
- GA4 → Reports → Engagement → Events: rasio `generate_lead` dan `whatsapp_click` per halaman paket.
- Bandingkan lead per `utm_campaign` (Admin → SEO & Marketing) dengan biaya kampanye di Google Ads → biaya per lead nyata.
- PageSpeed Insights beranda + paket terlaris (mobile).
- Arsipkan paket yang sudah lewat → otomatis keluar dari sitemap.

**Setiap menerbitkan paket baru**
1. Isi judul & deskripsi SEO, alt foto.
2. Bila destinasi baru: tulis teks pengantar destinasi.
3. Search Console → URL Inspection → Request indexing.
4. Bila akan diiklankan: pastikan semua `[PERLU DIKONFIRMASI]` sudah dihapus.

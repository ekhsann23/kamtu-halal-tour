# Laporan Audit SEO — Kamtu Halal Tour

Tanggal audit: 13 Desember 2026 · Cakupan: source code repo `kamtu-halal-tour` (branch `main`, commit `29945b3`) + hasil render build produksi di server lokal.

> **Batasan audit.** Situs live `https://kamtu-halal-tour.netlify.app` **tidak dapat dibuka dari lingkungan audit** (jaringan dibatasi), jadi HTML live, header Netlify, data Supabase produksi, dan skor PageSpeed **belum diperiksa langsung**. Pemeriksaan pada situs live tercantum di bagian **E. Verifikasi di situs live** dan harus Anda jalankan sendiri. Angka Core Web Vitals tidak dikarang: ukur dengan PageSpeed Insights / Search Console.

## A. Kondisi saat ini (sebelum perbaikan)

| # | Area | Kondisi | Nilai |
|---|---|---|---|
| 1 | Struktur HTML / rendering | **Next.js 16 App Router, render di server (SSR)** — bukan SPA. Judul paket, harga, jadwal, itinerary ada di HTML awal. **Prerender/SSR tambahan tidak diperlukan.** | Baik |
| 2 | Heading | Satu H1 per halaman, H2/H3 berurutan. **H1 beranda tidak memuat nama brand** ("Liburan nyaman ke luar negeri, salat tetap terjaga"). | Perlu perbaikan |
| 3 | Meta title | Ada di semua halaman. **Judul beranda "Kamtu Tour Travel \| …"** — tidak memuat "Kamtu Halal Tour" (nama brand utama). | Perlu perbaikan |
| 4 | Meta description | Ada, diambil dari subjudul hero (tidak bisa diatur terpisah). | Cukup |
| 5 | Canonical | Ada & benar di semua halaman publik. URL ber-UTM/filter mengarah ke canonical bersih. | Baik |
| 6 | sitemap.xml | Dinamis dari Supabase (paket & artikel terbit). Tanpa `lastmod` untuk halaman inti. | Cukup |
| 7 | robots.txt | Memblokir `/admin`. **Dibuat statis saat build** → bila `NEXT_PUBLIC_SITE_URL` tidak diisi saat build, baris `Sitemap:` menunjuk ke `http://localhost:3000/sitemap.xml` (terbukti di build lokal). | **Risiko tinggi** |
| 8 | Open Graph | Ada; gambar OG otomatis per paket. **og:image beranda hilang** (metadata halaman menimpa milik layout). | Perlu perbaikan |
| 9 | Structured data | **Tidak ada sama sekali** (Organization, WebSite, Breadcrumb, TouristTrip, Article). | **Prioritas tinggi** |
| 10 | Internal linking | Header/footer/kartu paket baik. Lencana destinasi di hero menaut ke hasil pencarian `/paket?q=…` (bukan halaman yang bisa diindeks). Tidak ada halaman per destinasi. | Perlu perbaikan |
| 11 | URL | Bersih & deskriptif (`/paket/brunei-darussalam-edisi-lebaran-open-house-maret-2027`). | Baik |
| 12 | Alt gambar | Foto sampul wajib alt saat terbit (validasi). Gambar latar hero memakai `alt=""` (dekoratif — benar). | Baik |
| 13 | Kecepatan | `next/image` (ukuran responsif, lazy-load bawaan, hero `priority`), font lokal `next/font`, tanpa skrip pihak ketiga selain Turnstile. Format hanya WebP. | Baik |
| 14 | Mobile | Desain responsif, tombol WA tetap di ponsel, ringkasan harga di atas lipatan. | Baik |
| 15 | Core Web Vitals | Belum diukur di lapangan (butuh data live). Risiko CLS rendah (gambar ber-`fill` dengan rasio tetap). | Belum diukur |
| 16 | JavaScript rendering | Konten penting tersedia tanpa JS. | Baik |
| 17 | Status 404 | URL tidak ada → **HTTP 404 asli** (bukan soft-404). `/admin` → 307 ke login + `X-Robots-Tag: noindex`. | Baik |
| 18 | Supabase | Kunci publik saja di frontend, RLS aktif di semua tabel, lead masuk lewat fungsi `submit_lead` (batas kirim, kunci formulir opsional). `service_role` tidak dipakai. | Baik |
| 19 | Formulir konsultasi | Validasi server (zod), honeypot, Turnstile opsional, persetujuan wajib, UTM (source/medium/campaign) tersimpan. **Tidak menyimpan gclid, utm_term/content, landing page.** | Cukup |
| 20 | Tombol WhatsApp | Banyak titik (header, hero, kartu, detail, mengambang), pesan berisi nama paket. **Klik tidak terukur.** | Perlu perbaikan |
| — | GA4 / Search Console / Ads | **Tidak ada** tag GA4, verifikasi Search Console, atau pelacakan konversi. | **Prioritas tinggi** |
| — | Halaman filter | `/paket?q=…`, `/jadwal?bulan=…` bisa diindeks (konten duplikat katalog). | Perlu perbaikan |

## B. Daftar masalah & prioritas

| Prioritas | Masalah | Solusi (sudah diterapkan di branch `preview/seo-marketing`) | File |
|---|---|---|---|
| **P0** | robots.txt bisa menunjuk sitemap ke localhost | robots.txt dibuat dinamis; `Disallow` juga `/akun/`, `/api/` | `src/app/robots.ts` |
| **P0** | Tidak ada pengukuran (GA4, konversi) | GA4 + Consent Mode v2 + event `whatsapp_click`, `view_package`, `search_package`, `filter_package`, `form_start`, `generate_lead`; konversi Ads opsional | `src/lib/analytics.ts`, `src/components/site/Analytics.tsx`, `LeadForm.tsx` |
| **P0** | Tidak ada verifikasi Search Console | Meta verifikasi dari env `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` (atau DNS) | `src/app/layout.tsx` |
| **P1** | Brand tidak ada di judul & H1 beranda | Judul default "Kamtu Halal Tour \| Open Trip Halal Brunei, Asia, Eropa & Turki"; nama brand masuk H1 (baris kecil di atas judul hero, desain dipertahankan) | `src/app/layout.tsx`, `src/app/(site)/page.tsx`, `src/data/seed.ts` |
| **P1** | Tidak ada structured data | `TravelAgency` (Organization) + `WebSite` di beranda; `TouristTrip` + `BreadcrumbList` di paket; `Article` + `BreadcrumbList` di artikel; `BreadcrumbList` + `ItemList` di destinasi. Hanya data nyata — tanpa rating/ulasan/alamat karangan | `src/lib/seo.ts`, `src/components/site/JsonLd.tsx` |
| **P1** | Atribusi lead tidak lengkap | Simpan `utm_content`, `utm_term`, `gclid`, `landing_page`, `referrer` (domain saja) | migrasi `20261217000000_seo_marketing.sql`, `leads.ts`, `validation.ts` |
| **P1** | Tidak ada halaman per destinasi | `/destinasi` & `/destinasi/[slug]` otomatis dari paket terbit; **noindex** sampai admin menulis teks pengantar orisinal (≥300 karakter) | `src/app/(site)/destinasi/**`, `SettingsForm.tsx` |
| **P2** | Halaman filter/pencarian terindeks | `noindex, follow` bila ada parameter filter | `paket/page.tsx`, `jadwal/page.tsx` |
| **P2** | og:image beranda hilang | Ditambahkan | `src/app/(site)/page.tsx` |
| **P2** | Admin tidak bisa atur gambar SEO, canonical, pratinjau Google | Field `seo_image`, `canonical_url`, pratinjau hasil pencarian; kategori & penulis artikel | `PackageEditor.tsx`, `ArticleEditor.tsx`, `SerpPreview.tsx` |
| **P2** | Tidak ada ringkasan SEO/marketing | Menu **Admin → SEO & Marketing** | `src/app/admin/(panel)/seo/page.tsx` |
| **P3** | Gambar hanya WebP | AVIF diaktifkan (fallback WebP otomatis) | `next.config.ts` |
| **P3** | sitemap tanpa lastmod halaman inti | `lastModified` dari paket/artikel terbaru | `src/app/sitemap.ts` |

## C. Yang sengaja TIDAK dilakukan

- **Tidak** membangun ulang/mengganti teknologi. Next.js SSR sudah ideal untuk SEO.
- **Tidak** membuat halaman "kota" duplikat. Halaman destinasi hanya diindeks bila berisi konten orisinal.
- **Tidak** membuat halaman Turki: belum ada paket Turki yang terbit. Halaman `/destinasi/turki` otomatis muncul begitu paket Turki diterbitkan.
- **Tidak** menambah `aggregateRating`/`Review`, alamat, atau harga yang tidak ada di database.
- **Tidak** mengubah data Supabase produksi. Migrasi bersifat aditif dan harus Anda jalankan sendiri (lihat `docs/SEO-GOOGLE-SETUP.md`).

## D. Hasil uji setelah perbaikan (build lokal, mode data lokal)

- `npm run check`: typecheck + lint + **42 unit test lulus** (7 test SEO baru).
- `npm run build`: sukses; rute baru `/destinasi`, `/destinasi/[slug]`, `/admin/seo`.
- HTTP: `/` 200, paket 200, `/destinasi/brunei-darussalam` 200 (noindex), `/destinasi/tidak-ada` 404, `/tidak-ada` 404, `/admin/seo` 307 → login.
- robots.txt: `Sitemap: https://kamtu-halal-tour.netlify.app/sitemap.xml` (dari env saat berjalan).
- Uji browser (Playwright, ponsel 390 px): buka beranda dengan UTM + gclid → setujui cookie → isi formulir di halaman paket → event `form_start` lalu `generate_lead` (sekali, setelah tersimpan) → lead tersimpan dengan `utm_*`, `gclid`, `landing_page`.

## E. Verifikasi di situs live (wajib Anda lakukan setelah deploy)

1. `https://<domain>/robots.txt` → baris `Sitemap:` harus domain asli (bukan localhost).
2. `https://<domain>/sitemap.xml` → berisi paket terbit saja.
3. [Rich Results Test](https://search.google.com/test/rich-results) untuk beranda, 1 paket, 1 artikel → tidak ada error. `TouristTrip` belum memunculkan rich result khusus di Google, tetapi tetap valid untuk [Schema Markup Validator](https://validator.schema.org/).
4. [PageSpeed Insights](https://pagespeed.web.dev/) beranda & 1 paket (mode Mobile) → catat LCP, INP, CLS.
5. Search Console → URL Inspection → "Test live URL" → lihat HTML yang dirender.
6. GA4 → Realtime → klik tombol WhatsApp & kirim formulir uji → event `whatsapp_click` dan `generate_lead` muncul.

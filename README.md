# Kamtu Halal Tour — Website Promosi & Formulir Minat

Website responsif untuk mempromosikan paket open trip Kamtu Halal Tour (Brunei, Asia, Eropa, Turki), mengubah pengunjung iklan menjadi calon pelanggan (WhatsApp + formulir minat), dan dikelola lewat panel admin tanpa mengedit kode.

## Teknologi

| Bagian | Pilihan | Alasan |
|---|---|---|
| Frontend & server | **Next.js 16** (App Router) + **TypeScript** + Tailwind CSS 4 | Populer, SEO baik (render di server), satu proyek untuk situs publik + admin |
| Database, login admin, gambar | **Supabase** (Postgres + Auth + Storage) | Paket gratis, keamanan data lewat Row Level Security (RLS) |
| Hosting | Vercel / Netlify (lihat [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)) | Ada paket gratis dengan domain bawaan |
| Mode lokal | File JSON di `data/` + login dari `.env.local` | Untuk mencoba/menguji tanpa akun apa pun |

Aplikasi otomatis memakai **Supabase** bila `NEXT_PUBLIC_SUPABASE_URL` dan kunci publiknya diisi; bila kosong memakai **mode lokal** (hanya untuk komputer sendiri — tidak bisa menyimpan data di hosting serverless).

## Struktur

```
src/
  app/(site)/          Halaman publik: beranda, /paket, /paket/[slug], /jadwal, /tentang, /galeri, /faq,
                       /ketentuan, /artikel, /kontak, /kebijakan-privasi
  app/admin/           Login + panel admin (dilindungi proxy.ts + requireAdmin + RLS)
  app/actions/leads.ts Server Action formulir minat/kontak (validasi, honeypot, batas kirim)
  components/site/     Komponen publik (PackageDetail dipakai juga untuk pratinjau admin)
  components/admin/    Editor paket, itinerary, artikel, pengaturan
  config/site.ts       Konfigurasi non-rahasia (URL situs, batas unggah)
  data/seed.ts         Data awal dari poster (dengan penanda [PERLU DIKONFIRMASI])
  lib/data/            Lapisan data: supabase.ts (produksi) & local.ts (lokal)
  lib/departures.ts    Jadwal keberangkatan: jadwal terdekat, harga per jadwal, status terverifikasi, filter /jadwal
  lib/validation.ts    Validasi input (zod)
  proxy.ts             Perlindungan /admin (pengganti middleware di Next.js 16)
supabase/migrations/   Skema database + kebijakan RLS + bucket gambar
supabase/seed.sql      Data awal (dibuat dari src/data/seed.ts: npm run db:seed-sql)
tests/unit/            Unit test (npm test)
tests/uat/run-uat.mjs  UAT otomatis Playwright (npm run uat)
```

**Satu tempat untuk data brand:** nama brand, nomor WhatsApp, tautan sosial media, email, alamat, jam operasional, teks beranda, keunggulan, catatan harga, teks persetujuan, dan kebijakan privasi diatur di **Admin → Pengaturan & kontak** (tersimpan di database). Default awalnya ada di `src/data/seed.ts`.

## Menjalankan di komputer sendiri (mode lokal, tanpa akun)

Prasyarat: Node.js 20.9+ (diuji dengan Node 22).

```bash
npm install
cp .env.example .env.local
npm run gen-secret                      # salin hasilnya ke SESSION_SECRET
npm run hash-password -- "kata-sandi-admin-anda"   # salin baris scrypt:... ke LOCAL_ADMIN_PASSWORD_HASH
# isi LOCAL_ADMIN_EMAIL dengan email admin
npm run dev
```

Buka http://localhost:3000 dan admin di http://localhost:3000/admin. Data tersimpan di `data/local-db.json` (hapus file ini untuk kembali ke data awal). Folder `data/` tidak ikut di-commit karena berisi data pelanggan.

## Menjalankan dengan Supabase (mode produksi)

1. Buat proyek di https://supabase.com (paket Free).
2. **SQL Editor** → tempel seluruh isi `supabase/setup-lengkap.sql` (gabungan semua migrasi + data awal, aman dijalankan ulang) → Run. File ini dibuat ulang dengan `npm run db:setup-sql` bila migrasi/seed berubah.
3. **Project Settings → API**: salin *Project URL* dan *publishable key* (atau *anon key*) ke `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   **Jangan** memakai *service_role / secret key* — aplikasi ini tidak membutuhkannya.
4. **Membuat akun admin:**
   - **Authentication → Users → Add user → Create new user**: isi email & kata sandi kuat, centang *Auto Confirm User*.
   - **Authentication → Sign In / Providers**: matikan *Allow new users to sign up* agar orang lain tidak bisa mendaftar.
   - **SQL Editor**, jalankan (ganti emailnya):
     jalankan `supabase/tambah-admin.sql` (ganti emailnya).
   Hanya akun yang ada di tabel `admin_users` yang bisa masuk admin dan mengubah data (ditegakkan oleh RLS di database, bukan hanya di aplikasi).
5. `npm run dev` lalu masuk di `/admin/login`.

## Mengelola konten (admin)

| Menu | Fungsi |
|---|---|
| Dasbor | Ringkasan + daftar hal yang perlu dilengkapi (nomor WA, penanda [PERLU DIKONFIRMASI], itinerary contoh) |
| Paket | Tambah, edit, duplikat, terbitkan, jadikan draf, arsipkan, tandai promo, hapus (dengan konfirmasi) |
| Editor paket | Info dasar, destinasi, foto (unggah/URL), tanggal, harga + harga coret, harga per tipe kamar, fasilitas termasuk/tidak, **itinerary** (tambah/hapus/urutkan hari & aktivitas), info penerbangan/hotel/dokumen/pembayaran, info ramah Muslim, SEO. Tab **Pratinjau** menampilkan halaman sebelum disimpan; "Simpan sebagai draf" tidak tampil di publik |
| Jadwal | Semua jadwal keberangkatan lintas paket: tambah, ubah (tanggal, harga per jadwal + harga coret, status, info kursi, catatan), hapus dengan konfirmasi. Status (Terkonfirmasi berangkat, Menunggu konfirmasi, Tersedia, Hampir penuh, Penuh) **hanya tampil di situs bila diisi dan dicentang "sudah diverifikasi"**. Jadwal juga bisa diedit dari editor paket |
| Galeri | Foto destinasi untuk beranda & `/galeri` (alt wajib, urutan, tampil/sembunyi, hapus) |
| SEO & Marketing | Kelengkapan SEO paket/artikel/destinasi, status sitemap/robots/GA4/Search Console/migrasi, leads per kanal (Google Ads, Google organik, sosial, langsung) dan per kampanye — hanya angka nyata dari database |
| Data minat | Lihat formulir minat & pesan kontak (termasuk sumber iklan UTM), ubah status tindak lanjut + catatan, hapus atas permintaan pelanggan, **Unduh CSV** (UTF-8, aman dibuka di Excel) |
| Artikel | Panduan perjalanan dengan draf/terbit/arsip + pratinjau |
| FAQ / Testimoni | Testimoni hanya bisa diterbitkan setelah mencentang konfirmasi bahwa testimoni nyata dan diizinkan. Bagian testimoni di beranda tersembunyi bila kosong |
| Akun & kata sandi | Semua peran: lihat peran sendiri dan ganti kata sandi (wajib isi kata sandi saat ini). Akun baru wajib membuat kata sandi sendiri saat login pertama |
| Pengguna (khusus Admin) | Tambah Admin/Manager (undangan email bila `SUPABASE_SECRET_KEY` diisi di server, atau kata sandi sementara), ubah peran, cabut akses. Lihat `docs/DEPLOYMENT.md` 5.7 |
| Pengaturan & kontak (khusus Admin) | Nomor WhatsApp, sosial media, alamat, jam operasional, teks beranda, keunggulan, **bar promo** (aktif/nonaktif, teks, tautan), **ajakan di bawah beranda**, **profil perusahaan** (nama badan usaha & izin hanya tampil bila diisi), layanan halal & pendampingan, **cara pemesanan** & **proses perjalanan** (langkah bisa diurutkan), **kebijakan pembayaran & pembatalan**, teks hukum |

**Peran:** *Admin* punya akses penuh. *Manager* mengelola semua konten dan permintaan konsultasi, tetapi tidak bisa membuka Pengaturan & kontak maupun Pengguna. Batasan ini ditegakkan di server dan di RLS database, tidak hanya dengan menyembunyikan menu.

Penanda **[PERLU DIKONFIRMASI]** sengaja disorot kuning di situs agar mudah ditemukan; hapus dari teks setelah datanya pasti.

Tombol WhatsApp membuka `wa.me/<nomor>` dengan pesan berisi nama paket, tanggal/jadwal pilihan, dan URL halaman. Tombol ada di header, hero, setiap kartu paket, setiap baris jadwal, halaman detail (tombol tetap di ponsel), tombol mengambang, dan ajakan di bawah beranda. Formulir minat di detail paket punya pilihan "Jadwal pilihan" yang ikut tersimpan & masuk CSV. Selama nomor belum diisi, tombol diarahkan ke formulir minat/halaman kontak.

## Deployment

Panduan lengkap langkah demi langkah (Supabase + Netlify, gratis): **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**. Setelah online, periksa dengan `npm run check-deploy -- https://<domain>`.

## Pemeriksaan

```bash
npm run check        # typecheck + lint + unit test
npm run build        # build produksi
# UAT otomatis (server harus berjalan; MENGUBAH data — jangan ke situs produksi):
UAT_ADMIN_EMAIL=... UAT_ADMIN_PASSWORD=... npm run uat
```

`npm run uat` memakai Playwright. Bila belum terpasang: `npm i -D playwright && npx playwright install chromium`.

SEO & pemasaran: [docs/SEO-AUDIT.md](docs/SEO-AUDIT.md) (audit), [docs/SEO-GOOGLE-SETUP.md](docs/SEO-GOOGLE-SETUP.md) (Search Console, GA4, konversi, monitoring), [docs/GOOGLE-ADS.md](docs/GOOGLE-ADS.md) (struktur kampanye & iklan), [docs/CONTENT-PLAN.md](docs/CONTENT-PLAN.md) (artikel & halaman destinasi).

Rencana & hasil UAT: [docs/UAT.md](docs/UAT.md). Deployment: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Data yang perlu dikonfirmasi: [docs/PERLU-DIKONFIRMASI.md](docs/PERLU-DIKONFIRMASI.md).

## Keamanan

- Tidak ada rahasia di kode frontend. Kunci Supabase yang dipakai adalah kunci publik; akses dibatasi RLS.
- Admin dilindungi 3 lapis: `proxy.ts` → `requireAdmin()` di setiap halaman/aksi/route admin → RLS database.
- Mode lokal: kata sandi disimpan sebagai hash scrypt, cookie sesi ditandatangani HMAC, `httpOnly`, berlaku 8 jam.
- Formulir: validasi server (zod), honeypot anti-spam, batas 5 kiriman/10 menit per nomor, persetujuan wajib.
- Unggah gambar: hanya JPG/PNG/WebP (dicek dari isi file), maks. 2 MB.
- Ekspor CSV menetralkan formula (`=`, `+`, `-`, `@`) untuk mencegah *CSV injection*.

## Gambar

Ilustrasi destinasi di `public/images/destinasi/` adalah SVG buatan sendiri untuk proyek ini (bebas dipakai). Logo `public/brand/kamtu-logo.png` diambil dari file logo yang diberikan klien. Ganti ilustrasi dengan foto milik Kamtu atau foto berlisensi bebas lewat admin.

# Panduan Deployment Gratis — Kamtu Halal Tour

Panduan ini membawa website dari GitHub ke internet dengan biaya **Rp0**, memakai:

| Bagian | Layanan | Paket | Fungsi |
|---|---|---|---|
| Kode | GitHub `ekhsann23/kamtu-halal-tour` | Free | Sudah selesai ✔ |
| Database, login admin, foto | **Supabase** | Free | Data paket, jadwal, formulir minat, akun admin, unggahan foto |
| Hosting website | **Netlify** | Free | Menjalankan website di `https://<nama>.netlify.app` |

```
Pengunjung ─► Netlify (website Next.js, domain *.netlify.app)
                  │  hanya memakai kunci PUBLIK Supabase
                  ▼
            Supabase Free: database (dikunci RLS) + login admin + penyimpanan foto
```

Perkiraan waktu: **30–45 menit**. Tidak perlu kartu kredit, tidak membeli domain.

> **Sebelum mulai — tentang kebenaran informasi di panduan ini.** Saat panduan ini ditulis, situs Supabase dan Netlify tidak bisa dibuka dari lingkungan pengembangan. Nama menu ditulis sesuai tampilan yang umum dipakai; bila berbeda sedikit di layar Anda, cari menu dengan nama yang mirip. Batas paket gratis **wajib dicek ulang** di https://supabase.com/pricing dan https://www.netlify.com/pricing.

### Aturan keamanan (baca dulu)
- Yang dipakai hanya **Project URL** dan **publishable key** (atau *anon key*) Supabase. Keduanya memang aman untuk publik karena database dikunci aturan RLS.
- **Jangan pernah** memakai atau menyalin *service_role key* / *secret key* ke Netlify atau ke kode.
- Jangan mengirim kunci atau kata sandi lewat chat. Tempelkan langsung ke dashboard Supabase/Netlify.
- Simpan kata sandi database dan kata sandi admin di pengelola kata sandi.

---

## Langkah 1 — Siapkan Supabase (±15 menit)

### 1.1 Buat proyek
1. Buka https://supabase.com → **Start your project** → masuk dengan akun GitHub (paling mudah).
2. Klik **New project**:
   - **Name:** `kamtu-halal-tour`
   - **Database Password:** klik *Generate a password*, lalu **simpan** di tempat aman.
   - **Region:** pilih **Southeast Asia (Singapore)** — paling dekat dengan pengunjung Indonesia.
   - **Plan / Pricing:** pastikan **Free**.
3. Klik **Create new project** dan tunggu ±2 menit sampai statusnya siap.

### 1.2 Buat tabel dan data awal (satu kali tempel)
1. Menu kiri → **SQL Editor** → **New query**.
2. Buka file [`supabase/setup-lengkap.sql`](../supabase/setup-lengkap.sql) di GitHub → klik ikon **Copy raw file** → tempel seluruh isinya ke SQL Editor.
3. Klik **Run**. Hasil yang benar: *Success. No rows returned* (pesan berwarna kuning bertuliskan `NOTICE … does not exist, skipping` itu normal).
4. Cek: menu **Table Editor** → harus ada tabel `packages` (3 baris), `faqs`, `gallery_items`, `leads`, dll.

File ini berisi semua migrasi (tabel, jadwal & galeri, hak akses) + data awal, dan **aman dijalankan ulang** (tidak membuat data ganda). Sudah diuji dua kali berturut-turut di Postgres versi Supabase.

### 1.3 Matikan pendaftaran publik
Supaya orang lain tidak bisa membuat akun:
1. Menu **Authentication** → **Sign In / Providers** (di beberapa versi: *Providers* atau *Settings*).
2. Matikan **Allow new users to sign up** → **Save**.

### 1.4 Buat akun admin
1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Isi email admin dan kata sandi kuat (minimal 12 karakter), centang **Auto Confirm User** → **Create user**.
3. Kembali ke **SQL Editor** → **New query** → tempel isi [`supabase/tambah-admin.sql`](../supabase/tambah-admin.sql).
4. Ganti `GANTI-DENGAN-EMAIL-ADMIN@contoh.com` dengan email admin tadi → **Run**.
5. Hasil di bawah harus menampilkan **satu baris** berisi email admin. Bila kosong, emailnya salah ketik.

Hanya akun yang terdaftar di tabel `admin_users` yang bisa masuk panel admin dan mengubah data. Ulangi langkah 1.4 untuk menambah admin lain.

### 1.5 Ambil dua nilai untuk Netlify
Buka **Project Settings** (ikon roda gigi) → **API Keys** / **Data API**, atau tombol **Connect** di bagian atas halaman proyek:

| Catat sebagai | Isinya | Contoh bentuk |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **Project URL** | `https://abcdefgh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Publishable key** | `sb_publishable_...` |

Bila yang tersedia hanya *anon key* versi lama (diawali `eyJ...`), simpan sebagai **`NEXT_PUBLIC_SUPABASE_ANON_KEY`**. Aplikasi menerima salah satunya. **Jangan** salin yang berlabel *secret* atau *service_role*.

---

## Langkah 2 — Pasang website di Netlify (±10 menit)

### 2.1 Hubungkan repositori
1. Buka https://app.netlify.com → masuk dengan **GitHub**.
2. **Add new project** (atau *Add new site*) → **Import an existing project** → **GitHub**.
3. Bila diminta, izinkan aplikasi Netlify mengakses repositori **`ekhsann23/kamtu-halal-tour`** (boleh pilih *Only select repositories*).
4. Pilih repositori `kamtu-halal-tour`.

### 2.2 Pengaturan build
Netlify membaca file [`netlify.toml`](../netlify.toml) di repositori, jadi kolom ini terisi otomatis:

| Kolom | Nilai |
|---|---|
| Branch to deploy | `main` |
| Build command | `npm run build` |
| Publish directory | `.next` |
| Node.js | 22 (diatur di `netlify.toml`) |

Netlify otomatis memakai adapter Next.js resminya; tidak ada yang perlu dipasang.

### 2.3 Isi environment variables (sebelum deploy pertama)
Di halaman yang sama, klik **Add environment variables** (atau setelah dibuat: **Project configuration → Environment variables → Add a variable**). Tambahkan:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari langkah 1.5 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key dari langkah 1.5 (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `NEXT_PUBLIC_SITE_URL` | Untuk sementara isi `https://example.netlify.app` — diganti di langkah 2.5 |

**Tidak perlu** mengisi `SESSION_SECRET`, `LOCAL_ADMIN_*`, atau `NEXT_PUBLIC_WHATSAPP_NUMBER` di Netlify. Variabel `LOCAL_*` hanya untuk mode lokal di komputer, dan nomor WhatsApp diatur dari panel admin.

### 2.4 Deploy
Klik **Deploy**. Build memakan ±2–4 menit. Status **Published** berarti berhasil.

### 2.5 Beri nama domain dan perbaiki URL situs
1. **Project configuration → General → Project details → Change project name** → isi mis. `kamtu-halal-tour` → domain menjadi `https://kamtu-halal-tour.netlify.app` (bila nama sudah dipakai orang, pilih variasi lain).
2. **Environment variables** → ubah `NEXT_PUBLIC_SITE_URL` menjadi domain tersebut **persis**, mis. `https://kamtu-halal-tour.netlify.app` (tanpa garis miring di akhir).
3. **Deploys → Trigger deploy → Deploy project** (atau *Clear cache and deploy site*).

> ⚠️ Variabel yang diawali `NEXT_PUBLIC_` ditanam saat build. **Setiap kali mengubah environment variable, deploy ulang** agar perubahan berlaku.

`NEXT_PUBLIC_SITE_URL` menentukan alamat di sitemap, tautan kanonik, pratinjau tautan WhatsApp/Facebook (Open Graph), dan URL paket di pesan WhatsApp — jadi harus benar.

---

## Langkah 3 — Periksa hasilnya (±10 menit)

### 3.1 Pemeriksaan otomatis (opsional, butuh Node.js di komputer)
```bash
npm run check-deploy -- https://kamtu-halal-tour.netlify.app
```
Skrip ini hanya membaca (tidak mengubah data) dan memeriksa 19 hal, termasuk koneksi database lewat `/api/status`, semua halaman terbuka, detail paket & Open Graph, `/admin` dan ekspor CSV terkunci, halaman login tidak diindeks Google, serta `NEXT_PUBLIC_SITE_URL` sesuai domain. Target: **19 lulus, 0 gagal**.

### 3.2 Pemeriksaan manual
1. Buka `https://<domain>/` → paket Brunei, UK, dan Jepang tampil (artinya data dari Supabase terbaca).
2. Buka `https://<domain>/admin/login` → masuk dengan email & kata sandi admin dari langkah 1.4 → muncul **Dasbor**.
3. **Admin → Pengaturan & kontak** → isi **Nomor WhatsApp** resmi (format `62812…`) → **Simpan pengaturan**.
4. Di HP: buka halaman paket → tekan **Tanya Paket Ini via WhatsApp** → WhatsApp terbuka dengan pesan berisi nama paket dan tautan.
5. Isi formulir minat di HP dengan data uji → muncul **Berhasil terkirim** → cek **Admin → Data minat** → data masuk. Hapus data uji setelahnya.
6. **Admin → Galeri** → unggah satu foto JPG < 2 MB → tampil di `/galeri` (menguji penyimpanan foto Supabase).
7. Tempel tautan paket di chat WhatsApp → muncul pratinjau gambar + judul.
8. Lengkapi data di [PERLU-DIKONFIRMASI.md](PERLU-DIKONFIRMASI.md) sebelum iklan dijalankan.

### 3.3 Tautan untuk iklan
Tambahkan parameter UTM agar sumber calon pelanggan tercatat di **Data minat** dan ekspor CSV:
```
https://<domain>/paket/<slug>?utm_source=instagram&utm_medium=ads&utm_campaign=lebaran2027
```
Yang tersimpan bersama formulir: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `gclid` (Google Ads), halaman pertama, dan domain asal (setelah migrasi 5.8). Untuk Google Ads lihat [GOOGLE-ADS.md](GOOGLE-ADS.md).

---

## Langkah 4 — Perawatan rutin

| Kegiatan | Caranya |
|---|---|
| Mengubah konten (paket, jadwal, harga, FAQ, galeri, kontak) | Lewat panel admin — langsung tampil, **tidak perlu deploy** |
| Memperbarui kode | Push ke branch `main` di GitHub → Netlify otomatis build & deploy |
| Mengubah environment variable | Ubah di Netlify → **Trigger deploy** |
| Cadangan data minat | **Admin → Data minat → Unduh CSV** secara berkala (paket Free Supabase tidak menyediakan backup yang bisa diunduh) |
| Mencegah proyek dijeda | Supabase Free **menjeda proyek setelah ±7 hari tanpa aktivitas**. Bila situs tiba-tiba error, buka dashboard Supabase → **Restore project** (data tetap ada). Kunjungan rutin ke situs biasanya mencegah jeda |
| Mengganti kata sandi admin | Supabase → **Authentication → Users** → pilih user → kirim reset / ubah kata sandi |
| Mencabut akses admin | Hapus user di **Authentication → Users** (otomatis keluar dari `admin_users`) |

## Langkah 5 — Pengamanan tambahan (disarankan sebelum iklan berjalan)

Semua langkah di bawah memakai layanan **gratis**. Tidak ada kunci yang perlu dikirim ke developer atau lewat chat.

### 5.1 Jalankan migrasi anti-spam (wajib untuk kode versi ini)

Supabase → **SQL Editor** → tempel isi `supabase/migrations/20261214000000_anti_spam.sql` → **Run**.
(Atau jalankan ulang `supabase/setup-lengkap.sql` terbaru. Aman diulang; data tidak terhapus.)

Isinya:
- Formulir minat kini hanya bisa masuk lewat fungsi `submit_lead`, bukan dengan menulis langsung ke tabel.
- Batas kirim: maksimal **5 kiriman per nomor WhatsApp per 10 menit** dan **100 kiriman total per 10 menit**.

> ⚠️ Kode baru membutuhkan migrasi ini. Jika kode sudah ter-deploy tetapi migrasi belum dijalankan, formulir minat akan gagal ("Gagal mengirim"). Jalankan migrasinya, lalu coba lagi. Tidak perlu deploy ulang.

### 5.2 Cloudflare Turnstile — penangkal bot (gratis, opsional tapi disarankan)

1. Buat akun gratis di dash.cloudflare.com → **Turnstile** → **Add widget**.
2. Isi kolom **Domain** dengan `kamtu-halal-tour.netlify.app` (tambahkan `localhost` jika ingin mencoba di komputer). Pilih mode **Managed**.
3. Salin dua nilai ke Netlify → **Site configuration → Environment variables**:
   - **Site Key** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - **Secret Key** → `TURNSTILE_SECRET_KEY` (rahasia: hanya disimpan di Netlify)
4. **Deploys → Trigger deploy**.
5. Buka halaman paket dan pastikan kotak verifikasi muncul di atas tombol kirim. Kirim satu formulir uji.

Isi **keduanya** atau kosongkan keduanya. `/api/status` (saat login admin) menampilkan `"turnstile": "aktif"`. Jika Cloudflare sedang tidak bisa dihubungi, kiriman ditolak sementara, sehingga tidak ada spam yang lolos.

### 5.3 Kunci formulir — hanya situs ini yang boleh mengirim (opsional)

Tanpa kunci ini, bot pintar masih bisa memanggil database langsung, walau tetap terkena batas kirim di 5.1. Ikuti **urutan ini** agar formulir tidak sempat mati:

1. Supabase → SQL Editor → jalankan `select encode(gen_random_bytes(32), 'hex');`, lalu salin hasilnya.
2. Netlify → buat variabel `LEAD_SUBMIT_SECRET` = hasil tadi → **Trigger deploy**, lalu tunggu sampai selesai.
3. Supabase → SQL Editor → jalankan (ganti `HASIL-TADI` dengan nilai yang sama):
   ```sql
   insert into private.config (key, value) values ('lead_secret', 'HASIL-TADI')
   on conflict (key) do update set value = excluded.value;
   ```
4. Kirim satu formulir uji. Jika gagal, nilai di Netlify dan Supabase berbeda. Untuk menonaktifkan sementara, jalankan `delete from private.config where key = 'lead_secret';`.

### 5.4 Pengaturan di dashboard Supabase

- **Authentication → Sign In / Providers**: pastikan **Allow new users to sign up** dimatikan (lihat 1.3).
- **Authentication → Rate Limits**: biarkan bawaan atau perketat. Aplikasi ini juga membatasi login: 5 kali salah per email atau 20 kali per IP dalam 15 menit.

### 5.5 Yang otomatis aktif tanpa langkah apa pun

- **Header keamanan**: HSTS (paksa HTTPS), Content-Security-Policy, X-Frame-Options, nosniff, Referrer-Policy, dan Permissions-Policy.
- **`/api/status` dikunci**: publik hanya melihat `{"ok": true/false}`. Rincian hanya terlihat setelah login admin. Saat menyiapkan situs dan login admin belum bisa, isi variabel `STATUS_DEBUG=1` di Netlify → deploy. **Hapus lagi** setelah selesai.

### 5.6 Migrasi poster & catatan tinjauan (wajib untuk kode versi poster, SEBELUM membuka preview)

Supabase → **SQL Editor** → tempel isi `supabase/migrations/20261215000000_poster_tinjauan.sql` → **Run**.
(Atau jalankan ulang `supabase/setup-lengkap.sql` terbaru. Aman diulang; data lama tidak terhapus atau berubah.)

Isinya:
- kolom `facilities_pending` pada paket (fasilitas "belum dikonfirmasi");
- tabel `package_review_items` (daftar tinjauan per paket), dengan RLS: hanya admin yang bisa membaca/menulis;
- kebijakan Storage "media: admin lihat" agar admin bisa mengganti/menghapus file. Publik tetap hanya bisa membuka file lewat URL publik.

> ⚠️ Preview memakai database yang sama dengan situs live. Jalankan migrasi ini **sebelum** membuka admin di preview. Jika belum dijalankan, menyimpan paket gagal, dan `/api/status` (login admin) menampilkan `migrasi_poster_tinjauan: GAGAL` beserta petunjuknya. Situs live versi lama tetap berjalan normal setelah migrasi, karena kolom/tabel baru tidak dipakai kode lama.

### 5.7 Akun Admin & Manager, ganti kata sandi (wajib untuk kode versi akun, SEBELUM membuka preview)

**a. Jalankan migrasi.** Buka Supabase → **SQL Editor**, tempel isi `supabase/migrations/20261216000000_peran_akun.sql`, lalu klik **Run**. Bisa juga dengan menjalankan ulang `supabase/setup-lengkap.sql` terbaru. Aman diulang.
- Semua akun admin yang sudah ada otomatis menjadi **Admin** (akses penuh), jadi tidak ada yang kehilangan akses.
- Kebijakan RLS konten (paket, artikel, FAQ, galeri, permintaan, Storage) **tidak berubah**: Admin dan Manager sama-sama bisa mengelolanya.
- Yang diperketat: mengubah `site_settings` (nomor WhatsApp, kontak, brand) dan mengelola pengguna kini **hanya untuk Admin**.
- Tabel `admin_users` tetap tidak bisa ditulis langsung. Menambah, mengubah peran, dan mencabut akses hanya bisa lewat fungsi database yang memeriksa sendiri bahwa pemanggilnya Admin. Akun sendiri tidak bisa diturunkan atau dicabut, sehingga selalu ada minimal satu Admin.
- Situs live versi lama tetap berjalan normal setelah migrasi.

**b. (Disarankan) Aktifkan undangan dari menu Pengguna.**
1. Supabase → **Project Settings → API Keys** → salin **Secret key** (`sb_secret_…`). Pada proyek lama, gunakan `service_role`.
2. Netlify → **Site configuration → Environment variables → Add a variable**. Isi nama `SUPABASE_SECRET_KEY`, tempel nilainya, centang **Contains secret values**, lalu Scope: **Functions** (runtime). Jangan beri awalan `NEXT_PUBLIC_`.
3. **Trigger deploy** (atau buat ulang preview). `/api/status` (saat login admin) menampilkan `undangan_pengguna: aktif`.

Kunci ini dipakai hanya di server, hanya untuk membuat akun Supabase Auth. Peran tetap diberikan lewat fungsi database dengan sesi Admin yang login. Tanpa kunci ini, menu Pengguna tetap berfungsi, tetapi hanya bisa memberi akses ke email yang **sudah** dibuat di Supabase → Authentication → Users → **Add user**.

**c. Atur alamat tautan undangan.** Buka Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://kamtu-halal-tour.netlify.app`
- **Redirect URLs**: tambahkan `https://kamtu-halal-tour.netlify.app/akun/undangan` dan, untuk preview, `https://*--kamtu-halal-tour.netlify.app/akun/undangan`.

**d. Batas email Supabase (penting).** Layanan email bawaan Supabase di paket gratis sangat terbatas. Setahu saya (perlu dicek di dokumentasi Supabase terbaru), email bawaan hanya dikirim ke alamat anggota tim proyek Supabase, dengan kuota beberapa email per jam. Jadi undangan ke email staf lain bisa **tidak sampai**. Ada dua cara mengatasinya:
- pilih **"Kata sandi sementara"** saat menambah pengguna (tanpa email), lalu sampaikan kata sandinya langsung ke orangnya. Pengguna wajib menggantinya saat login pertama; atau
- pasang SMTP sendiri di Supabase → Authentication → **SMTP Settings**. Ada penyedia dengan paket gratis, tetapi periksa dulu batas dan ketentuannya.

**e. Cara pakai.**
- **Ganti kata sandi sendiri**: menu akun (kanan atas) → **Akun & kata sandi**. Wajib mengisi kata sandi saat ini; kata sandi baru minimal 10 karakter.
- **Tambah pengguna** (khusus Admin): menu **Pengguna**. Isi email, pilih peran **Admin** atau **Manager**, lalu pilih *Kirim email undangan* atau *Kata sandi sementara*.
- Pengguna baru selalu diminta **membuat kata sandi sendiri** sebelum bisa memakai admin.
- **Ubah peran / Cabut akses**: dari daftar di menu Pengguna. Mencabut akses tidak menghapus akun Supabase Auth maupun data apa pun. Akun Auth bisa dihapus manual di dashboard Supabase bila perlu.
- **Manager** bisa mengelola paket, itinerary, jadwal, impor poster, galeri, artikel, FAQ, testimoni, dan permintaan konsultasi. Manager tidak bisa membuka Pengaturan & kontak maupun Pengguna.

### 5.8 SEO, Search Console, GA4 & atribusi iklan (wajib untuk kode versi SEO, SEBELUM membuka admin di preview)

1. **Backup** tabel penting (Supabase → Table Editor → Export CSV, atau Database → Backups).
2. Supabase → **SQL Editor** → tempel isi `supabase/migrations/20261217000000_seo_marketing.sql` → **Run** (aditif, aman diulang). Cek `/api/status` (login admin): `migrasi_seo_marketing: ok`.
3. (Opsional) isi env `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_ADS_ID` → Trigger deploy.
4. Ikuti [SEO-GOOGLE-SETUP.md](SEO-GOOGLE-SETUP.md): perbarui judul situs di Admin, verifikasi Search Console, kirim sitemap, tandai key event GA4.

Laporan audit: [SEO-AUDIT.md](SEO-AUDIT.md). Rencana konten: [CONTENT-PLAN.md](CONTENT-PLAN.md).

## Preview sebelum dipublikasikan (Netlify Deploy Preview)

Perubahan besar dikirim ke **branch terpisah**, bukan langsung ke `main`, agar bisa ditinjau dulu.

1. Buka tautan *compare* dari developer, misalnya
   `https://github.com/ekhsann23/kamtu-halal-tour/compare/main...<nama-branch>`,
   lalu klik **Create pull request**.
2. Netlify otomatis membuat **Deploy Preview** (aktif bawaan untuk pull request). Tunggu 2–4 menit.
   Tautannya muncul di pull request sebagai komentar/cek "netlify/… Deploy Preview ready", berbentuk
   `https://deploy-preview-<nomor>--kamtu-halal-tour.netlify.app`. Bisa juga dilihat di Netlify → **Deploys**.
3. Tinjau di ponsel dan desktop. Situs live **tidak berubah** selama pull request belum di-merge.
4. Jika sudah sesuai, klik **Merge pull request** di GitHub. Netlify lalu men-deploy ke situs live.
   Jika belum sesuai, beri komentar dan jangan di-merge.

Penting saat meninjau preview:
- Preview memakai **database Supabase yang sama** dengan situs live. Perubahan di admin preview dan formulir yang dikirim dari preview masuk ke data **asli**. Uji formulir dengan nama "UJI", lalu hapus/ubah statusnya.
- Tautan WhatsApp di preview tetap memakai URL situs live (`NEXT_PUBLIC_SITE_URL`). Ini wajar.
- Jika Turnstile aktif, tambahkan domain `deploy-preview-<nomor>--kamtu-halal-tour.netlify.app` (atau `netlify.app`) di widget Cloudflare. Tanpa itu, formulir di preview akan ditolak.
- Jika Deploy Preview tidak muncul: Netlify → **Site configuration → Build & deploy → Continuous deployment → Deploy Previews** → pilih "Any pull request against your production branch".

### Meninjau impor poster di preview

1. Pastikan migrasi 5.6 sudah dijalankan.
2. Buka `https://deploy-preview-<nomor>--kamtu-halal-tour.netlify.app/admin` → login → **Impor poster**.
3. Klik **Impor sebagai draf** per poster (atau "Impor … sebagai draf" untuk semuanya). Setiap poster **diunggah ke Supabase Storage** (bucket `media`), lalu dibuatkan **draf** paket beserta daftar tinjauannya. Tidak ada yang terbit otomatis. Paket lama tidak diubah; hanya ditambah catatan tinjauan (konflik jadwal/harga).
   - Karena database dan Storage-nya sama dengan situs live, draf dan file poster ini **langsung ada di data asli**, tetapi tetap tersembunyi dari pengunjung sampai diterbitkan. Jika batal, hapus drafnya di Admin → Paket.
   - Impor yang sama tidak bisa terulang: draf yang sudah ada ditandai "Sudah ada — tidak ditimpa".
4. Buka **Tinjau & edit** → centang tiap catatan setelah datanya dikonfirmasi → **Pratinjau desktop & ponsel**.
5. Poster disembunyikan secara bawaan karena memuat klaim yang belum diverifikasi (PPIU, "350+ Google Reviews"). Centang **Tampil ke publik** pada poster hanya jika klaimnya sudah benar, atau unggah versi poster tanpa klaim.
6. Terbitkan: centang "Saya sudah meninjau data paket ini" → **Simpan & terbitkan**. Tanpa centang ini, penerbitan ditolak selama masih ada catatan terbuka.

---

## Jika ada masalah

**Langkah pertama untuk masalah apa pun:** login admin, lalu buka `https://<domain>/api/status`. Jika belum bisa login, isi sementara `STATUS_DEBUG=1` di Netlify → deploy. Halaman ini menampilkan mode data, host Supabase, jenis kunci (bukan isi kuncinya), hasil membaca tiap tabel, dan saran perbaikan. `"ok": true` berarti koneksi database beres.

Log lengkap ada di Netlify → **Logs → Functions** (cari baris `[kamtu]` atau `Database:`).

| Gejala | Penyebab paling mungkin | Solusi |
|---|---|---|
| Layar hitam "This page couldn't load … ERROR <angka>" (versi lama) atau "Maaf, terjadi gangguan" | Situs tidak bisa membaca database Supabase | Buka `/api/status` dan ikuti `hints`: jalankan `setup-lengkap.sql`, salin ulang URL/kunci dari proyek yang sama, atau *restore* proyek yang dijeda. Setelah mengubah variabel → deploy ulang |
| `/api/status` berisi `42501 — permission denied for table …` | Proyek Supabase tidak memberi hak akses tabel otomatis | Jalankan `supabase/migrations/20261213000000_grants.sql` (atau `setup-lengkap.sql` versi terbaru) di SQL Editor → muat ulang situs, tanpa deploy ulang |
| Build Netlify gagal | Lihat log di **Deploys → (deploy yang gagal)** | Pastikan Node 22 (dari `netlify.toml`). Kirim potongan log errornya (tanpa kunci) ke developer |
| Situs tampil, tapi admin menyimpan gagal dengan pesan "Mode penyimpanan lokal tidak dapat menyimpan data…" | Variabel Supabase belum diisi / salah ketik | Cek `NEXT_PUBLIC_SUPABASE_URL` & kunci → deploy ulang |
| Login: "Login admin lokal belum dikonfigurasi…" | Variabel Supabase belum terbaca oleh build | Isi `NEXT_PUBLIC_SUPABASE_URL` + kunci di Netlify → deploy ulang |
| Login admin: "Email atau kata sandi salah" padahal benar | User belum dikonfirmasi | Supabase → Users → pastikan user *Confirmed* (centang *Auto Confirm* saat membuat) |
| Login: "Akun ini belum terdaftar sebagai admin." | Belum didaftarkan di `admin_users` | Jalankan ulang `tambah-admin.sql` dengan email yang benar |
| Semua halaman error 500 setelah lama tidak dibuka | Proyek Supabase dijeda | Supabase dashboard → **Restore project** |
| Formulir minat: "Gagal mengirim" setelah update kode | Migrasi anti-spam belum dijalankan, atau `LEAD_SUBMIT_SECRET` ≠ `lead_secret` | Jalankan langkah 5.1; samakan nilai di 5.3 atau hapus `lead_secret` |
| Formulir: "Mohon selesaikan verifikasi anti-spam…" terus-menerus | Domain belum didaftarkan di widget Turnstile, atau site key/secret salah pasangan | Cek domain di Cloudflare Turnstile; salin ulang kedua kunci → deploy ulang |
| Formulir: "Terlalu banyak pengiriman…" | Batas kirim (5/nomor/10 menit) | Tunggu 10 menit. Wajar saat uji coba berulang |
| Login: "Terlalu banyak percobaan…" | 5 kali salah sandi | Tunggu 15 menit |
| Foto gagal diunggah | File > 2 MB atau bukan JPG/PNG/WebP | Kecilkan/ubah format foto |
| Foto hasil unggahan tidak tampil | Build dibuat sebelum `NEXT_PUBLIC_SUPABASE_URL` diisi | Deploy ulang |
| Tautan di sitemap / pratinjau WA memakai domain salah | `NEXT_PUBLIC_SITE_URL` belum diperbarui | Perbarui → deploy ulang |
| Tombol WhatsApp mengarah ke formulir | Nomor WhatsApp belum diisi | Admin → Pengaturan & kontak |

---

## Batasan paket gratis (perkiraan — wajib dicek ulang)

| Layanan | Perkiraan batas Free | Bila terlampaui |
|---|---|---|
| **Supabase Free** | Database ±500 MB, penyimpanan file ±1 GB, transfer ±5 GB/bulan, maks. 2 proyek aktif; **dijeda setelah ±7 hari tanpa aktivitas** | Tanpa kartu kredit tidak ada tagihan; layanan dibatasi sampai periode berikutnya / sampai di-*restore* |
| **Netlify Free** | Kuota bulanan (sistem kredit) untuk bandwidth, permintaan fungsi, dan menit build | Situs bisa dijeda sampai periode berikutnya; **tidak ada tagihan otomatis** selama tidak upgrade |

Website ini dibuat hemat kuota: ilustrasi bawaan berupa SVG ringan, unggahan dibatasi 2 MB, dan tidak memakai layanan berbayar lain. Bila kuota optimasi gambar menjadi masalah, tambahkan `NEXT_IMAGE_UNOPTIMIZED=true` di Netlify lalu deploy ulang.

**Risiko biaya:** biaya hanya bisa muncul bila Anda sendiri memilih upgrade ke paket berbayar atau memasang kartu kredit. Panduan ini tidak memerlukan keduanya.

### Alternatif: Vercel
Langkahnya mirip (https://vercel.com/new → import repositori → isi tiga environment variable yang sama dengan `NEXT_PUBLIC_SITE_URL=https://<proyek>.vercel.app` → Deploy). ⚠️ Paket **Hobby** Vercel, sepengetahuan kami, ditujukan untuk penggunaan **pribadi non-komersial**; situs biro perjalanan termasuk komersial. Cek ketentuan terbaru di https://vercel.com/docs/plans/hobby sebelum memakainya untuk produksi.

---

## Status pengujian deployment (jujur)
- ✔ `npm run build` berhasil; build memakai **adapter resmi Netlify untuk Next.js (v5.16)** juga berhasil sampai tahap pembuatan fungsi server.
- ⚠ Tahap terakhir build Netlify (membungkus *middleware* menjadi *edge function*) **tidak bisa diselesaikan di lingkungan pengembangan** karena butuh mengunduh alat Deno dari internet, yang diblokir di sana. Di server Netlify unduhan ini normal, tetapi baru terbukti saat deploy pertama Anda.
- ✔ `supabase/setup-lengkap.sql` dan `supabase/tambah-admin.sql` sudah diuji pada Postgres versi Supabase (dijalankan dua kali, tanpa error, tanpa data ganda).
- ✔ `npm run check-deploy` diuji pada build produksi lokal: 18/18 lulus, dan benar mendeteksi `NEXT_PUBLIC_SITE_URL` yang salah.
- ✘ **Belum pernah dijalankan:** deploy sungguhan ke Netlify, login admin lewat Supabase Auth, dan unggah foto ke Supabase Storage. Lakukan pemeriksaan di Langkah 3 setelah deploy.

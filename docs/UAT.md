# Rencana UAT — Kamtu Halal Tour

Perangkat: **Ponsel** (iPhone 13 / Android ~390px), **Desktop** (1366px). Browser: Chrome/Safari terbaru.
Kolom **Otomatis** = sudah dicakup `npm run uat` (Playwright, emulasi iPhone 13 & desktop Chromium).

## A. Situs publik
| ID | Skenario | Langkah | Hasil yang diharapkan | Otomatis |
|---|---|---|---|---|
| P1 | Beranda di ponsel | Buka `/`, buka menu ☰, pilih "Paket Tour" | Hero, tombol "Lihat Paket" & WA terlihat; tidak ada scroll horizontal; menu menutup setelah pindah halaman | P1 |
| P2 | Cari & filter paket | `/paket` → durasi "9 hari atau lebih" → Terapkan; cari "tokyo"; cari kata acak | Hasil sesuai; status jumlah paket; pesan kosong + tombol reset bila tidak ada hasil | P2 |
| P3 | Detail paket di ponsel | Buka paket UK, scroll ke bawah | Tombol "Tanya Paket Ini via WhatsApp" tetap di bawah layar | P3 |
| P4 | Validasi formulir minat | Kirim formulir kosong | Pesan kesalahan per kolom, kolom ditandai, data tidak terkirim | P4 |
| P5 | Kirim formulir minat dari iklan | Buka paket dengan `?utm_source=instagram&utm_campaign=...`, isi lengkap, centang persetujuan, kirim | Pesan sukses + tombol lanjut WA; data masuk admin dengan sumber UTM | P5, A3 |
| P6 | Formulir kontak | `/kontak` → isi → kirim | Pesan sukses | P6 |
| P7 | Konten jujur | Beranda tanpa testimoni | Tidak ada bagian testimoni fiktif | P7 |
| P8 | Aksesibilitas dasar | Semua halaman utama | Semua gambar ber-alt, semua input berlabel, 1 h1, `lang="id"`, Tab pertama = "Lewati ke konten" | P8 |
| M1 | Tombol WA di HP asli | Setelah nomor diisi, tekan tombol WA di HP | Aplikasi WhatsApp terbuka dengan pesan berisi nama paket & URL | **Manual** |
| M2 | Pratinjau tautan di WA/FB/IG | Tempel URL paket di chat WhatsApp | Muncul gambar Open Graph berisi judul, tanggal, harga | **Manual (setelah deploy, butuh URL publik)** |
| M3 | Pembaca layar | VoiceOver/TalkBack di halaman paket & formulir | Label dan pesan kesalahan dibacakan | **Manual** |
| M4 | Tablet | iPad / 768px | Tata letak 2 kolom rapi | **Manual** |

## B. Admin
| ID | Skenario | Hasil yang diharapkan | Otomatis |
|---|---|---|---|
| A1 | Akses tanpa login ke `/admin/*` & ekspor CSV; login dengan sandi salah | Dialihkan ke login; ditolak dengan pesan jelas | A1 |
| A2 | Login admin | Masuk ke Dasbor | A2 |
| A3 | Data minat | Data tampil, status → "Sudah dihubungi" + catatan tersimpan; CSV terunduh (BOM UTF-8, formula dinetralkan) | A3 |
| A4 | Pengaturan WA | Input tidak valid ditolak; nomor `0812…` tersimpan sebagai `62812…`; tombol WA publik memuat nomor, nama paket, URL | A4 |
| A5 | Ubah itinerary | Tambah hari + aktivitas, urutkan, hapus, pratinjau sebelum simpan → halaman publik sesuai urutan; judul hari kosong ditolak | A5 |
| A6 | Publikasi paket | Paket baru draf → 404 publik → pratinjau → terbitkan → tampil di daftar & filter → arsip → hilang → hapus (dialog konfirmasi, tombol batal berfungsi) | A6 |
| A7 | Artikel | Draf tidak tampil; terbitkan → tampil dengan subjudul & poin | A7 |
| A8 | Testimoni | Tidak bisa terbit tanpa konfirmasi keaslian; setelah terbit tampil di beranda | A8 |
| A9 | Logout | Akses admin tertutup lagi | A9 |
| M5 | Unggah foto | Unggah JPG < 2 MB → tampil; file > 2 MB / PDF ditolak dengan pesan | **Manual** |
| M6 | Admin di ponsel | Edit harga paket dari HP | **Manual** |

## C. Tahap 2 — jadwal, galeri, konten kepercayaan, konversi
| ID | Skenario | Hasil yang diharapkan | Otomatis |
|---|---|---|---|
| B1 | Halaman `/jadwal`, `/tentang`, `/faq`, `/ketentuan`, `/galeri` | Status 200, satu h1, ada di sitemap; izin usaha tidak tampil bila kosong | B1 |
| B2 | Filter jadwal (destinasi, bulan, tahun, durasi, harga, jenis) | Jumlah hasil sesuai; pesan kosong bila tidak ada; status yang belum diverifikasi tidak tampil | B2 |
| B3 | Admin jadwal | Validasi; tambah jadwal + harga + status tanpa verifikasi → status tersembunyi; centang verifikasi → "Hampir penuh" tampil di /jadwal & detail; tombol WA per jadwal memuat paket + tanggal; hapus dengan konfirmasi | B3 |
| B4 | Admin galeri | Alt wajib; foto tampil di /galeri; hapus dengan konfirmasi | B4 |
| B5 | Konten promosi & profil | Tautan `javascript:` ditolak; bar promo, ajakan beranda, langkah pemesanan, izin usaha, kebijakan pembayaran tampil; bar promo dimatikan & izin dikosongkan → hilang | B5 |
| B6 | Konversi di ponsel | Tombol WA mengambang tampil; CTA kartu memuat nama paket + URL; di detail paket tombol mengambang disembunyikan (ada tombol tetap); tanpa scroll horizontal | B6 |
| B7 | Formulir konsultasi beranda & jadwal pilihan | Terkirim; jadwal pilihan masuk pesan WA lanjutan, admin, dan CSV | B7 |
| A6 | (diperbarui) Paket baru dengan 2 jadwal | Jadwal kedua tampil di /jadwal dengan filter bulan/tahun | A6 |
| M7 | Tombol WA per jadwal di HP asli | WhatsApp terbuka dengan pesan berisi paket + tanggal | **Manual** |

## Hasil yang sudah dijalankan

Lihat bagian "Hasil" di bawah — diperbarui setiap kali UAT dijalankan.

## Hasil (dijalankan 11 Desember 2026, oleh Claude di lingkungan pengembangan)

**1. UAT otomatis — mode lokal, build produksi (`next build` + `next start`)**: **17/17 lulus**, 0 error konsol browser.
P1–P8 (publik, ponsel iPhone 13 & desktop 1366px) dan A1–A9 (admin) seperti tabel di atas. Bukti: `uat-artifacts/` (tangkapan layar, `contoh-ekspor.csv`, `hasil-uat.md`).

**2. Uji RLS Supabase** (`tests/integration/rls.test.ts`) pada image resmi `supabase/postgres` + PostgREST lokal: **6/6 lulus**.
- migrasi bisa dijalankan dua kali tanpa error; seed masuk (3 paket, 4 FAQ, pengaturan, bucket `media` 2 MB)
- publik hanya melihat paket terbit; draf hanya terlihat admin
- publik/pengguna non-admin tidak bisa ubah/hapus paket atau pengaturan
- publik bisa kirim formulir minat tetapi tidak bisa membacanya; status selain `baru`, tanpa persetujuan, atau nomor tidak valid ditolak database
- hanya admin (`admin_users`) yang bisa membaca/mengubah data minat dan pengaturan

**3. Aplikasi dalam mode Supabase** (Postgres + PostgREST lokal): semua halaman publik 200, data paket dari database tampil, formulir minat dari ponsel tersimpan di tabel `leads` lengkap dengan UTM.

**Belum diuji** (layanan Auth & Storage Supabase gagal diunduh karena batas registry Docker di lingkungan ini):
- login admin via Supabase Auth dan seluruh alur admin dalam mode Supabase (alur yang sama sudah lulus di mode lokal)
- unggah gambar ke Supabase Storage
- skenario manual M1–M6, dan semua hal setelah deploy (belum ada deployment)

Temuan yang diperbaiki selama pengujian:
1. Hash kata sandi berformat `scrypt$…` rusak karena Next.js mengekspansi `$` di file `.env` → format diganti `scrypt:…`.
2. Nomor WhatsApp berisi huruf diam-diam tersimpan kosong → kini ditolak dengan pesan.
3. Pesan "Tersimpan" di editor paket/artikel hilang karena editor dimuat ulang setelah simpan → diperbaiki.
4. Isian FAQ/testimoni/login terhapus saat validasi gagal (reset otomatis React 19) → isian kini dipertahankan.
5. Peringatan build: pelacakan berkas berlebihan (memperbesar bundle deploy) → jalur data dibuat statis.


## Hasil tahap 2 (dijalankan 12 Desember 2026, oleh Claude di lingkungan pengembangan)

- `npm run check`: typecheck + lint bersih, **unit test 12/12 lulus** (termasuk status jadwal hanya tampil bila diverifikasi, jadwal terdekat, harga per jadwal, normalisasi paket lama, 6 filter jadwal, validasi tanggal jadwal).
- `npm run build`: berhasil tanpa peringatan.
- **UAT otomatis (mode lokal, build produksi, data awal bersih): 24/24 skenario lulus, 0 error konsol** (P1–P8, A1–A9, B1–B7). Laporan: `uat-artifacts/hasil-uat.md`.
- Migrasi `20261211000000_init.sql` + `20261212000000_jadwal_galeri.sql` + `seed.sql` dijalankan **dua kali** di `supabase/postgres:17.12` tanpa error (idempoten). Diperiksa: peran `anon` bisa membaca galeri terbit, **ditolak** saat menambah foto galeri (RLS), dan tidak bisa mengubah jadwal paket (0 baris berubah).
- **Belum diuji:** aplikasi tahap 2 dalam mode Supabase penuh (login Supabase Auth & unggah ke Storage belum pernah diuji, sama seperti tahap 1), skenario manual M1–M7, dan deployment.
- Catatan: situs https://payungmadinah.id tidak bisa diakses dari lingkungan pengembangan (DNS diblokir). Struktur dibuat berdasarkan daftar konsep di brief, dengan desain, teks, dan aset orisinal.

## Hasil perbaikan keamanan (dijalankan 12 Desember 2026, oleh Claude di lingkungan pengembangan)

- `npm run check`: typecheck + lint bersih, **unit test 17/17 lulus** (baru: verifikasi Turnstile sukses/ditolak/gagal-tertutup, pembacaan IP, isi CSP & header keamanan).
- `npm run build` berhasil. **UAT otomatis 24/24 lulus, 0 error konsol** (build produksi, data awal bersih).
  - UAT ini menemukan bug baru pada pembatas login, yaitu email admin lokal selalu dianggap salah. Bug diperbaiki sebelum commit.
- **Pembatas login** (diuji langsung di browser): 5 kali salah ditolak dengan jeda ±1,5 detik. Percobaan ke-6 diblokir "Terlalu banyak percobaan". Login benar dari IP yang sama tetap berhasil.
- **Header keamanan**: CSP, HSTS, X-Frame-Options, nosniff, dan Permissions-Policy tampil di respons. Halaman admin dan publik dibuka tanpa error CSP di konsol.
- **`/api/status`**: publik hanya melihat `{ok, info}`, sedangkan admin yang login melihat rincian lengkap.
- **Database** (`supabase/postgres:17.12` + PostgREST, proyek disimulasikan tanpa hak bawaan seperti proyek produksi):
  - `setup-lengkap.sql` (4 migrasi + seed) dijalankan dua kali tanpa error.
  - Uji RLS **6/6 lulus**, mencakup:
    - insert langsung ke `leads` oleh publik ditolak;
    - `submit_lead` berhasil;
    - `status` tidak bisa disisipkan (tetap `baru`);
    - tanpa persetujuan atau nomor tidak valid ditolak;
    - kiriman ke-6 dari nomor yang sama dalam 10 menit ditolak `RATE_LIMIT`.
  - Kunci formulir: tanpa kunci atau kunci salah → ditolak (401); kunci benar → diterima. Skema `private` tidak bisa dibaca publik.
- **Turnstile**, dengan kunci uji resmi Cloudflare: server menolak kiriman tanpa token dengan pesan yang jelas. **Belum diuji:** widget asli dan verifikasi token sungguhan, karena domain Cloudflare diblokir di jaringan pengembangan. Perlu dicek setelah deploy (DEPLOYMENT.md langkah 5.2).
- **Belum diuji di situs live:** semua perubahan ini, karena situs Netlify dan Supabase tidak bisa diakses dari lingkungan pengembangan.

## Hasil tahap 3 — pengunjung iklan & kesiapan konten (12 Desember 2026, lingkungan pengembangan)

- `npm run check`: typecheck + lint bersih, **unit test 24/24 lulus**. Tes baru `public-content` memastikan:
  - tidak ada penanda `[PERLU DIKONFIRMASI]` di data paket/pengaturan yang dikirim ke publik;
  - itinerary contoh disembunyikan dan itinerary final tetap tampil;
  - artikel `[CONTOH]` & FAQ bertanda disembunyikan;
  - pesan WA "minta itinerary" memuat nama paket + URL.
- `npm run build` berhasil. **UAT otomatis 26/26 lulus, 0 error konsol** (build produksi, mode lokal, data awal bersih). Skenario baru:
  - **C1 (iPhone 13):**
    - ringkasan harga/tanggal/durasi terlihat di layar pertama tanpa tertutup bar WA;
    - tidak ada penanda konfirmasi di 10 halaman publik;
    - itinerary contoh Brunei tidak tampil, diganti kotak "sedang difinalkan" dengan WA berisi nama paket + URL;
    - bar WA tetap membawa nama paket + URL;
    - artikel contoh 404.
  - **C2 (admin):** halaman Kesiapan konten mendaftar itinerary Brunei & artikel contoh; pratinjau admin = tampilan publik + daftar kekurangan.
  - **P2** diperbarui: kartu paket pertama terlihat di layar pertama ponsel; filter dibuka lewat tombol.
  - **A5** diperbarui ke alur nyata: hapus penanda + hapus centang "itinerary contoh" → itinerary tampil publik.
- **Tidak dijalankan ulang:** uji RLS Supabase. Perubahan tahap ini tidak mengubah skema, migrasi, kebijakan RLS, atau cara menulis data.
- **Belum diuji:**
  - situs live, Deploy Preview Netlify, dan kedua situs referensi (domain-domainnya tidak dapat diakses dari jaringan pengembangan);
  - mode Supabase penuh (login Supabase Auth & unggah Storage), sama seperti sebelumnya.

## Hasil tahap 4 — poster, unggahan & tinjauan (12 Desember 2026, lingkungan pengembangan)

- `npm run check`: typecheck + lint bersih, **unit test 30/30 lulus**. Tes baru `poster-import`:
  - data 5 draf sesuai poster (harga per jadwal, durasi dari tanggal, harga coret UK kosong);
  - tidak ada nomor PPIU, klaim Google, atau nomor WA poster di kolom publik;
  - slug unik;
  - impor ulang tidak menimpa atau mengunggah ulang;
  - unggahan gagal → tidak ada draf;
  - poster tersembunyi/tanpa alt tidak dikirim ke publik.
- `npm run build` berhasil. File poster ikut dalam bundle fungsi admin (diperiksa di berkas jejak `.nft.json`).
- **UAT otomatis 28/28 lulus, 0 error konsol** (build produksi, mode lokal, data awal bersih). Skenario baru:
  - **D1:** impor 5 poster → 5 file tersimpan di penyimpanan lokal, 5 draf dibuat; draf 404 di publik dan tidak ada di /paket; paket UK lama tetap ada.
  - **D2:**
    - daftar tinjauan memuat catatan "350+ Google Reviews" & konflik; centang catatan berfungsi;
    - pratinjau ponsel (bingkai 390 px) menampilkan ringkasan & "belum dikonfirmasi", tanpa poster tersembunyi;
    - terbit tanpa konfirmasi → ditolak dan paket tetap 404; dengan konfirmasi → terbit;
    - di ponsel: tidak ada teks PPIU/Google; fasilitas tampil sebagai teks; 4 jadwal tampil; WA jadwal ke-2 memuat nama paket + "15–17 Januari 2027" + URL;
    - poster dapat diperbesar (gambar termuat) dan diunduh (200, image/webp); tidak ada scroll horizontal.
- Bug yang ditemukan dan diperbaiki selama UAT:
  - pratinjau ponsel kosong karena CSP `frame-src` belum mengizinkan situs sendiri;
  - gambar poster dalam tampilan besar tingginya 0 sehingga tidak terlihat;
  - draf poster tidak bisa terbit karena teks alternatif foto sampul kosong (kini diisi untuk ilustrasi umum + catatan "ganti foto sampul").
- **Uji RLS 9/9 lulus** (`supabase/postgres:17.12` + PostgREST, tanpa hak bawaan seperti proyek produksi; `setup-lengkap.sql` dijalankan dua kali tanpa error):
  - draf poster dengan `facilities_pending` tersimpan oleh admin, tidak terlihat publik, dan tidak bisa diterbitkan oleh anon/non-admin;
  - `package_review_items`: anon & non-admin tidak bisa membaca, menambah, atau mencentang; admin bisa;
  - kebijakan `storage.objects` proyek: anon & non-admin tidak bisa mengunggah/mengganti/menghapus; admin bisa mengunggah ke bucket `media` (tidak ke bucket lain) dan menghapus.
  - Uji ini menemukan bahwa kebijakan ubah/hapus Storage milik admin tidak pernah berlaku (tidak ada kebijakan SELECT), sehingga ditambahkan kebijakan "media: admin lihat".
- **Belum diuji:**
  - layanan Storage API & Auth Supabase asli: image Docker-nya gagal diunduh (batas registry). Tabel `storage.objects` di uji ini tiruan; yang diuji adalah kebijakan RLS proyek. Unggahan sungguhan ke Supabase Storage harus dicek di Deploy Preview (DEPLOYMENT.md, "Meninjau impor poster di preview");
  - Deploy Preview & situs live.

## Hasil revamp tampilan admin (13 Desember 2026, lingkungan pengembangan)

- Styling: proyek sudah memakai **Tailwind CSS 4** (konfigurasi CSS-first lewat `@theme` di `src/app/globals.css`, loader `@tailwindcss/turbopack`). Tidak ada pemasangan ulang; admin memakai Tailwind + kelas komponen `adm-*` yang hanya berlaku di dalam area admin.
- `npm run check`: typecheck + lint bersih, unit test 30/30 lulus. `npm run build` berhasil.
- **UAT otomatis 29/29 lulus, 0 error konsol** (build produksi, mode lokal, data awal bersih). Semua skenario lama (CRUD paket/itinerary/jadwal/artikel/FAQ/testimoni/galeri, data minat + CSV, pengaturan, impor poster, publikasi) tetap lulus. Skenario baru **E1**:
  - angka "Paket terbit" di Ringkasan = jumlah paket berstatus Terbit di daftar paket;
  - menu aktif ditandai (`aria-current`); menu samping bisa diciutkan/dilebarkan dan diingat setelah muat ulang;
  - tombol Tab pertama memfokuskan "Lewati ke konten"; menu akun terbuka dan tertutup dengan Esc;
  - tidak ada scroll horizontal di 9 halaman admin pada lebar 390 px (ponsel) dan 820 px (tablet);
  - di ponsel, drawer menu membuka halaman Permintaan konsultasi lalu tertutup otomatis.
- Bug yang ditemukan & diperbaiki: bar "Simpan" melebar 8 px di tablet; bar atas editor tertutup header; harga coret di Impor poster melebar di ponsel.
- **Belum diuji:** Deploy Preview Netlify dan mode Supabase penuh untuk tampilan baru (tidak ada perubahan pada data, skema, autentikasi, atau RLS).

## Hasil revamp admin v2 — mengikuti referensi layout (13 Desember 2026, lingkungan pengembangan)

Referensi: screenshot desain "Travel Agency Admin Dashboard" dari pengguna, dipakai sebagai acuan tata letak saja (tanpa logo, foto, ilustrasi, atau teks milik desainer). Warna tetap brand Kamtu.
- Header: judul halaman, kolom **Cari paket** (berfungsi: membuka daftar paket terfilter), **lonceng** = jumlah permintaan konsultasi berstatus Baru, nama + peran + menu akun.
- Menu samping: item aktif berbentuk pil biru tua, kartu "Cek tampilan pengunjung", tombol Keluar.
- Ringkasan memakai data nyata: kartu paket (foto, durasi, jadwal terdekat, harga) dengan urutan, kalender keberangkatan per bulan, status permintaan, paket paling diminati, grafik permintaan per bulan, keberangkatan terdekat (dengan jumlah permintaan per paket), dan aktivitas terbaru (permintaan masuk & paket diperbarui).
- **Tidak ditampilkan** karena datanya tidak ada (agar tidak terlihat seperti data asli): rating bintang, total pelanggan, pendapatan/earnings, persentase trip selesai/batal, nama admin pengubah, dan banner diskon.
- Warna batang grafik `#1569bb` lolos validator palet (lightness band, chroma, kontras). Grafik punya tooltip saat disorot dan tabel tersembunyi untuk pembaca layar.
- `npm run check`: unit test 30/30 lulus; build berhasil. **UAT otomatis 29/29 lulus, 0 error konsol.** E1 kini juga memeriksa: angka lonceng = angka "Permintaan baru", pencarian di header, navigasi bulan kalender, dan pilihan urutan kartu paket.
- Ditemukan & diperbaiki: grid Ringkasan melebar 215 px di ponsel; batang persentase tidak tampil.

## Hasil akun Admin/Manager & ganti kata sandi (13 Desember 2026, lingkungan pengembangan)

- `npm run check`: typecheck + lint bersih, **unit test 35/35 lulus**. Tes baru `akun.test.ts` mencakup: kebijakan kata sandi, akses halaman per peran, menu Manager tanpa Pengaturan/Pengguna, serta hash scrypt dan token sesi berversi.
- `npm run build` berhasil.
- **UAT otomatis 30/30 lulus, 0 error konsol** (build produksi, mode lokal, data awal bersih). Skenario baru **F1**:
  - Admin menambah Manager dengan kata sandi sementara. Kata sandi lemah dan email ganda ditolak; baris akun sendiri terkunci.
  - Manager login pertama hanya melihat "Buat kata sandi baru" (menu admin tidak tampil, halaman lain juga dialihkan ke sini). Konfirmasi yang tidak cocok ditolak; setelah disimpan, Manager masuk ke Ringkasan.
  - Menu Manager tanpa Pengaturan & Pengguna. Membuka kedua alamat itu langsung dialihkan dengan pesan "hanya untuk peran Admin". Permintaan konsultasi dan Paket tetap bisa dibuka.
  - Manager mengganti kata sandi: kata sandi saat ini yang salah ditolak; setelah berhasil, kata sandi lama tidak bisa dipakai login.
  - Admin mengubah peran Manager menjadi Admin (langsung berlaku), lalu **mencabut akses**: sesi yang sedang terbuka langsung berakhir dan login berikutnya ditolak.
  - Halaman Pengguna dan Akun saya ikut diperiksa tanpa scroll horizontal di 390 px dan 820 px (E1).
- **Uji RLS 12/12 lulus** (`supabase/postgres:17.12` + PostgREST v16 lokal; `setup-lengkap.sql` dijalankan dua kali tanpa error). Tes baru:
  - anon/pengguna non-admin/Manager tidak bisa melihat daftar pengguna atau memberi peran;
  - Manager bisa menulis paket dan membaca permintaan, tetapi **tidak bisa mengubah `site_settings`** dan tidak bisa menaikkan perannya sendiri;
  - `admin_users` tidak bisa ditulis langsung (bahkan oleh Admin);
  - Admin tidak bisa menurunkan atau mencabut dirinya sendiri;
  - tanda "wajib ganti kata sandi" bisa dihapus hanya oleh pemilik akun;
  - setelah akses dicabut, `is_admin()` bernilai false.
  - Catatan stack uji: fungsi `auth.uid()` bawaan image dasar diganti dengan definisi yang dipakai Supabase saat ini (membaca `request.jwt.claims`), dan kolom `email_confirmed_at` GoTrue ditambahkan.
- **Belum diuji:** login, undangan email, dan penggantian kata sandi melalui **Supabase Auth asli** (GoTrue tidak tersedia di lingkungan pengembangan). Juga belum diuji: pengiriman email undangan, halaman `/akun/undangan` dengan tautan sungguhan, Deploy Preview, dan situs live.

## Hasil konversi ponsel (13 Desember 2026, lingkungan pengembangan)
Perubahan: hero ponsel ringkas, banner cookie ringkas, tombol WA mengambang dinaikkan (tidak bertabrakan dengan badge Netlify), kolom opsional "Telepon kantor" (tautan `tel:`), dan kartu program per destinasi di beranda.
- `npm run check`: typecheck + lint bersih, unit test 43/43 lulus (termasuk tes baru tautan `tel:`). `npm run build` berhasil.
- **UAT otomatis 30/30 lulus, 0 error konsol** (build produksi, mode lokal, data awal bersih).
- Pengukuran layar pertama (build uji dengan banner cookie GA aktif dan nomor WA uji): tombol "Lihat Paket" dan "Tanya via WA" berada di atas banner cookie pada iPhone 13 (bawah tombol 417 px, banner mulai 561 px), iPhone SE (357 / 461 px), dan Galaxy S9+ (357 / 551 px). Tidak ada scroll ke samping. Tombol WA mengambang berjarak 80 px dari bawah.
- Ditemukan dan diperbaiki: tombol WA di hero tampil ganda di ponsel karena kelas `.btn` menimpa `hidden`.
- Kartu destinasi menampilkan harga mulai, jumlah paket/jadwal, rentang hari, dan maskapai yang diambil dari data paket terbit. Telepon kantor hanya tampil bila diisi admin.
- **Belum diuji:** Deploy Preview Netlify dan situs live.

## Hasil penyegaran gaya situs publik (13 Desember 2026, lingkungan pengembangan)
Perubahan tampilan saja: kepala bagian dengan label kecil, kartu bergaya lembut (sudut membulat, bayangan tipis), kartu ringkasan angka melayang di bawah hero, kartu paket baru (lokasi & durasi di atas foto, harga dalam panel, maksimal 3 fasilitas + "N lainnya"), kartu destinasi bergaya foto penuh, deretan kartu yang digeser ke samping di ponsel (paket, destinasi, artikel), serta daftar "Kenapa" dan "Cara pemesanan" yang lebih ringkas di ponsel. Data, admin, database, dan RLS tidak berubah.
- `npm run check`: typecheck + lint bersih, unit test 43/43 lulus. `npm run build` berhasil.
- **UAT otomatis 30/30 lulus, 0 error konsol** (build produksi, mode lokal, data awal bersih), termasuk pemeriksaan tidak ada scroll ke samping di ponsel.
- **Belum diuji:** Deploy Preview Netlify dan situs live, serta tampilan dengan foto asli (data lokal masih memakai ilustrasi).

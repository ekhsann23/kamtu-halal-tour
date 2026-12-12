# Deployment gratis (Rp0)

> **Catatan penting:** dari lingkungan kerja saat proyek ini dibuat, situs dokumentasi resmi Vercel, Supabase, Netlify, dan Cloudflare **tidak bisa diakses** (diblokir jaringan). Batas paket gratis di bawah berasal dari pengetahuan umum per 2025 dan **wajib dicek ulang** di halaman harga resmi sebelum dipakai:
> - https://supabase.com/pricing
> - https://vercel.com/docs/plans/hobby dan https://vercel.com/docs/limits
> - https://www.netlify.com/pricing/
>
> Tidak ada langkah di bawah yang membeli domain atau mengaktifkan layanan berbayar. Jangan memasukkan kartu kredit kecuali Anda memang memutuskan upgrade.

## Gambaran

```
Pengunjung ─► Hosting Next.js (Netlify / Vercel, domain bawaan *.netlify.app / *.vercel.app)
                    │  (kunci publik + sesi admin di cookie)
                    ▼
              Supabase Free: Postgres (RLS) + Auth (login admin) + Storage (bucket "media")
```

## Langkah 1 — Simpan kode di GitHub
1. Buat repositori **private** baru di GitHub (mis. `kamtu-halal-tour`).
2. Push folder proyek ini (sudah berupa repositori git dengan commit awal):
   ```bash
   git remote add origin https://github.com/<akun>/kamtu-halal-tour.git
   git push -u origin main
   ```

## Langkah 2 — Supabase (database, login admin, gambar)
Ikuti bagian "Menjalankan dengan Supabase" di README: buat proyek Free → jalankan `supabase/migrations/20261211000000_init.sql`, lalu `supabase/migrations/20261212000000_jadwal_galeri.sql`, lalu `supabase/seed.sql` di SQL Editor → buat user admin + matikan pendaftaran publik → masukkan user ke `admin_users`.

Pilih region terdekat dengan pengunjung (mis. Singapura).

## Langkah 3A — Hosting di Netlify (disarankan untuk situs bisnis dengan biaya Rp0)
1. Masuk https://app.netlify.com → **Add new site → Import an existing project → GitHub** → pilih repositori.
2. Netlify mendeteksi Next.js otomatis (build command `npm run build`). Biarkan default.
3. **Site configuration → Environment variables**, tambahkan:
   | Nama | Nilai |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://<nama-situs>.netlify.app` |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable/anon key Supabase |
4. Deploy. Ubah nama situs di **Site configuration → Change site name** agar domain bawaan mudah diingat, lalu perbarui `NEXT_PUBLIC_SITE_URL` dan deploy ulang.

## Langkah 3B — Alternatif: Vercel
1. https://vercel.com/new → Import repositori GitHub → Framework: Next.js (otomatis).
2. Tambahkan environment variable yang sama (dengan `NEXT_PUBLIC_SITE_URL=https://<proyek>.vercel.app`) → Deploy.

⚠️ **Risiko ketentuan:** sepengetahuan saya, paket **Hobby** Vercel ditujukan untuk penggunaan **pribadi non-komersial**. Situs promosi biro perjalanan termasuk penggunaan komersial, sehingga untuk produksi kemungkinan perlu paket Pro (berbayar). Vercel Hobby tetap cocok untuk pratinjau/uji. Cek ketentuan terbaru di halaman Vercel di atas.

## Langkah 4 — Setelah deploy
1. Buka `https://<domain>/admin/login`, masuk dengan akun admin Supabase.
2. Admin → **Pengaturan & kontak**: isi nomor WhatsApp resmi, sosial media, alamat.
3. Lengkapi data di [PERLU-DIKONFIRMASI.md](PERLU-DIKONFIRMASI.md).
4. Uji manual: M1 (tombol WA di HP), M2 (pratinjau tautan di WhatsApp), M5 (unggah foto) dari [UAT.md](UAT.md).
5. Untuk iklan, pakai tautan paket dengan UTM, mis.
   `https://<domain>/paket/<slug>?utm_source=instagram&utm_medium=ads&utm_campaign=lebaran2027` — sumbernya akan tercatat di Data minat.

## Batasan paket gratis (perlu dicek ulang — lihat catatan di atas)

| Layanan | Perkiraan batas Free (pengetahuan per 2025) | Yang terjadi bila terlampaui / risiko |
|---|---|---|
| **Supabase Free** | Database ±500 MB, file storage ±1 GB, egress ±5 GB/bulan, ±50.000 pengguna aktif bulanan Auth, maks. 2 proyek aktif | Tanpa kartu kredit tidak ditagih; layanan dibatasi. **Proyek dijeda setelah ±7 hari tanpa aktivitas** — situs akan error sampai di-*restore* dari dashboard (data tetap ada). Pengunjung rutin biasanya mencegah jeda. Tidak ada backup otomatis yang bisa diunduh di Free: ekspor CSV data minat secara berkala |
| **Netlify Free** | Kuota bulanan berbasis kredit/bandwidth & menit build | Situs dapat dijeda sampai periode berikutnya bila kuota habis (cek ketentuan terbaru) |
| **Vercel Hobby** | Kuota bulanan untuk bandwidth, eksekusi fungsi, dan optimasi gambar | Fitur dapat dihentikan sampai periode berikutnya; penggunaan komersial (lihat peringatan) |
| **Optimasi gambar** | Dihitung dari kuota hosting | Bila kuota habis set `NEXT_IMAGE_UNOPTIMIZED=true` |

Proyek ini hemat kuota: ilustrasi default berupa SVG ringan (tidak dioptimasi ulang), unggahan dibatasi 2 MB, dan tidak memakai layanan berbayar lain.

## Yang tidak bisa diselesaikan tanpa Anda
- Membuat akun & proyek Supabase, menyalin URL + publishable key ke hosting.
- Menghubungkan GitHub ke Netlify/Vercel (butuh login Anda).
- Membuat user admin di Supabase dan mengisi nomor WhatsApp resmi.

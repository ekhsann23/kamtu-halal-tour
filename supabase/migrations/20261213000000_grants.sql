-- Hak akses tabel eksplisit untuk peran Supabase.
--
-- Sebagian proyek Supabase baru TIDAK lagi memberi hak akses otomatis ke tabel di
-- skema public untuk peran `anon` (pengunjung) dan `authenticated` (pengguna login).
-- Tanpa ini, semua permintaan ditolak dengan error 42501 "permission denied for table …".
--
-- Hak akses di bawah hanya "pintu pertama". Baris mana yang boleh dibaca/diubah tetap
-- dibatasi oleh kebijakan RLS di migrasi sebelumnya (mis. pengunjung hanya melihat
-- paket terbit; hanya akun di admin_users yang bisa mengubah data).
-- Aman dijalankan ulang.

grant usage on schema public to anon, authenticated;

-- Mulai dari nol agar hak akses persis seperti yang dimaksud (idempoten).
revoke all on public.admin_users, public.site_settings, public.packages, public.articles,
  public.faqs, public.testimonials, public.leads, public.gallery_items
  from anon, authenticated;

-- Pengunjung (anon): baca konten publik + kirim formulir minat. Tidak bisa membaca data minat.
grant select on public.site_settings, public.packages, public.articles, public.faqs,
  public.testimonials, public.gallery_items to anon;
grant insert on public.leads to anon;

-- Pengguna login (authenticated): RLS hanya mengizinkan admin yang terdaftar untuk menulis.
grant select, insert, update, delete on public.site_settings, public.packages, public.articles,
  public.faqs, public.testimonials, public.gallery_items, public.leads to authenticated;
grant select on public.admin_users to authenticated;

-- Fungsi pemeriksa admin dipakai saat login dan oleh kebijakan RLS.
grant execute on function public.is_admin() to anon, authenticated;

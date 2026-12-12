-- ============================================================================
-- Poster paket & catatan tinjauan admin.
-- Aman dijalankan berulang (idempoten). Tidak mengubah/menghapus data yang ada.
-- ============================================================================

-- 1) Fasilitas yang belum dikonfirmasi (ditampilkan sebagai "tanyakan ke tim kami").
--    Data galeri (foto/poster, caption, urutan, tampil publik) disimpan di kolom JSON
--    `gallery` yang sudah ada — tidak perlu kolom baru.
alter table public.packages add column if not exists facilities_pending text[] not null default '{}';

-- 2) Catatan tinjauan per paket: KHUSUS ADMIN. Dipisah dari tabel packages agar catatan
--    internal (mis. "verifikasi nomor PPIU", "cek klaim ulasan") tidak pernah terbaca publik.
create table if not exists public.package_review_items (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete cascade,
  text text not null check (char_length(text) between 3 and 500),
  done boolean not null default false,
  source text not null default '' check (char_length(source) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists package_review_items_pkg_idx on public.package_review_items (package_id, created_at);
alter table public.package_review_items enable row level security;

drop policy if exists "tinjauan: hanya admin" on public.package_review_items;
create policy "tinjauan: hanya admin" on public.package_review_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.package_review_items from public, anon, authenticated;
grant select, insert, update, delete on public.package_review_items to authenticated;

-- 3) Storage: pastikan kebijakan bucket "media" ada (dibuat di migrasi awal).
--    Publik hanya bisa MEMBACA file lewat URL publik; unggah/ubah/hapus hanya admin.
--    (Tidak ada perubahan di sini — lihat 20261211000000_init.sql.)

-- Storage: kebijakan ubah/hapus milik admin hanya berlaku bila admin juga bisa "melihat" baris
-- objeknya (UPDATE/DELETE dengan WHERE memakai kebijakan SELECT). File tetap dibaca publik lewat
-- URL publik bucket; kebijakan ini tidak membuka daftar file ke publik.
drop policy if exists "media: admin lihat" on storage.objects;
create policy "media: admin lihat" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_admin());

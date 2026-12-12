-- Tahap 2: jadwal keberangkatan berganda, galeri destinasi, jadwal pilihan di formulir minat.
-- Jalankan SETELAH 20261211000000_init.sql. Aman dijalankan ulang.

-- Jadwal keberangkatan disimpan per paket (urutan & isi dikelola dari editor paket / menu Jadwal).
alter table public.packages add column if not exists departures jsonb not null default '[]'::jsonb;
alter table public.packages drop constraint if exists packages_departures_is_array;
alter table public.packages add constraint packages_departures_is_array check (jsonb_typeof(departures) = 'array');

-- Paket lama: ubah tanggal tunggal menjadi satu jadwal (status kosong = tidak ditampilkan).
update public.packages
set departures = jsonb_build_array(jsonb_build_object(
  'id', 'j1', 'start_date', start_date, 'end_date', coalesce(end_date, start_date),
  'price', null, 'price_original', null, 'status', null, 'status_verified', false, 'seats_note', '', 'note', ''))
where departures = '[]'::jsonb and start_date is not null;

-- Jadwal pilihan pada formulir minat
alter table public.leads add column if not exists departure_label text not null default '';
alter table public.leads drop constraint if exists leads_departure_label_len;
alter table public.leads add constraint leads_departure_label_len check (char_length(departure_label) <= 120);

-- Galeri destinasi
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  url text not null check (char_length(url) between 1 and 500),
  alt text not null default '',
  caption text not null default '',
  destination text not null default '',
  sort_order int not null default 0,
  is_published boolean not null default true
);
alter table public.gallery_items enable row level security;
drop policy if exists "gallery: baca yang terbit" on public.gallery_items;
create policy "gallery: baca yang terbit" on public.gallery_items for select to anon, authenticated
  using (is_published or public.is_admin());
drop policy if exists "gallery: admin tulis" on public.gallery_items;
create policy "gallery: admin tulis" on public.gallery_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

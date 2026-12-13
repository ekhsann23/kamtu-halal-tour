-- =====================================================================
-- SETUP LENGKAP DATABASE KAMTU HALAL TOUR (dibuat otomatis — jangan diedit)
-- Jalankan SEKALI di Supabase → SQL Editor → New query → tempel → Run.
-- Aman dijalankan ulang (idempoten). Sumber: supabase/migrations/*.sql + supabase/seed.sql
-- Dibuat ulang dengan: npm run db:setup-sql
-- =====================================================================

-- ---------- supabase/migrations/20261211000000_init.sql ----------
-- Kamtu Halal Tour — skema awal
-- Jalankan di Supabase: SQL Editor → tempel seluruh isi file ini → Run.
-- Aman dijalankan ulang (idempotent) untuk tabel/kebijakan.

create extension if not exists pgcrypto;

-- ============ Admin ============
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admin_users: lihat diri sendiri" on public.admin_users;
create policy "admin_users: lihat diri sendiri" on public.admin_users
  for select to authenticated using (user_id = auth.uid());

-- updated_at otomatis
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============ Pengaturan situs ============
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop trigger if exists site_settings_touch on public.site_settings;
create trigger site_settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();

drop policy if exists "settings: baca publik" on public.site_settings;
create policy "settings: baca publik" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "settings: admin tulis" on public.site_settings;
create policy "settings: admin tulis" on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============ Paket ============
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 3 and 160),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_promoted boolean not null default false,
  sort_order int not null default 0,
  trip_type text not null default '',
  edition_label text not null default '',
  region text not null default '',
  destinations text[] not null default '{}',
  cities text[] not null default '{}',
  summary text not null default '',
  description text not null default '',
  cover_image text not null default '',
  cover_alt text not null default '',
  gallery jsonb not null default '[]'::jsonb,
  start_date date,
  end_date date,
  duration_days int check (duration_days is null or duration_days between 1 and 90),
  departure_city text not null default '',
  price_from bigint check (price_from is null or price_from >= 0),
  price_original bigint check (price_original is null or price_original >= 0),
  price_note text not null default '',
  price_tiers jsonb not null default '[]'::jsonb,
  airline text not null default '',
  flight_info text not null default '',
  baggage text not null default '',
  hotel_info text not null default '',
  transport_info text not null default '',
  tour_leader_info text not null default '',
  documents_info text not null default '',
  payment_terms text not null default '',
  includes text[] not null default '{}',
  excludes text[] not null default '{}',
  prayer_info text not null default '',
  halal_food_info text not null default '',
  muslim_friendly_notes text not null default '',
  terms text not null default '',
  itinerary jsonb not null default '[]'::jsonb,
  itinerary_is_sample boolean not null default false,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists packages_status_idx on public.packages (status, start_date);
alter table public.packages enable row level security;
drop trigger if exists packages_touch on public.packages;
create trigger packages_touch before update on public.packages
  for each row execute function public.touch_updated_at();

drop policy if exists "packages: baca yang terbit" on public.packages;
create policy "packages: baca yang terbit" on public.packages for select to anon, authenticated
  using (status = 'published' or public.is_admin());
drop policy if exists "packages: admin tulis" on public.packages;
create policy "packages: admin tulis" on public.packages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============ Artikel ============
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 3 and 160),
  excerpt text not null default '',
  content text not null default '',
  cover_image text not null default '',
  cover_alt text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.articles enable row level security;
drop trigger if exists articles_touch on public.articles;
create trigger articles_touch before update on public.articles
  for each row execute function public.touch_updated_at();

drop policy if exists "articles: baca yang terbit" on public.articles;
create policy "articles: baca yang terbit" on public.articles for select to anon, authenticated
  using (status = 'published' or public.is_admin());
drop policy if exists "articles: admin tulis" on public.articles;
create policy "articles: admin tulis" on public.articles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============ FAQ ============
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 3 and 300),
  answer text not null default '',
  sort_order int not null default 0,
  is_published boolean not null default true
);
alter table public.faqs enable row level security;
drop policy if exists "faqs: baca yang terbit" on public.faqs;
create policy "faqs: baca yang terbit" on public.faqs for select to anon, authenticated
  using (is_published or public.is_admin());
drop policy if exists "faqs: admin tulis" on public.faqs;
create policy "faqs: admin tulis" on public.faqs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============ Testimoni (hanya isi dengan testimoni nyata + izin pelanggan) ============
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  origin text not null default '',
  trip text not null default '',
  content text not null,
  sort_order int not null default 0,
  is_published boolean not null default false
);
alter table public.testimonials enable row level security;
drop policy if exists "testimonials: baca yang terbit" on public.testimonials;
create policy "testimonials: baca yang terbit" on public.testimonials for select to anon, authenticated
  using (is_published or public.is_admin());
drop policy if exists "testimonials: admin tulis" on public.testimonials;
create policy "testimonials: admin tulis" on public.testimonials for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============ Formulir minat / kontak ============
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null default 'minat' check (kind in ('minat', 'kontak')),
  name text not null check (char_length(name) between 2 and 100),
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{9,15}$'),
  participants int check (participants is null or participants between 1 and 100),
  package_id uuid references public.packages (id) on delete set null,
  package_title text not null default '' check (char_length(package_title) <= 200),
  message text not null default '' check (char_length(message) <= 2000),
  consent boolean not null check (consent),
  source_url text not null default '' check (char_length(source_url) <= 500),
  utm_source text not null default '' check (char_length(utm_source) <= 100),
  utm_medium text not null default '' check (char_length(utm_medium) <= 100),
  utm_campaign text not null default '' check (char_length(utm_campaign) <= 150),
  status text not null default 'baru' check (status in ('baru', 'dihubungi', 'follow_up', 'deal', 'batal')),
  admin_note text not null default ''
);
create index if not exists leads_created_idx on public.leads (created_at desc);
alter table public.leads enable row level security;

drop policy if exists "leads: publik kirim" on public.leads;
create policy "leads: publik kirim" on public.leads for insert to anon, authenticated
  with check (status = 'baru' and admin_note = '' and consent);
drop policy if exists "leads: admin baca" on public.leads;
create policy "leads: admin baca" on public.leads for select to authenticated using (public.is_admin());
drop policy if exists "leads: admin ubah" on public.leads;
create policy "leads: admin ubah" on public.leads for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "leads: admin hapus" on public.leads;
create policy "leads: admin hapus" on public.leads for delete to authenticated using (public.is_admin());

-- ============ Penyimpanan gambar ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media: admin unggah" on storage.objects;
create policy "media: admin unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media: admin ubah" on storage.objects;
create policy "media: admin ubah" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media: admin hapus" on storage.objects;
create policy "media: admin hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- ---------- supabase/migrations/20261212000000_jadwal_galeri.sql ----------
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

-- ---------- supabase/migrations/20261213000000_grants.sql ----------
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

-- ---------- supabase/migrations/20261214000000_anti_spam.sql ----------
-- Anti-spam formulir minat.
--
-- Sebelumnya pengunjung (peran anon) boleh INSERT langsung ke tabel leads lewat API
-- Supabase, sehingga orang bisa mengirim data sampah tanpa melewati website
-- (honeypot, Turnstile, dan batas kirim di aplikasi terlewati).
--
-- Sekarang:
--   1. INSERT langsung ke leads DITUTUP untuk anon/authenticated.
--   2. Satu-satunya jalan masuk adalah fungsi public.submit_lead(), yang:
--      - membatasi 5 kiriman per nomor WhatsApp per 10 menit, dan 100 kiriman total per 10 menit;
--      - (opsional) mewajibkan "kunci formulir" yang hanya diketahui server website.
--        Kunci disimpan di skema private (tidak bisa dibaca lewat API) dan diaktifkan
--        dengan langkah di docs/DEPLOYMENT.md ("Mengaktifkan kunci formulir").
-- Aman dijalankan ulang.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.config (
  key text primary key,
  value text not null
);
revoke all on private.config from public, anon, authenticated;

create index if not exists leads_whatsapp_created_idx on public.leads (whatsapp, created_at desc);

create or replace function public.submit_lead(p jsonb, p_secret text default '')
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_secret text;
  v_wa text := coalesce(p ->> 'whatsapp', '');
begin
  select value into v_secret from private.config where key = 'lead_secret';
  if coalesce(v_secret, '') <> '' and coalesce(p_secret, '') <> v_secret then
    raise exception 'Kiriman formulir ditolak' using errcode = '42501';
  end if;

  if (select count(*) from public.leads
      where whatsapp = v_wa and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'RATE_LIMIT: terlalu banyak pengiriman dari nomor ini' using errcode = 'P0001';
  end if;
  if (select count(*) from public.leads where created_at > now() - interval '10 minutes') >= 100 then
    raise exception 'RATE_LIMIT: terlalu banyak pengiriman' using errcode = 'P0001';
  end if;

  -- status & admin_note memakai nilai bawaan ('baru', ''); semua CHECK di tabel tetap berlaku.
  insert into public.leads (
    kind, name, whatsapp, participants, package_id, package_title, message, consent,
    source_url, utm_source, utm_medium, utm_campaign, departure_label
  ) values (
    coalesce(nullif(p ->> 'kind', ''), 'minat'),
    coalesce(p ->> 'name', ''),
    v_wa,
    nullif(p ->> 'participants', '')::int,
    nullif(p ->> 'package_id', '')::uuid,
    coalesce(p ->> 'package_title', ''),
    coalesce(p ->> 'message', ''),
    coalesce((p ->> 'consent')::boolean, false),
    coalesce(p ->> 'source_url', ''),
    coalesce(p ->> 'utm_source', ''),
    coalesce(p ->> 'utm_medium', ''),
    coalesce(p ->> 'utm_campaign', ''),
    coalesce(p ->> 'departure_label', '')
  );
end;
$$;

revoke all on function public.submit_lead(jsonb, text) from public;
grant execute on function public.submit_lead(jsonb, text) to anon, authenticated;

-- Tutup jalan pintas: tidak ada lagi INSERT langsung ke tabel leads.
revoke insert on public.leads from anon, authenticated;
drop policy if exists "leads: publik kirim" on public.leads;

-- ---------- supabase/migrations/20261215000000_poster_tinjauan.sql ----------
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

-- ---------- supabase/migrations/20261216000000_peran_akun.sql ----------
-- Peran akun admin dan pengelolaan pengguna.
--
-- * Kolom role di admin_users: 'admin' (akses penuh) atau 'manager' (konten & permintaan).
--   Akun yang SUDAH ada otomatis menjadi 'admin', jadi tidak ada yang kehilangan akses.
-- * public.is_admin() TIDAK diubah: tetap berarti "akun staf terdaftar" (admin atau
--   manager). Semua kebijakan RLS konten (paket, artikel, FAQ, galeri, permintaan, dst.)
--   tetap sama persis.
-- * Yang diperketat: menulis site_settings (nomor WhatsApp, kontak, brand) dan mengelola
--   pengguna kini hanya untuk role 'admin'.
-- * Daftar pengguna, pemberian peran, dan pencabutan akses hanya lewat fungsi di bawah,
--   yang memeriksa sendiri bahwa pemanggil adalah admin. Tabel admin_users tetap tidak
--   bisa ditulis langsung oleh pengguna login.
-- Aman dijalankan ulang.

alter table public.admin_users add column if not exists role text not null default 'admin';
alter table public.admin_users add column if not exists must_change_password boolean not null default false;
alter table public.admin_users add column if not exists added_by uuid references auth.users (id) on delete set null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'admin_users_role_check') then
    alter table public.admin_users add constraint admin_users_role_check check (role in ('admin', 'manager'));
  end if;
end $$;

-- Admin penuh (bukan manager).
create or replace function public.is_full_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid() and role = 'admin');
$$;
revoke all on function public.is_full_admin() from public;
grant execute on function public.is_full_admin() to anon, authenticated;

-- Peran & status akun sendiri (dipakai aplikasi setelah login).
create or replace function public.my_admin_profile()
returns table (role text, must_change_password boolean)
language sql
stable
security definer
set search_path = public
as $$
  select a.role, a.must_change_password from public.admin_users a where a.user_id = auth.uid();
$$;
revoke all on function public.my_admin_profile() from public;
grant execute on function public.my_admin_profile() to authenticated;

-- Dipanggil setelah pengguna berhasil mengganti kata sandinya sendiri.
create or replace function public.mark_password_changed()
returns void
language sql
volatile
security definer
set search_path = public
as $$
  update public.admin_users set must_change_password = false where user_id = auth.uid();
$$;
revoke all on function public.mark_password_changed() from public;
grant execute on function public.mark_password_changed() to authenticated;

-- Daftar akun admin/manager beserta emailnya. Hanya admin.
create or replace function public.admin_list_users()
returns table (
  user_id uuid,
  email text,
  role text,
  must_change_password boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  confirmed boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_full_admin() then
    raise exception 'Hanya admin yang dapat melihat daftar pengguna.' using errcode = '42501';
  end if;
  return query
    select a.user_id, u.email::text, a.role, a.must_change_password, a.created_at, u.last_sign_in_at,
           (u.email_confirmed_at is not null)
    from public.admin_users a
    join auth.users u on u.id = a.user_id
    order by a.created_at;
end;
$$;
revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

-- Memberi akses admin/manager ke akun Supabase Auth yang sudah ada (dicari dari email).
-- Mengembalikan user_id, atau null bila belum ada akun dengan email itu.
create or replace function public.admin_grant_role(p_email text, p_role text, p_must_change boolean default false)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.is_full_admin() then
    raise exception 'Hanya admin yang dapat menambah pengguna.' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('admin', 'manager') then
    raise exception 'Peran tidak valid.' using errcode = '22023';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if v_id is null then
    return null;
  end if;
  if exists (select 1 from public.admin_users where user_id = v_id) then
    raise exception 'Akun ini sudah terdaftar. Ubah perannya dari daftar pengguna.' using errcode = '23505';
  end if;
  insert into public.admin_users (user_id, role, must_change_password, added_by)
  values (v_id, p_role, coalesce(p_must_change, false), auth.uid());
  return v_id;
end;
$$;
revoke all on function public.admin_grant_role(text, text, boolean) from public;
grant execute on function public.admin_grant_role(text, text, boolean) to authenticated;

-- Mengubah peran pengguna lain. Akun sendiri tidak bisa diubah, sehingga selalu
-- tersisa minimal satu admin (yang memanggil fungsi ini).
create or replace function public.admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not public.is_full_admin() then
    raise exception 'Hanya admin yang dapat mengubah peran.' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('admin', 'manager') then
    raise exception 'Peran tidak valid.' using errcode = '22023';
  end if;
  if p_user = auth.uid() then
    raise exception 'Peran akun sendiri tidak dapat diubah.' using errcode = '22023';
  end if;
  update public.admin_users set role = p_role where user_id = p_user;
  if not found then
    raise exception 'Pengguna tidak ditemukan.' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.admin_set_role(uuid, text) from public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- Mencabut akses admin/manager. Akun Supabase Auth-nya tidak dihapus (hapus manual di
-- dashboard Supabase bila perlu). Akun sendiri tidak bisa dicabut.
create or replace function public.admin_remove_user(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not public.is_full_admin() then
    raise exception 'Hanya admin yang dapat mencabut akses.' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'Akses akun sendiri tidak dapat dicabut.' using errcode = '22023';
  end if;
  delete from public.admin_users where user_id = p_user;
  if not found then
    raise exception 'Pengguna tidak ditemukan.' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.admin_remove_user(uuid) from public;
grant execute on function public.admin_remove_user(uuid) to authenticated;

-- Pengaturan situs (brand, nomor WhatsApp, kontak) hanya bisa diubah admin penuh.
drop policy if exists "settings: admin tulis" on public.site_settings;
create policy "settings: admin tulis" on public.site_settings for all to authenticated
  using (public.is_full_admin()) with check (public.is_full_admin());

-- admin_users tetap hanya bisa dibaca baris milik sendiri; penulisan hanya lewat fungsi di atas.
revoke insert, update, delete on public.admin_users from anon, authenticated;

-- ---------- supabase/migrations/20261217000000_seo_marketing.sql ----------
-- SEO & pemasaran (aditif — TIDAK menghapus/mengubah data yang ada). Aman dijalankan ulang.
--
-- 1. packages: gambar SEO (og:image) dan canonical khusus (opsional).
-- 2. articles: kategori + penanggung jawab konten.
-- 3. leads: atribusi sumber kunjungan (utm_content, utm_term, gclid, landing page, referrer).
-- 4. submit_lead(): ikut menyimpan kolom atribusi baru. Batas kirim & kunci formulir tetap sama.
--
-- Website versi baru tetap berjalan bila migrasi ini BELUM dijalankan (kolom baru diabaikan),
-- tetapi gambar SEO/canonical/kategori/atribusi baru baru tersimpan setelah migrasi dijalankan.

-- ============ Paket ============
alter table public.packages add column if not exists seo_image text not null default '';
alter table public.packages add column if not exists canonical_url text not null default '';
do $$ begin
  alter table public.packages add constraint packages_seo_image_len check (char_length(seo_image) <= 500);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.packages add constraint packages_canonical_len check (char_length(canonical_url) <= 500);
exception when duplicate_object then null; end $$;

-- ============ Artikel ============
alter table public.articles add column if not exists category text not null default '';
alter table public.articles add column if not exists author_name text not null default '';
do $$ begin
  alter table public.articles add constraint articles_category_len check (char_length(category) <= 80);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.articles add constraint articles_author_len check (char_length(author_name) <= 120);
exception when duplicate_object then null; end $$;

-- ============ Leads: atribusi sumber ============
alter table public.leads add column if not exists utm_content text not null default '';
alter table public.leads add column if not exists utm_term text not null default '';
alter table public.leads add column if not exists gclid text not null default '';
alter table public.leads add column if not exists landing_page text not null default '';
alter table public.leads add column if not exists referrer text not null default '';
do $$ begin
  alter table public.leads add constraint leads_attr_len check (
    char_length(utm_content) <= 150 and char_length(utm_term) <= 150 and char_length(gclid) <= 200
    and char_length(landing_page) <= 500 and char_length(referrer) <= 300
  );
exception when duplicate_object then null; end $$;

create or replace function public.submit_lead(p jsonb, p_secret text default '')
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_secret text;
  v_wa text := coalesce(p ->> 'whatsapp', '');
begin
  select value into v_secret from private.config where key = 'lead_secret';
  if coalesce(v_secret, '') <> '' and coalesce(p_secret, '') <> v_secret then
    raise exception 'Kiriman formulir ditolak' using errcode = '42501';
  end if;

  if (select count(*) from public.leads
      where whatsapp = v_wa and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'RATE_LIMIT: terlalu banyak pengiriman dari nomor ini' using errcode = 'P0001';
  end if;
  if (select count(*) from public.leads where created_at > now() - interval '10 minutes') >= 100 then
    raise exception 'RATE_LIMIT: terlalu banyak pengiriman' using errcode = 'P0001';
  end if;

  insert into public.leads (
    kind, name, whatsapp, participants, package_id, package_title, message, consent,
    source_url, utm_source, utm_medium, utm_campaign, departure_label,
    utm_content, utm_term, gclid, landing_page, referrer
  ) values (
    coalesce(nullif(p ->> 'kind', ''), 'minat'),
    coalesce(p ->> 'name', ''),
    v_wa,
    nullif(p ->> 'participants', '')::int,
    nullif(p ->> 'package_id', '')::uuid,
    coalesce(p ->> 'package_title', ''),
    coalesce(p ->> 'message', ''),
    coalesce((p ->> 'consent')::boolean, false),
    coalesce(p ->> 'source_url', ''),
    coalesce(p ->> 'utm_source', ''),
    coalesce(p ->> 'utm_medium', ''),
    coalesce(p ->> 'utm_campaign', ''),
    coalesce(p ->> 'departure_label', ''),
    coalesce(p ->> 'utm_content', ''),
    coalesce(p ->> 'utm_term', ''),
    coalesce(p ->> 'gclid', ''),
    coalesce(p ->> 'landing_page', ''),
    coalesce(p ->> 'referrer', '')
  );
end;
$$;

revoke all on function public.submit_lead(jsonb, text) from public;
grant execute on function public.submit_lead(jsonb, text) to anon, authenticated;

-- ---------- supabase/seed.sql (data awal) ----------
-- Jalankan SETELAH semua file di supabase/migrations.
-- Dibuat otomatis oleh scripts/generate-seed-sql.ts. Data CONTOH/awal dari poster — tinjau sebelum dipakai.

insert into public.site_settings (id, data) values (1, '{"brand_name":"Kamtu Halal Tour","site_title":"Kamtu Halal Tour | Open Trip Halal Brunei, Asia, Eropa & Turki","tagline":"Liburan nyaman, salat terjaga.","logo_url":"/brand/kamtu-logo.png","whatsapp_number":"","whatsapp_display":"","whatsapp_greeting":"Assalamu''alaikum Kamtu Halal Tour, saya ingin konsultasi paket perjalanan.","instagram_url":"https://www.instagram.com/kamtu.halaltour/","facebook_url":"","tiktok_url":"","youtube_url":"","email":"","address":"","maps_url":"","operating_hours":"","hero_title":"Liburan nyaman ke luar negeri, salat tetap terjaga","hero_subtitle":"Open trip ke Brunei, Asia, dan Eropa bersama tour leader. Pilih paket, lalu konsultasikan langsung dengan tim kami lewat WhatsApp.","hero_image":"/images/destinasi/hero.svg","hero_badges":["Brunei Darussalam","Inggris","Jepang","Turki"],"highlights":[{"title":"Didampingi tour leader","description":"Paket yang sedang dibuka saat ini sudah termasuk tour leader selama perjalanan."},{"title":"#SholatTerjaga","description":"Kami merencanakan perjalanan dengan memperhatikan waktu ibadah. Detail per paket dapat ditanyakan ke tim kami."},{"title":"Fasilitas jelas sejak awal","description":"Setiap paket mencantumkan tanggal, harga, maskapai, bagasi, dan fasilitas yang termasuk."},{"title":"Konsultasi langsung","description":"Tanyakan detail paket lewat WhatsApp atau tinggalkan data Anda, tim kami akan menghubungi."}],"price_disclaimer":"Harga, jadwal, dan ketersediaan kursi dapat berubah sewaktu-waktu. Konfirmasikan kembali kepada tim kami sebelum melakukan pembayaran.","consent_text":"Saya setuju data kontak saya (nama dan nomor WhatsApp) digunakan oleh Kamtu Halal Tour untuk menghubungi saya terkait paket ini, sesuai Kebijakan Privasi.","privacy_policy":"","promo_enabled":true,"promo_text":"Open trip Edisi Lebaran 2027 ke Brunei & Inggris sudah dibuka.","promo_link":"/jadwal","cta_title":"Masih bingung pilih paket?","cta_text":"Ceritakan rencana Anda — jumlah peserta, waktu cuti, dan destinasi impian. Tim kami bantu carikan pilihan yang pas.","company_profile":"Kamtu Halal Tour (Kamtu Tour & Travel) menyelenggarakan open trip ke luar negeri untuk keluarga, pasangan, dan rombongan Muslim Indonesia, dengan perhatian pada waktu ibadah dan kenyamanan perjalanan. [PERLU DIKONFIRMASI] — lengkapi profil, tahun berdiri, dan alamat kantor.","company_legal_name":"","company_license":"","booking_steps":[{"title":"Pilih paket & jadwal","description":"Bandingkan tanggal, harga, dan fasilitas di halaman paket atau jadwal keberangkatan."},{"title":"Konsultasi","description":"Chat via WhatsApp atau isi formulir. Tim kami menjelaskan ketersediaan kursi dan detail perjalanan."},{"title":"Daftar & bayar uang muka","description":"Kirim data peserta dan lakukan pembayaran sesuai ketentuan [PERLU DIKONFIRMASI]."},{"title":"Persiapan & berangkat","description":"Kami informasikan dokumen, perlengkapan, dan jadwal kumpul sebelum keberangkatan."}],"travel_process":[{"title":"Sebelum berangkat","description":"Pengumpulan dokumen, informasi itinerary final, dan briefing perjalanan [PERLU DIKONFIRMASI]."},{"title":"Selama perjalanan","description":"Didampingi tour leader sesuai fasilitas paket. Waktu ibadah diperhatikan dalam penyusunan jadwal."},{"title":"Setelah pulang","description":"Dokumentasi perjalanan untuk paket yang mencantumkan fasilitas dokumentasi [PERLU DIKONFIRMASI]."}],"halal_service_info":"Kami menyusun perjalanan dengan memperhatikan waktu salat dan pilihan makanan halal. Rincian per paket (lokasi salat, jenis makanan) dicantumkan di halaman paket bila sudah tersedia. [PERLU DIKONFIRMASI]","assistance_info":"Paket yang sedang dibuka saat ini sudah termasuk tour leader. Fasilitas lain berbeda per paket — lihat daftar \"Termasuk\" di masing-masing paket.","payment_policy":"[PERLU DIKONFIRMASI] Jelaskan besaran uang muka, batas pelunasan, dan metode pembayaran resmi.","seo_home_description":"","destination_pages":[],"cancellation_policy":"[PERLU DIKONFIRMASI] Jelaskan ketentuan pembatalan, pengembalian dana, dan penggantian peserta."}'::jsonb) on conflict (id) do nothing;

insert into public.packages (status, seo_image, canonical_url, trip_type, gallery, price_tiers, departure_city, price_note, airline, flight_info, baggage, documents_info, payment_terms, excludes, prayer_info, halal_food_info, muslim_friendly_notes, terms, itinerary_is_sample, facilities_pending, description, id, slug, title, is_promoted, sort_order, edition_label, region, destinations, cities, summary, cover_image, cover_alt, start_date, end_date, duration_days, departures, price_from, price_original, hotel_info, transport_info, tour_leader_info, includes, itinerary, seo_title, seo_description) values ('published', '', '', 'Open Trip', '[]'::jsonb, '[]'::jsonb, '[PERLU DIKONFIRMASI]', 'Harga promo dari poster. Tipe kamar dan ketentuan harga [PERLU DIKONFIRMASI]', 'Royal Brunei Airlines', 'Rute dan jadwal penerbangan [PERLU DIKONFIRMASI]', 'Bagasi 20 kg', 'Paspor dan dokumen perjalanan yang diperlukan [PERLU DIKONFIRMASI]', '[PERLU DIKONFIRMASI] — uang muka, pelunasan, dan kebijakan pembatalan.', '{}'::text[], '', '', '', '', true, '{}'::text[], '', '6a1f3e1e-0b5d-4d0c-9a01-000000000001', 'brunei-darussalam-edisi-lebaran-open-house-maret-2027', 'Brunei Darussalam — Edisi Lebaran + Open House', true, 1, 'Edisi Lebaran + Open House', 'Asia Tenggara', array['Brunei Darussalam']::text[], array['Bandar Seri Begawan']::text[], 'Liburan singkat 3 hari di Bandar Seri Begawan pada momen Lebaran, termasuk tiket museum, private bus, dan tour leader.', '/images/destinasi/brunei.svg', 'Ilustrasi masjid berkubah emas di tepi air, Bandar Seri Begawan', '2027-03-19', '2027-03-21', 3, '[{"id":"j1","start_date":"2027-03-19","end_date":"2027-03-21","price":null,"price_original":null,"status":null,"status_verified":false,"seats_note":"","note":""}]'::jsonb, 6150000, 7200000, 'Hotel termasuk dalam paket. Nama dan kelas hotel [PERLU DIKONFIRMASI]', 'Private bus selama program', 'Didampingi tour leader', array['Hotel', 'Tiket pesawat', 'Tiket museum', 'Private bus', 'Tour leader', 'Sarapan (breakfast)', 'Bagasi 20 kg']::text[], '[{"id":"d1","title":"Keberangkatan & tiba di Bandar Seri Begawan [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d1a1","time":"","text":"Berkumpul di bandara keberangkatan"},{"id":"d1a2","time":"","text":"Penerbangan dengan Royal Brunei Airlines"},{"id":"d1a3","time":"","text":"Check-in hotel"}]},{"id":"d2","title":"City tour & suasana Open House Lebaran [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d2a1","time":"","text":"Sarapan di hotel"},{"id":"d2a2","time":"","text":"Kunjungan museum (tiket termasuk)"},{"id":"d2a3","time":"","text":"Program Open House — detail menyusul"}]},{"id":"d3","title":"Kepulangan [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d3a1","time":"","text":"Sarapan di hotel"},{"id":"d3a2","time":"","text":"Check-out dan menuju bandara"}]}]'::jsonb, 'Paket Tour Brunei Darussalam Edisi Lebaran 19–21 Maret 2027', 'Open trip Brunei Darussalam edisi Lebaran + Open House, 19–21 Maret 2027 bersama Royal Brunei Airlines. Hotel, tiket pesawat, tiket museum, private bus, tour leader.') on conflict (id) do nothing;
insert into public.packages (status, seo_image, canonical_url, trip_type, gallery, price_tiers, departure_city, price_note, airline, flight_info, baggage, documents_info, payment_terms, excludes, prayer_info, halal_food_info, muslim_friendly_notes, terms, itinerary_is_sample, facilities_pending, description, id, slug, title, is_promoted, sort_order, edition_label, region, destinations, cities, summary, cover_image, cover_alt, start_date, end_date, duration_days, departures, price_from, price_original, hotel_info, transport_info, tour_leader_info, includes, itinerary, seo_title, seo_description) values ('published', '', '', 'Open Trip', '[]'::jsonb, '[]'::jsonb, '[PERLU DIKONFIRMASI]', 'Harga promo dari poster. Tipe kamar dan ketentuan harga [PERLU DIKONFIRMASI]', 'Royal Brunei Airlines', 'Rute dan jadwal penerbangan [PERLU DIKONFIRMASI]', 'Bagasi 20 kg', 'Paspor dan visa Inggris. Ketentuan dan bantuan pengurusan visa [PERLU DIKONFIRMASI]', '[PERLU DIKONFIRMASI] — uang muka, pelunasan, dan kebijakan pembatalan.', '{}'::text[], '', '', '', '', true, '{}'::text[], '', '6a1f3e1e-0b5d-4d0c-9a01-000000000002', 'united-kingdom-brunei-edisi-lebaran-maret-2027', 'United Kingdom + Brunei Darussalam — Edisi Lebaran + Open House', true, 2, 'Edisi Lebaran + Open House', 'Eropa', array['Inggris (United Kingdom)', 'Brunei Darussalam']::text[], array['Bandar Seri Begawan', 'London', 'Bourton-on-the-Water', 'Liverpool', 'Manchester', 'York', 'Edinburgh', 'Glasgow', 'Bicester', 'Cambridge', 'Windermere']::text[], 'Perjalanan 11 hari menjelajah Inggris dan Skotlandia — London hingga Edinburgh — dengan singgah di Bandar Seri Begawan.', '/images/destinasi/united-kingdom.svg', 'Ilustrasi menara jam dan jembatan kota London', '2027-03-20', '2027-03-30', 11, '[{"id":"j1","start_date":"2027-03-20","end_date":"2027-03-30","price":null,"price_original":null,"status":null,"status_verified":false,"seats_note":"","note":""}]'::jsonb, 28900000, 35900000, 'Hotel termasuk dalam paket. Nama dan kelas hotel [PERLU DIKONFIRMASI]', 'Private bus selama program', 'Didampingi tour leader', array['Hotel', 'Tiket pesawat', 'Sarapan (breakfast)', 'Private bus', 'Tour leader', 'Bagasi 20 kg', 'Dokumentasi', 'Brunei city tour', 'Tipping']::text[], '[{"id":"d1","title":"Keberangkatan via Bandar Seri Begawan [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d1a1","time":"","text":"Penerbangan dengan Royal Brunei Airlines"},{"id":"d1a2","time":"","text":"Brunei city tour"}]},{"id":"d2","title":"London [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d2a1","time":"","text":"Tiba di London"},{"id":"d2a2","time":"","text":"Program kota London"}]},{"id":"d3","title":"Cotswolds & Bicester [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d3a1","time":"","text":"Bourton-on-the-Water"},{"id":"d3a2","time":"","text":"Bicester"}]},{"id":"d4","title":"Inggris Utara [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d4a1","time":"","text":"Liverpool"},{"id":"d4a2","time":"","text":"Manchester"},{"id":"d4a3","time":"","text":"Windermere"}]},{"id":"d5","title":"Skotlandia [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d5a1","time":"","text":"Glasgow"},{"id":"d5a2","time":"","text":"Edinburgh"}]},{"id":"d6","title":"York & Cambridge [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d6a1","time":"","text":"York"},{"id":"d6a2","time":"","text":"Cambridge"}]},{"id":"d7","title":"Kepulangan [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d7a1","time":"","text":"Menuju bandara"},{"id":"d7a2","time":"","text":"Penerbangan pulang via Bandar Seri Begawan"}]}]'::jsonb, 'Paket Tour Inggris + Brunei Edisi Lebaran 20–30 Maret 2027', 'Open trip United Kingdom + Brunei 11 hari: London, Liverpool, Manchester, York, Edinburgh, Glasgow, Cambridge, Windermere. 20–30 Maret 2027 bersama Royal Brunei Airlines.') on conflict (id) do nothing;
insert into public.packages (status, seo_image, canonical_url, trip_type, gallery, price_tiers, departure_city, price_note, airline, flight_info, baggage, documents_info, payment_terms, excludes, prayer_info, halal_food_info, muslim_friendly_notes, terms, itinerary_is_sample, facilities_pending, description, id, slug, title, is_promoted, sort_order, edition_label, region, destinations, cities, summary, cover_image, cover_alt, start_date, end_date, duration_days, departures, price_from, price_original, hotel_info, transport_info, tour_leader_info, includes, itinerary, seo_title, seo_description) values ('published', '', '', 'Open Trip', '[]'::jsonb, '[]'::jsonb, '[PERLU DIKONFIRMASI]', 'Harga promo dari poster. Tipe kamar dan ketentuan harga [PERLU DIKONFIRMASI]', 'Royal Brunei Airlines', 'Rute dan jadwal penerbangan [PERLU DIKONFIRMASI]', 'Bagasi 20 kg', 'Paspor dan visa/visa waiver Jepang [PERLU DIKONFIRMASI]', '[PERLU DIKONFIRMASI] — uang muka, pelunasan, dan kebijakan pembatalan.', '{}'::text[], '', '', '', '', true, '{}'::text[], '', '6a1f3e1e-0b5d-4d0c-9a01-000000000003', 'japan-brunei-tokyo-april-2027', 'Japan + Brunei Darussalam — Tokyo', true, 3, '', 'Asia Timur', array['Jepang', 'Brunei Darussalam']::text[], array['Bandar Seri Begawan', 'Tokyo']::text[], 'Enam hari menikmati Tokyo dengan transportasi umum bersama tour leader, singgah di Bandar Seri Begawan.', '/images/destinasi/japan.svg', 'Ilustrasi gunung bersalju, pagoda merah, dan bunga sakura', '2027-04-22', '2027-04-27', 6, '[{"id":"j1","start_date":"2027-04-22","end_date":"2027-04-27","price":null,"price_original":null,"status":null,"status_verified":false,"seats_note":"","note":""}]'::jsonb, 13900000, 15900000, 'Hotel termasuk dalam paket. Nama dan kelas hotel [PERLU DIKONFIRMASI]', 'Transportasi umum (public transport) selama di Tokyo', 'Didampingi tour leader', array['Hotel', 'Tiket pesawat', 'Bagasi 20 kg', 'Public transport', 'Tour leader']::text[], '[{"id":"d1","title":"Keberangkatan via Bandar Seri Begawan [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d1a1","time":"","text":"Penerbangan dengan Royal Brunei Airlines"}]},{"id":"d2","title":"Tiba di Tokyo [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d2a1","time":"","text":"Check-in hotel"},{"id":"d2a2","time":"","text":"Orientasi transportasi umum"}]},{"id":"d3","title":"Eksplorasi Tokyo [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d3a1","time":"","text":"Program kota — detail menyusul"}]},{"id":"d4","title":"Kepulangan [PERLU DIKONFIRMASI]","date_label":"","activities":[{"id":"d4a1","time":"","text":"Menuju bandara"}]}]'::jsonb, 'Paket Tour Jepang (Tokyo) + Brunei 22–27 April 2027', 'Open trip Japan + Brunei Darussalam: Tokyo dan Bandar Seri Begawan, 22–27 April 2027 bersama Royal Brunei Airlines. Hotel, tiket pesawat, bagasi 20 kg, tour leader.') on conflict (id) do nothing;

insert into public.articles (id, slug, title, excerpt, content, cover_image, cover_alt, status, published_at, seo_title, seo_description, category, author_name) values ('7b2f3e1e-0b5d-4d0c-9a01-000000000001', 'contoh-checklist-persiapan-perjalanan-luar-negeri', '[CONTOH] Checklist persiapan sebelum perjalanan ke luar negeri', 'Artikel contoh untuk menunjukkan format panduan. Ganti atau hapus dari menu Admin → Artikel.', 'Ini adalah artikel CONTOH. Isi di bawah berupa daftar umum yang perlu ditinjau dan disesuaikan oleh tim Kamtu sebelum dipublikasikan.
## Dokumen
- Periksa masa berlaku paspor dan ketentuan negara tujuan.
- Simpan salinan digital dokumen penting.
## Ibadah selama perjalanan
- Siapkan perlengkapan salat yang ringkas.
- Tanyakan kepada tour leader tentang jadwal dan tempat salat di setiap kota.
## Barang bawaan
- Cek batas bagasi pada informasi paket.
- Bawa obat pribadi dan pakaian sesuai cuaca.', '/images/destinasi/generic.svg', 'Ilustrasi koper dan pesawat', 'published', '2026-12-11T00:00:00.000Z', '', '', 'Persiapan traveling', '') on conflict (id) do nothing;

insert into public.faqs (id, question, answer, sort_order, is_published) values ('8c2f3e1e-0b5d-4d0c-9a01-000000000001', 'Bagaimana cara mendaftar paket?', 'Pilih paket, lalu tekan tombol WhatsApp atau isi formulir minat di halaman paket. Tim kami akan menghubungi Anda untuk menjelaskan ketersediaan kursi dan langkah pendaftaran.', 1, true) on conflict (id) do nothing;
insert into public.faqs (id, question, answer, sort_order, is_published) values ('8c2f3e1e-0b5d-4d0c-9a01-000000000002', 'Apa saja yang sudah termasuk dalam harga?', 'Setiap halaman paket mencantumkan daftar fasilitas yang termasuk dan tidak termasuk. Harga, jadwal, dan ketersediaan dapat berubah, jadi pastikan kembali saat konsultasi.', 2, true) on conflict (id) do nothing;
insert into public.faqs (id, question, answer, sort_order, is_published) values ('8c2f3e1e-0b5d-4d0c-9a01-000000000003', 'Bagaimana dengan makanan halal dan waktu salat?', 'Informasi tentang waktu salat dan pilihan makanan halal dicantumkan di halaman masing-masing paket bila tersedia. Kebijakan umum Kamtu [PERLU DIKONFIRMASI]', 3, true) on conflict (id) do nothing;
insert into public.faqs (id, question, answer, sort_order, is_published) values ('8c2f3e1e-0b5d-4d0c-9a01-000000000004', 'Berapa uang muka dan bagaimana cara pembayarannya?', '[PERLU DIKONFIRMASI] Ketentuan pembayaran akan dijelaskan oleh tim kami saat konsultasi.', 4, true) on conflict (id) do nothing;



insert into public.gallery_items (id, url, alt, caption, destination, sort_order, is_published) values ('9d2f3e1e-0b5d-4d0c-9a01-000000000001', '/images/destinasi/brunei.svg', 'Ilustrasi masjid berkubah emas di tepi air', 'Bandar Seri Begawan', 'Brunei Darussalam', 1, true) on conflict (id) do nothing;
insert into public.gallery_items (id, url, alt, caption, destination, sort_order, is_published) values ('9d2f3e1e-0b5d-4d0c-9a01-000000000002', '/images/destinasi/united-kingdom.svg', 'Ilustrasi menara jam dan jembatan kota London', 'London', 'Inggris', 2, true) on conflict (id) do nothing;
insert into public.gallery_items (id, url, alt, caption, destination, sort_order, is_published) values ('9d2f3e1e-0b5d-4d0c-9a01-000000000003', '/images/destinasi/japan.svg', 'Ilustrasi gunung bersalju, pagoda merah, dan bunga sakura', 'Tokyo', 'Jepang', 3, true) on conflict (id) do nothing;

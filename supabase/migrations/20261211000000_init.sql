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

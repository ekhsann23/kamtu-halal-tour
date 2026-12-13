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

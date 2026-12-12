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

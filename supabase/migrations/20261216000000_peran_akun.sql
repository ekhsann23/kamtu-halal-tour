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

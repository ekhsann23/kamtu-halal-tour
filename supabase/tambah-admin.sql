-- Mendaftarkan akun admin. Jalankan di Supabase → SQL Editor SETELAH user dibuat
-- di Authentication → Users. Ganti email di bawah dengan email admin Anda.
insert into public.admin_users (user_id)
select id from auth.users where email = 'GANTI-DENGAN-EMAIL-ADMIN@contoh.com'
on conflict do nothing;

-- Cek: harus muncul satu baris berisi email admin.
select u.email, a.created_at
from public.admin_users a join auth.users u on u.id = a.user_id;

import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Klien Supabase dengan KUNCI RAHASIA (secret / service_role key), HANYA untuk server.
 *
 * Dipakai untuk satu keperluan saja: membuat akun Supabase Auth baru (undangan email atau
 * kata sandi sementara) dari menu admin "Pengguna". Kunci ini melewati RLS, jadi:
 * - simpan di variabel lingkungan SUPABASE_SECRET_KEY (tanpa awalan NEXT_PUBLIC_);
 * - jangan pernah diimpor dari komponen klien (`server-only` menggagalkan build bila terjadi);
 * - pemberian peran tetap lewat fungsi database admin_grant_role yang dipanggil dengan sesi
 *   admin yang login, sehingga database sendiri memeriksa bahwa pemanggil adalah admin.
 */
export function secretKeyConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && secretKey());
}

function secretKey(): string {
  return (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
}

export function createSupabaseAdminClient(): SupabaseClient {
  const key = secretKey();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) {
    throw new Error("SUPABASE_SECRET_KEY belum diatur di server.");
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

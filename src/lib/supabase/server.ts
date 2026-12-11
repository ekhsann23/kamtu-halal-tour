import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicKey } from "@/config/site";

/**
 * Klien Supabase untuk server (Server Components, Server Actions, Route Handlers).
 * Memakai kunci publik + sesi pengguna dari cookie. Semua hak akses diatur oleh
 * Row Level Security di database (lihat supabase/migrations). Tidak memakai service role key.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, supabasePublicKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Dipanggil dari Server Component: cookie tidak bisa ditulis di sini.
          // Penyegaran sesi ditangani oleh proxy.ts.
        }
      },
    },
  });
}

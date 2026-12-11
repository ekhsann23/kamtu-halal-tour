import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDataMode } from "@/config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  LOCAL_COOKIE,
  createSessionToken,
  localAuthConfigured,
  readSessionToken,
  verifyPassword,
} from "./local-session";

export interface AdminUser {
  email: string;
}

/** Mengembalikan admin yang sedang login, atau null. Selalu diverifikasi di server. */
export async function getAdmin(): Promise<AdminUser | null> {
  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const { data: isAdmin, error } = await supabase.rpc("is_admin");
    if (error || isAdmin !== true) return null;
    return { email: data.user.email ?? "" };
  }
  const store = await cookies();
  return readSessionToken(store.get(LOCAL_COOKIE)?.value);
}

/** Wajib dipanggil di setiap halaman admin, Server Action, dan Route Handler admin. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

// Pembatas percobaan login sederhana (per instance server).
const attempts = new Map<string, { count: number; until: number }>();
function tooMany(key: string) {
  const a = attempts.get(key);
  return a && a.count >= 5 && a.until > Date.now();
}
function fail(key: string) {
  const a = attempts.get(key);
  const until = Date.now() + 15 * 60 * 1000;
  attempts.set(key, { count: a && a.until > Date.now() ? a.count + 1 : 1, until });
}

export async function signIn(email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = email.toLowerCase();
  if (tooMany(key)) return { ok: false, error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      fail(key);
      return { ok: false, error: "Email atau kata sandi salah." };
    }
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (isAdmin !== true) {
      await supabase.auth.signOut();
      return { ok: false, error: "Akun ini belum terdaftar sebagai admin." };
    }
    attempts.delete(key);
    return { ok: true };
  }

  if (!localAuthConfigured()) {
    return {
      ok: false,
      error: "Login admin lokal belum dikonfigurasi. Isi LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD_HASH, dan SESSION_SECRET di .env.local.",
    };
  }
  const okEmail = key === (process.env.LOCAL_ADMIN_EMAIL || "").toLowerCase();
  const okPass = verifyPassword(password, process.env.LOCAL_ADMIN_PASSWORD_HASH || "");
  if (!okEmail || !okPass) {
    fail(key);
    return { ok: false, error: "Email atau kata sandi salah." };
  }
  attempts.delete(key);
  const { token, maxAge } = createSessionToken(process.env.LOCAL_ADMIN_EMAIL!);
  const store = await cookies();
  store.set(LOCAL_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_INSECURE_COOKIE,
    path: "/",
    maxAge,
  });
  return { ok: true };
}

export async function signOut() {
  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(LOCAL_COOKIE);
}

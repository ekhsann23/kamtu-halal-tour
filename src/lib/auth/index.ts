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

// Pembatas percobaan login per instance server: 5 gagal per email dan 20 gagal per IP
// dalam 15 menit, plus jeda setelah setiap kegagalan. Di mode Supabase, Supabase Auth
// juga menerapkan batas percobaannya sendiri di server mereka (lihat docs/DEPLOYMENT.md).
const attempts = new Map<string, { count: number; until: number }>();
const LIMITS = { email: 5, ip: 20 } as const;
function tooMany(key: string, max: number) {
  const a = attempts.get(key);
  return Boolean(a && a.count >= max && a.until > Date.now());
}
async function fail(...keys: string[]) {
  const now = Date.now();
  if (attempts.size > 5000) for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
  for (const key of keys) {
    const a = attempts.get(key);
    attempts.set(key, { count: a && a.until > now ? a.count + 1 : 1, until: now + 15 * 60 * 1000 });
  }
  await new Promise((r) => setTimeout(r, 600)); // memperlambat tebak-tebakan kata sandi
}

export async function signIn(email: string, password: string, ip?: string | null): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = "email:" + email.toLowerCase();
  const ipKey = "ip:" + (ip || "tidak-diketahui");
  if (tooMany(key, LIMITS.email) || tooMany(ipKey, LIMITS.ip)) {
    return { ok: false, error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };
  }

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      await fail(key, ipKey);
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
  const okEmail = email.toLowerCase() === (process.env.LOCAL_ADMIN_EMAIL || "").toLowerCase();
  const okPass = verifyPassword(password, process.env.LOCAL_ADMIN_PASSWORD_HASH || "");
  if (!okEmail || !okPass) {
    await fail(key, ipKey);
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

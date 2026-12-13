import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDataMode } from "@/config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalAccounts, mutateLocalAccounts } from "@/lib/data/local";
import { isRole, passwordProblem, type Role } from "./roles";
import {
  LOCAL_COOKIE,
  createSessionToken,
  hashPassword,
  localAuthConfigured,
  readSessionToken,
  verifyPassword,
} from "./local-session";

export interface AdminUser {
  /** id Supabase Auth, id akun lokal, atau "env" untuk admin dari .env.local. */
  id: string;
  email: string;
  role: Role;
  /** Akun baru (undangan / kata sandi sementara) wajib mengganti kata sandi sebelum memakai admin. */
  mustChangePassword: boolean;
  /** Admin mode lokal dari .env.local: kata sandinya diubah lewat berkas env, bukan dari aplikasi. */
  envAccount?: boolean;
}

/** Mengembalikan admin yang sedang login, atau null. Selalu diverifikasi di server. */
export async function getAdmin(): Promise<AdminUser | null> {
  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const email = data.user.email ?? "";
    const profile = await supabase.rpc("my_admin_profile");
    if (!profile.error) {
      const row = (profile.data as { role: string; must_change_password: boolean }[] | null)?.[0];
      if (!row || !isRole(row.role)) return null;
      return { id: data.user.id, email, role: row.role, mustChangePassword: Boolean(row.must_change_password) };
    }
    // Migrasi peran belum dijalankan: perilaku lama (semua akun terdaftar = admin penuh).
    const { data: isAdmin, error } = await supabase.rpc("is_admin");
    if (error || isAdmin !== true) return null;
    return { id: data.user.id, email, role: "admin", mustChangePassword: false };
  }
  const store = await cookies();
  const token = readSessionToken(store.get(LOCAL_COOKIE)?.value);
  if (!token) return null;
  return findLocalAccount(token.email, token.v);
}

async function findLocalAccount(email: string, v: number): Promise<AdminUser | null> {
  const envEmail = process.env.LOCAL_ADMIN_EMAIL || "";
  if (localAuthConfigured() && email === envEmail) {
    return { id: "env", email: envEmail, role: "admin", mustChangePassword: false, envAccount: true };
  }
  const acc = (await readLocalAccounts()).find((a) => a.email === email);
  if (!acc || acc.session_version !== v) return null;
  return { id: acc.id, email: acc.email, role: acc.role, mustChangePassword: acc.must_change_password };
}

/**
 * Wajib dipanggil di setiap halaman admin, Server Action, dan Route Handler admin.
 * Akun yang masih wajib mengganti kata sandi hanya boleh memanggil aksi ganti kata sandi
 * (allowMustChange); selain itu diarahkan ke /admin, yang menampilkan formulir ganti kata sandi.
 */
export async function requireAdmin(opts: { allowMustChange?: boolean } = {}): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (admin.mustChangePassword && !opts.allowMustChange) redirect("/admin");
  return admin;
}

/** Seperti requireAdmin, tetapi hanya untuk peran Admin (bukan Manager). */
export async function requireFullAdmin(): Promise<AdminUser> {
  const admin = await requireAdmin();
  if (admin.role !== "admin") redirect("/admin?akses=terbatas");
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

  const envEmail = process.env.LOCAL_ADMIN_EMAIL || "";
  const accounts = await readLocalAccounts();
  const acc = accounts.find((a) => a.email === email.toLowerCase());
  if (!localAuthConfigured() && !acc) {
    return {
      ok: false,
      error: "Login admin lokal belum dikonfigurasi. Isi LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD_HASH, dan SESSION_SECRET di .env.local.",
    };
  }
  let sessionEmail = "";
  let version = 0;
  if (localAuthConfigured() && email.toLowerCase() === envEmail.toLowerCase()) {
    if (verifyPassword(password, process.env.LOCAL_ADMIN_PASSWORD_HASH || "")) sessionEmail = envEmail;
  } else if (acc && verifyPassword(password, acc.password_hash)) {
    sessionEmail = acc.email;
    version = acc.session_version;
  }
  if (!sessionEmail) {
    await fail(key, ipKey);
    return { ok: false, error: "Email atau kata sandi salah." };
  }
  attempts.delete(key);
  await setLocalSession(sessionEmail, version);
  return { ok: true };
}

async function setLocalSession(email: string, version: number) {
  const { token, maxAge } = createSessionToken(email, version);
  const store = await cookies();
  store.set(LOCAL_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_INSECURE_COOKIE,
    path: "/",
    maxAge,
  });
}

/**
 * Mengganti kata sandi akun yang sedang login. Kata sandi saat ini wajib diisi, kecuali akun
 * baru yang memang sedang diminta membuat kata sandi (undangan / kata sandi sementara).
 */
export async function changeOwnPassword(
  admin: AdminUser,
  current: string,
  next: string,
): Promise<{ ok: true } | { ok: false; error: string; field?: "current" | "next" }> {
  const problem = passwordProblem(next, { email: admin.email, current: admin.mustChangePassword ? "" : current });
  if (problem) return { ok: false, error: problem, field: "next" };
  const key = "pw:" + admin.id;
  if (tooMany(key, LIMITS.email)) return { ok: false, error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!admin.mustChangePassword) {
      if (!current) return { ok: false, error: "Isi kata sandi saat ini.", field: "current" };
      const check = await supabase.auth.signInWithPassword({ email: admin.email, password: current });
      if (check.error) {
        await fail(key);
        return { ok: false, error: "Kata sandi saat ini salah.", field: "current" };
      }
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) return { ok: false, error: supabasePasswordError(error), field: "next" };
    await supabase.rpc("mark_password_changed"); // tidak ada efek bila migrasi peran belum dijalankan
    attempts.delete(key);
    return { ok: true };
  }

  if (admin.envAccount) {
    return {
      ok: false,
      error: "Admin mode lokal memakai LOCAL_ADMIN_PASSWORD_HASH di .env.local. Buat hash baru dengan npm run hash-password, lalu jalankan ulang server.",
    };
  }
  const acc = (await readLocalAccounts()).find((a) => a.id === admin.id);
  if (!acc) return { ok: false, error: "Akun tidak ditemukan." };
  if (!admin.mustChangePassword && !verifyPassword(current, acc.password_hash)) {
    await fail(key);
    return { ok: false, error: "Kata sandi saat ini salah.", field: "current" };
  }
  const hash = hashPassword(next);
  let version = acc.session_version + 1;
  await mutateLocalAccounts((list) => {
    const a = list.find((x) => x.id === admin.id);
    if (!a) return;
    a.password_hash = hash;
    a.must_change_password = false;
    a.session_version += 1;
    version = a.session_version;
  });
  attempts.delete(key);
  await setLocalSession(acc.email, version); // sesi lain dengan versi lama otomatis tidak berlaku
  return { ok: true };
}

function supabasePasswordError(error: { message?: string; code?: string }): string {
  const code = error.code || "";
  const msg = (error.message || "").toLowerCase();
  if (code === "same_password" || msg.includes("different from the old")) return "Kata sandi baru harus berbeda dari kata sandi lama.";
  if (code === "weak_password" || msg.includes("weak")) return "Kata sandi ditolak Supabase karena terlalu lemah. Gunakan yang lebih panjang/beragam.";
  if (code === "reauthentication_needed" || msg.includes("reauthentication")) {
    return "Supabase meminta verifikasi ulang (pengaturan Secure password change aktif). Keluar, login lagi, lalu ulangi.";
  }
  return "Kata sandi gagal diubah. Coba lagi beberapa saat lagi.";
}

export async function signOut() {
  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(LOCAL_COOKIE);
}

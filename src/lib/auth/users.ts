import "server-only";
import { headers } from "next/headers";
import { getDataMode, siteConfig } from "@/config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient, secretKeyConfigured } from "@/lib/supabase/admin";
import { mutateLocalAccounts, readLocalAccounts } from "@/lib/data/local";
import { newId } from "@/lib/format";
import { hashPassword, localAuthConfigured } from "./local-session";
import type { AdminUser } from ".";
import { isEmail, isRole, normalizeEmail, passwordProblem, type Role } from "./roles";

/**
 * Pengelolaan akun Admin/Manager (menu "Pengguna"). Semua fungsi di sini dipanggil dari
 * Server Action yang sudah memeriksa requireFullAdmin(). Di mode Supabase, database juga
 * memeriksa ulang lewat fungsi admin_* (lihat migrasi 20261216000000_peran_akun.sql).
 */
export interface ManagedUser {
  id: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  confirmed: boolean;
  envAccount: boolean;
}

export type AddMethod = "undangan" | "sementara";

export type Result = { ok: true; message: string } | { ok: false; error: string; field?: string };

export function inviteAvailable(): boolean {
  return getDataMode() === "supabase" && secretKeyConfigured();
}

/** Daftar pengguna, atau pesan bila migrasi peran belum dijalankan. */
export async function listUsers(): Promise<{ users: ManagedUser[]; setupError?: string }> {
  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("admin_list_users");
    if (error) {
      return {
        users: [],
        setupError:
          error.code === "PGRST202" || /admin_list_users/.test(error.message)
            ? "Migrasi peran akun belum dijalankan. Jalankan supabase/migrations/20261216000000_peran_akun.sql di SQL Editor Supabase."
            : "Daftar pengguna gagal dimuat: " + error.message,
      };
    }
    type Row = {
      user_id: string; email: string; role: string; must_change_password: boolean;
      created_at: string; last_sign_in_at: string | null; confirmed: boolean;
    };
    return {
      users: ((data as Row[]) || []).map((r) => ({
        id: r.user_id,
        email: r.email,
        role: isRole(r.role) ? r.role : "manager",
        mustChangePassword: r.must_change_password,
        createdAt: r.created_at,
        lastSignInAt: r.last_sign_in_at,
        confirmed: r.confirmed,
        envAccount: false,
      })),
    };
  }
  const users: ManagedUser[] = [];
  if (localAuthConfigured()) {
    users.push({
      id: "env", email: process.env.LOCAL_ADMIN_EMAIL || "", role: "admin", mustChangePassword: false,
      createdAt: "", lastSignInAt: null, confirmed: true, envAccount: true,
    });
  }
  for (const a of await readLocalAccounts()) {
    users.push({
      id: a.id, email: a.email, role: a.role, mustChangePassword: a.must_change_password,
      createdAt: a.created_at, lastSignInAt: null, confirmed: true, envAccount: false,
    });
  }
  return { users };
}

/** Pesan error dari fungsi database (sudah berbahasa Indonesia) atau pesan umum. */
function dbError(error: { code?: string; message?: string }, fallback: string): string {
  if (error.code && ["42501", "22023", "23505", "P0002"].includes(error.code) && error.message) return error.message;
  if (error.code === "PGRST202") return "Migrasi peran akun belum dijalankan di Supabase.";
  return fallback;
}

/** Asal URL untuk tautan undangan: domain yang sedang dipakai admin (situs utama atau preview Netlify). */
async function appOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim().toLowerCase();
  const proto = (h.get("x-forwarded-proto") || "https").split(",")[0].trim();
  const allowed =
    host === new URL(siteConfig.url).host ||
    /^[a-z0-9-]+--kamtu-halal-tour\.netlify\.app$/.test(host) ||
    /^localhost(:\d+)?$/.test(host);
  return allowed && host ? `${proto}://${host}` : siteConfig.url;
}

export async function addUser(
  actor: AdminUser,
  input: { email: string; role: string; method: string; tempPassword: string },
): Promise<Result> {
  const email = normalizeEmail(input.email);
  if (!isEmail(email)) return { ok: false, error: "Email tidak valid.", field: "email" };
  if (!isRole(input.role)) return { ok: false, error: "Pilih peran.", field: "role" };
  const role = input.role;
  const method: AddMethod = input.method === "sementara" ? "sementara" : "undangan";
  if (email === actor.email.toLowerCase()) return { ok: false, error: "Ini email akun Anda sendiri.", field: "email" };
  if (method === "sementara") {
    const p = passwordProblem(input.tempPassword, { email });
    if (p) return { ok: false, error: p, field: "tempPassword" };
  }

  if (getDataMode() === "local") {
    if (method === "undangan") {
      return { ok: false, error: "Undangan email hanya tersedia di mode Supabase. Pilih kata sandi sementara.", field: "method" };
    }
    if (email === (process.env.LOCAL_ADMIN_EMAIL || "").toLowerCase()) {
      return { ok: false, error: "Akun ini sudah terdaftar.", field: "email" };
    }
    let exists = false;
    const hash = hashPassword(input.tempPassword);
    await mutateLocalAccounts((list) => {
      if (list.some((a) => a.email === email)) {
        exists = true;
        return;
      }
      list.push({
        id: newId(), email, role, password_hash: hash, must_change_password: true,
        session_version: 0, created_at: new Date().toISOString(),
      });
    });
    if (exists) return { ok: false, error: "Akun ini sudah terdaftar. Ubah perannya dari daftar pengguna.", field: "email" };
    return { ok: true, message: `Akun ${email} dibuat sebagai ${role === "admin" ? "Admin" : "Manager"}. Sampaikan kata sandi sementara secara langsung (bukan lewat grup); pengguna wajib menggantinya saat login pertama.` };
  }

  const supabase = await createSupabaseServerClient();
  const grant = async (mustChange: boolean) => supabase.rpc("admin_grant_role", { p_email: email, p_role: role, p_must_change: mustChange });

  if (!secretKeyConfigured()) {
    // Tanpa kunci rahasia: hanya bisa memberi akses ke akun Supabase Auth yang sudah ada.
    const { data, error } = await grant(false);
    if (error) return { ok: false, error: dbError(error, "Gagal memberi akses."), field: "email" };
    if (!data) {
      return {
        ok: false,
        field: "email",
        error:
          "Belum ada akun Supabase dengan email ini. Isi SUPABASE_SECRET_KEY di Netlify agar bisa mengundang dari sini, atau buat dulu akunnya di Supabase → Authentication → Users → Add user, lalu tambahkan lagi di sini.",
      };
    }
    return { ok: true, message: `Akses ${role === "admin" ? "Admin" : "Manager"} diberikan ke akun ${email} yang sudah ada. Pengguna login dengan kata sandinya sendiri.` };
  }

  const adminApi = createSupabaseAdminClient().auth.admin;
  const created =
    method === "undangan"
      ? await adminApi.inviteUserByEmail(email, { redirectTo: `${await appOrigin()}/akun/undangan` })
      : await adminApi.createUser({ email, password: input.tempPassword, email_confirm: true });

  let existed = false;
  if (created.error) {
    const e = created.error as { code?: string; status?: number; message: string };
    existed = e.code === "email_exists" || e.code === "user_already_exists" || /already (been )?registered/i.test(e.message);
    if (!existed) {
      const rate = e.code === "over_email_send_rate_limit" || e.status === 429;
      return {
        ok: false,
        field: "email",
        error: rate
          ? "Batas pengiriman email Supabase tercapai. Coba lagi nanti, atau pilih kata sandi sementara."
          : "Akun gagal dibuat di Supabase Auth: " + e.message,
      };
    }
  }

  // Akun baru wajib membuat/mengganti kata sandi. Akun yang sudah ada tetap memakai kata sandinya.
  const { data, error } = await grant(!existed);
  if (error) return { ok: false, error: dbError(error, "Akun dibuat, tetapi peran gagal diberikan."), field: "email" };
  if (!data) return { ok: false, error: "Akun belum ditemukan setelah dibuat. Muat ulang lalu coba lagi.", field: "email" };

  const label = role === "admin" ? "Admin" : "Manager";
  if (existed) {
    return { ok: true, message: `Email ${email} sudah punya akun Supabase, jadi tidak ada undangan/kata sandi baru. Akses ${label} diberikan; pengguna login dengan kata sandinya sendiri.` };
  }
  return method === "undangan"
    ? { ok: true, message: `Undangan dikirim ke ${email} sebagai ${label}. Pengguna membuka tautan di email, lalu membuat kata sandi.` }
    : { ok: true, message: `Akun ${email} dibuat sebagai ${label}. Sampaikan kata sandi sementara secara langsung; pengguna wajib menggantinya saat login pertama.` };
}

export async function setUserRole(actor: AdminUser, id: string, role: string): Promise<Result> {
  if (!isRole(role)) return { ok: false, error: "Peran tidak valid." };
  if (id === actor.id) return { ok: false, error: "Peran akun sendiri tidak dapat diubah." };
  if (getDataMode() === "supabase") {
    const { error } = await (await createSupabaseServerClient()).rpc("admin_set_role", { p_user: id, p_role: role });
    if (error) return { ok: false, error: dbError(error, "Peran gagal diubah.") };
    return { ok: true, message: "Peran diperbarui." };
  }
  if (id === "env") return { ok: false, error: "Admin dari .env.local selalu Admin." };
  let found = false;
  await mutateLocalAccounts((list) => {
    const a = list.find((x) => x.id === id);
    if (a) {
      a.role = role;
      found = true;
    }
  });
  return found ? { ok: true, message: "Peran diperbarui." } : { ok: false, error: "Pengguna tidak ditemukan." };
}

export async function removeUser(actor: AdminUser, id: string): Promise<Result> {
  if (id === actor.id) return { ok: false, error: "Akses akun sendiri tidak dapat dicabut." };
  if (getDataMode() === "supabase") {
    const { error } = await (await createSupabaseServerClient()).rpc("admin_remove_user", { p_user: id });
    if (error) return { ok: false, error: dbError(error, "Akses gagal dicabut.") };
    return { ok: true, message: "Akses dicabut. Akun Supabase Auth-nya masih ada; hapus dari dashboard Supabase bila perlu." };
  }
  if (id === "env") return { ok: false, error: "Admin dari .env.local tidak bisa dicabut dari sini." };
  let found = false;
  await mutateLocalAccounts((list) => {
    const i = list.findIndex((x) => x.id === id);
    if (i >= 0) {
      list.splice(i, 1);
      found = true;
    }
  });
  return found ? { ok: true, message: "Akses dicabut." } : { ok: false, error: "Pengguna tidak ditemukan." };
}

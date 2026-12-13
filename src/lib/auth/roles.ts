/**
 * Peran akun admin. Aturan ini dipakai di server (pemeriksaan akses) dan untuk menyembunyikan
 * menu di tampilan. Penegakan sebenarnya ada di server + RLS database
 * (lihat supabase/migrations/20261216000000_peran_akun.sql).
 */
export type Role = "admin" | "manager";
export const ROLES: Role[] = ["admin", "manager"];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  manager: "Manager",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  admin: "Akses penuh, termasuk Pengaturan & kontak dan pengelolaan pengguna.",
  manager:
    "Mengelola paket, itinerary, jadwal, impor poster, galeri, artikel, FAQ, testimoni, dan permintaan konsultasi. Tidak bisa mengubah Pengaturan & kontak atau pengguna.",
};

export function isRole(v: unknown): v is Role {
  return v === "admin" || v === "manager";
}

/** Halaman admin yang hanya boleh dibuka oleh Admin (bukan Manager). */
export const ADMIN_ONLY_PATHS = ["/admin/pengaturan", "/admin/pengguna"];

export function canAccessPath(role: Role, path: string): boolean {
  if (role === "admin") return true;
  return !ADMIN_ONLY_PATHS.some((p) => path === p || path.startsWith(p + "/"));
}

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72; // batas bcrypt di Supabase Auth

/**
 * Kebijakan kata sandi baru. Mengembalikan pesan kesalahan, atau null bila valid.
 * Sengaja sederhana: panjang minimal lebih berguna daripada aturan simbol yang rumit.
 */
export function passwordProblem(password: string, opts: { email?: string; current?: string } = {}): string | null {
  if (password.length < PASSWORD_MIN) return `Kata sandi minimal ${PASSWORD_MIN} karakter.`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX) return `Kata sandi maksimal ${PASSWORD_MAX} karakter.`;
  if (password.trim() !== password) return "Kata sandi tidak boleh diawali atau diakhiri spasi.";
  if (new Set(password).size < 4) return "Kata sandi terlalu mudah ditebak. Gunakan kombinasi karakter yang lebih beragam.";
  const email = (opts.email || "").toLowerCase();
  if (email && (password.toLowerCase() === email || password.toLowerCase() === email.split("@")[0])) {
    return "Kata sandi tidak boleh sama dengan email.";
  }
  if (opts.current && password === opts.current) return "Kata sandi baru harus berbeda dari kata sandi saat ini.";
  return null;
}

export function normalizeEmail(v: string): string {
  return v.trim().toLowerCase();
}

export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
}

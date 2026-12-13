import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Sesi admin untuk MODE LOKAL (tanpa Supabase).
 * - Kata sandi disimpan sebagai hash scrypt di env LOCAL_ADMIN_PASSWORD_HASH (bukan teks asli).
 * - Akun tambahan (admin/manager yang dibuat dari menu Pengguna) disimpan di data/local-db.json,
 *   juga hanya sebagai hash scrypt.
 * - Cookie sesi ditandatangani HMAC-SHA256 dengan SESSION_SECRET. Token memuat nomor versi
 *   sesi akun; versi naik saat kata sandi diganti atau akses dicabut, sehingga sesi lama mati.
 */
export const LOCAL_COOKIE = "kamtu_admin";
const MAX_AGE_SEC = 60 * 60 * 8; // 8 jam

function secret(): string | null {
  const s = process.env.SESSION_SECRET || "";
  return s.length >= 32 ? s : null;
}

export function localAuthConfigured(): boolean {
  return Boolean(secret() && process.env.LOCAL_ADMIN_EMAIL && process.env.LOCAL_ADMIN_PASSWORD_HASH);
}

export function verifyPassword(password: string, stored: string): boolean {
  // format: scrypt:<saltHex>:<hashHex>  (tanpa "$" karena Next.js mengekspansi "$" di file .env)
  const [algo, saltHex, hashHex] = stored.trim().split(":");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(expected, actual);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function sign(data: string, key: string) {
  return createHmac("sha256", key).update(data).digest("base64url");
}

export function createSessionToken(email: string, v = 0): { token: string; maxAge: number } {
  const key = secret();
  if (!key) throw new Error("SESSION_SECRET belum diatur (minimal 32 karakter).");
  const payload = Buffer.from(JSON.stringify({ email, v, exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC })).toString(
    "base64url",
  );
  return { token: `${payload}.${sign(payload, key)}`, maxAge: MAX_AGE_SEC };
}

/**
 * Memeriksa tanda tangan dan masa berlaku token. Apakah akunnya masih ada / versinya masih
 * berlaku diperiksa oleh getAdmin() (lib/auth), bukan di sini.
 */
export function readSessionToken(token: string | undefined): { email: string; v: number } | null {
  const key = secret();
  if (!token || !key) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload, key));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email: string; v?: number; exp: number };
    if (data.exp < Date.now() / 1000 || typeof data.email !== "string") return null;
    return { email: data.email, v: typeof data.v === "number" ? data.v : 0 };
  } catch {
    return null;
  }
}

/**
 * Verifikasi Cloudflare Turnstile (anti-bot gratis). Aktif hanya bila
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY dan TURNSTILE_SECRET_KEY diisi.
 * Modul ini dipakai di server saja (kunci rahasia tidak pernah dikirim ke browser).
 */
export const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export type TurnstileResult = { ok: true } | { ok: false; reason: "missing" | "invalid" | "unavailable" };

export async function verifyTurnstile(
  token: string,
  ip: string | null,
  secret = process.env.TURNSTILE_SECRET_KEY || "",
  fetchImpl: typeof fetch = fetch,
): Promise<TurnstileResult> {
  if (!token) return { ok: false, reason: "missing" };
  const body = new URLSearchParams({ secret, response: token.slice(0, 2048) });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(8000) });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true ? { ok: true } : { ok: false, reason: "invalid" };
  } catch {
    // Gagal tertutup: bila Cloudflare tidak bisa dihubungi, kiriman tidak diterima.
    return { ok: false, reason: "unavailable" };
  }
}

/** IP pengunjung dari header hosting (Netlify, lalu proxy umum). */
export function clientIp(h: Headers): string | null {
  return (
    h.get("x-nf-client-connection-ip") ||
    h.get("cf-connecting-ip") ||
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    null
  );
}

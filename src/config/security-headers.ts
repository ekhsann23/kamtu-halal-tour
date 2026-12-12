/**
 * Header keamanan HTTP untuk semua halaman (dipakai next.config.ts).
 * CSP sengaja memakai 'unsafe-inline' untuk script & style karena Next.js menyisipkan
 * skrip inline untuk hidrasi; sumber lain dibatasi ketat ke situs ini sendiri,
 * Supabase (gambar & API), dan Cloudflare Turnstile (anti-spam).
 */
export function buildCsp(opts: { supabaseOrigin?: string | null; dev?: boolean }): string {
  const sb = opts.supabaseOrigin ? ` ${opts.supabaseOrigin}` : "";
  const turnstile = "https://challenges.cloudflare.com";
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${opts.dev ? " 'unsafe-eval'" : ""} ${turnstile}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${sb}`,
    "font-src 'self' data:",
    `connect-src 'self'${sb} ${turnstile}${opts.dev ? " ws: wss:" : ""}`,
    // 'self': bingkai pratinjau ponsel di admin (iframe halaman sendiri).
    `frame-src 'self' ${turnstile}`,
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  return directives.join("; ");
}

export function securityHeaders(opts: { supabaseOrigin?: string | null; dev?: boolean }) {
  return [
    { key: "Content-Security-Policy", value: buildCsp(opts) },
    // Paksa browser selalu memakai HTTPS selama 1 tahun (diabaikan browser bila situs diakses via http).
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}

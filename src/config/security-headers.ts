/**
 * Header keamanan HTTP untuk semua halaman (dipakai next.config.ts).
 * CSP sengaja memakai 'unsafe-inline' untuk script & style karena Next.js menyisipkan
 * skrip inline untuk hidrasi; sumber lain dibatasi ketat ke situs ini sendiri,
 * Supabase (gambar & API), dan Cloudflare Turnstile (anti-spam).
 */
/**
 * Domain Google Analytics 4 / Google Ads (sesuai panduan CSP resmi Google Tag).
 * Hanya ditambahkan bila ID GA4/Ads diisi di environment.
 */
function googleTagSources(opts: { ga?: boolean; ads?: boolean }) {
  const script: string[] = [];
  const img: string[] = [];
  const connect: string[] = [];
  const frame: string[] = [];
  if (opts.ga || opts.ads) {
    script.push("https://*.googletagmanager.com");
    img.push("https://*.google-analytics.com", "https://*.googletagmanager.com");
    connect.push("https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com");
  }
  if (opts.ads) {
    script.push("https://www.googleadservices.com", "https://www.google.com", "https://googleads.g.doubleclick.net");
    img.push("https://googleads.g.doubleclick.net", "https://www.google.com", "https://www.google.co.id");
    connect.push("https://www.google.com", "https://googleads.g.doubleclick.net", "https://www.googleadservices.com");
    frame.push("https://td.doubleclick.net", "https://www.googletagmanager.com");
  }
  const j = (l: string[]) => (l.length ? " " + l.join(" ") : "");
  return { script: j(script), img: j(img), connect: j(connect), frame: j(frame) };
}

export function buildCsp(opts: { supabaseOrigin?: string | null; dev?: boolean; ga?: boolean; ads?: boolean }): string {
  const sb = opts.supabaseOrigin ? ` ${opts.supabaseOrigin}` : "";
  const turnstile = "https://challenges.cloudflare.com";
  const g = googleTagSources(opts);
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${opts.dev ? " 'unsafe-eval'" : ""} ${turnstile}${g.script}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${sb}${g.img}`,
    "font-src 'self' data:",
    `connect-src 'self'${sb} ${turnstile}${g.connect}${opts.dev ? " ws: wss:" : ""}`,
    // 'self': bingkai pratinjau ponsel di admin (iframe halaman sendiri).
    `frame-src 'self' ${turnstile}${g.frame}`,
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  return directives.join("; ");
}

export function securityHeaders(opts: { supabaseOrigin?: string | null; dev?: boolean; ga?: boolean; ads?: boolean }) {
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

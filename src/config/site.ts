/**
 * Konfigurasi dasar yang TIDAK rahasia.
 * Data bisnis (nomor WhatsApp, sosial media, alamat, teks beranda) dikelola
 * dari menu Admin → Pengaturan. Nilai di sini hanya dipakai sebagai default awal.
 */
export const siteConfig = {
  /** URL publik situs, dipakai untuk tautan WhatsApp, sitemap, dan Open Graph. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  locale: "id_ID",
  /** Batas ukuran unggahan gambar (byte). */
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 2) * 1024 * 1024,
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"],
  /** Nomor WhatsApp cadangan dari environment (opsional). Pengaturan admin diutamakan. */
  fallbackWhatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, ""),
};

export type DataMode = "supabase" | "local";

/** Kunci publik Supabase (publishable key baru atau anon key lama). Aman untuk browser. */
export function supabasePublicKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  );
}

export function getDataMode(): DataMode {
  return process.env.NEXT_PUBLIC_SUPABASE_URL && supabasePublicKey() ? "supabase" : "local";
}

/** Berjalan di hosting serverless (sistem berkas tidak permanen) — mode lokal tidak boleh menulis. */
export function isServerlessHost(): boolean {
  return Boolean(
    process.env.VERCEL || process.env.CF_PAGES || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
}

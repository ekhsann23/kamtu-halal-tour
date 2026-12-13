import type { NextConfig } from "next";
import { securityHeaders } from "./src/config/security-headers";

const supabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  // Konten dikelola admin dan harus langsung tampil setelah disimpan, jadi memakai
  // model cache klasik + halaman dinamis (lihat docs: caching-without-cache-components).
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  // File poster untuk fitur "Impor draf dari poster" dibaca dari disk oleh Server Action admin;
  // pastikan ikut terbawa ke fungsi serverless (Netlify/Vercel).
  outputFileTracingIncludes: {
    "/admin/**": ["./src/data/poster-import/*.webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Set NEXT_IMAGE_UNOPTIMIZED=true bila kuota optimasi gambar penyedia hosting habis.
    unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === "true",
    // AVIF lebih kecil dari WebP; browser yang belum mendukung otomatis mendapat WebP.
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [
          {
            protocol: supabaseHost.protocol.replace(":", "") as "https" | "http",
            hostname: supabaseHost.hostname,
            port: supabaseHost.port,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          supabaseOrigin: supabaseHost ? supabaseHost.origin : null,
          dev: process.env.NODE_ENV !== "production",
          ga: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
          ads: Boolean(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID),
        }),
      },
    ];
  },
};

export default nextConfig;

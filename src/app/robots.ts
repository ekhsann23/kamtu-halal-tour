import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

// Dinamis: alamat sitemap selalu mengikuti NEXT_PUBLIC_SITE_URL saat berjalan (bukan nilai saat build).
export const dynamic = "force-dynamic";

/**
 * robots.txt hanya mengatur crawling, BUKAN keamanan. Admin tetap dilindungi login (proxy.ts + requireAdmin + RLS).
 * CSS/JS (/_next/) sengaja tidak diblokir agar Google dapat merender halaman.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/admin/", "/akun/", "/api/"] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}

import type { MetadataRoute } from "next";
import { getPublicArticles, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { siteConfig } from "@/config/site";
import { buildDestinations } from "@/lib/seo";

// Dibuat ulang setiap diminta: paket/artikel yang diterbitkan dari admin (Supabase) langsung masuk,
// draf/arsip otomatis keluar. Admin, login, pratinjau, dan API tidak pernah dimasukkan.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const [packages, articles, settings] = await Promise.all([getPublishedPackages(), getPublicArticles(), getSettings()]);
  const latest = (xs: { updated_at: string }[]) => xs.map((x) => x.updated_at).sort().at(-1);
  const pkgUpdated = latest(packages);
  const destinations = buildDestinations(packages, settings).filter((d) => d.indexable);
  return [
    { url: `${base}/`, lastModified: pkgUpdated, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/paket`, lastModified: pkgUpdated, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/jadwal`, lastModified: pkgUpdated, changeFrequency: "weekly", priority: 0.9 },
    ...(destinations.length ? [{ url: `${base}/destinasi`, lastModified: pkgUpdated, changeFrequency: "weekly" as const, priority: 0.7 }] : []),
    ...destinations.map((d) => ({ url: `${base}/destinasi/${d.slug}`, lastModified: latest(d.packages), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...packages
      // Paket dengan canonical ke URL lain tidak dimasukkan (sitemap hanya berisi URL canonical).
      .filter((p) => !p.canonical_url || p.canonical_url === `/paket/${p.slug}` || p.canonical_url === `${base}/paket/${p.slug}`)
      .map((p) => ({ url: `${base}/paket/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.8 })),
    // /artikel hanya dimasukkan bila sudah ada artikel terbit (halaman kosong diberi noindex).
    ...(articles.length ? [{ url: `${base}/artikel`, lastModified: latest(articles), changeFrequency: "weekly" as const, priority: 0.6 }] : []),
    ...articles.map((a) => ({ url: `${base}/artikel/${a.slug}`, lastModified: a.updated_at, changeFrequency: "monthly" as const, priority: 0.5 })),
    { url: `${base}/tentang`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/kontak`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/galeri`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/ketentuan`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/kebijakan-privasi`, changeFrequency: "yearly", priority: 0.2 },
  ];
}

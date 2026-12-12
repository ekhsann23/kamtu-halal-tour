import type { MetadataRoute } from "next";
import { getPublicArticles, getPublishedPackages } from "@/lib/data/cached";
import { siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const [packages, articles] = await Promise.all([getPublishedPackages(), getPublicArticles()]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/paket`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/jadwal`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/tentang`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/galeri`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/ketentuan`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/artikel`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/kontak`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/kebijakan-privasi`, changeFrequency: "yearly", priority: 0.2 },
    ...packages.map((p) => ({ url: `${base}/paket/${p.slug}`, lastModified: p.updated_at, priority: 0.8 })),
    ...articles.map((a) => ({ url: `${base}/artikel/${a.slug}`, lastModified: a.updated_at, priority: 0.5 })),
  ];
}

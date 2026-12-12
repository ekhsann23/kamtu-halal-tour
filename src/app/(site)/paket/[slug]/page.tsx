import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicPackage, getPublicPackageView, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageDetail } from "@/components/site/PackageDetail";
import { formatDateRange, formatJuta } from "@/lib/format";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPublicPackage(slug);
  if (!pkg) return { title: "Paket tidak ditemukan" };
  const title = pkg.seo_title || `${pkg.title} — ${formatDateRange(pkg.start_date, pkg.end_date)}`;
  const description =
    pkg.seo_description ||
    `${pkg.summary} ${pkg.price_from ? `Mulai IDR ${formatJuta(pkg.price_from)}.` : ""}`.trim().slice(0, 200);
  return {
    title: { absolute: `${title} | Kamtu Halal Tour` },
    description,
    alternates: { canonical: `/paket/${pkg.slug}` },
    openGraph: { title, description, url: `/paket/${pkg.slug}`, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PackagePage({ params }: Params) {
  const { slug } = await params;
  const [view, settings, all] = await Promise.all([getPublicPackageView(slug), getSettings(), getPublishedPackages()]);
  if (!view) notFound();
  return <PackageDetail pkg={view.pkg} pendingTopics={view.pendingTopics} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} />;
}

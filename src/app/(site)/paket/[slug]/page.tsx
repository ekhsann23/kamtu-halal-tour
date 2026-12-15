import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicPackage, getPublicPackageView, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageDetail } from "@/components/site/PackageDetail";
import { JsonLd } from "@/components/site/JsonLd";
import { TrackOnView } from "@/components/site/Analytics";
import { formatDateRange, formatJuta } from "@/lib/format";
import { breadcrumbLd, clipDescription, destinationName, destinationSlug, packagePageTitle, touristTripLd } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPublicPackage(slug);
  if (!pkg) return { title: "Paket tidak ditemukan", robots: { index: false } };
  const title = pkg.seo_title || `${pkg.title} — ${formatDateRange(pkg.start_date, pkg.end_date)}`;
  const description =
    pkg.seo_description ||
    clipDescription(`${pkg.summary} ${pkg.price_from ? `Mulai IDR ${formatJuta(pkg.price_from)}.` : ""}`);
  const canonical = pkg.canonical_url || `/paket/${pkg.slug}`;
  // Gambar SEO khusus (bila diisi) menggantikan gambar otomatis opengraph-image.tsx.
  const images = pkg.seo_image ? [{ url: pkg.seo_image, alt: pkg.cover_alt || pkg.title }] : undefined;
  return {
    title: { absolute: packagePageTitle(pkg.title, formatDateRange(pkg.start_date, pkg.end_date), pkg.seo_title) },
    description,
    alternates: { canonical },
    openGraph: { title, description, url: `/paket/${pkg.slug}`, type: "website", ...(images ? { images } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(images ? { images: images.map((i) => i.url) } : {}) },
  };
}

export default async function PackagePage({ params }: Params) {
  const { slug } = await params;
  const [view, settings, all] = await Promise.all([getPublicPackageView(slug), getSettings(), getPublishedPackages()]);
  if (!view) notFound();
  const pkg = view.pkg;
  const dest = pkg.destinations[0];
  return (
    <>
      <JsonLd
        data={[
          touristTripLd(pkg, settings),
          breadcrumbLd([
            { name: "Beranda", path: "/" },
            ...(dest ? [{ name: `Open trip ${destinationName(dest)}`, path: `/destinasi/${destinationSlug(dest)}` }] : [{ name: "Paket", path: "/paket" }]),
            { name: pkg.title, path: `/paket/${pkg.slug}` },
          ]),
        ]}
      />
      <TrackOnView name="view_package" params={{ package_slug: pkg.slug, package_title: pkg.title, destination: pkg.destinations.join(", "), region: pkg.region }} />
      <PackageDetail pkg={pkg} pendingTopics={view.pendingTopics} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} />
    </>
  );
}

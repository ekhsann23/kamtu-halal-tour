import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicArticle, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { ArticleView } from "@/components/site/ArticleView";
import { JsonLd } from "@/components/site/JsonLd";
import { articleLd, breadcrumbLd } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const a = await getPublicArticle(slug);
  if (!a) return { title: "Artikel tidak ditemukan", robots: { index: false } };
  const title = a.seo_title || a.title;
  const description = a.seo_description || a.excerpt;
  const images = a.cover_image && !a.cover_image.endsWith(".svg") ? [{ url: a.cover_image, alt: a.cover_alt }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/artikel/${a.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      url: `/artikel/${a.slug}`,
      publishedTime: a.published_at ?? undefined,
      modifiedTime: a.updated_at,
      section: a.category || undefined,
      ...(images ? { images } : {}),
    },
  };
}

export default async function ArticlePage({ params }: Params) {
  const { slug } = await params;
  const [a, settings, packages] = await Promise.all([getPublicArticle(slug), getSettings(), getPublishedPackages()]);
  if (!a) notFound();
  // Paket terkait: destinasi paket disebut di judul/isi artikel.
  const hay = `${a.title}\n${a.content}`.toLowerCase();
  const related = packages
    .filter((p) => p.destinations.some((d) => hay.includes(d.toLowerCase().replace(/\s*\(.*\)$/, ""))))
    .slice(0, 3)
    .map((p) => ({ slug: p.slug, title: p.title }));
  return (
    <>
      <JsonLd
        data={[
          articleLd(a, settings),
          breadcrumbLd([
            { name: "Beranda", path: "/" },
            { name: "Panduan perjalanan", path: "/artikel" },
            { name: a.title, path: `/artikel/${a.slug}` },
          ]),
        ]}
      />
      <ArticleView article={a} related={related} />
    </>
  );
}

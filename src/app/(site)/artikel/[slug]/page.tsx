import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { ArticleView } from "@/components/site/ArticleView";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const a = await repo().getArticleBySlug(slug);
  if (!a) return { title: "Artikel tidak ditemukan" };
  const title = a.seo_title || a.title;
  const description = a.seo_description || a.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/artikel/${a.slug}` },
    openGraph: { title, description, type: "article", url: `/artikel/${a.slug}` },
  };
}

export default async function ArticlePage({ params }: Params) {
  const { slug } = await params;
  const a = await repo().getArticleBySlug(slug);
  if (!a) notFound();
  return <ArticleView article={a} />;
}

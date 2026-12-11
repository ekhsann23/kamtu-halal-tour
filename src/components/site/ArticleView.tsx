import Link from "next/link";
import type { Article } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Img } from "./Img";
import { SimpleContent } from "./SimpleContent";

export function ArticleView({ article }: { article: Article }) {
  return (
    <article className="container-page max-w-3xl py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
        <Link href="/artikel" className="hover:underline">← Panduan perjalanan</Link>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight text-brand-800 md:text-4xl">{article.title}</h1>
      {article.published_at && <p className="mt-2 text-slate-500">{formatDate(article.published_at.slice(0, 10))}</p>}
      {article.cover_image && (
        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-brand-100">
          <Img src={article.cover_image} alt={article.cover_alt} sizes="(max-width: 768px) 100vw, 768px" priority />
        </div>
      )}
      {article.excerpt && <p className="mt-6 text-lg text-slate-700">{article.excerpt}</p>}
      <div className="mt-4 text-slate-800"><SimpleContent text={article.content} /></div>
    </article>
  );
}

import Link from "next/link";
import type { Article } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Img } from "./Img";
import { SimpleContent } from "./SimpleContent";

export function ArticleView({ article, related = [] }: { article: Article; related?: { slug: string; title: string }[] }) {
  const published = article.published_at?.slice(0, 10);
  const updated = article.updated_at?.slice(0, 10);
  return (
    <article className="container-page max-w-3xl py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
        <Link href="/artikel" className="hover:underline">← Panduan perjalanan</Link>
        {article.category && <span> · {article.category}</span>}
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight text-brand-800 md:text-4xl">{article.title}</h1>
      <p className="mt-2 text-slate-500">
        {published && <>Terbit <time dateTime={published}>{formatDate(published)}</time></>}
        {updated && published && updated > published && <> · Diperbarui <time dateTime={updated}>{formatDate(updated)}</time></>}
        {article.author_name && <> · Oleh {article.author_name}</>}
      </p>
      {article.cover_image && (
        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-brand-100">
          <Img src={article.cover_image} alt={article.cover_alt} sizes="(max-width: 768px) 100vw, 768px" priority />
        </div>
      )}
      {article.excerpt && <p className="mt-6 text-lg text-slate-700">{article.excerpt}</p>}
      <div className="mt-4 text-slate-800"><SimpleContent text={article.content} /></div>

      <aside aria-labelledby="h-art-cta" className="mt-10 rounded-2xl bg-brand-50 p-6">
        <h2 id="h-art-cta" className="text-xl font-extrabold text-brand-800">Rencanakan perjalanan Anda</h2>
        {related.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {related.map((p) => (
              <li key={p.slug}><Link href={`/paket/${p.slug}`} className="font-semibold text-brand-700 underline">{p.title}</Link></li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-slate-700">Lihat paket open trip yang sedang dibuka dan jadwal keberangkatan terdekat.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/paket" className="btn btn-primary">Lihat semua paket</Link>
          <Link href="/kontak" className="btn btn-outline">Konsultasi</Link>
        </div>
      </aside>
    </article>
  );
}

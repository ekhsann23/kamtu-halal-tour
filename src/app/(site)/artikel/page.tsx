import type { Metadata } from "next";
import Link from "next/link";
import { getPublicArticles } from "@/lib/data/cached";
import { Img } from "@/components/site/Img";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Panduan Perjalanan & Tips Wisata Halal",
  description: "Artikel panduan destinasi, persiapan perjalanan, dan tips wisata halal dari Kamtu Halal Tour.",
  alternates: { canonical: "/artikel" },
};

export default async function ArticlesPage() {
  const articles = await getPublicArticles();
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-extrabold text-brand-800 md:text-4xl">Panduan perjalanan</h1>
      <p className="mt-2 text-slate-600">Tips persiapan dan informasi destinasi.</p>
      {articles.length ? (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <li key={a.id} className="card relative overflow-hidden">
              <div className="relative aspect-[16/9] bg-brand-100"><Img src={a.cover_image} alt={a.cover_alt} sizes="(max-width: 768px) 100vw, 33vw" /></div>
              <div className="p-5">
                <h2 className="text-lg font-bold"><Link href={`/artikel/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h2>
                {a.published_at && <p className="mt-1 text-sm text-slate-500">{a.category && <>{a.category} · </>}{formatDate(a.published_at.slice(0, 10))}</p>}
                {a.excerpt && <p className="mt-2 text-slate-700">{a.excerpt}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card mt-8 p-8 text-center text-slate-600">Belum ada artikel. Nantikan panduan perjalanan dari kami.</p>
      )}
    </div>
  );
}

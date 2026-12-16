import type { Metadata } from "next";
import Link from "next/link";
import { getPublicArticles } from "@/lib/data/cached";
import { Img } from "@/components/site/Img";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const articles = await getPublicArticles();
  return {
    title: "Panduan Perjalanan & Tips Wisata Halal",
    description: "Artikel panduan destinasi, persiapan perjalanan, dan tips wisata halal dari Kamtu Halal Tour.",
    alternates: { canonical: "/artikel" },
    // Selama belum ada artikel terbit, halaman ini kosong → jangan diindeks (otomatis terindeks begitu ada artikel).
    ...(articles.length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function ArticlesPage() {
  const articles = await getPublicArticles();
  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Panduan</p>
      <h1 className="page-title">Panduan perjalanan</h1>
      <p className="page-lead">Tips persiapan dan informasi destinasi.</p>
      {articles.length ? (
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <li key={a.id} className="card group relative overflow-hidden p-2">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-100"><Img src={a.cover_image} alt={a.cover_alt} sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" /></div>
              <div className="px-3 pb-3 pt-4">
                <h2 className="text-xl leading-snug text-brand-900"><Link href={`/artikel/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h2>
                {a.published_at && <p className="mt-1 text-sm text-slate-600">{a.category && <>{a.category} · </>}{formatDate(a.published_at.slice(0, 10))}</p>}
                {a.excerpt && <p className="mt-2 leading-relaxed text-slate-600">{a.excerpt}</p>}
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

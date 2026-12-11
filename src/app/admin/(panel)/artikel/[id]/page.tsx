import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { ArticleEditor } from "@/components/admin/ArticleEditor";

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const a = await repo().getArticleById(id);
  if (!a) notFound();
  return (
    <div className="space-y-4">
      <Link href="/admin/artikel" className="text-sm text-brand-700 underline">← Daftar artikel</Link>
      <h1 className="text-2xl font-extrabold text-brand-800">Edit artikel</h1>
      {sp.baru && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-900">Artikel tersimpan.</p>}
      <ArticleEditor key={a.id} initial={a} />
    </div>
  );
}

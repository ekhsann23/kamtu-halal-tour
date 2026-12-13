import { PageHeader } from "@/components/admin/PageHeader";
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
      <Link href="/admin/artikel" className="text-sm font-semibold text-brand-700 hover:underline">← Daftar artikel</Link>
      <PageHeader title="Edit artikel" />
      {sp.baru && <p role="status" className="adm-alert adm-alert-ok">Artikel tersimpan.</p>}
      <ArticleEditor key={a.id} initial={a} />
    </div>
  );
}

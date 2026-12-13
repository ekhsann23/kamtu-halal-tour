import { PageHeader } from "@/components/admin/PageHeader";
import Link from "next/link";
import { ArticleEditor, emptyArticle } from "@/components/admin/ArticleEditor";

export default function NewArticle() {
  return (
    <div className="space-y-4">
      <Link href="/admin/artikel" className="text-sm font-semibold text-brand-700 hover:underline">← Daftar artikel</Link>
      <PageHeader title="Artikel baru" />
      <ArticleEditor initial={emptyArticle} />
    </div>
  );
}

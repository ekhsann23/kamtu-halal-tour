import Link from "next/link";
import { ArticleEditor, emptyArticle } from "@/components/admin/ArticleEditor";

export default function NewArticle() {
  return (
    <div className="space-y-4">
      <Link href="/admin/artikel" className="text-sm text-brand-700 underline">← Daftar artikel</Link>
      <h1 className="text-2xl font-extrabold text-brand-800">Artikel baru</h1>
      <ArticleEditor initial={emptyArticle} />
    </div>
  );
}

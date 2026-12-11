import Link from "next/link";
import { repo } from "@/lib/data";
import { StatusBadge, ConfirmDelete } from "@/components/admin/ui";
import { deleteArticleAction } from "../../actions";

export default async function AdminArticles({ searchParams }: { searchParams: Promise<{ dihapus?: string }> }) {
  const sp = await searchParams;
  const list = await repo().listArticles({ includeUnpublished: true });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-800">Artikel</h1>
        <Link href="/admin/artikel/baru" className="btn btn-primary">+ Artikel baru</Link>
      </div>
      {sp.dihapus && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-900">Artikel dihapus.</p>}
      {list.length === 0 ? <p className="card p-6 text-slate-600">Belum ada artikel.</p> : (
        <ul className="space-y-3">
          {list.map((a) => (
            <li key={a.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div><StatusBadge status={a.status} /><p className="mt-1 font-bold">{a.title}</p><p className="text-sm text-slate-500">/artikel/{a.slug}</p></div>
              <div className="flex gap-2">
                <Link href={`/admin/artikel/${a.id}`} className="btn btn-primary btn-sm">Edit</Link>
                <ConfirmDelete action={deleteArticleAction} id={a.id} title={`Hapus artikel "${a.title}"?`} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

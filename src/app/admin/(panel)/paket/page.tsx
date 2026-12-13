import { PageHeader } from "@/components/admin/PageHeader";
import Link from "next/link";
import { repo } from "@/lib/data";
import { formatDateRange, formatJuta } from "@/lib/format";
import { StatusBadge, ConfirmDelete } from "@/components/admin/ui";
import { deletePackageAction, duplicatePackageAction, setPackageStatusAction, togglePromoAction } from "../../actions";
import { CONFIRM } from "@/lib/types";

export default async function AdminPackages({ searchParams }: { searchParams: Promise<{ dihapus?: string; status?: string; q?: string }> }) {
  const sp = await searchParams;
  const all = await repo().listPackages({ includeUnpublished: true });
  const q = (sp.q || "").trim().toLowerCase().slice(0, 80);
  const matches = (p: (typeof all)[number]) =>
    !q || [p.title, p.slug, p.region, p.trip_type, ...p.destinations, ...p.cities].some((x) => (x || "").toLowerCase().includes(q));
  const list = all.filter((p) => (!sp.status || p.status === sp.status) && matches(p));
  const tabs = [
    { v: "", l: `Semua (${all.length})` },
    { v: "published", l: `Terbit (${all.filter((p) => p.status === "published").length})` },
    { v: "draft", l: `Draf (${all.filter((p) => p.status === "draft").length})` },
    { v: "archived", l: `Arsip (${all.filter((p) => p.status === "archived").length})` },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Paket"
        description="Kelola paket, harga, fasilitas, foto & poster, serta itinerary (di dalam Edit paket)."
        actions={<Link href="/admin/paket/baru" className="btn btn-primary">+ Paket baru</Link>}
      />
      {sp.dihapus && <p role="status" className="adm-alert adm-alert-ok">Paket berhasil dihapus.</p>}
      <form role="search" action="/admin/paket" className="flex flex-wrap items-end gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <div className="min-w-0 flex-1 sm:max-w-sm">
          <label htmlFor="cari-paket" className="field-label">Cari paket</label>
          <input id="cari-paket" name="q" type="search" defaultValue={sp.q || ""} placeholder="Nama, kota, atau negara" className="field" />
        </div>
        <button className="btn btn-outline">Cari</button>
        {q && <Link href={sp.status ? `/admin/paket?status=${sp.status}` : "/admin/paket"} className="btn btn-sm text-brand-700">Hapus pencarian</Link>}
      </form>
      {q && <p role="status" className="text-sm text-slate-600">{list.length} paket cocok dengan &ldquo;{sp.q}&rdquo;.</p>}
      <nav aria-label="Filter status" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link key={t.v} href={t.v ? `/admin/paket?status=${t.v}` : "/admin/paket"} aria-current={(sp.status || "") === t.v ? "page" : undefined} className="adm-tab">
            {t.l}
          </Link>
        ))}
      </nav>
      {list.length === 0 ? (
        <p className="card p-6 text-slate-600">{q ? "Tidak ada paket yang cocok. Coba kata lain." : "Belum ada paket di kategori ini."}</p>
      ) : (
        <ul className="space-y-3">
          {list.map((p) => (
            <li key={p.id} className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between" data-testid="admin-package-row">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} />
                  {p.is_promoted && <span className="adm-badge adm-badge-promo">Promo</span>}
                  {JSON.stringify(p).includes(CONFIRM) && <span className="confirm-mark text-xs">perlu konfirmasi</span>}
                </div>
                <p className="mt-1 font-bold"><Link href={`/admin/paket/${p.id}`} className="hover:underline">{p.title}</Link></p>
                <p className="text-sm text-slate-600">{formatDateRange(p.start_date, p.end_date)} · {p.price_from ? `IDR ${formatJuta(p.price_from)}` : "harga belum diisi"} · /paket/{p.slug}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/paket/${p.id}`} className="btn btn-primary btn-sm">Edit</Link>
                <Link href={`/admin/paket/${p.id}/pratinjau`} className="btn btn-outline btn-sm">Pratinjau</Link>
                {p.status !== "published" ? (
                  <form action={setPackageStatusAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="published" /><button className="btn btn-outline btn-sm">Terbitkan</button></form>
                ) : (
                  <form action={setPackageStatusAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="draft" /><button className="btn btn-outline btn-sm">Jadikan draf</button></form>
                )}
                {p.status !== "archived" && (
                  <form action={setPackageStatusAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="archived" /><button className="btn btn-outline btn-sm">Arsipkan</button></form>
                )}
                <form action={togglePromoAction}><input type="hidden" name="id" value={p.id} /><button className="btn btn-outline btn-sm">{p.is_promoted ? "Hapus promo" : "Jadikan promo"}</button></form>
                <form action={duplicatePackageAction}><input type="hidden" name="id" value={p.id} /><button className="btn btn-outline btn-sm">Duplikat</button></form>
                <ConfirmDelete action={deletePackageAction} id={p.id} title={`Hapus paket "${p.title}"?`} description="Paket akan dihapus permanen. Data minat yang terkait tetap tersimpan. Pertimbangkan 'Arsipkan' bila hanya ingin menyembunyikan." />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { repo } from "@/lib/data";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types";
import { ConfirmDelete, SubmitButton } from "@/components/admin/ui";
import { deleteLeadAction, updateLeadAction } from "../../actions";

export default async function AdminLeads({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const all = await repo().listLeads();
  const status = LEAD_STATUSES.some((s) => s.value === sp.status) ? (sp.status as LeadStatus) : "";
  const list = status ? all.filter((l) => l.status === status) : all;
  const waHref = (n: string) => `https://wa.me/${n.replace(/\D/g, "").replace(/^0/, "62")}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-800">Data minat & pesan</h1>
        <a href={`/admin/minat/export${status ? `?status=${status}` : ""}`} className="btn btn-outline btn-sm" download>Unduh CSV</a>
      </div>
      <nav aria-label="Filter status" className="flex flex-wrap gap-2">
        <a href="/admin/minat" aria-current={!status ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${!status ? "bg-brand-700 text-white" : "border bg-white"}`}>Semua ({all.length})</a>
        {LEAD_STATUSES.map((s) => (
          <a key={s.value} href={`/admin/minat?status=${s.value}`} aria-current={status === s.value ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${status === s.value ? "bg-brand-700 text-white" : "border bg-white"}`}>
            {s.label} ({all.filter((l) => l.status === s.value).length})
          </a>
        ))}
      </nav>
      {list.length === 0 ? (
        <p className="card p-6 text-slate-600">Belum ada data di kategori ini.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((l) => (
            <li key={l.id} className="card p-4" data-testid="lead-row">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold">{l.name} <span className="text-sm font-normal text-slate-500">· {l.kind === "kontak" ? "Pesan kontak" : "Formulir minat"}</span></p>
                  <p className="text-sm"><a href={waHref(l.whatsapp)} target="_blank" rel="noopener noreferrer" className="font-semibold text-wa underline">{l.whatsapp}</a>{l.participants ? ` · ${l.participants} orang` : ""}</p>
                  <p className="text-sm text-slate-700">{l.package_title || "—"}{l.departure_label && <span className="block text-xs text-slate-500">Jadwal: {l.departure_label}</span>}</p>
                  {l.message && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">“{l.message}”</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(l.created_at).toLocaleString("id-ID")}
                    {l.utm_source && ` · sumber: ${l.utm_source}${l.utm_campaign ? ` / ${l.utm_campaign}` : ""}`}
                  </p>
                </div>
                <form action={updateLeadAction} className="flex w-full flex-col gap-2 sm:w-72">
                  <input type="hidden" name="id" value={l.id} />
                  <label htmlFor={`st-${l.id}`} className="sr-only">Status tindak lanjut</label>
                  <select id={`st-${l.id}`} name="status" defaultValue={l.status} className="field">
                    {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <label htmlFor={`nt-${l.id}`} className="sr-only">Catatan admin</label>
                  <textarea id={`nt-${l.id}`} name="admin_note" rows={2} className="field text-sm" placeholder="Catatan internal" defaultValue={l.admin_note} />
                  <div className="flex gap-2">
                    <SubmitButton className="btn btn-primary btn-sm">Simpan</SubmitButton>
                    <ConfirmDelete action={deleteLeadAction} id={l.id} title={`Hapus data ${l.name}?`} description="Gunakan bila pelanggan meminta datanya dihapus." />
                  </div>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import Link from "next/link";
import { repo } from "@/lib/data";
import { DepartureForm } from "@/components/admin/ScheduleForms";
import { ConfirmDelete, StatusBadge } from "@/components/admin/ui";
import { deleteDepartureAction } from "../../actions";
import { departureLabel, sortDepartures, todayJakarta, visibleStatus } from "@/lib/departures";

export default async function AdminSchedule() {
  const packages = (await repo().listPackages({ includeUnpublished: true })).filter((p) => p.status !== "archived");
  const today = todayJakarta();
  const total = packages.reduce((n, p) => n + p.departures.length, 0);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800">Jadwal keberangkatan</h1>
        <p className="mt-1 text-sm text-slate-600">
          {total} jadwal di {packages.length} paket. Status hanya tampil di situs bila sudah diisi <strong>dan</strong> ditandai terverifikasi.
          Harga jadwal yang dikosongkan memakai harga paket.
        </p>
      </div>
      <section className="card p-5" aria-labelledby="new-dep">
        <h2 id="new-dep" className="mb-3 font-extrabold">Tambah jadwal</h2>
        {packages.length ? <DepartureForm packages={packages.map((p) => ({ id: p.id, title: p.title }))} label="Tambah jadwal" /> : <p className="text-slate-600">Buat paket terlebih dahulu.</p>}
      </section>
      {packages.map((p) => (
        <section key={p.id} className="space-y-3" aria-labelledby={`h-${p.id}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`h-${p.id}`} className="text-lg font-extrabold">{p.title}</h2>
            <StatusBadge status={p.status} />
            <Link href={`/admin/paket/${p.id}`} className="text-sm font-semibold text-brand-700 underline">Edit paket</Link>
          </div>
          {p.departures.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada jadwal untuk paket ini.</p>
          ) : (
            <ul className="space-y-3">
              {sortDepartures(p.departures).map((d) => {
                const past = (d.end_date || d.start_date) < today;
                return (
                  <li key={d.id} className={`card p-4 ${past ? "opacity-70" : ""}`} data-testid="admin-departure">
                    <p className="mb-2 text-sm font-bold">
                      {departureLabel(d)}
                      {past && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs">sudah lewat</span>}
                      {d.status && !visibleStatus(d) && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">status belum diverifikasi</span>}
                    </p>
                    <DepartureForm dep={d} packageId={p.id} label={`Jadwal ${departureLabel(d)} — ${p.title}`} />
                    <div className="mt-3 border-t pt-3">
                      <ConfirmDelete action={deleteDepartureAction} id={`${p.id}::${d.id}`} title={`Hapus jadwal ${departureLabel(d)}?`} label="Hapus jadwal" />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

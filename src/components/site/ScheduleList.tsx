import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import type { ScheduleRow } from "@/lib/departures";
import { departureLabel } from "@/lib/departures";
import { formatJuta } from "@/lib/format";
import { packageWaLink } from "@/lib/whatsapp";
import { DepartureStatus } from "./DepartureStatus";
import { WhatsAppIcon } from "./icons";

function Price({ price, original }: { price: number | null; original: number | null }) {
  if (price == null) return <span className="shrink-0 whitespace-nowrap text-sm text-slate-600">Hubungi kami</span>;
  return (
    <span className="flex shrink-0 flex-col whitespace-nowrap text-right">
      {original != null && original > price && <span className="text-xs text-slate-500 line-through"><span className="sr-only">Harga normal </span>IDR {formatJuta(original)}</span>}
      <span className="font-extrabold text-accent-600">IDR {formatJuta(price)}</span>
    </span>
  );
}

function Cta({ row, settings }: { row: ScheduleRow; settings: SiteSettings }) {
  const wa = packageWaLink(settings, row.pkg, row.dep);
  return wa ? (
    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm whitespace-nowrap" data-wa="set"
      aria-label={`Tanya jadwal ${departureLabel(row.dep)} ${row.pkg.title} via WhatsApp (tab baru)`}>
      <WhatsAppIcon className="h-4 w-4" /> Tanya
    </a>
  ) : (
    <Link href={`/paket/${row.pkg.slug}#daftar`} className="btn btn-primary btn-sm whitespace-nowrap">Daftar minat</Link>
  );
}

/** Daftar jadwal: tabel di layar lebar, kartu di ponsel. */
export function ScheduleList({ rows, settings, caption = "Jadwal keberangkatan" }: { rows: ScheduleRow[]; settings: SiteSettings; caption?: string }) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-brand-50 text-brand-900">
            <tr>
              <th scope="col" className="px-4 py-3">Keberangkatan</th>
              <th scope="col" className="px-4 py-3">Paket</th>
              <th scope="col" className="px-4 py-3">Durasi</th>
              <th scope="col" className="px-4 py-3">Harga mulai</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((r) => (
              <tr key={r.pkg.id + r.dep.id} data-testid="schedule-row">
                <td className="px-4 py-3 font-bold text-ink">{departureLabel(r.dep)}</td>
                <td className="px-4 py-3">
                  <Link href={`/paket/${r.pkg.slug}`} className="font-semibold text-brand-700 hover:underline">{r.pkg.title}</Link>
                  <span className="block text-xs text-slate-500">{r.pkg.destinations.join(" • ")}</span>
                  {r.dep.note && <span className="block text-xs text-slate-600">{r.dep.note}</span>}
                </td>
                <td className="px-4 py-3">{r.days ? `${r.days} hari` : "—"}</td>
                <td className="px-4 py-3"><Price price={r.price} original={r.original} /></td>
                <td className="px-4 py-3"><DepartureStatus dep={r.dep} /></td>
                <td className="px-4 py-3 text-right"><Cta row={r} settings={settings} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={r.pkg.id + r.dep.id} className="card p-4" data-testid="schedule-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-brand-700">{departureLabel(r.dep)}{r.days ? ` · ${r.days} hari` : ""}</p>
                <p className="mt-0.5 font-extrabold"><Link href={`/paket/${r.pkg.slug}`}>{r.pkg.title}</Link></p>
                <p className="text-xs text-slate-500">{r.pkg.destinations.join(" • ")}</p>
              </div>
              <Price price={r.price} original={r.original} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <DepartureStatus dep={r.dep} />
              <span className="ml-auto"><Cta row={r} settings={settings} /></span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

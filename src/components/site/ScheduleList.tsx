import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import type { ScheduleRow } from "@/lib/departures";
import { departureLabel, visibleStatus } from "@/lib/departures";
import { formatJuta } from "@/lib/format";
import { packageWaLink } from "@/lib/whatsapp";
import { DepartureStatus } from "./DepartureStatus";
import { WhatsAppIcon } from "./icons";

function Price({ price, original }: { price: number | null; original: number | null }) {
  if (price == null) return <span className="shrink-0 whitespace-nowrap text-sm text-slate-600">Hubungi kami</span>;
  return (
    <span className="flex shrink-0 flex-col whitespace-nowrap text-right">
      {original != null && original > price && <span className="text-xs text-slate-600 line-through"><span className="sr-only">Harga normal </span>Rp{formatJuta(original)}</span>}
      <span className="font-serif text-lg font-semibold leading-tight text-brand-900">Rp{formatJuta(price)}</span>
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
  // Kolom Status hanya tampil bila setidaknya satu jadwal punya status yang sudah diverifikasi admin.
  const hasStatus = rows.some((r) => visibleStatus(r.dep));
  return (
    <>
      <div className="hidden overflow-x-auto rounded-3xl border border-[#efe6d3] bg-white shadow-[0_14px_30px_-24px_rgb(7_61_46/0.35)] md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-cream text-xs uppercase tracking-[0.1em] text-slate-600">
            <tr>
              <th scope="col" className="px-5 py-3.5">Keberangkatan</th>
              <th scope="col" className="px-5 py-3.5">Paket</th>
              <th scope="col" className="px-5 py-3.5">Durasi</th>
              <th scope="col" className="px-5 py-3.5">Harga mulai</th>
              {hasStatus && <th scope="col" className="px-5 py-3.5">Status</th>}
              <th scope="col" className="px-5 py-3.5"><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efe6d3]">
            {rows.map((r) => (
              <tr key={r.pkg.id + r.dep.id} data-testid="schedule-row" className="transition hover:bg-ivory">
                <td className="px-5 py-4 font-serif text-base font-semibold text-ink">{departureLabel(r.dep)}</td>
                <td className="px-5 py-3.5">
                  <Link href={`/paket/${r.pkg.slug}`} className="font-semibold text-brand-800 hover:text-brand-900 hover:underline">{r.pkg.title}</Link>
                  <span className="block text-xs text-slate-600">{r.pkg.destinations.join(" • ")}</span>
                  {r.dep.note && <span className="block text-xs text-slate-600">{r.dep.note}</span>}
                </td>
                <td className="px-5 py-3.5">{r.days ? `${r.days} hari` : "—"}</td>
                <td className="px-5 py-3.5"><Price price={r.price} original={r.original} /></td>
                {hasStatus && <td className="px-5 py-3.5"><DepartureStatus dep={r.dep} /></td>}
                <td className="px-5 py-4 text-right"><Cta row={r} settings={settings} /></td>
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
                <p className="text-sm font-semibold text-gold-700">{departureLabel(r.dep)}{r.days ? ` · ${r.days} hari` : ""}</p>
                <p className="mt-1 font-serif text-lg font-semibold leading-snug text-brand-900"><Link href={`/paket/${r.pkg.slug}`}>{r.pkg.title}</Link></p>
                <p className="text-xs text-slate-600">{r.pkg.destinations.join(" • ")}</p>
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

import Link from "next/link";
import type { TourPackage } from "@/lib/types";
import { formatDateRange, formatJuta, daysBetweenInclusive } from "@/lib/format";
import { effectivePrice, nextDeparture, upcomingDepartures } from "@/lib/departures";
import { Img } from "./Img";
import { CalendarIcon, CheckIcon, ClockIcon, PinIcon, WhatsAppIcon } from "./icons";
import { DepartureStatus } from "./DepartureStatus";

export function packageDuration(p: Pick<TourPackage, "duration_days" | "start_date" | "end_date">): number | null {
  return p.duration_days ?? daysBetweenInclusive(p.start_date, p.end_date);
}

/**
 * Kartu paket. `waHref` = tautan WhatsApp dengan pesan paket (null bila nomor belum diatur).
 * Seluruh kartu dapat diklik (tautan judul), tombol CTA berada di atas lapisan tautan.
 */
export function PackageCard({ pkg, waHref, headingLevel = 3 }: { pkg: TourPackage; waHref?: string | null; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const next = nextDeparture(pkg);
  const more = Math.max(0, upcomingDepartures(pkg).length - 1);
  const days = packageDuration(next ? { ...pkg, start_date: next.start_date, end_date: next.end_date } : pkg);
  const { price, original } = effectivePrice(pkg, next);
  const facilities = pkg.includes.slice(0, 4);
  return (
    <article className="card group relative flex w-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg" data-testid="package-card">
      <div className="relative aspect-[16/10] bg-brand-100">
        <Img src={pkg.cover_image} alt={pkg.cover_alt} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {pkg.is_promoted && <span className="rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-white shadow">Promo</span>}
          {pkg.edition_label && <span className="rounded-full bg-sun-400 px-3 py-1 text-xs font-bold text-ink shadow">{pkg.edition_label}</span>}
        </div>
        {days && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-brand-800 shadow">{days} hari</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-start gap-1 text-sm font-semibold text-leaf-600">
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0" /> <span>{pkg.destinations.join(" • ") || pkg.region}</span>
        </p>
        <H className="mt-1 text-lg font-extrabold leading-snug text-ink">
          <Link href={`/paket/${pkg.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {pkg.title}
          </Link>
        </H>
        {pkg.cities.length > 0 && <p className="mt-1 line-clamp-1 text-sm text-slate-600">{pkg.cities.join(", ")}</p>}
        <ul className="mt-3 space-y-1 text-sm text-slate-700">
          <li className="flex flex-wrap items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-brand-600" />
            {next ? formatDateRange(next.start_date, next.end_date) : "Jadwal menyusul"}
            {more > 0 && <span className="text-xs font-semibold text-brand-700">+{more} jadwal lain</span>}
          </li>
          {days && (
            <li className="flex items-center gap-2"><ClockIcon className="h-4 w-4 text-brand-600" /> {days} hari</li>
          )}
        </ul>
        <DepartureStatus dep={next} className="mt-2 self-start" />
        {facilities.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Fasilitas unggulan">
            {facilities.map((f) => (
              <li key={f} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
                <CheckIcon className="h-3.5 w-3.5 text-leaf-500" /> {f}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-4">
          {price != null ? (
            <div>
              <p className="text-xs text-slate-600">Mulai dari</p>
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="text-xl font-extrabold text-accent-600">IDR {formatJuta(price)}</span>
                {original != null && original > price && (
                  <span className="text-sm text-slate-500 line-through"><span className="sr-only">Harga normal </span>{formatJuta(original)}</span>
                )}
              </p>
            </div>
          ) : (
            <p className="text-sm font-semibold text-slate-600">Harga: hubungi kami</p>
          )}
          <div className="relative z-10 mt-3 grid grid-cols-2 gap-2">
            <Link href={`/paket/${pkg.slug}`} className="btn btn-outline btn-sm" aria-label={`Lihat detail ${pkg.title}`}>Lihat Detail</Link>
            {waHref ? (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm" aria-label={`Tanya ${pkg.title} via WhatsApp (tab baru)`} data-wa="set">
                <WhatsAppIcon className="h-4 w-4" /> Tanya
              </a>
            ) : (
              <Link href={`/paket/${pkg.slug}#daftar`} className="btn btn-primary btn-sm" aria-label={`Daftar minat ${pkg.title}`}>Daftar minat</Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

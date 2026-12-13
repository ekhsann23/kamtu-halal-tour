import Link from "next/link";
import type { TourPackage } from "@/lib/types";
import { formatDateRange, formatJuta, daysBetweenInclusive } from "@/lib/format";
import { effectivePrice, nextDeparture, upcomingDepartures } from "@/lib/departures";
import { Img } from "./Img";
import { CalendarIcon, CheckIcon, PinIcon, WhatsAppIcon } from "./icons";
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
  const facilities = pkg.includes.slice(0, 3);
  const moreFacilities = Math.max(0, pkg.includes.length - facilities.length);
  return (
    <article className="card-soft group relative flex w-full flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-xl" data-testid="package-card">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-100 sm:aspect-[16/11]">
        <Img src={pkg.cover_image} alt={pkg.cover_alt} sizes="(max-width: 640px) 85vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-brand-900/80 to-transparent" aria-hidden="true" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {pkg.is_promoted && <span className="rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-white shadow">Promo</span>}
          {pkg.edition_label && <span className="rounded-full bg-sun-400 px-2.5 py-1 text-xs font-bold text-ink shadow">{pkg.edition_label}</span>}
        </div>
        <p className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
          <span className="flex min-w-0 items-center gap-1 text-sm font-semibold drop-shadow">
            <PinIcon className="h-4 w-4 shrink-0" /> <span className="truncate">{pkg.destinations.join(" • ") || pkg.region}</span>
          </span>
          {days && <span className="shrink-0 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-brand-800">{days} hari</span>}
        </p>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <H className="text-lg font-extrabold leading-snug text-ink">
          <Link href={`/paket/${pkg.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {pkg.title}
          </Link>
        </H>
        {pkg.cities.length > 0 && <p className="mt-1 line-clamp-1 text-sm text-slate-500">{pkg.cities.join(", ")}</p>}
        <ul className="mt-3 space-y-1 text-sm text-slate-700">
          <li className="flex flex-wrap items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-brand-600" />
            <span className="font-semibold">{next ? formatDateRange(next.start_date, next.end_date) : "Jadwal menyusul"}</span>
            {more > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">+{more} jadwal lain</span>}
          </li>
        </ul>
        <DepartureStatus dep={next} className="mt-2 self-start" />
        {facilities.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Fasilitas unggulan">
            {facilities.map((f) => (
              <li key={f} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <CheckIcon className="h-3.5 w-3.5 text-leaf-500" /> {f}
              </li>
            ))}
            {moreFacilities > 0 && <li className="rounded-full px-1.5 py-1 text-xs font-semibold text-brand-700">+{moreFacilities} lainnya</li>}
          </ul>
        )}
        <div className="mt-auto pt-4">
          {price != null ? (
            <div className="rounded-2xl bg-brand-50/70 px-4 py-3">
              <p className="text-xs font-medium text-slate-600">Mulai dari</p>
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-accent-600">IDR {formatJuta(price)}</span>
                {original != null && original > price && (
                  <span className="text-sm text-slate-500 line-through"><span className="sr-only">Harga normal </span>{formatJuta(original)}</span>
                )}
              </p>
            </div>
          ) : (
            <p className="rounded-2xl bg-brand-50/70 px-4 py-3 text-sm font-semibold text-slate-600">Harga: hubungi kami</p>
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

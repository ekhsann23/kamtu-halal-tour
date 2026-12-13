import { packageCover } from "@/lib/brand-photos";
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
export function PackageCard({ pkg, waHref, headingLevel = 3, priority }: { pkg: TourPackage; waHref?: string | null; headingLevel?: 2 | 3; /** Foto kartu pertama di atas lipatan: muat lebih dulu (LCP). */ priority?: boolean }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const next = nextDeparture(pkg);
  const more = Math.max(0, upcomingDepartures(pkg).length - 1);
  const days = packageDuration(next ? { ...pkg, start_date: next.start_date, end_date: next.end_date } : pkg);
  const { price, original } = effectivePrice(pkg, next);
  const facilities = pkg.includes.slice(0, 4);
  const cover = packageCover(pkg);
  const meta = [next ? formatDateRange(next.start_date, next.end_date) : "Jadwal menyusul", pkg.airline].filter(Boolean).join(" · ");
  return (
    <article className="card group relative flex w-full flex-col overflow-hidden rounded-[1.6rem] p-2.5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-30px_rgb(7_61_46/0.55)]" data-testid="package-card">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.1rem] bg-brand-100">
        <Img src={cover.src} alt={cover.alt} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" priority={priority} className="object-cover transition duration-500 group-hover:scale-[1.04]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pr-3">
          {pkg.is_promoted && <span className="rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-ink shadow-sm">Promo</span>}
          {pkg.edition_label && <span className="rounded-full bg-brand-900/90 px-3 py-1 text-xs font-semibold text-gold-300 shadow-sm backdrop-blur">{pkg.edition_label}</span>}
        </div>
        {days && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-brand-900 shadow-sm">{days} hari perjalanan</span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-5 sm:px-4">
        <p className="flex items-start gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">
          <PinIcon className="h-3.5 w-3.5 shrink-0" /> <span>{pkg.destinations.join(" · ") || pkg.region}</span>
        </p>
        <H className="mt-2 font-serif text-[1.3rem] font-semibold leading-snug text-ink">
          <Link href={`/paket/${pkg.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {pkg.title}
          </Link>
        </H>
        {pkg.cities.length > 0 && <p className="mt-1 line-clamp-1 text-sm text-slate-600">{pkg.cities.join(", ")}</p>}
        <ul className="mt-3 text-sm text-slate-600">
          <li className="flex flex-wrap items-center gap-2">
            <CalendarIcon className="h-4 w-4 shrink-0 text-gold-700" />
            <span>{meta}</span>
            {more > 0 && <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-semibold text-brand-800">+{more} jadwal lain</span>}
          </li>
        </ul>
        <DepartureStatus dep={next} className="mt-2 self-start" />
        {facilities.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Fasilitas unggulan">
            {facilities.map((f) => (
              <li key={f} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
                <CheckIcon className="h-3 w-3 text-brand-600" /> {f}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-[#efe6d3] pt-4">
            {price != null ? (
              <div>
                <p className="text-xs text-slate-600">Mulai dari / orang</p>
                <p className="mt-0.5 font-serif text-[1.65rem] font-semibold leading-none text-brand-900">IDR {formatJuta(price)}</p>
              </div>
            ) : (
              <p className="text-sm font-semibold text-slate-600">Harga: hubungi kami</p>
            )}
            {price != null && original != null && original > price && (
              <span className="pb-0.5 text-sm text-slate-600 line-through"><span className="sr-only">Harga normal </span>{formatJuta(original)}</span>
            )}
          </div>
          <div className="relative z-10 mt-4 grid grid-cols-2 gap-2">
            <Link href={`/paket/${pkg.slug}`} className="btn btn-outline min-h-11 px-3 text-sm" aria-label={`Detail Paket ${pkg.title}`}>Detail Paket</Link>
            {waHref ? (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-wa min-h-11 gap-1.5 px-3 text-sm" aria-label={`Konsultasi WhatsApp tentang ${pkg.title} (tab baru)`} data-wa="set">
                <WhatsAppIcon className="h-4 w-4" /> Konsultasi
              </a>
            ) : (
              <Link href={`/paket/${pkg.slug}#daftar`} className="btn btn-primary min-h-11 px-3 text-sm" aria-label={`Daftar minat ${pkg.title}`}>Daftar minat</Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

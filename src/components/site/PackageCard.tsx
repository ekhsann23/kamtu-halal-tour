import Link from "next/link";
import type { TourPackage } from "@/lib/types";
import { formatDateRange, formatJuta, daysBetweenInclusive } from "@/lib/format";
import { Img } from "./Img";
import { CalendarIcon, ClockIcon, PinIcon } from "./icons";

export function packageDuration(p: Pick<TourPackage, "duration_days" | "start_date" | "end_date">): number | null {
  return p.duration_days ?? daysBetweenInclusive(p.start_date, p.end_date);
}

export function PackageCard({ pkg, headingLevel = 3 }: { pkg: TourPackage; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const days = packageDuration(pkg);
  return (
    <article className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-[16/10] bg-brand-100">
        <Img src={pkg.cover_image} alt={pkg.cover_alt} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {pkg.is_promoted && <span className="rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-white">Promo</span>}
          {pkg.edition_label && (
            <span className="rounded-full bg-sun-400 px-3 py-1 text-xs font-bold text-ink">{pkg.edition_label}</span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1 text-sm font-semibold text-leaf-600">
          <PinIcon className="h-4 w-4" /> {pkg.destinations.join(" • ") || pkg.region}
        </p>
        <H className="mt-1 text-lg font-extrabold leading-snug text-ink">
          <Link href={`/paket/${pkg.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {pkg.title}
          </Link>
        </H>
        <ul className="mt-3 space-y-1 text-sm text-slate-700">
          <li className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-brand-600" /> {formatDateRange(pkg.start_date, pkg.end_date)}
          </li>
          {days && (
            <li className="flex items-center gap-2">
              <ClockIcon className="h-4 w-4 text-brand-600" /> {days} hari
            </li>
          )}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            {pkg.price_from != null ? (
              <>
                <p className="text-xs text-slate-600">Mulai dari</p>
                {pkg.price_original != null && pkg.price_original > pkg.price_from && (
                  <p className="text-sm text-slate-500 line-through">
                    <span className="sr-only">Harga normal </span>IDR {formatJuta(pkg.price_original)}
                  </p>
                )}
                <p className="text-xl font-extrabold text-accent-600">IDR {formatJuta(pkg.price_from)}</p>
              </>
            ) : (
              <p className="text-sm font-semibold text-slate-600">Harga: hubungi kami</p>
            )}
          </div>
          <span className="btn btn-outline btn-sm relative" aria-hidden="true">
            Lihat Detail
          </span>
        </div>
      </div>
    </article>
  );
}

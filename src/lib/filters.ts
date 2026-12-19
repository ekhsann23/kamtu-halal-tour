import type { TourPackage } from "./types";
import { daysBetweenInclusive, destinationName } from "./format";

export interface PackageFilters {
  q: string;
  destinasi: string;
  bulan: string; // YYYY-MM
  durasi: "" | "pendek" | "sedang" | "panjang";
  jenis: string;
}

export const EMPTY_PACKAGE_FILTERS: PackageFilters = { q: "", destinasi: "", bulan: "", durasi: "", jenis: "" };

export const DURATIONS = [
  { value: "pendek", label: "1–4 hari", min: 1, max: 4 },
  { value: "sedang", label: "5–8 hari", min: 5, max: 8 },
  { value: "panjang", label: "9 hari atau lebih", min: 9, max: 999 },
] as const;

export function parseFilters(sp: Record<string, string | string[] | undefined>): PackageFilters {
  const g = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v || "").slice(0, 100);
  };
  const durasi = g("durasi");
  return {
    q: g("q").trim(),
    destinasi: g("destinasi"),
    bulan: /^\d{4}-\d{2}$/.test(g("bulan")) ? g("bulan") : "",
    durasi: (["pendek", "sedang", "panjang"].includes(durasi) ? durasi : "") as PackageFilters["durasi"],
    jenis: g("jenis"),
  };
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export function applyFilters(list: TourPackage[], f: PackageFilters): TourPackage[] {
  return list.filter((p) => {
    if (f.q) {
      const hay = norm([p.title, p.summary, p.region, ...p.destinations, ...p.cities, p.edition_label].join(" "));
      if (!norm(f.q).split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    if (f.destinasi && !p.destinations.some((d) => destinationName(d) === destinationName(f.destinasi))) return false;
    if (f.jenis && p.trip_type !== f.jenis) return false;
    if (f.bulan) {
      // Cocok bila salah satu jadwal keberangkatan berlangsung pada bulan tsb.
      const ranges = p.departures?.length
        ? p.departures.map((d) => [d.start_date, d.end_date || d.start_date])
        : p.start_date
          ? [[p.start_date, p.end_date || p.start_date]]
          : [];
      if (!ranges.some(([a, b]) => a.slice(0, 7) <= f.bulan && b.slice(0, 7) >= f.bulan)) return false;
    }
    if (f.durasi) {
      const d = p.duration_days ?? daysBetweenInclusive(p.start_date, p.end_date);
      const r = DURATIONS.find((x) => x.value === f.durasi)!;
      if (d == null || d < r.min || d > r.max) return false;
    }
    return true;
  });
}

export function filterOptions(list: TourPackage[]) {
  const uniq = (a: string[]) => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, "id"));
  return {
    destinations: uniq(list.flatMap((p) => p.destinations.map(destinationName))),
    types: uniq(list.map((p) => p.trip_type)),
    months: uniq(
      list.flatMap((p) =>
        p.departures?.length ? p.departures.map((d) => d.start_date.slice(0, 7)) : p.start_date ? [p.start_date.slice(0, 7)] : [],
      ),
    ),
  };
}

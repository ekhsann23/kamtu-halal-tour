import type { Departure, TourPackage } from "./types";
import { DEPARTURE_STATUSES } from "./types";
import { daysBetweenInclusive, destinationName, formatDateRange } from "./format";

/** Tanggal hari ini di zona waktu Indonesia Barat (YYYY-MM-DD). */
export function todayJakarta(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Paket lama (tanpa daftar jadwal) diubah otomatis menjadi satu jadwal dari tanggalnya. */
export function normalizePackage(p: TourPackage): TourPackage {
  const departures = Array.isArray(p.departures)
    ? p.departures
    : p.start_date
      ? [{ id: "j1", start_date: p.start_date, end_date: p.end_date || p.start_date, price: null, price_original: null, status: null, status_verified: false, seats_note: "", note: "" }]
      : [];
  // Data lama: galeri hanya {url, alt}; kolom fasilitas belum dikonfirmasi belum ada.
  const gallery = (Array.isArray(p.gallery) ? p.gallery : []).map((g) => ({
    url: g.url ?? "",
    alt: g.alt ?? "",
    caption: g.caption ?? "",
    kind: g.kind === "poster" ? ("poster" as const) : ("foto" as const),
    is_public: g.is_public ?? true,
  }));
  return {
    ...p,
    departures,
    gallery,
    facilities_pending: Array.isArray(p.facilities_pending) ? p.facilities_pending : [],
    // Kolom SEO baru (migrasi 20261217) — data lama/DB yang belum dimigrasi belum punya.
    seo_image: p.seo_image ?? "",
    canonical_url: p.canonical_url ?? "",
  };
}

export function sortDepartures(list: Departure[]): Departure[] {
  return [...list].sort((a, b) => a.start_date.localeCompare(b.start_date));
}

export function upcomingDepartures(p: Pick<TourPackage, "departures">, today = todayJakarta()): Departure[] {
  return sortDepartures((p.departures || []).filter((d) => d.start_date >= today));
}

export function nextDeparture(p: Pick<TourPackage, "departures">, today = todayJakarta()): Departure | null {
  return upcomingDepartures(p, today)[0] ?? null;
}

/** Tanggal ringkas paket diambil dari jadwal terdekat (atau jadwal paling awal bila semua sudah lewat). */
export function deriveDates(p: TourPackage, today = todayJakarta()): TourPackage {
  const all = sortDepartures(p.departures || []);
  if (!all.length) return p;
  const d = all.find((x) => x.start_date >= today) ?? all[0];
  return { ...p, start_date: d.start_date, end_date: d.end_date };
}

export function effectivePrice(p: Pick<TourPackage, "price_from" | "price_original">, d?: Departure | null) {
  return {
    price: d?.price ?? p.price_from,
    original: d?.price != null ? d.price_original : (d?.price_original ?? p.price_original),
  };
}

/** Status hanya boleh tampil bila diisi DAN ditandai sudah diverifikasi admin. */
export function visibleStatus(d: Departure | null | undefined) {
  if (!d || !d.status || !d.status_verified) return null;
  return DEPARTURE_STATUSES.find((s) => s.value === d.status) ?? null;
}

export function departureLabel(d: Pick<Departure, "start_date" | "end_date">): string {
  return formatDateRange(d.start_date, d.end_date);
}

export function departureDays(d: Pick<Departure, "start_date" | "end_date">): number | null {
  return daysBetweenInclusive(d.start_date, d.end_date);
}

// ---------------- Jadwal keberangkatan (halaman /jadwal) ----------------
export interface ScheduleRow {
  pkg: TourPackage;
  dep: Departure;
  price: number | null;
  original: number | null;
  days: number | null;
}

export function scheduleRows(packages: TourPackage[], today = todayJakarta()): ScheduleRow[] {
  return packages
    .flatMap((pkg) =>
      upcomingDepartures(pkg, today).map((dep) => {
        const { price, original } = effectivePrice(pkg, dep);
        return { pkg, dep, price, original, days: departureDays(dep) };
      }),
    )
    .sort((a, b) => a.dep.start_date.localeCompare(b.dep.start_date) || a.pkg.title.localeCompare(b.pkg.title));
}

export const PRICE_RANGES = [
  { value: "lt10", label: "Di bawah Rp10 jt", min: 0, max: 9_999_999 },
  { value: "10-20", label: "Rp10–20 jt", min: 10_000_000, max: 20_000_000 },
  { value: "gt20", label: "Di atas Rp20 jt", min: 20_000_001, max: Number.MAX_SAFE_INTEGER },
] as const;

export const SCHEDULE_DURATIONS = [
  { value: "pendek", label: "1–4 hari", min: 1, max: 4 },
  { value: "sedang", label: "5–8 hari", min: 5, max: 8 },
  { value: "panjang", label: "9 hari atau lebih", min: 9, max: 999 },
] as const;

export interface ScheduleFilters {
  destinasi: string;
  bulan: string; // "01".."12"
  tahun: string; // "2027"
  durasi: string;
  harga: string;
  jenis: string;
}

export function parseScheduleFilters(sp: Record<string, string | string[] | undefined>): ScheduleFilters {
  const g = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v || "").slice(0, 100);
  };
  return {
    destinasi: g("destinasi"),
    bulan: /^(0[1-9]|1[0-2])$/.test(g("bulan")) ? g("bulan") : "",
    tahun: /^\d{4}$/.test(g("tahun")) ? g("tahun") : "",
    durasi: SCHEDULE_DURATIONS.some((d) => d.value === g("durasi")) ? g("durasi") : "",
    harga: PRICE_RANGES.some((d) => d.value === g("harga")) ? g("harga") : "",
    jenis: g("jenis"),
  };
}

export function applyScheduleFilters(rows: ScheduleRow[], f: ScheduleFilters): ScheduleRow[] {
  return rows.filter((r) => {
    // Bandingkan nama yang sudah dirapikan, agar "Inggris" juga mencakup "Inggris (United Kingdom)".
    if (f.destinasi && !r.pkg.destinations.some((d) => destinationName(d) === destinationName(f.destinasi))) return false;
    if (f.jenis && r.pkg.trip_type !== f.jenis) return false;
    if (f.tahun && r.dep.start_date.slice(0, 4) !== f.tahun) return false;
    if (f.bulan && r.dep.start_date.slice(5, 7) !== f.bulan) return false;
    if (f.durasi) {
      const d = SCHEDULE_DURATIONS.find((x) => x.value === f.durasi)!;
      if (r.days == null || r.days < d.min || r.days > d.max) return false;
    }
    if (f.harga) {
      const h = PRICE_RANGES.find((x) => x.value === f.harga)!;
      if (r.price == null || r.price < h.min || r.price > h.max) return false;
    }
    return true;
  });
}

export function scheduleOptions(rows: ScheduleRow[]) {
  const uniq = (a: string[]) => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, "id"));
  return {
    destinations: uniq(rows.flatMap((r) => r.pkg.destinations.map(destinationName))),
    years: uniq(rows.map((r) => r.dep.start_date.slice(0, 4))),
    types: uniq(rows.map((r) => r.pkg.trip_type)),
    // Hanya bulan yang punya jadwal ("01".."12"), agar pilihan bulan tidak berujung kosong.
    months: [...new Set(rows.map((r) => r.dep.start_date.slice(5, 7)).filter(Boolean))].sort(),
  };
}

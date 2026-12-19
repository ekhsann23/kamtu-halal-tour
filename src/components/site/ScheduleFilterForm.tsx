import Link from "next/link";
import type { ScheduleFilters } from "@/lib/departures";
import { PRICE_RANGES, SCHEDULE_DURATIONS } from "@/lib/departures";

const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

export function ScheduleFilterForm({
  f,
  opts,
  compact,
}: {
  f: ScheduleFilters;
  opts: { destinations: string[]; years: string[]; types: string[]; months?: string[] };
  compact?: boolean;
}) {
  const active = Object.values(f).some(Boolean);
  const sel = (id: string, label: string, value: string, options: { value: string; label: string }[]) => (
    <div>
      <label htmlFor={id} className={compact ? "mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-600" : "field-label"}>{label}</label>
      <select id={id} name={id} className={compact ? "field bg-ivory text-ink" : "field text-ink"} defaultValue={value}>
        <option value="">Semua</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
  return (
    <form method="get" action="/jadwal" role="search" aria-label="Filter jadwal keberangkatan"
      className={compact ? "grid grid-cols-2 gap-3 md:grid-cols-[repeat(3,minmax(0,1fr))_auto] md:items-end" : "card grid grid-cols-2 gap-4 p-4 md:grid-cols-3 md:items-end lg:grid-cols-6"}>
      {sel("destinasi", "Destinasi", f.destinasi, opts.destinations.map((d) => ({ value: d, label: d })))}
      {sel("bulan", "Bulan", f.bulan, MONTHS.map((m, i) => ({ value: String(i + 1).padStart(2, "0"), label: m }))
        // Tampilkan hanya bulan yang punya jadwal; bulan yang sedang dipilih tetap ada agar filter aktif terlihat.
        .filter((o) => !opts.months || opts.months.includes(o.value) || o.value === f.bulan))}
      {!compact && sel("tahun", "Tahun", f.tahun, opts.years.map((y) => ({ value: y, label: y })))}
      {!compact && sel("durasi", "Durasi", f.durasi, SCHEDULE_DURATIONS.map((d) => ({ value: d.value, label: d.label })))}
      {!compact && sel("harga", "Harga", f.harga, PRICE_RANGES.map((d) => ({ value: d.value, label: d.label })))}
      {sel("jenis", "Jenis perjalanan", f.jenis, opts.types.map((t) => ({ value: t, label: t })))}
      <div className={compact ? "col-span-2 md:col-span-1" : "col-span-2 flex gap-2 md:col-span-3 lg:col-span-6"}>
        <button type="submit" className={compact ? "btn btn-primary w-full rounded-xl md:px-7" : "btn btn-primary"}>{compact ? "Cari jadwal" : "Terapkan"}</button>
        {!compact && active && <Link href="/jadwal" className="btn btn-outline">Reset</Link>}
      </div>
    </form>
  );
}

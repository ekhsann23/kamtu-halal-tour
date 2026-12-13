import type { Metadata } from "next";
import Link from "next/link";
import { MobileFilters } from "@/components/site/MobileFilters";
import { getPublishedPackages, getSettings } from "@/lib/data/cached";
import { packageWaLink } from "@/lib/whatsapp";
import { nextDeparture } from "@/lib/departures";
import { applyFilters, DURATIONS, filterOptions, parseFilters } from "@/lib/filters";
import { PackageCard } from "@/components/site/PackageCard";
import { monthLabel } from "@/lib/format";
import { TrackOnView } from "@/components/site/Analytics";

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: SP): Promise<Metadata> {
  const filtered = Object.values(parseFilters(await searchParams)).some(Boolean);
  return {
    title: "Paket Open Trip Halal ke Luar Negeri — Brunei, Asia, Eropa, Turki",
    description: "Katalog paket open trip halal Kamtu Halal Tour: bandingkan jadwal, harga, maskapai, dan fasilitas. Cari berdasarkan destinasi, bulan keberangkatan, dan durasi.",
    alternates: { canonical: "/paket" },
    // Hasil pencarian/filter tidak diindeks (konten duplikat katalog), tetapi tautannya tetap diikuti.
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function PackagesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const [all, settings] = await Promise.all([getPublishedPackages(), getSettings()]);
  const f = parseFilters(sp);
  const list = applyFilters(all, f);
  const opts = filterOptions(all);
  const active = Object.values(f).some(Boolean);

  return (
    <div className="container-page py-6 md:py-10">
      {f.q && <TrackOnView name="search_package" params={{ search_term: f.q, results: list.length }} />}
      {(f.destinasi || f.bulan || f.durasi || f.jenis) && (
        <TrackOnView name="filter_package" params={{ destinasi: f.destinasi, bulan: f.bulan, durasi: f.durasi, jenis: f.jenis, results: list.length }} />
      )}
      <p className="eyebrow hidden md:block">Paket wisata</p>
      <h1 className="page-title">Paket open trip halal</h1>
      <p className="page-lead">Temukan perjalanan sesuai tujuan dan waktu liburan Anda.</p>

      <form method="get" action="/paket" role="search" aria-label="Cari dan filter paket" className="card mt-4 grid gap-3 p-4 md:mt-6 md:grid-cols-6 md:items-end md:gap-4">
        <div className="md:col-span-2">
          <label htmlFor="q" className="field-label">Cari</label>
          <input id="q" name="q" type="search" className="field" placeholder="mis. London, Tokyo" defaultValue={f.q} />
        </div>
        <MobileFilters defaultOpen={Boolean(f.destinasi || f.bulan || f.durasi || f.jenis)} label="Filter destinasi, bulan, durasi">
        <div>
          <label htmlFor="destinasi" className="field-label">Destinasi</label>
          <select id="destinasi" name="destinasi" className="field" defaultValue={f.destinasi}>
            <option value="">Semua</option>
            {opts.destinations.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="bulan" className="field-label">Bulan</label>
          <select id="bulan" name="bulan" className="field" defaultValue={f.bulan}>
            <option value="">Semua</option>
            {opts.months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="durasi" className="field-label">Durasi</label>
          <select id="durasi" name="durasi" className="field" defaultValue={f.durasi}>
            <option value="">Semua</option>
            {DURATIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="jenis" className="field-label">Jenis</label>
          <select id="jenis" name="jenis" className="field" defaultValue={f.jenis}>
            <option value="">Semua</option>
            {opts.types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        </MobileFilters>
        <div className="flex gap-2 md:col-span-6">
          <button type="submit" className="btn btn-primary">Terapkan</button>
          {active && <Link href="/paket" className="btn btn-outline">Reset</Link>}
        </div>
      </form>

      <p className="mt-6 text-sm text-slate-600" role="status" aria-live="polite">
        {list.length} paket ditemukan
      </p>
      {list.length ? (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => <li key={p.id} className="flex"><PackageCard pkg={p} headingLevel={2} priority={i === 0} waHref={packageWaLink(settings, p, nextDeparture(p))} /></li>)}
        </ul>
      ) : (
        <div className="card mt-4 p-8 text-center">
          <p className="font-serif text-xl font-semibold text-brand-900">Belum ada paket yang cocok.</p>
          <p className="mt-1 text-slate-600">Coba ubah filter atau hubungi kami untuk jadwal lainnya.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/paket" className="btn btn-outline">Lihat semua paket</Link>
            <Link href="/kontak" className="btn btn-primary">Hubungi kami</Link>
          </div>
        </div>
      )}
    </div>
  );
}

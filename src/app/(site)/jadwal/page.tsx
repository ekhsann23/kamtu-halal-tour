import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedPackages, getSettings } from "@/lib/data/cached";
import { applyScheduleFilters, parseScheduleFilters, scheduleOptions, scheduleRows } from "@/lib/departures";
import { ScheduleList } from "@/components/site/ScheduleList";
import { ScheduleFilterForm } from "@/components/site/ScheduleFilterForm";
import { WaButton } from "@/components/site/WaButton";
import { generalWaMessage, waLink } from "@/lib/whatsapp";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const filtered = Object.values(parseScheduleFilters(await searchParams)).some(Boolean);
  return {
    title: "Jadwal Keberangkatan Open Trip & Harga",
    description: "Jadwal keberangkatan open trip Kamtu Halal Tour: filter berdasarkan destinasi, bulan, tahun, durasi, harga, dan jenis perjalanan.",
    alternates: { canonical: "/jadwal" },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function SchedulePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sp, settings, packages] = await Promise.all([searchParams, getSettings(), getPublishedPackages()]);
  const all = scheduleRows(packages);
  const f = parseScheduleFilters(sp);
  const rows = applyScheduleFilters(all, f);
  const wa = waLink(settings, generalWaMessage(settings));

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-extrabold text-brand-800 md:text-4xl">Jadwal keberangkatan</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Semua jadwal open trip yang sedang dibuka, diurutkan dari yang paling dekat. Status kursi hanya ditampilkan bila sudah diverifikasi tim kami.</p>
      <div className="mt-6"><ScheduleFilterForm f={f} opts={scheduleOptions(all)} /></div>
      <p className="mt-6 text-sm text-slate-600" role="status" aria-live="polite">{rows.length} jadwal ditemukan</p>
      {rows.length ? (
        <div className="mt-4"><ScheduleList rows={rows} settings={settings} /></div>
      ) : (
        <div className="card mt-4 p-8 text-center">
          <p className="text-lg font-bold">Belum ada jadwal yang cocok.</p>
          <p className="mt-1 text-slate-600">Ubah filter, atau tanyakan rencana perjalanan Anda — kami kabari bila ada jadwal baru.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/jadwal" className="btn btn-outline">Lihat semua jadwal</Link>
            <WaButton href={wa} label="Tanya via WhatsApp" className="btn btn-wa" />
          </div>
        </div>
      )}
      {settings.price_disclaimer && <p className="mt-6 text-sm text-slate-500">{settings.price_disclaimer}</p>}
    </div>
  );
}

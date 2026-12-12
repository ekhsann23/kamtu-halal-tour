import Link from "next/link";
import type { SiteSettings, TourPackage } from "@/lib/types";
import { formatDateRange, formatIDR, formatJuta } from "@/lib/format";
import { packageWaLink, packageWaMessage, waLink } from "@/lib/whatsapp";
import { departureDays, departureLabel, effectivePrice, nextDeparture, upcomingDepartures } from "@/lib/departures";
import { DepartureStatus } from "./DepartureStatus";
import { Img } from "./Img";
import { Marked, MultiLine } from "./Marked";
import { WaButton } from "./WaButton";
import { LeadForm } from "./LeadForm";
import { packageDuration } from "./PackageCard";
import { CalendarIcon, CheckIcon, ClockIcon, MosqueIcon, PinIcon, PlaneIcon, XIcon } from "./icons";

interface Props {
  pkg: TourPackage;
  settings: SiteSettings;
  allPackages: { id: string; title: string }[];
  preview?: boolean;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="border-b border-slate-200 py-3 last:border-0 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="font-semibold text-slate-800">{label}</dt>
      <dd className="mt-1 text-slate-700 sm:col-span-2 sm:mt-0">
        <MultiLine text={value} />
      </dd>
    </div>
  );
}

export function PackageDetail({ pkg, settings, allPackages, preview }: Props) {
  const days = packageDuration(pkg);
  const upcoming = upcomingDepartures(pkg);
  const next = nextDeparture(pkg);
  const wa = waLink(settings, packageWaMessage(settings, pkg, { departure: upcoming.length === 1 ? next : null }));
  const headline = effectivePrice(pkg, next);
  const muslim = [
    { label: "Waktu salat", value: pkg.prayer_info },
    { label: "Makanan halal", value: pkg.halal_food_info },
    { label: "Fasilitas ramah Muslim", value: pkg.muslim_friendly_notes },
  ].filter((x) => x.value);
  const practical = [
    { label: "Maskapai", value: pkg.airline },
    { label: "Penerbangan", value: pkg.flight_info },
    { label: "Bagasi", value: pkg.baggage },
    { label: "Kota keberangkatan", value: pkg.departure_city },
    { label: "Hotel", value: pkg.hotel_info },
    { label: "Transportasi", value: pkg.transport_info },
    { label: "Tour leader", value: pkg.tour_leader_info },
    { label: "Dokumen", value: pkg.documents_info },
    { label: "Ketentuan pembayaran", value: pkg.payment_terms },
  ];
  const toc = [
    { id: "jadwal", label: "Jadwal & harga" },
    pkg.itinerary.length > 0 && { id: "itinerary", label: "Itinerary" },
    { id: "fasilitas", label: "Fasilitas" },
    { id: "info", label: "Info perjalanan" },
    { id: "daftar", label: "Daftar minat" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <div className="pb-24 md:pb-0">
      {/* Hero paket */}
      <section className="relative isolate overflow-hidden bg-brand-800 text-white">
        <div className="absolute inset-0 -z-10 opacity-40">
          <Img src={pkg.cover_image} alt="" sizes="100vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900 via-brand-900/70 to-brand-800/30" />
        <div className="container-page py-10 md:py-16">
          <nav aria-label="Breadcrumb" className="text-sm text-brand-100">
            <ol className="flex flex-wrap gap-1">
              <li><Link href="/" className="hover:underline">Beranda</Link> /</li>
              <li><Link href="/paket" className="hover:underline">Paket</Link> /</li>
              <li aria-current="page" className="font-semibold text-white">{pkg.title}</li>
            </ol>
          </nav>
          <div className="mt-4 flex flex-wrap gap-2">
            {pkg.edition_label && <span className="rounded-full bg-sun-400 px-3 py-1 text-sm font-bold text-ink">{pkg.edition_label}</span>}
            {pkg.trip_type && <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">{pkg.trip_type}</span>}
          </div>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight md:text-5xl">{pkg.title}</h1>
          {pkg.summary && <p className="mt-3 max-w-2xl text-lg text-brand-50">{pkg.summary}</p>}
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-brand-50">
            <li className="flex items-center gap-2"><CalendarIcon /> {formatDateRange(pkg.start_date, pkg.end_date)}</li>
            {days && <li className="flex items-center gap-2"><ClockIcon /> {days} hari</li>}
            {pkg.airline && <li className="flex items-center gap-2"><PlaneIcon /> {pkg.airline}</li>}
          </ul>
          {pkg.cities.length > 0 && (
            <p className="mt-3 flex items-start gap-2 text-brand-100">
              <PinIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{pkg.cities.join(" • ")}</span>
            </p>
          )}
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-12">
          {toc.length > 1 && (
            <nav aria-label="Isi halaman" className="-mx-1 flex gap-2 overflow-x-auto pb-1">
              {toc.map((t) => (
                <a key={t.id} href={`#${t.id}`} className="shrink-0 rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                  {t.label}
                </a>
              ))}
            </nav>
          )}

          <section id="jadwal" aria-labelledby="h-jadwal" className="scroll-mt-24">
            <h2 id="h-jadwal" className="text-2xl font-extrabold text-brand-800">Jadwal & harga</h2>
            {upcoming.length ? (
              <ul className="mt-4 space-y-3">
                {upcoming.map((d) => {
                  const pr = effectivePrice(pkg, d);
                  const days = departureDays(d);
                  const dWa = packageWaLink(settings, pkg, d);
                  return (
                    <li key={d.id} className="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4" data-testid="detail-departure">
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold text-ink">{departureLabel(d)}</p>
                        <p className="text-sm text-slate-600">{[days ? `${days} hari` : "", d.seats_note && d.status_verified ? d.seats_note : "", d.note].filter(Boolean).join(" · ")}</p>
                        <div className="mt-2"><DepartureStatus dep={d} /></div>
                      </div>
                      <div className="text-right">
                        {pr.price != null ? (
                          <>
                            {pr.original != null && pr.original > pr.price && <p className="text-sm text-slate-500 line-through"><span className="sr-only">Harga normal </span>{formatIDR(pr.original)}</p>}
                            <p className="text-xl font-extrabold text-accent-600">{formatIDR(pr.price)}</p>
                          </>
                        ) : <p className="font-bold">Hubungi kami</p>}
                      </div>
                      {!preview && (dWa ? (
                        <a href={dWa} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm w-full sm:w-auto" aria-label={`Tanya jadwal ${departureLabel(d)} via WhatsApp (tab baru)`}>
                          Tanya jadwal ini
                        </a>
                      ) : (
                        <a href="#daftar" className="btn btn-outline btn-sm w-full sm:w-auto">Daftar minat</a>
                      ))}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="card mt-4 p-5 text-slate-600">Jadwal keberangkatan berikutnya belum dibuka. Daftar minat atau hubungi kami untuk info jadwal terbaru.</p>
            )}
            {settings.price_disclaimer && <p className="mt-3 text-sm text-slate-500">{settings.price_disclaimer}</p>}
          </section>

          {pkg.description && (
            <section aria-labelledby="h-desc">
              <h2 id="h-desc" className="text-2xl font-extrabold text-brand-800">Tentang paket</h2>
              <div className="mt-3 text-slate-700"><MultiLine text={pkg.description} /></div>
            </section>
          )}

          {pkg.gallery.length > 0 && (
            <section aria-labelledby="h-gal">
              <h2 id="h-gal" className="text-2xl font-extrabold text-brand-800">Galeri</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                {pkg.gallery.map((g, i) => (
                  <li key={i} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-brand-100">
                    <Img src={g.url} alt={g.alt} sizes="(max-width: 768px) 50vw, 25vw" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {pkg.itinerary.length > 0 && (
            <section id="itinerary" aria-labelledby="h-itin" className="scroll-mt-24">
              <h2 id="h-itin" className="text-2xl font-extrabold text-brand-800">Itinerary</h2>
              {pkg.itinerary_is_sample && (
                <p className="mt-3 rounded-lg border border-sun-400 bg-amber-50 p-3 text-sm text-amber-900">
                  <strong>Contoh itinerary.</strong> Urutan kegiatan di bawah masih berupa kerangka dan belum final. Hubungi kami untuk jadwal terbaru.
                </p>
              )}
              <ol className="mt-5 space-y-4">
                {pkg.itinerary.map((day, i) => (
                  <li key={day.id} className="card p-5">
                    <h3 className="flex flex-wrap items-baseline gap-x-3 text-lg font-bold">
                      <span className="rounded-full bg-brand-700 px-3 py-0.5 text-sm text-white">Hari {i + 1}</span>
                      {day.date_label && <span className="text-sm font-semibold text-slate-500">{day.date_label}</span>}
                      <span className="w-full pt-2 sm:w-auto sm:pt-0"><Marked text={day.title} /></span>
                    </h3>
                    {day.activities.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {day.activities.map((a) => (
                          <li key={a.id} className="flex gap-3 text-slate-700">
                            <span className={`${a.time ? "w-14" : "w-3"} shrink-0 text-sm font-semibold text-brand-600`}>{a.time || "•"}</span>
                            <span><Marked text={a.text} /></span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {muslim.length > 0 && (
            <section aria-labelledby="h-muslim">
              <h2 id="h-muslim" className="flex items-center gap-2 text-2xl font-extrabold text-brand-800">
                <MosqueIcon className="h-7 w-7 text-leaf-600" /> Ibadah & makanan halal
              </h2>
              <dl className="card mt-4 px-5">
                {muslim.map((m) => <InfoRow key={m.label} {...m} />)}
              </dl>
            </section>
          )}

          <section id="fasilitas" aria-labelledby="h-fas" className="scroll-mt-24">
            <h2 id="h-fas" className="text-2xl font-extrabold text-brand-800">Fasilitas</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="card p-5">
                <h3 className="font-bold text-leaf-600">Termasuk</h3>
                {pkg.includes.length ? (
                  <ul className="mt-3 space-y-2">
                    {pkg.includes.map((x) => (
                      <li key={x} className="flex gap-2"><CheckIcon className="h-5 w-5 shrink-0 text-leaf-500" /> <Marked text={x} /></li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-slate-600">Akan diinformasikan.</p>}
              </div>
              <div className="card p-5">
                <h3 className="font-bold text-accent-600">Tidak termasuk</h3>
                {pkg.excludes.length ? (
                  <ul className="mt-3 space-y-2">
                    {pkg.excludes.map((x) => (
                      <li key={x} className="flex gap-2"><XIcon className="h-5 w-5 shrink-0 text-accent-500" /> <Marked text={x} /></li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-slate-600">Tanyakan kepada tim kami untuk rincian biaya di luar paket.</p>}
              </div>
            </div>
          </section>

          <section id="info" aria-labelledby="h-info" className="scroll-mt-24">
            <h2 id="h-info" className="text-2xl font-extrabold text-brand-800">Informasi perjalanan</h2>
            <dl className="card mt-4 px-5">
              {practical.map((p) => <InfoRow key={p.label} {...p} />)}
            </dl>
            {pkg.terms && (
              <div className="mt-4 text-sm text-slate-700">
                <h3 className="font-bold">Syarat & ketentuan</h3>
                <div className="mt-2"><MultiLine text={pkg.terms} /></div>
              </div>
            )}
          </section>
        </div>

        {/* Kolom harga + formulir */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start" aria-label="Harga dan pendaftaran">
          <div className="card p-5">
            <p className="text-sm text-slate-600">Harga mulai dari</p>
            {headline.price != null ? (
              <>
                {headline.original != null && headline.original > headline.price && (
                  <p className="text-slate-500 line-through"><span className="sr-only">Harga normal </span>{formatIDR(headline.original)}</p>
                )}
                <p className="text-3xl font-extrabold text-accent-600">{formatIDR(headline.price)}</p>
                <p className="sr-only">atau sekitar {formatJuta(headline.price)}</p>
              </>
            ) : (
              <p className="text-lg font-bold">Hubungi kami</p>
            )}
            {pkg.price_note && <p className="mt-2 text-sm text-slate-600"><Marked text={pkg.price_note} /></p>}
            {pkg.price_tiers.length > 0 && (
              <table className="mt-4 w-full text-sm">
                <caption className="sr-only">Harga per tipe kamar</caption>
                <thead>
                  <tr className="border-b text-left text-slate-600"><th scope="col" className="py-1">Tipe</th><th scope="col" className="py-1 text-right">Harga</th></tr>
                </thead>
                <tbody>
                  {pkg.price_tiers.map((t) => (
                    <tr key={t.label} className="border-b last:border-0">
                      <th scope="row" className="py-2 text-left font-semibold">{t.label}{t.note && <span className="block text-xs font-normal text-slate-500">{t.note}</span>}</th>
                      <td className="py-2 text-right">{t.price != null ? formatIDR(t.price) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="mt-5 hidden md:block">
              <WaButton href={wa} label="Tanya Paket Ini via WhatsApp" className="btn btn-wa w-full" fallbackHref="#daftar" fallbackLabel="Isi formulir minat" />
            </div>
            {settings.price_disclaimer && <p className="mt-4 text-xs text-slate-500">{settings.price_disclaimer}</p>}
          </div>

          <div id="daftar" className="card scroll-mt-24 p-5">
            <LeadForm
              kind="minat"
              title="Daftar minat paket ini"
              packages={allPackages}
              defaultPackageId={pkg.id}
              departures={upcoming.map(departureLabel)}
              consentText={settings.consent_text}
              preview={preview}
            />
          </div>

          <div className="rounded-2xl bg-brand-50 p-5 text-sm text-slate-700">
            <p className="font-bold text-brand-800">Sebelum mendaftar</p>
            <ul className="mt-2 space-y-1">
              <li><Link href="/ketentuan" className="font-semibold text-brand-700 underline">Ketentuan pembayaran & pembatalan</Link></li>
              <li><Link href="/tentang" className="font-semibold text-brand-700 underline">Tentang {settings.brand_name} & layanan halal</Link></li>
              <li><Link href="/faq" className="font-semibold text-brand-700 underline">Pertanyaan umum (FAQ)</Link></li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Tombol tetap di ponsel */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur md:hidden">
        <WaButton href={wa} label="Tanya Paket Ini via WhatsApp" className="btn btn-wa w-full" fallbackHref="#daftar" fallbackLabel="Isi formulir minat" />
      </div>
    </div>
  );
}

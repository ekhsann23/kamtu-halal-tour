import { packageCover } from "@/lib/brand-photos";
import Link from "next/link";
import type { SiteSettings, TourPackage } from "@/lib/types";
import { formatDateRange, formatIDR, formatJuta } from "@/lib/format";
import { destinationName, destinationSlug } from "@/lib/seo";
import { packageWaLink, packageWaMessage, waLink } from "@/lib/whatsapp";
import { departureDays, departureLabel, effectivePrice, nextDeparture, upcomingDepartures } from "@/lib/departures";
import { DepartureStatus } from "./DepartureStatus";
import { Img } from "./Img";
import { Marked, MultiLine } from "./Marked";
import { WaButton } from "./WaButton";
import { PosterViewer } from "./PosterViewer";
import { LeadForm } from "./LeadForm";
import { packageDuration } from "./PackageCard";
import { CalendarIcon, CheckIcon, ClockIcon, MosqueIcon, PinIcon, PlaneIcon, XIcon } from "./icons";

interface Props {
  pkg: TourPackage;
  settings: SiteSettings;
  allPackages: { id: string; title: string }[];
  /** Topik info yang belum dikonfirmasi admin (ditampilkan sebagai "akan diinformasikan"). */
  pendingTopics?: string[];
  preview?: boolean;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="border-b border-[#efe6d3] py-3.5 last:border-0 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="font-semibold text-brand-900">{label}</dt>
      <dd className="mt-1 text-slate-700 sm:col-span-2 sm:mt-0">
        <MultiLine text={value} />
      </dd>
    </div>
  );
}

export function PackageDetail({ pkg, settings, allPackages, pendingTopics = [], preview }: Props) {
  const days = packageDuration(pkg);
  const upcoming = upcomingDepartures(pkg);
  const next = nextDeparture(pkg);
  const wa = waLink(settings, packageWaMessage(settings, pkg, { departure: upcoming.length === 1 ? next : null }));
  const headline = effectivePrice(pkg, next);
  const itinWa = waLink(settings, packageWaMessage(settings, pkg, { ask: "Mohon dikirimkan itinerary lengkap dan rincian fasilitasnya. Terima kasih." }));
  const itinPending = pkg.itinerary.length === 0 && pkg.itinerary_is_sample;
  const priceText = headline.price != null ? formatIDR(headline.price) : null;
  const photos = pkg.gallery.filter((g) => g.kind !== "poster");
  const posters = pkg.gallery.filter((g) => g.kind === "poster");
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
    (pkg.itinerary.length > 0 || itinPending) && { id: "itinerary", label: "Itinerary" },
    { id: "fasilitas", label: "Fasilitas" },
    { id: "info", label: "Info perjalanan" },
    { id: "daftar", label: "Daftar minat" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    // Di situs publik ruang bawah untuk bar CTA diberikan footer; pratinjau admin tidak punya footer.
    <div className={preview ? "mobile-cta-space" : undefined}>
      {/* Hero paket */}
      <section className="px-3 pt-3 sm:px-5 sm:pt-5">
       <div className="relative isolate mx-auto max-w-[87rem] overflow-hidden rounded-[1.75rem] bg-kamtu-950 text-white sm:rounded-[2rem]">
        <div className="absolute inset-0 -z-10 opacity-45">
          <Img src={packageCover({ ...pkg, cover_alt: "" }).src} alt="" sizes="100vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-kamtu-950 via-kamtu-950/85 to-kamtu-900/30" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-500/70 to-transparent" />
        <div className="container-page pb-9 pt-5 md:pb-16 md:pt-12">
          <nav aria-label="Breadcrumb" className="hidden text-sm text-[#b5ccc1] md:block">
            <ol className="flex flex-wrap gap-1">
              <li><Link href="/" className="hover:underline">Beranda</Link> /</li>
              {pkg.destinations[0] ? (
                <li><Link href={`/destinasi/${destinationSlug(pkg.destinations[0])}`} className="hover:underline">Open trip {destinationName(pkg.destinations[0])}</Link> /</li>
              ) : (
                <li><Link href="/paket" className="hover:underline">Paket</Link> /</li>
              )}
              <li aria-current="page" className="font-medium text-gold-300">{pkg.title}</li>
            </ol>
          </nav>
          <div className="flex flex-wrap gap-2 md:mt-4">
            {pkg.edition_label && <span className="rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-ink sm:text-sm">{pkg.edition_label}</span>}
            {pkg.trip_type && <span className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold sm:text-sm">{pkg.trip_type}</span>}
          </div>
          <h1 className="mt-3 max-w-3xl text-[1.6rem] leading-tight sm:text-4xl md:mt-5 md:text-[3.2rem] md:leading-[1.1]">{pkg.title}</h1>
          {pkg.summary && <p className="mt-2 max-w-2xl leading-relaxed text-[#cfe4d8] md:mt-4 md:text-lg">{pkg.summary}</p>}
          <ul className="mt-6 hidden flex-wrap gap-3 text-sm text-white md:flex [&>li]:rounded-full [&>li]:border [&>li]:border-white/20 [&>li]:bg-white/10 [&>li]:px-4 [&>li]:py-2 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-gold-300">
            <li className="flex items-center gap-2"><CalendarIcon /> {formatDateRange(pkg.start_date, pkg.end_date)}</li>
            {days && <li className="flex items-center gap-2"><ClockIcon /> {days} hari</li>}
            {pkg.airline && <li className="flex items-center gap-2"><PlaneIcon /> {pkg.airline}</li>}
          </ul>
          {pkg.cities.length > 0 && (
            <p className="mt-3 flex items-start gap-2 text-sm text-[#b5ccc1] md:mt-4 md:text-base">
              <PinIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" />
              <span>{pkg.cities.join(" • ")}</span>
            </p>
          )}
        </div>
       </div>
      </section>

      {/* Ringkasan cepat (ponsel): harga & tombol langsung terlihat tanpa menggulir */}
      <section aria-label="Ringkasan paket" className="container-page -mt-6 md:hidden">
        <div className="card relative p-4 shadow-[0_24px_40px_-24px_rgb(7_61_46/0.45)]" data-testid="quick-summary">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2">
              <dt className="text-slate-600">Harga mulai dari</dt>
              <dd className="font-serif text-2xl font-semibold text-brand-900">{priceText ?? <span className="text-lg text-ink">Hubungi kami</span>}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Berangkat</dt>
              <dd className="font-bold text-ink">{next ? departureLabel(next) : formatDateRange(pkg.start_date, pkg.end_date)}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Durasi</dt>
              <dd className="font-bold text-ink">{days ? `${days} hari` : "—"}</dd>
            </div>
            {pkg.airline && (
              <div className="col-span-2">
                <dt className="sr-only">Maskapai</dt>
                <dd className="flex items-center gap-2 text-slate-700"><PlaneIcon className="h-4 w-4 text-gold-700" /> {pkg.airline}</dd>
              </div>
            )}
          </dl>
          {upcoming.length > 1 && <a href="#jadwal" className="mt-2 inline-block text-sm font-semibold text-brand-700 underline">{upcoming.length} pilihan jadwal</a>}
          {!preview && (
            wa ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <WaButton href={wa} label="Tanya via WA" className="btn btn-wa btn-sm w-full" />
                <a href="#daftar" className="btn btn-outline btn-sm w-full">Daftar minat</a>
              </div>
            ) : (
              <a href="#daftar" className="btn btn-primary btn-sm mt-3 w-full">Daftar minat paket ini</a>
            )
          )}
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-12">
          {toc.length > 1 && (
            <nav aria-label="Isi halaman" className="-mx-1 flex gap-2 overflow-x-auto pb-1">
              {toc.map((t) => (
                <a key={t.id} href={`#${t.id}`} className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-800 transition hover:border-gold-500 hover:text-brand-900">
                  {t.label}
                </a>
              ))}
            </nav>
          )}

          <section id="jadwal" aria-labelledby="h-jadwal" className="scroll-mt-24">
            <h2 id="h-jadwal" className="text-2xl text-brand-900 md:text-[1.85rem]">Jadwal & harga</h2>
            {upcoming.length ? (
              <ul className="mt-4 space-y-3">
                {upcoming.map((d) => {
                  const pr = effectivePrice(pkg, d);
                  const days = departureDays(d);
                  const dWa = packageWaLink(settings, pkg, d);
                  return (
                    <li key={d.id} className="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5" data-testid="detail-departure">
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-lg font-semibold text-ink">{departureLabel(d)}</p>
                        <p className="text-sm text-slate-600">{[days ? `${days} hari` : "", d.seats_note && d.status_verified ? d.seats_note : "", d.note].filter(Boolean).join(" · ")}</p>
                        <div className="mt-2"><DepartureStatus dep={d} /></div>
                      </div>
                      <div className="text-right">
                        {pr.price != null ? (
                          <>
                            {pr.original != null && pr.original > pr.price && <p className="text-sm text-slate-600 line-through"><span className="sr-only">Harga normal </span>{formatIDR(pr.original)}</p>}
                            <p className="font-serif text-xl font-semibold text-brand-900">{formatIDR(pr.price)}</p>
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
            {settings.price_disclaimer && <p className="mt-3 text-sm text-slate-600">{settings.price_disclaimer}</p>}
          </section>

          {pkg.description && (
            <section aria-labelledby="h-desc">
              <h2 id="h-desc" className="text-2xl text-brand-900 md:text-[1.85rem]">Tentang paket</h2>
              <div className="mt-3 text-slate-700"><MultiLine text={pkg.description} /></div>
            </section>
          )}

          {photos.length > 0 && (
            <section aria-labelledby="h-gal">
              <h2 id="h-gal" className="text-2xl text-brand-900 md:text-[1.85rem]">Galeri</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                {photos.map((g, i) => (
                  <li key={g.url + i}>
                    <figure>
                      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-100">
                        <Img src={g.url} alt={g.alt} sizes="(max-width: 768px) 50vw, 25vw" />
                      </div>
                      {g.caption && <figcaption className="mt-1 text-sm text-slate-600">{g.caption}</figcaption>}
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {posters.length > 0 && (
            <section aria-labelledby="h-poster" data-testid="poster-section">
              <h2 id="h-poster" className="text-2xl text-brand-900 md:text-[1.85rem]">Poster promosi</h2>
              <p className="mt-1 text-sm text-slate-600">Ketuk poster untuk memperbesar. Rincian paket di halaman ini adalah acuan terbaru.</p>
              <PosterViewer posters={posters} title={pkg.title} />
            </section>
          )}

          {itinPending && (
            <section id="itinerary" aria-labelledby="h-itin" className="scroll-mt-24">
              <h2 id="h-itin" className="text-2xl text-brand-900 md:text-[1.85rem]">Itinerary</h2>
              <div className="card mt-4 p-5" data-testid="itinerary-pending">
                <p className="font-serif text-lg font-semibold text-brand-900">Itinerary lengkap sedang difinalkan.</p>
                <p className="mt-1 text-slate-700">Urutan kegiatan per hari akan dikirim oleh tim kami. Minta versi terbaru lewat WhatsApp atau formulir minat.</p>
                {pkg.cities.length > 0 && (
                  <>
                    <p className="mt-4 text-sm font-semibold text-slate-600">Kota/destinasi dalam paket ini:</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {pkg.cities.map((c) => <li key={c} className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-800">{c}</li>)}
                    </ul>
                  </>
                )}
                {!preview && (
                  <div className="mt-4">
                    <WaButton href={itinWa} label="Minta itinerary via WhatsApp" className="btn btn-wa btn-sm" fallbackHref="#daftar" fallbackLabel="Minta lewat formulir" />
                  </div>
                )}
              </div>
            </section>
          )}

          {pkg.itinerary.length > 0 && !itinPending && (
            <section id="itinerary" aria-labelledby="h-itin" className="scroll-mt-24">
              <h2 id="h-itin" className="text-2xl text-brand-900 md:text-[1.85rem]">Itinerary {pkg.itinerary.length} hari</h2>
              <p className="mt-1 text-sm text-slate-600">Ketuk tiap hari untuk melihat kegiatannya.</p>
              <ol className="mt-4 space-y-3">
                {pkg.itinerary.map((day, i) => (
                  <li key={day.id}>
                    <details className="card group p-0" open={i === 0}>
                      <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
                        <span className="mt-0.5 shrink-0 rounded-full border border-gold-500 px-3 py-0.5 text-sm font-semibold text-gold-700">Hari {i + 1}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-brand-900">{day.title}</span>
                          {day.date_label && <span className="block text-sm text-slate-600">{day.date_label}</span>}
                        </span>
                        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-500/60 text-xl leading-none text-gold-700 transition group-open:rotate-45 group-open:bg-brand-700 group-open:text-white">+</span>
                      </summary>
                      {day.activities.length > 0 && (
                        <ul className="space-y-2 border-t border-[#efe6d3] px-4 pb-4 pt-3">
                          {day.activities.map((a) => (
                            <li key={a.id} className="flex gap-3 text-slate-700">
                              <span className={`${a.time ? "w-14" : "w-3"} shrink-0 text-sm font-semibold text-brand-600`}>{a.time || "•"}</span>
                              <span>{a.text}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {muslim.length > 0 && (
            <section aria-labelledby="h-muslim">
              <h2 id="h-muslim" className="flex items-center gap-3 text-2xl text-brand-900 md:text-[1.85rem]">
                <MosqueIcon className="h-7 w-7 text-gold-600" /> Ibadah & makanan halal
              </h2>
              <dl className="card mt-4 px-5">
                {muslim.map((m) => <InfoRow key={m.label} {...m} />)}
              </dl>
            </section>
          )}

          <section id="fasilitas" aria-labelledby="h-fas" className="scroll-mt-24">
            <h2 id="h-fas" className="text-2xl text-brand-900 md:text-[1.85rem]">Fasilitas</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="card p-5">
                <h3 className="font-sans text-sm font-semibold uppercase tracking-[0.12em] text-brand-700">Termasuk</h3>
                {pkg.includes.length ? (
                  <ul className="mt-3 space-y-2">
                    {pkg.includes.map((x) => (
                      <li key={x} className="flex gap-2"><CheckIcon className="h-5 w-5 shrink-0 text-brand-600" /> <Marked text={x} /></li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-slate-600">Akan diinformasikan.</p>}
              </div>
              <div className="card p-5">
                <h3 className="font-sans text-sm font-semibold uppercase tracking-[0.12em] text-accent-600">Tidak termasuk</h3>
                {pkg.excludes.length ? (
                  <ul className="mt-3 space-y-2">
                    {pkg.excludes.map((x) => (
                      <li key={x} className="flex gap-2"><XIcon className="h-5 w-5 shrink-0 text-accent-500" /> <Marked text={x} /></li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-slate-600">Tanyakan kepada tim kami untuk rincian biaya di luar paket.</p>}
              </div>
            </div>
            {pkg.facilities_pending.length > 0 && (
              <div className="mt-4 rounded-2xl border border-gold-300 bg-[#fbf3df] p-5" data-testid="facilities-pending">
                <h3 className="font-sans font-semibold text-gold-700">Belum dikonfirmasi — tanyakan ke tim kami</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-800">
                  {pkg.facilities_pending.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            )}
          </section>

          <section id="info" aria-labelledby="h-info" className="scroll-mt-24">
            <h2 id="h-info" className="text-2xl text-brand-900 md:text-[1.85rem]">Informasi perjalanan</h2>
            {practical.some((p) => p.value) && (
              <dl className="card mt-4 px-5">
                {practical.map((p) => <InfoRow key={p.label} {...p} />)}
              </dl>
            )}
            {pendingTopics.length > 0 && (
              <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50 p-5 text-sm text-slate-700" data-testid="pending-topics">
                <p className="font-semibold text-brand-800">Akan diinformasikan oleh tim kami:</p>
                <p className="mt-1">{pendingTopics.join(" · ")}</p>
              </div>
            )}
            {!practical.some((p) => p.value) && pendingTopics.length === 0 && (
              <p className="card mt-4 p-5 text-slate-600">Tanyakan rincian penerbangan, hotel, dan dokumen kepada tim kami.</p>
            )}
            {pkg.terms && (
              <div className="mt-4 text-sm text-slate-700">
                <h3 className="font-bold">Syarat & ketentuan</h3>
                <div className="mt-2"><MultiLine text={pkg.terms} /></div>
              </div>
            )}
          </section>
        </div>

        {/* Kolom harga + formulir */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Harga dan pendaftaran">
          <div className="card relative overflow-hidden p-6">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300" />
            <p className="eyebrow">Harga mulai dari</p>
            {headline.price != null ? (
              <>
                {headline.original != null && headline.original > headline.price && (
                  <p className="mt-2 text-slate-600 line-through"><span className="sr-only">Harga normal </span>{formatIDR(headline.original)}</p>
                )}
                <p className="mt-1 font-serif text-[2rem] font-semibold leading-tight text-brand-900">{formatIDR(headline.price)}</p>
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
                  <tr className="border-b border-[#efe6d3] text-left text-slate-600"><th scope="col" className="py-1">Tipe</th><th scope="col" className="py-1 text-right">Harga</th></tr>
                </thead>
                <tbody>
                  {pkg.price_tiers.map((t) => (
                    <tr key={t.label} className="border-b border-[#efe6d3] last:border-0">
                      <th scope="row" className="py-2 text-left font-semibold">{t.label}{t.note && <span className="block text-xs font-normal text-slate-600">{t.note}</span>}</th>
                      <td className="py-2 text-right font-semibold text-brand-900">{t.price != null ? formatIDR(t.price) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="mt-5 hidden md:block">
              <WaButton href={wa} label="Tanya Paket Ini via WhatsApp" className="btn btn-wa w-full" fallbackHref="#daftar" fallbackLabel="Isi formulir minat" />
            </div>
            {settings.price_disclaimer && <p className="mt-4 text-xs text-slate-600">{settings.price_disclaimer}</p>}
          </div>

          <div id="daftar" className="card scroll-mt-24 p-6">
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

          <div className="rounded-3xl border border-line bg-cream p-6 text-sm text-slate-700">
            <p className="font-serif text-lg font-semibold text-brand-900">Sebelum mendaftar</p>
            <ul className="mt-2 space-y-1">
              <li><Link href="/ketentuan" className="font-semibold text-brand-700 underline decoration-gold-500/60 underline-offset-4 hover:text-brand-900">Ketentuan pembayaran & pembatalan</Link></li>
              <li><Link href="/tentang" className="font-semibold text-brand-700 underline decoration-gold-500/60 underline-offset-4 hover:text-brand-900">Tentang {settings.brand_name} & layanan halal</Link></li>
              <li><Link href="/faq" className="font-semibold text-brand-700 underline decoration-gold-500/60 underline-offset-4 hover:text-brand-900">Pertanyaan umum (FAQ)</Link></li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Tombol tetap di ponsel: harga ringkas + "Lihat Jadwal" (ke #jadwal) + "Hubungi Kami" (WA berisi nama paket) */}
      <div
        className={`mobile-cta grid items-center gap-2 md:hidden ${priceText ? "grid-cols-[auto_minmax(0,1fr)_minmax(0,1.15fr)]" : "grid-cols-2"}`}
        data-testid="sticky-cta"
      >
        {priceText && (
          <p className="pr-1 leading-tight" aria-label={`Harga mulai ${priceText}`}>
            <span className="block text-[0.7rem] text-slate-600">Mulai</span>
            <span className="whitespace-nowrap font-serif text-[1.05rem] font-semibold text-brand-900">Rp{formatJuta(headline.price)}</span>
          </p>
        )}
        <a href="#jadwal" className="flex min-h-12 items-center justify-center whitespace-nowrap rounded-full border border-brand-700 bg-white px-2 text-[0.9rem] font-semibold text-brand-700">
          Lihat Jadwal
        </a>
        <WaButton
          href={wa}
          label="Hubungi Kami"
          ariaLabel="Hubungi Kami tentang paket ini via WhatsApp"
          className="btn-wa flex min-h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.9rem] font-semibold text-white"
          fallbackHref="#daftar"
          fallbackLabel="Hubungi Kami"
        />
      </div>
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { getPublicArticles, getPublicFaqs, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageCard } from "@/components/site/PackageCard";
import { Img } from "@/components/site/Img";
import { WaButton } from "@/components/site/WaButton";
import { Marked } from "@/components/site/Marked";
import { generalWaMessage, waLink } from "@/lib/whatsapp";
import { CalendarIcon, CheckIcon } from "@/components/site/icons";
import { formatDate, formatJuta } from "@/lib/format";
import { nextDeparture, parseScheduleFilters, scheduleOptions, scheduleRows } from "@/lib/departures";
import { packageWaLink } from "@/lib/whatsapp";
import { ScheduleList } from "@/components/site/ScheduleList";
import { ScheduleFilterForm } from "@/components/site/ScheduleFilterForm";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { Steps } from "@/components/site/Steps";
import { FaqList } from "@/components/site/FaqList";
import { LeadForm } from "@/components/site/LeadForm";
import { MosqueIcon, UsersIcon, XIcon } from "@/components/site/icons";
import { JsonLd } from "@/components/site/JsonLd";
import { buildDestinations, organizationLd, websiteLd } from "@/lib/seo";
import { slugify } from "@/lib/format";

/** Kepala bagian: label kecil + judul + keterangan + tautan opsional. */
function SectionHead({ id, eyebrow, title, sub, link }: { id: string; eyebrow: string; title: string; sub?: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="section-title mt-2">{title}</h2>
        {sub && <p className="mt-2 text-slate-600">{sub}</p>}
      </div>
      {link && (
        <Link href={link.href} className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-white px-4 py-2 text-sm font-bold text-brand-700 hover:border-brand-500 hover:bg-brand-50">
          {link.label} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const description = s.seo_home_description || s.hero_subtitle;
  return {
    title: { absolute: s.site_title },
    description,
    alternates: { canonical: "/" },
    // Gambar diambil dari app/opengraph-image.tsx (harus disebut ulang karena openGraph halaman menimpa milik layout).
    openGraph: { title: s.site_title, description, url: "/", type: "website", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: s.brand_name }] },
    twitter: { card: "summary_large_image", title: s.site_title, description, images: ["/opengraph-image"] },
  };
}

export default async function HomePage() {
  const r = repo();
  const [settings, packages, faqs, testimonials, articles, gallery] = await Promise.all([
    getSettings(),
    getPublishedPackages(),
    getPublicFaqs(),
    r.listTestimonials(),
    getPublicArticles(),
    r.listGallery(),
  ]);
  const promoted = packages.filter((p) => p.is_promoted);
  const featured = (promoted.length ? promoted : packages).slice(0, 6);
  const wa = waLink(settings, generalWaMessage(settings));
  const rows = scheduleRows(packages);
  const airlines = [...new Set(packages.map((p) => p.airline).filter((a) => a && !a.includes("[PERLU")))];
  const pubGallery = gallery.filter((g) => g.is_published).slice(0, 7);
  const destinations = buildDestinations(packages, settings);
  const destSlugs = new Set(destinations.map((d) => d.slug));
  // Lencana hero: ke halaman destinasi bila ada paketnya, selain itu ke pencarian paket.
  const badgeHref = (b: string) => {
    const match = destinations.find((d) => d.slug === slugify(b) || d.slug.startsWith(slugify(b)) || slugify(b).startsWith(d.slug));
    return match && destSlugs.has(match.slug) ? `/destinasi/${match.slug}` : `/paket?q=${encodeURIComponent(b)}`;
  };

  return (
    <>
      <JsonLd data={[organizationLd(settings), websiteLd(settings)]} />
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-brand-700 text-white">
        <div className="absolute inset-0 -z-10">
          <Img src={settings.hero_image} alt="" sizes="100vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/90 via-brand-800/75 to-brand-700/20" />
        {/* Ponsel: judul & tombol harus terlihat di layar pertama (pengunjung iklan). */}
        <div className="container-page pb-12 pt-7 sm:pb-24 sm:pt-14 md:pb-28 md:pt-20">
          <p className="hidden rounded-full border border-white/25 bg-white/10 px-3 py-1 text-sm font-semibold backdrop-blur sm:inline-flex">#LiburanNyaman · #SholatTerjaga</p>
          <h1 className="max-w-2xl text-[1.6rem] font-extrabold leading-[1.15] min-[360px]:text-[1.85rem] sm:mt-4 sm:text-4xl sm:leading-tight md:text-6xl">
            <span className="mb-1.5 block text-sm font-bold tracking-wide text-sun-300 sm:mb-2 sm:text-base md:text-xl">{settings.brand_name} — open trip halal ke luar negeri</span>
            {settings.hero_title}
          </h1>
          {settings.hero_subtitle && <p className="mt-3 hidden max-w-xl text-base text-brand-50 min-[360px]:block sm:mt-4 sm:text-lg md:text-xl">{settings.hero_subtitle}</p>}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:mt-8 sm:flex sm:gap-3" data-testid="hero-cta">
            <Link href="/paket" className="btn w-full bg-sun-400 px-3 text-ink hover:bg-sun-300 sm:w-auto sm:px-5">Lihat Paket</Link>
            {/* Kelas .btn menimpa "hidden", jadi tampil/sembunyi diatur di pembungkus. */}
            <div className="flex sm:hidden">
              <WaButton href={wa} label="Tanya via WA" ariaLabel="Tanya via WhatsApp" className="btn btn-wa w-full px-3" fallbackLabel="Hubungi Kami" />
            </div>
            <div className="hidden sm:flex">
              <WaButton href={wa} label="Tanya via WhatsApp" className="btn btn-wa" fallbackLabel="Hubungi Kami" />
            </div>
          </div>
          {settings.hero_badges.length > 0 && (
            <div className="mt-6 sm:mt-8">
              <p className="text-sm font-semibold text-brand-100">Destinasi unggulan</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {settings.hero_badges.map((b) => (
                  <li key={b}>
                    <Link href={badgeHref(b)} className="inline-block rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white hover:text-brand-800">
                      {b}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rows.length > 0 && (
            <div className="mt-10 max-w-4xl rounded-3xl border border-white/20 bg-brand-900/55 p-4 shadow-2xl backdrop-blur-md md:p-5">
              <p className="mb-3 flex items-center gap-2 font-bold"><CalendarIcon className="h-5 w-5 text-sun-300" /> Cari jadwal keberangkatan</p>
              <ScheduleFilterForm f={parseScheduleFilters({})} opts={scheduleOptions(rows)} compact />
            </div>
          )}
        </div>
      </section>

      {/* RINGKASAN — hanya angka dari data paket yang diterbitkan, bukan klaim pemasaran */}
      {packages.length > 0 && (
        <section aria-label="Ringkasan paket" className="container-page relative z-10 -mt-6 sm:-mt-14">
          <ul className="card-soft grid grid-cols-2 divide-slate-100 px-2 py-4 text-center md:grid-cols-4 md:divide-x md:py-6">
            <li className="px-3 py-2"><p className="text-2xl font-extrabold text-brand-700 md:text-3xl">{packages.length}</p><p className="text-sm text-slate-600">paket dibuka</p></li>
            <li className="px-3 py-2"><p className="text-2xl font-extrabold text-brand-700 md:text-3xl">{rows.length}</p><p className="text-sm text-slate-600">jadwal keberangkatan</p></li>
            <li className="px-3 py-2"><p className="text-2xl font-extrabold text-brand-700 md:text-3xl">{new Set(packages.flatMap((p) => p.destinations)).size}</p><p className="text-sm text-slate-600">negara tujuan</p></li>
            {airlines.length > 0 && <li className="flex flex-col justify-center px-3 py-2"><p className="text-sm font-extrabold leading-snug text-brand-700 md:text-base">{airlines.join(", ")}</p><p className="text-sm text-slate-600">maskapai paket saat ini</p></li>}
          </ul>
        </section>
      )}

      {/* KEUNGGULAN */}
      {settings.highlights.length > 0 && (
        <section aria-labelledby="h-why" className="py-12 md:py-20">
          <div className="container-page">
            <SectionHead id="h-why" eyebrow="Kenapa Kamtu" title={`Kenapa berangkat bersama ${settings.brand_name}?`} />
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-5 md:mt-10 lg:grid-cols-4">
              {settings.highlights.map((h) => (
                <li key={h.title} className="card-soft flex gap-4 p-4 sm:flex-col sm:gap-0 sm:p-6">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-leaf-500/10 text-leaf-600"><CheckIcon className="h-6 w-6" /></span>
                  <div>
                    <h3 className="text-base font-bold sm:mt-4 sm:text-lg">{h.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 sm:text-base"><Marked text={h.description} /></p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* TENTANG BRAND — hanya tampil bila profil perusahaan sudah dikonfirmasi admin */}
      {settings.company_profile && (
        <section aria-labelledby="h-tentang" className="container-page">
          <div className="rounded-3xl bg-gradient-to-br from-brand-50 to-white p-6 ring-1 ring-brand-100 md:p-10">
          <p className="eyebrow">Tentang kami</p>
          <h2 id="h-tentang" className="section-title mt-2">Tentang {settings.brand_name}</h2>
          <p className="mt-4 max-w-3xl text-base text-slate-700 md:text-lg"><Marked text={settings.company_profile.split(/\n\s*\n/)[0]} /></p>
          <Link href="/tentang" className="mt-4 inline-block font-bold text-brand-700 underline underline-offset-4">Profil lengkap {settings.brand_name} →</Link>
          </div>
        </section>
      )}

      {/* PAKET UNGGULAN */}
      <section aria-labelledby="h-paket" className="container-page py-12 md:py-20">
        <SectionHead id="h-paket" eyebrow="Open trip" title="Paket pilihan" sub="Open trip yang sedang kami buka — lengkap dengan jadwal, harga, dan fasilitas." link={{ href: "/paket", label: "Semua paket" }} />
        {featured.length ? (
          <ul className="snap-row mt-6 md:mt-10" style={{ ["--cols" as string]: 3 }} aria-label="Daftar paket pilihan (geser ke samping di ponsel)">
            {featured.map((p) => (
              <li key={p.id} className="flex"><PackageCard pkg={p} waHref={packageWaLink(settings, p, nextDeparture(p))} /></li>
            ))}
          </ul>
        ) : (
          <p className="card mt-8 p-6 text-slate-600">Paket baru segera hadir. Hubungi kami untuk info jadwal terbaru.</p>
        )}
      </section>

      {/* DESTINASI — ringkasan per negara dari data paket terbit (harga mulai, jumlah jadwal, durasi, maskapai) */}
      {destinations.length > 0 && (
        <section aria-labelledby="h-dest" className="container-page pb-12 md:pb-20">
          <SectionHead id="h-dest" eyebrow="Destinasi" title="Open trip per destinasi" sub="Ringkasan dari jadwal yang sedang dibuka. Harga mulai dihitung dari jadwal termurah." />
          <ul className="snap-row mt-6 md:mt-10" style={{ ["--cols" as string]: destinations.length >= 4 ? 4 : 3 }} data-testid="kartu-destinasi">
            {destinations.map((d) => {
              const dRows = scheduleRows(d.packages);
              const prices = dRows.map((x) => x.price).filter((x): x is number => typeof x === "number" && x > 0);
              const minPrice = prices.length ? Math.min(...prices) : null;
              const days = [...new Set([...dRows.map((x) => x.days), ...d.packages.map((p) => p.duration_days)].filter((x): x is number => typeof x === "number" && x > 0))].sort((a, b) => a - b);
              const dayLabel = days.length === 0 ? "" : days.length === 1 ? `${days[0]} hari` : `${days[0]}–${days[days.length - 1]} hari`;
              const dAirlines = [...new Set(d.packages.map((p) => p.airline).filter((a) => a && !a.includes("[PERLU")))];
              const cover = d.packages.find((p) => p.cover_image)?.cover_image || "";
              return (
                <li key={d.slug}>
                  <Link href={`/destinasi/${d.slug}`} className="group relative isolate flex aspect-[4/5] w-full flex-col justify-end overflow-hidden rounded-3xl bg-brand-800 text-white shadow-lg ring-1 ring-black/5 transition duration-200 hover:-translate-y-1 hover:shadow-xl sm:aspect-[3/4]">
                    {cover && (
                      <div className="absolute inset-0 -z-10">
                        <Img src={cover} alt="" sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 85vw" className="object-cover transition duration-500 group-hover:scale-105" />
                      </div>
                    )}
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900 via-brand-900/70 to-brand-900/0" aria-hidden="true" />
                    <div className="p-5">
                      <h3 className="text-xl font-extrabold leading-tight">Open trip {d.name}</h3>
                      {minPrice !== null && (
                        <p className="mt-1 text-sm text-brand-50">mulai <span className="text-lg font-extrabold text-sun-300">IDR {formatJuta(minPrice)}</span></p>
                      )}
                      <ul className="mt-2 space-y-0.5 text-sm text-brand-50">
                        <li>{d.packages.length} paket{dRows.length > 0 && ` · ${dRows.length} jadwal`}{dayLabel && ` · ${dayLabel}`}</li>
                        {dAirlines.length > 0 && <li className="text-brand-100/90">{dAirlines.join(" · ")}</li>}
                      </ul>
                      <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-800 transition group-hover:bg-sun-300">{dRows.length > 0 ? `Lihat ${dRows.length} jadwal` : "Lihat paket"} <span aria-hidden="true">→</span></span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* JADWAL TERDEKAT */}
      {rows.length > 0 && (
        <section aria-labelledby="h-jadwal" className="bg-gradient-to-b from-brand-50 to-sky-50/40 py-12 md:py-20">
          <div className="container-page">
            <SectionHead id="h-jadwal" eyebrow="Jadwal" title="Jadwal & harga terdekat" sub="Harga per orang mulai dari. Status kursi tampil bila sudah diverifikasi tim kami." link={{ href: "/jadwal", label: "Semua jadwal" }} />
            <div className="mt-6 md:mt-10"><ScheduleList rows={rows.slice(0, 5)} settings={settings} caption="Jadwal keberangkatan terdekat" /></div>
          </div>
        </section>
      )}

      {/* LAYANAN HALAL + TERMASUK/TIDAK TERMASUK */}
      <section aria-labelledby="h-layanan" className="container-page py-12 md:py-20">
        <SectionHead id="h-layanan" eyebrow="Layanan" title="Layanan & fasilitas perjalanan" />
        <div className="mt-6 md:mt-10 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            {settings.halal_service_info && (
              <div className="card-soft p-6">
                <h3 className="flex items-center gap-3 text-lg font-bold"><span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-leaf-500/10"><MosqueIcon className="h-6 w-6 text-leaf-600" /></span> Wisata halal</h3>
                <p className="mt-2 text-slate-700"><Marked text={settings.halal_service_info} /></p>
              </div>
            )}
            {settings.assistance_info && (
              <div className="card-soft p-6">
                <h3 className="flex items-center gap-3 text-lg font-bold"><span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-500/10"><UsersIcon className="h-6 w-6 text-brand-600" /></span> Pendampingan</h3>
                <p className="mt-2 text-slate-700"><Marked text={settings.assistance_info} /></p>
              </div>
            )}
            <Link href="/tentang" className="inline-block font-bold text-brand-700 underline underline-offset-4">Selengkapnya tentang layanan kami →</Link>
          </div>
          {featured.length > 0 && (
            <div>
              <h3 className="text-lg font-bold">Biaya termasuk & tidak termasuk per paket</h3>
              <div className="mt-3 space-y-3">
                {featured.map((p, i) => (
                  <details key={p.id} className="card-soft group p-0" open={i === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 font-bold">
                      {p.title}
                      <span aria-hidden="true" className="text-2xl text-brand-600 transition group-open:rotate-45">+</span>
                    </summary>
                    <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
                      <div>
                        <p className="font-semibold text-leaf-600">Termasuk</p>
                        {p.includes.length ? (
                          <ul className="mt-2 space-y-1 text-sm">{p.includes.map((x) => <li key={x} className="flex gap-2"><CheckIcon className="h-4 w-4 shrink-0 text-leaf-500" /><Marked text={x} /></li>)}</ul>
                        ) : <p className="mt-2 text-sm text-slate-600">Akan diinformasikan.</p>}
                      </div>
                      <div>
                        <p className="font-semibold text-accent-600">Tidak termasuk</p>
                        {p.excludes.length ? (
                          <ul className="mt-2 space-y-1 text-sm">{p.excludes.map((x) => <li key={x} className="flex gap-2"><XIcon className="h-4 w-4 shrink-0 text-accent-500" /><Marked text={x} /></li>)}</ul>
                        ) : <p className="mt-2 text-sm text-slate-600">Tanyakan rincian biaya di luar paket.</p>}
                      </div>
                      <Link href={`/paket/${p.slug}#fasilitas`} className="text-sm font-bold text-brand-700 underline sm:col-span-2">Detail fasilitas {p.title}</Link>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* GALERI */}
      {pubGallery.length > 0 && (
        <section aria-labelledby="h-galeri" className="bg-brand-50 py-12 md:py-20">
          <div className="container-page">
            <SectionHead id="h-galeri" eyebrow="Galeri" title="Galeri destinasi" link={{ href: "/galeri", label: "Lihat galeri" }} />
            <div className="mt-6 md:mt-10"><GalleryGrid items={pubGallery} /></div>
          </div>
        </section>
      )}

      {/* CARA PEMESANAN */}
      {settings.booking_steps.length > 0 && (
        <section aria-labelledby="h-steps" className="container-page py-12 md:py-20">
          <SectionHead id="h-steps" eyebrow="4 langkah mudah" title="Cara pemesanan" />
          <div className="mt-6 md:mt-10"><Steps steps={settings.booking_steps} /></div>
          <p className="mt-6 text-sm text-slate-600">Baca <Link href="/ketentuan" className="font-semibold text-brand-700 underline">ketentuan pembayaran & pembatalan</Link> sebelum mendaftar.</p>
        </section>
      )}

      {/* TESTIMONI — hanya tampil bila ada testimoni nyata yang diterbitkan admin */}
      {testimonials.length > 0 && (
        <section aria-labelledby="h-testi" className="bg-brand-50 py-12 md:py-20">
          <div className="container-page">
            <SectionHead id="h-testi" eyebrow="Testimoni" title="Cerita peserta" />
            <ul className="mt-6 grid gap-5 md:mt-10 md:grid-cols-3">
              {testimonials.map((t) => (
                <li key={t.id} className="card-soft p-6">
                  <blockquote className="text-slate-700">“{t.content}”</blockquote>
                  <p className="mt-3 font-bold">{t.name}</p>
                  <p className="text-sm text-slate-500">{[t.origin, t.trip].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ARTIKEL */}
      {articles.length > 0 && (
        <section aria-labelledby="h-art" className="container-page py-12 md:py-20">
          <SectionHead id="h-art" eyebrow="Panduan" title="Panduan perjalanan" link={{ href: "/artikel", label: "Semua artikel" }} />
          <ul className="snap-row mt-6 md:mt-10" style={{ ["--cols" as string]: 3 }}>
            {articles.slice(0, 3).map((a) => (
              <li key={a.id} className="card-soft relative flex-col overflow-hidden">
                <div className="relative aspect-[16/9] bg-brand-100"><Img src={a.cover_image} alt={a.cover_alt} sizes="(max-width: 768px) 100vw, 33vw" /></div>
                <div className="p-5">
                  <h3 className="font-bold"><Link href={`/artikel/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h3>
                  {a.published_at && <p className="mt-1 text-sm text-slate-500">{formatDate(a.published_at.slice(0, 10))}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQ + FORMULIR KONSULTASI */}
      <section className="container-page grid gap-10 py-12 md:py-20 lg:grid-cols-2">
        {faqs.length > 0 && (
          <div aria-labelledby="h-faq" role="region">
            <p className="eyebrow">FAQ</p>
            <h2 id="h-faq" className="section-title mt-2">Pertanyaan umum</h2>
            <div className="mt-6"><FaqList faqs={faqs.slice(0, 5)} /></div>
            {faqs.length > 5 && <Link href="/faq" className="mt-4 inline-block font-bold text-brand-700 underline underline-offset-4">Semua pertanyaan →</Link>}
          </div>
        )}
        <div id="konsultasi" className="scroll-mt-24" aria-labelledby="h-konsul" role="region">
          <p className="eyebrow">Konsultasi</p>
          <h2 id="h-konsul" className="section-title mt-2">Konsultasi gratis</h2>
          <p className="mt-1 text-slate-600">Isi data singkat, tim kami akan menghubungi Anda via WhatsApp.</p>
          <div className="card-soft mt-6 p-5 md:p-7">
            <LeadForm kind="minat" packages={packages.map((p) => ({ id: p.id, title: p.title }))} consentText={settings.consent_text} submitLabel="Kirim permintaan konsultasi" />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page">
        <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-brand-500 p-8 text-white shadow-xl md:p-14">
          <div aria-hidden="true" className="absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-sun-400/25 blur-2xl" />
          <div aria-hidden="true" className="absolute -bottom-24 left-1/3 -z-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <h2 className="text-2xl font-extrabold md:text-3xl">{settings.cta_title || "Siap merencanakan perjalanan?"}</h2>
          {settings.cta_text && <p className="mt-2 max-w-xl text-brand-50">{settings.cta_text}</p>}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <WaButton href={wa} label="Konsultasi via WhatsApp" className="btn btn-wa" fallbackHref="#konsultasi" fallbackLabel="Isi formulir konsultasi" />
            <Link href="/jadwal" className="btn btn-light">Lihat jadwal</Link>
          </div>
        </div>
      </section>
    </>
  );
}

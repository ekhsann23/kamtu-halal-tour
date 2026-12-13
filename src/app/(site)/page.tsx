import Link from "next/link";
import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { getPublicArticles, getPublicFaqs, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageCard } from "@/components/site/PackageCard";
import { Img } from "@/components/site/Img";
import { WaButton } from "@/components/site/WaButton";
import { Marked } from "@/components/site/Marked";
import { generalWaMessage, waLink } from "@/lib/whatsapp";
import { CheckIcon } from "@/components/site/icons";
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
  const sectionTitle = "text-3xl font-extrabold text-brand-800";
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
        <div className="container-page py-7 sm:py-14 md:py-20">
          <p className="hidden rounded-full bg-white/15 px-3 py-1 text-sm font-semibold sm:inline-flex">#LiburanNyaman · #SholatTerjaga</p>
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
                    <Link href={badgeHref(b)} className="inline-block rounded-full border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
                      {b}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rows.length > 0 && (
            <div className="mt-10 max-w-4xl rounded-2xl bg-brand-900/60 p-4 backdrop-blur md:p-5">
              <p className="mb-3 font-bold">Cari jadwal keberangkatan</p>
              <ScheduleFilterForm f={parseScheduleFilters({})} opts={scheduleOptions(rows)} compact />
            </div>
          )}
        </div>
      </section>

      {/* RINGKASAN — hanya angka dari data paket yang diterbitkan, bukan klaim pemasaran */}
      {packages.length > 0 && (
        <section aria-label="Ringkasan paket" className="border-b border-slate-200 bg-white">
          <ul className="container-page grid grid-cols-2 gap-4 py-5 text-center md:grid-cols-4">
            <li><p className="text-2xl font-extrabold text-brand-700">{packages.length}</p><p className="text-sm text-slate-600">paket dibuka</p></li>
            <li><p className="text-2xl font-extrabold text-brand-700">{rows.length}</p><p className="text-sm text-slate-600">jadwal keberangkatan</p></li>
            <li><p className="text-2xl font-extrabold text-brand-700">{new Set(packages.flatMap((p) => p.destinations)).size}</p><p className="text-sm text-slate-600">negara tujuan</p></li>
            {airlines.length > 0 && <li><p className="text-base font-extrabold text-brand-700 md:text-lg">{airlines.join(", ")}</p><p className="text-sm text-slate-600">maskapai paket saat ini</p></li>}
          </ul>
        </section>
      )}

      {/* KEUNGGULAN */}
      {settings.highlights.length > 0 && (
        <section aria-labelledby="h-why" className="bg-brand-50 py-14">
          <div className="container-page">
            <h2 id="h-why" className={sectionTitle}>Kenapa berangkat bersama {settings.brand_name}?</h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {settings.highlights.map((h) => (
                <li key={h.title} className="card p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-leaf-500 text-white"><CheckIcon /></span>
                  <h3 className="mt-3 text-lg font-bold">{h.title}</h3>
                  <p className="mt-1 text-slate-700"><Marked text={h.description} /></p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* TENTANG BRAND — hanya tampil bila profil perusahaan sudah dikonfirmasi admin */}
      {settings.company_profile && (
        <section aria-labelledby="h-tentang" className="container-page pt-14">
          <h2 id="h-tentang" className={sectionTitle}>Tentang {settings.brand_name}</h2>
          <p className="mt-4 max-w-3xl text-lg text-slate-700"><Marked text={settings.company_profile.split(/\n\s*\n/)[0]} /></p>
          <Link href="/tentang" className="mt-3 inline-block font-bold text-brand-700 underline underline-offset-4">Profil lengkap {settings.brand_name} →</Link>
        </section>
      )}

      {/* PAKET UNGGULAN */}
      <section aria-labelledby="h-paket" className="container-page py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="h-paket" className={sectionTitle}>Paket pilihan</h2>
            <p className="mt-1 text-slate-600">Open trip yang sedang kami buka — lengkap dengan jadwal, harga, dan fasilitas.</p>
          </div>
          <Link href="/paket" className="font-bold text-brand-700 underline underline-offset-4">Semua paket →</Link>
        </div>
        {featured.length ? (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
        <section aria-labelledby="h-dest" className="container-page pb-14">
          <h2 id="h-dest" className="text-2xl font-extrabold text-brand-800">Open trip per destinasi</h2>
          <p className="mt-1 text-slate-600">Ringkasan dari jadwal yang sedang dibuka. Harga mulai dihitung dari jadwal termurah.</p>
          <ul className={`mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 ${destinations.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`} data-testid="kartu-destinasi">
            {destinations.map((d) => {
              const dRows = scheduleRows(d.packages);
              const prices = dRows.map((x) => x.price).filter((x): x is number => typeof x === "number" && x > 0);
              const minPrice = prices.length ? Math.min(...prices) : null;
              const days = [...new Set([...dRows.map((x) => x.days), ...d.packages.map((p) => p.duration_days)].filter((x): x is number => typeof x === "number" && x > 0))].sort((a, b) => a - b);
              const dayLabel = days.length === 0 ? "" : days.length === 1 ? `${days[0]} hari` : `${days[0]}–${days[days.length - 1]} hari`;
              const dAirlines = [...new Set(d.packages.map((p) => p.airline).filter((a) => a && !a.includes("[PERLU")))];
              const cover = d.packages.find((p) => p.cover_image)?.cover_image || "";
              return (
                <li key={d.slug} className="flex">
                  <Link href={`/destinasi/${d.slug}`} className="card group flex w-full flex-col overflow-hidden hover:shadow-lg">
                    {cover && (
                      <div className="relative aspect-[16/9] bg-brand-100">
                        <Img src={cover} alt="" sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-lg font-extrabold text-ink group-hover:text-brand-700">Open trip {d.name}</h3>
                      {minPrice !== null && (
                        <p className="mt-1 text-sm text-slate-600">mulai <span className="text-lg font-extrabold text-accent-600">IDR {formatJuta(minPrice)}</span></p>
                      )}
                      <ul className="mt-2 space-y-0.5 text-sm text-slate-700">
                        <li>{d.packages.length} paket{dRows.length > 0 && ` · ${dRows.length} jadwal`}{dayLabel && ` · ${dayLabel}`}</li>
                        {dAirlines.length > 0 && <li className="text-slate-500">{dAirlines.join(" · ")}</li>}
                      </ul>
                      <span className="mt-auto pt-3 font-bold text-brand-700">{dRows.length > 0 ? `Lihat ${dRows.length} jadwal →` : "Lihat paket →"}</span>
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
        <section aria-labelledby="h-jadwal" className="bg-sky-50 py-14">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="h-jadwal" className={sectionTitle}>Jadwal & harga terdekat</h2>
                <p className="mt-1 text-slate-600">Harga per orang mulai dari. Status kursi tampil bila sudah diverifikasi tim kami.</p>
              </div>
              <Link href="/jadwal" className="font-bold text-brand-700 underline underline-offset-4">Semua jadwal →</Link>
            </div>
            <div className="mt-8"><ScheduleList rows={rows.slice(0, 5)} settings={settings} caption="Jadwal keberangkatan terdekat" /></div>
          </div>
        </section>
      )}

      {/* LAYANAN HALAL + TERMASUK/TIDAK TERMASUK */}
      <section aria-labelledby="h-layanan" className="container-page py-14">
        <h2 id="h-layanan" className={sectionTitle}>Layanan & fasilitas perjalanan</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            {settings.halal_service_info && (
              <div className="card p-5">
                <h3 className="flex items-center gap-2 text-lg font-bold"><MosqueIcon className="h-6 w-6 text-leaf-600" /> Wisata halal</h3>
                <p className="mt-2 text-slate-700"><Marked text={settings.halal_service_info} /></p>
              </div>
            )}
            {settings.assistance_info && (
              <div className="card p-5">
                <h3 className="flex items-center gap-2 text-lg font-bold"><UsersIcon className="h-6 w-6 text-brand-600" /> Pendampingan</h3>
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
                  <details key={p.id} className="card group p-0" open={i === 0}>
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
        <section aria-labelledby="h-galeri" className="bg-brand-50 py-14">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="h-galeri" className={sectionTitle}>Galeri destinasi</h2>
              <Link href="/galeri" className="font-bold text-brand-700 underline underline-offset-4">Lihat galeri →</Link>
            </div>
            <div className="mt-8"><GalleryGrid items={pubGallery} /></div>
          </div>
        </section>
      )}

      {/* CARA PEMESANAN */}
      {settings.booking_steps.length > 0 && (
        <section aria-labelledby="h-steps" className="container-page py-14">
          <h2 id="h-steps" className={sectionTitle}>Cara pemesanan</h2>
          <div className="mt-8"><Steps steps={settings.booking_steps} /></div>
          <p className="mt-6 text-sm text-slate-600">Baca <Link href="/ketentuan" className="font-semibold text-brand-700 underline">ketentuan pembayaran & pembatalan</Link> sebelum mendaftar.</p>
        </section>
      )}

      {/* TESTIMONI — hanya tampil bila ada testimoni nyata yang diterbitkan admin */}
      {testimonials.length > 0 && (
        <section aria-labelledby="h-testi" className="bg-brand-50 py-14">
          <div className="container-page">
            <h2 id="h-testi" className={sectionTitle}>Cerita peserta</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {testimonials.map((t) => (
                <li key={t.id} className="card p-5">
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
        <section aria-labelledby="h-art" className="container-page py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="h-art" className={sectionTitle}>Panduan perjalanan</h2>
            <Link href="/artikel" className="font-bold text-brand-700 underline underline-offset-4">Semua artikel →</Link>
          </div>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {articles.slice(0, 3).map((a) => (
              <li key={a.id} className="card relative overflow-hidden">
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
      <section className="container-page grid gap-10 py-14 lg:grid-cols-2">
        {faqs.length > 0 && (
          <div aria-labelledby="h-faq" role="region">
            <h2 id="h-faq" className={sectionTitle}>Pertanyaan umum</h2>
            <div className="mt-6"><FaqList faqs={faqs.slice(0, 5)} /></div>
            {faqs.length > 5 && <Link href="/faq" className="mt-4 inline-block font-bold text-brand-700 underline underline-offset-4">Semua pertanyaan →</Link>}
          </div>
        )}
        <div id="konsultasi" className="scroll-mt-24" aria-labelledby="h-konsul" role="region">
          <h2 id="h-konsul" className={sectionTitle}>Konsultasi gratis</h2>
          <p className="mt-1 text-slate-600">Isi data singkat, tim kami akan menghubungi Anda via WhatsApp.</p>
          <div className="card mt-6 p-5">
            <LeadForm kind="minat" packages={packages.map((p) => ({ id: p.id, title: p.title }))} consentText={settings.consent_text} submitLabel="Kirim permintaan konsultasi" />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 p-8 text-white md:p-12">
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

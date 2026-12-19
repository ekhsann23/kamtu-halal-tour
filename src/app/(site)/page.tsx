import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { repo } from "@/lib/data";
import { getPublicArticles, getPublicFaqs, getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageCard } from "@/components/site/PackageCard";
import { Img } from "@/components/site/Img";
import { WaButton } from "@/components/site/WaButton";
import { Marked } from "@/components/site/Marked";
import { generalWaMessage, waLink } from "@/lib/whatsapp";
import { CheckIcon, MosqueIcon, UsersIcon, WhatsAppIcon, XIcon } from "@/components/site/icons";
import { formatDate, formatJuta } from "@/lib/format";
import { nextDeparture, parseScheduleFilters, scheduleOptions, scheduleRows } from "@/lib/departures";
import { packageWaLink } from "@/lib/whatsapp";
import { ScheduleList } from "@/components/site/ScheduleList";
import { ScheduleFilterForm } from "@/components/site/ScheduleFilterForm";
import { Steps } from "@/components/site/Steps";
import { FaqList } from "@/components/site/FaqList";
import { LeadForm } from "@/components/site/LeadForm";
import { JsonLd } from "@/components/site/JsonLd";
import { buildDestinations, organizationLd, websiteLd } from "@/lib/seo";
import { slugify } from "@/lib/format";
import { applyFilters, EMPTY_PACKAGE_FILTERS } from "@/lib/filters";
import { BRAND_PHOTOS, heroPhoto, isDefaultIllustration, packageCover } from "@/lib/brand-photos";
import type { TourPackage } from "@/lib/types";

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

/** Pola bintang delapan khas ornamen Islam, sebagai tekstur halus di latar. */
function StarPattern({ id, color, opacity, size = 64 }: { id: string; color: string; opacity: number; size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity }}>
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <path d="M32 4l8 20 20 8-20 8-8 20-8-20-20-8 20-8z" transform={`scale(${size / 64})`} fill="none" stroke={color} strokeWidth={0.8 * (64 / size)} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const DocIcon = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true" focusable="false">
    <rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
);
const ArrowIcon = ({ className = "h-[18px] w-[18px]" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true" focusable="false">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const HIGHLIGHT_ICONS = [UsersIcon, MosqueIcon, DocIcon, WhatsAppIcon];

/** Paket umrah: judul memuat "umrah/umroh" atau tujuannya Arab Saudi. */
function isUmrah(p: TourPackage): boolean {
  return /\bum(?:rah|roh)\b/i.test(p.title) || p.destinations.some((d) => slugify(d).startsWith("arab-saudi"));
}

/** Judul hero: bagian setelah koma terakhir diberi aksen (miring + garis bawah gold). Teks tetap dari admin. */
function splitTitle(title: string): [string, string] {
  const i = title.lastIndexOf(",");
  if (i < 8 || i > title.length - 6) return [title, ""];
  return [title.slice(0, i + 1), title.slice(i + 1).trim()];
}

function SectionHead({ id, eyebrow, title, intro, link, center, dark }: { id: string; eyebrow: string; title: ReactNode; intro?: string; link?: { href: string; label: string }; center?: boolean; dark?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "flex flex-wrap items-end justify-between gap-x-8 gap-y-4"}>
      <div className={center ? "" : "max-w-2xl"}>
        <p className={`eyebrow ${dark ? "!text-gold-300" : ""}`}>{eyebrow}</p>
        <h2 id={id} className={`mt-3 text-3xl leading-tight md:text-[2.6rem] ${dark ? "text-white" : "text-brand-900"}`}>{title}</h2>
        {intro && <p className={`mt-3 text-base leading-relaxed md:text-lg ${dark ? "text-[#b5ccc1]" : "text-slate-600"}`}>{intro}</p>}
      </div>
      {link && (
        <Link href={link.href} className="group inline-flex items-center gap-2 font-semibold text-brand-700 hover:text-brand-900">
          {link.label} <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Sorotan perjalanan: itinerary final bila sudah terbit, selain itu fakta paket yang sudah diisi admin. */
function journeyPoints(p: TourPackage): { title: string; text: string }[] {
  if (p.itinerary.length > 0) {
    return p.itinerary.slice(0, 4).map((d, i) => ({
      title: d.title || `Hari ${i + 1}`,
      text: d.activities.slice(0, 2).map((a) => a.text).join(" · "),
    }));
  }
  const route = p.cities.length ? p.cities.join(" → ") : p.destinations.join(" → ");
  return [
    { title: "Rute perjalanan", text: route },
    { title: "Penerbangan", text: [p.airline, p.baggage && (/bagasi/i.test(p.baggage) ? p.baggage : `bagasi ${p.baggage}`)].filter(Boolean).join(" · ") },
    { title: "Waktu ibadah", text: p.prayer_info },
    { title: "Makanan halal", text: p.halal_food_info },
    { title: "Pendampingan", text: p.tour_leader_info },
    { title: "Akomodasi", text: p.hotel_info },
  ].filter((x) => x.text && !x.text.includes("[PERLU")).slice(0, 4);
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
  // Paket umrah yang belum tampil di "Open trip yang sedang dibuka" diberi bagian sendiri di beranda,
  // agar halaman umrah mendapat tautan dari beranda dan kata "umrah" ada di konten beranda.
  const umrah = packages.filter((p) => isUmrah(p) && !featured.includes(p)).slice(0, 3);
  const wa = waLink(settings, generalWaMessage(settings));
  const rows = scheduleRows(packages);
  const airlines = [...new Set(packages.map((p) => p.airline).filter((a) => a && !a.includes("[PERLU")))];
  const countries = new Set(packages.flatMap((p) => p.destinations)).size;
  const destinations = buildDestinations(packages, settings);
  const destSlugs = new Set(destinations.map((d) => d.slug));
  // Lencana hero: ke halaman destinasi bila ada paketnya, selain itu ke pencarian paket.
  const badgeHref = (b: string) => {
    const match = destinations.find((d) => d.slug === slugify(b) || d.slug.startsWith(slugify(b)) || slugify(b).startsWith(d.slug));
    return match && destSlugs.has(match.slug) ? `/destinasi/${match.slug}` : `/paket?q=${encodeURIComponent(b)}`;
  };
  // Lencana tanpa paket yang cocok (mis. "Turki" saat belum ada paket Turki) disembunyikan,
  // agar pengunjung tidak berakhir di halaman "0 paket ditemukan".
  const heroBadges = settings.hero_badges.filter((b) => {
    const s = slugify(b);
    return destinations.some((d) => d.slug === s || d.slug.startsWith(s) || s.startsWith(d.slug)) || applyFilters(packages, { ...EMPTY_PACKAGE_FILTERS, q: b }).length > 0;
  });

  const hero = heroPhoto(settings.hero_image);
  const [titleA, titleB] = splitTitle(settings.hero_title);
  // Bagian "Sorotan perjalanan" hanya tampil bila ada paket dengan itinerary publik;
  // tanpa itinerary bagian itu hanya mengulang isi kartu paket dan membuat beranda ponsel makin panjang.
  const spotlight = featured.find((p) => p.itinerary.length > 0);
  const spotPoints = spotlight ? journeyPoints(spotlight) : [];
  // Kartu paket di atas foto hero tetap memakai paket unggulan pertama.
  const heroPick = spotlight ?? featured[0];
  // Daftar "termasuk/tidak termasuk" di beranda hanya berguna bila ada data "tidak termasuk";
  // daftar "termasuk" sudah tampil di kartu paket dan halaman detail.
  const showCosts = featured.some((p) => p.excludes.length > 0);

  // Galeri beranda: foto yang diterbitkan admin; bila belum ada, foto asli peserta bawaan.
  const pubGallery = gallery.filter((g) => g.is_published).slice(0, 5);
  const moments = pubGallery.length
    ? pubGallery.map((g) => ({ key: g.id, src: g.url, alt: g.alt, caption: g.caption || g.destination }))
    : [
        { key: "b1", ...BRAND_PHOTOS.groupMural, caption: "Rombongan Kamtu · Brunei Darussalam" },
        { key: "b2", ...BRAND_PHOTOS.heroArch, caption: "Edisi Lebaran · Bandar Seri Begawan" },
        { key: "b3", ...BRAND_PHOTOS.mosqueWide, caption: "Masjid di Bandar Seri Begawan" },
      ];

  return (
    <>
      <JsonLd data={[organizationLd(settings), websiteLd(settings)]} />

      {/* HERO — kartu krem membulat, foto asli dalam bingkai lengkung (mihrab) */}
      <section className="px-3 pt-3 sm:px-5 sm:pt-5">
        <div className="relative isolate mx-auto max-w-[87rem] overflow-hidden rounded-[1.75rem] bg-cream sm:rounded-[2rem]">
          <StarPattern id="hero-stars" color="#c5a04a" opacity={0.3} />
          <div className="container-page relative grid items-center gap-8 pb-8 pt-7 sm:pt-12 md:pb-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:pb-40 lg:pt-16">
            {/* Ponsel: judul & tombol harus terlihat di layar pertama (pengunjung iklan). */}
            <div className="fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-[0_6px_18px_-12px_rgb(7_61_46/0.4)] sm:text-sm">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-gold-500" />
                <span className="hidden sm:inline">{settings.brand_name} ·</span> #LiburanNyaman · #SholatTerjaga
              </p>
              <h1 className="mt-4 text-[2rem] leading-[1.12] text-brand-900 min-[380px]:text-[2.25rem] sm:mt-6 sm:text-5xl lg:text-[3.6rem] lg:leading-[1.08]">
                {/* Nama merek ikut dibaca mesin pencari & pembaca layar sebagai bagian H1; tampilan tidak berubah. */}
                <span className="sr-only">{settings.brand_name}: </span>
                {titleA}{" "}
                {titleB && (
                  <em className="font-medium text-brand-700 underline decoration-gold-500 decoration-[3px] [text-decoration-skip-ink:none] underline-offset-[8px] lg:decoration-4 lg:underline-offset-[10px]">{titleB}</em>
                )}
              </h1>
              {settings.hero_subtitle && <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:mt-6 sm:text-lg">{settings.hero_subtitle}</p>}
              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3" data-testid="hero-cta">
                <Link href="/paket" className="btn btn-primary w-full gap-2 px-3 sm:w-auto sm:px-7">
                  <span>Lihat Paket<span className="hidden sm:inline"> Wisata</span></span> <ArrowIcon className="hidden h-[18px] w-[18px] sm:block" />
                </Link>
                {/* Kelas .btn menimpa "hidden", jadi tampil/sembunyi diatur di pembungkus. */}
                <div className="flex sm:hidden">
                  <WaButton href={wa} label="Konsultasi" ariaLabel="Konsultasi via WhatsApp" className="btn btn-outline w-full gap-2 whitespace-nowrap px-3" fallbackLabel="Hubungi Kami" />
                </div>
                <div className="hidden sm:flex">
                  <WaButton href={wa} label="Konsultasi WhatsApp" className="btn btn-outline gap-2 border-line px-6 text-brand-900" fallbackLabel="Hubungi Kami" />
                </div>
              </div>
              {heroBadges.length > 0 && (
                <div className="mt-6 sm:mt-8">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">Destinasi unggulan</p>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {heroBadges.map((b) => (
                      <li key={b}>
                        <Link href={badgeHref(b)} className="inline-flex min-h-10 items-center rounded-full border border-line bg-white/80 px-4 text-sm font-medium text-brand-900 transition hover:border-gold-500 hover:bg-white">
                          {b}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Komposisi foto */}
            <div className="relative mx-auto h-[380px] w-full max-w-[460px] sm:h-[480px] lg:h-[560px] lg:max-w-none">
              <div className="absolute right-2 top-0 h-[360px] w-[64%] overflow-hidden rounded-t-[999px] rounded-b-[1.75rem] border-[5px] border-white shadow-[0_30px_60px_-30px_rgb(7_61_46/0.6)] sm:h-[460px] lg:right-10 lg:h-[540px] lg:w-[360px] lg:border-[6px]">
                <Img src={hero.src} alt={hero.alt} sizes="(min-width:1024px) 360px, 64vw" priority className="object-cover" />
              </div>
              <div className="absolute bottom-0 left-0 h-[140px] w-[48%] overflow-hidden rounded-[1.5rem] border-[5px] border-white shadow-[0_24px_50px_-24px_rgb(7_61_46/0.6)] sm:h-[170px] lg:bottom-2.5 lg:h-[190px] lg:w-[240px] lg:border-[6px]">
                <Img src={BRAND_PHOTOS.groupMural.src} alt={BRAND_PHOTOS.groupMural.alt} sizes="(min-width:1024px) 240px, 48vw" className="object-cover" />
              </div>
              {heroPick && (
                <Link href={`/paket/${heroPick.slug}`} className="absolute left-0 top-10 max-w-[190px] rounded-2xl bg-brand-900 px-4 py-3 text-white shadow-[0_18px_40px_-18px_rgb(0_0_0/0.5)] transition hover:bg-brand-800 sm:top-16 lg:left-5">
                  <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-300">{heroPick.trip_type || "Open trip"}{heroPick.duration_days ? ` · ${heroPick.duration_days} hari` : ""}</span>
                  <span className="mt-1 block font-serif text-[0.95rem] leading-snug">{heroPick.title}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Kartu cari jadwal — menumpuk di tepi bawah hero (desktop) */}
        {rows.length > 0 && (
          <div className="container-page relative">
            <div className="mx-auto -mt-3 max-w-[65rem] rounded-3xl border border-[#efe6d3] bg-white p-4 shadow-[0_30px_60px_-30px_rgb(7_61_46/0.45)] sm:p-6 lg:-mt-24">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-serif text-lg font-semibold text-brand-900 sm:text-xl">Cari jadwal keberangkatan</p>
                <p className="text-sm text-slate-600">{packages.length} paket · {rows.length} jadwal dibuka</p>
              </div>
              <ScheduleFilterForm f={parseScheduleFilters({})} opts={scheduleOptions(rows)} compact />
            </div>
          </div>
        )}
      </section>

      {/* KEUNGGULAN + RINGKASAN (angka dari data paket terbit, bukan klaim pemasaran) */}
      {(settings.highlights.length > 0 || packages.length > 0) && (
        <section aria-labelledby="h-why" className="container-page py-16 md:py-24">
          <SectionHead id="h-why" center eyebrow="Keunggulan halal travel" title={`Kenapa berangkat bersama ${settings.brand_name}?`} />
          {settings.highlights.length > 0 && (
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 md:mt-12 lg:grid-cols-4 lg:gap-5">
              {settings.highlights.map((h, i) => {
                const Icon = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length];
                return (
                  <li key={h.title} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-[0_24px_40px_-26px_rgb(7_61_46/0.45)] sm:p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 sm:h-12 sm:w-12 sm:rounded-2xl"><Icon className="h-5 w-5 sm:h-6 sm:w-6" /></span>
                    <h3 className="mt-3 text-base leading-snug text-brand-900 sm:mt-5 sm:text-xl">{h.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:mt-2 sm:text-base"><Marked text={h.description} /></p>
                  </li>
                );
              })}
            </ul>
          )}
          {packages.length > 0 && (
            <ul aria-label="Ringkasan paket" className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[#efe6d3] bg-[#efe6d3] text-center md:grid-cols-4">
              {[
                { v: String(packages.length), l: "paket dibuka" },
                { v: String(rows.length), l: "jadwal keberangkatan" },
                { v: String(countries), l: "negara tujuan" },
                ...(airlines.length ? [{ v: airlines.join(", "), l: "maskapai paket saat ini", small: true }] : []),
              ].map((s) => (
                <li key={s.l} className="bg-white px-4 py-5">
                  <p className={`font-serif font-semibold text-brand-800 ${"small" in s ? "text-base md:text-lg" : "text-3xl"}`}>{s.v}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{s.l}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* PAKET UNGGULAN */}
      <section aria-labelledby="h-paket" className="bg-cream py-16 md:py-24">
        <div className="container-page">
          <SectionHead
            id="h-paket"
            eyebrow="Paket pilihan"
            title="Open trip yang sedang dibuka"
            intro="Lengkap dengan jadwal, harga, dan fasilitas — konsultasikan detailnya langsung dengan tim kami."
            link={{ href: "/paket", label: `Semua paket${packages.length ? ` (${packages.length})` : ""}` }}
          />
          {featured.length ? (
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <li key={p.id} className="flex"><PackageCard pkg={p} waHref={packageWaLink(settings, p, nextDeparture(p))} /></li>
              ))}
            </ul>
          ) : (
            <p className="card mt-10 p-6 text-slate-600">Paket baru segera hadir. Hubungi kami untuk info jadwal terbaru.</p>
          )}
        </div>
      </section>

      {/* UMRAH — paket umrah terbit yang tidak termasuk paket unggulan di atas */}
      {umrah.length > 0 && (
        <section aria-labelledby="h-umrah" className="container-page pt-16 md:pt-24" data-testid="paket-umrah">
          <SectionHead
            id="h-umrah"
            eyebrow="Umrah"
            title="Paket umrah"
            intro="Jadwal, maskapai, dan hotel di Madinah serta Makkah. Konsultasikan pilihan kamar dan keberangkatan dengan tim kami."
            link={{ href: "/paket?q=Umrah", label: "Lihat paket umrah" }}
          />
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {umrah.map((p) => (
              <li key={p.id} className="flex"><PackageCard pkg={p} waHref={packageWaLink(settings, p, nextDeparture(p))} /></li>
            ))}
          </ul>
        </section>
      )}

      {/* DESTINASI — ringkasan per negara dari data paket terbit (harga mulai, jumlah jadwal, durasi, maskapai) */}
      {destinations.length > 0 && (
        <section aria-labelledby="h-dest" className="container-page pt-16 md:pt-24">
          <SectionHead id="h-dest" eyebrow="Destinasi" title="Open trip per destinasi" intro="Ringkasan dari jadwal yang sedang dibuka. Harga mulai dihitung dari jadwal termurah." link={{ href: "/destinasi", label: "Semua destinasi" }} />
          <ul className={`mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 ${destinations.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`} data-testid="kartu-destinasi">
            {destinations.map((d) => {
              const dRows = scheduleRows(d.packages);
              const prices = dRows.map((x) => x.price).filter((x): x is number => typeof x === "number" && x > 0);
              const minPrice = prices.length ? Math.min(...prices) : null;
              const days = [...new Set([...dRows.map((x) => x.days), ...d.packages.map((p) => p.duration_days)].filter((x): x is number => typeof x === "number" && x > 0))].sort((a, b) => a - b);
              const dayLabel = days.length === 0 ? "" : days.length === 1 ? `${days[0]} hari` : `${days[0]}–${days[days.length - 1]} hari`;
              const dAirlines = [...new Set(d.packages.map((p) => p.airline).filter((a) => a && !a.includes("[PERLU")))];
              const cover = packageCover({ cover_image: d.packages.find((p) => !isDefaultIllustration(p.cover_image))?.cover_image || "", cover_alt: "", destinations: [d.name] }).src;
              return (
                <li key={d.slug} className="flex">
                  <Link href={`/destinasi/${d.slug}`} className="card group flex w-full flex-col overflow-hidden p-2 transition hover:-translate-y-0.5 hover:shadow-[0_24px_40px_-26px_rgb(7_61_46/0.45)]">
                    {cover && (
                      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-100">
                        <Img src={cover} alt="" sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
                      <h3 className="text-xl text-brand-900">Open trip {d.name}</h3>
                      {minPrice !== null && (
                        <p className="mt-1 text-sm text-slate-600">mulai <span className="font-serif text-lg font-semibold text-brand-800">Rp{formatJuta(minPrice)}</span></p>
                      )}
                      <ul className="mt-2 space-y-0.5 text-sm text-slate-600">
                        <li>{d.packages.length} paket{dRows.length > 0 && ` · ${dRows.length} jadwal`}{dayLabel && ` · ${dayLabel}`}</li>
                        {dAirlines.length > 0 && <li className="text-slate-600">{dAirlines.join(" · ")}</li>}
                      </ul>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 font-semibold text-brand-700">{dRows.length > 0 ? `Lihat ${dRows.length} jadwal` : "Lihat paket"} <ArrowIcon className="h-4 w-4" /></span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* GALERI — momen nyata peserta */}
      <section aria-labelledby="h-galeri" className="container-page py-16 md:py-24">
        <SectionHead id="h-galeri" eyebrow="Galeri destinasi" title="Destinasi & momen perjalanan" link={{ href: "/galeri", label: "Lihat galeri" }} />
        <ul className="mt-10 grid auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[190px] md:grid-cols-4 md:gap-4" data-testid="gallery">
          {moments.map((g, i) => (
            <li key={g.key} className={`group relative overflow-hidden rounded-3xl bg-brand-100 ${i === 0 ? "col-span-2 row-span-2" : i === 1 && moments.length === 3 ? "row-span-2" : ""} ${i === 2 && moments.length === 3 ? "row-span-2" : ""}`}>
              <figure className="h-full">
                <Img src={g.src} alt={g.alt} sizes={i === 0 ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 25vw"} className="object-cover transition duration-500 group-hover:scale-105" />
                {g.caption && (
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-kamtu-950/80 to-transparent p-4 pt-10 text-sm font-medium text-white">{g.caption}</figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>
      </section>

      {/* SOROTAN / ITINERARY — latar gelap dengan aksen gold */}
      {spotlight && spotPoints.length > 0 && (
        <section aria-labelledby="h-itin" className="relative isolate overflow-hidden bg-kamtu-950 py-16 text-white md:py-24">
          <StarPattern id="itin-stars" color="#e2c27a" opacity={0.12} size={80} />
          <div className="container-page relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="relative mx-auto hidden h-[520px] w-full max-w-[480px] md:block">
              <div className="absolute left-0 top-0 h-full w-[72%] overflow-hidden rounded-t-[999px] rounded-b-3xl border border-gold-500">
                <Img src={BRAND_PHOTOS.muralTall.src} alt={BRAND_PHOTOS.muralTall.alt} sizes="350px" className="object-cover" />
              </div>
              <div className="absolute bottom-9 right-0 aspect-[3/4] w-[44%] overflow-hidden rounded-3xl border-[6px] border-kamtu-950">
                <Img src={BRAND_PHOTOS.heroArch.src} alt={BRAND_PHOTOS.heroArch.alt} sizes="220px" className="object-cover" />
              </div>
            </div>
            <div>
              <p className="eyebrow !text-gold-300">{spotlight.itinerary.length > 0 ? "Itinerary highlights" : "Sorotan perjalanan"}{spotlight.duration_days ? ` · ${spotlight.duration_days} hari` : ""}</p>
              <h2 id="h-itin" className="mt-3 text-3xl leading-tight md:text-[2.25rem]">
                {spotlight.title}
              </h2>
              {featured.length > 1 && (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Paket lain">
                  {featured.filter((p) => p.id !== spotlight.id).slice(0, 3).map((p) => (
                    <li key={p.id}>
                      <Link href={`/paket/${p.slug}#itinerary`} className="inline-flex min-h-10 items-center rounded-full border border-white/30 px-4 text-sm font-medium text-white transition hover:border-gold-300 hover:text-gold-300">
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <ol className="mt-8 space-y-6">
                {spotPoints.map((s, i) => (
                  <li key={s.title + i} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-4">
                    <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-500 font-serif text-lg text-gold-300" style={{ fontVariantNumeric: "lining-nums" }}>{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3 className="mt-1 font-sans text-lg font-semibold">{s.title}</h3>
                      {s.text && <p className="mt-1 leading-relaxed text-[#b5ccc1]">{s.text}</p>}
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={`/paket/${spotlight.slug}${spotlight.itinerary.length > 0 ? "#itinerary" : ""}`} className="btn border border-gold-500 text-gold-300 hover:bg-gold-500 hover:text-ink">
                  {spotlight.itinerary.length > 0 ? "Lihat itinerary lengkap" : "Lihat detail paket"} <ArrowIcon className="ml-2 h-4 w-4" />
                </Link>
              </div>
              {spotlight.itinerary.length === 0 && (
                <p className="mt-4 text-sm text-[#b5ccc1]">Itinerary hari per hari sedang difinalkan — minta versi terbarunya lewat WhatsApp.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* JADWAL TERDEKAT */}
      {rows.length > 0 && (
        <section aria-labelledby="h-jadwal" className="container-page py-16 md:py-24">
          <SectionHead id="h-jadwal" eyebrow="Jadwal keberangkatan" title="Jadwal & harga terdekat" intro="Harga per orang mulai dari. Status kursi tampil bila sudah diverifikasi tim kami." link={{ href: "/jadwal", label: "Semua jadwal" }} />
          <div className="mt-10"><ScheduleList rows={rows.slice(0, 5)} settings={settings} caption="Jadwal keberangkatan terdekat" /></div>
        </section>
      )}

      {/* LAYANAN HALAL + TERMASUK/TIDAK TERMASUK */}
      <section aria-labelledby="h-layanan" className="bg-cream py-16 md:py-24">
        <div className="container-page">
          <SectionHead id="h-layanan" eyebrow="Layanan" title="Layanan & fasilitas perjalanan" />
          <div className={`mt-10 grid gap-6 ${showCosts ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}>
            <div className={showCosts ? "space-y-4" : "grid gap-4 md:grid-cols-2 lg:grid-cols-3"}>
              {settings.halal_service_info && (
                <div className="card p-6">
                  <h3 className="flex items-center gap-3 text-xl text-brand-900"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50"><MosqueIcon className="h-5 w-5 text-brand-700" /></span> Wisata halal</h3>
                  <p className="mt-3 leading-relaxed text-slate-600"><Marked text={settings.halal_service_info} /></p>
                </div>
              )}
              {settings.assistance_info && (
                <div className="card p-6">
                  <h3 className="flex items-center gap-3 text-xl text-brand-900"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50"><UsersIcon className="h-5 w-5 text-brand-700" /></span> Pendampingan</h3>
                  <p className="mt-3 leading-relaxed text-slate-600"><Marked text={settings.assistance_info} /></p>
                </div>
              )}
              {settings.company_profile && (
                <div aria-labelledby="h-tentang" role="region" className="card p-6">
                  <h3 id="h-tentang" className="text-xl text-brand-900">Tentang {settings.brand_name}</h3>
                  <p className="mt-3 leading-relaxed text-slate-600"><Marked text={settings.company_profile.split(/\n\s*\n/)[0]} /></p>
                  <Link href="/tentang" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-brand-700">Profil lengkap {settings.brand_name} <ArrowIcon className="h-4 w-4" /></Link>
                </div>
              )}
              {!settings.company_profile && <Link href="/tentang" className="inline-flex items-center gap-1.5 font-semibold text-brand-700">Selengkapnya tentang layanan kami <ArrowIcon className="h-4 w-4" /></Link>}
            </div>
            {showCosts && (
              <div>
                <h3 className="text-xl text-brand-900">Biaya termasuk & tidak termasuk per paket</h3>
                <div className="mt-4 space-y-3">
                  {featured.map((p, i) => (
                    <details key={p.id} className="card group p-0" open={i === 0}>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-brand-900">
                        {p.title}
                        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-500/60 text-xl leading-none text-gold-700 transition group-open:rotate-45 group-open:bg-brand-700 group-open:text-white">+</span>
                      </summary>
                      <div className="grid gap-5 px-5 pb-5 sm:grid-cols-2">
                        <div>
                          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-700">Termasuk</p>
                          {p.includes.length ? (
                            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">{p.includes.map((x) => <li key={x} className="flex gap-2"><CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><Marked text={x} /></li>)}</ul>
                          ) : <p className="mt-2 text-sm text-slate-600">Akan diinformasikan.</p>}
                        </div>
                        <div>
                          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-600">Tidak termasuk</p>
                          {p.excludes.length ? (
                            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">{p.excludes.map((x) => <li key={x} className="flex gap-2"><XIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" /><Marked text={x} /></li>)}</ul>
                          ) : <p className="mt-2 text-sm text-slate-600">Tanyakan rincian biaya di luar paket.</p>}
                        </div>
                        <Link href={`/paket/${p.slug}#fasilitas`} className="text-sm font-semibold text-brand-700 underline underline-offset-4 sm:col-span-2">Detail fasilitas {p.title}</Link>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CARA PEMESANAN */}
      {settings.booking_steps.length > 0 && (
        <section aria-labelledby="h-steps" className="container-page py-16 md:py-24">
          <SectionHead id="h-steps" eyebrow="Cara pemesanan" title="Langkah mudah menuju keberangkatan" />
          <div className="mt-10"><Steps steps={settings.booking_steps} /></div>
          <p className="mt-6 text-sm text-slate-600">Baca <Link href="/ketentuan" className="font-semibold text-brand-700 underline underline-offset-4">ketentuan pembayaran & pembatalan</Link> sebelum mendaftar.</p>
        </section>
      )}

      {/* TESTIMONI — hanya tampil bila ada testimoni nyata yang diterbitkan admin */}
      {testimonials.length > 0 && (
        <section aria-labelledby="h-testi" className="bg-cream py-16 md:py-24">
          <div className="container-page">
            <SectionHead id="h-testi" center eyebrow="Testimoni" title="Cerita peserta" />
            <ul className="mt-10 grid gap-5 md:grid-cols-3">
              {testimonials.map((t) => (
                <li key={t.id} className="card flex flex-col p-7">
                  <span aria-hidden="true" className="font-serif text-5xl leading-none text-gold-500">“</span>
                  <blockquote className="mt-2 flex-1 font-serif text-lg leading-relaxed text-brand-900">{t.content}</blockquote>
                  <div className="mt-5 border-t border-[#efe6d3] pt-4">
                    <p className="font-semibold text-ink">{t.name}</p>
                    <p className="text-sm text-slate-600">{[t.origin, t.trip].filter(Boolean).join(" · ")}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ARTIKEL */}
      {articles.length > 0 && (
        <section aria-labelledby="h-art" className="container-page py-16 md:py-24">
          <SectionHead id="h-art" eyebrow="Panduan" title="Panduan perjalanan" link={{ href: "/artikel", label: "Semua artikel" }} />
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {articles.slice(0, 3).map((a) => (
              <li key={a.id} className="card group relative overflow-hidden p-2">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-100"><Img src={a.cover_image} alt={a.cover_alt} sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" /></div>
                <div className="px-3 pb-3 pt-4">
                  <h3 className="text-lg leading-snug text-brand-900"><Link href={`/artikel/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h3>
                  {a.published_at && <p className="mt-1.5 text-sm text-slate-600">{formatDate(a.published_at.slice(0, 10))}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQ + FORMULIR KONSULTASI */}
      <section className="bg-cream py-16 md:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          {faqs.length > 0 && (
            <div aria-labelledby="h-faq" role="region">
              <p className="eyebrow">FAQ</p>
              <h2 id="h-faq" className="mt-3 text-3xl leading-tight text-brand-900 md:text-[2.4rem]">Pertanyaan umum</h2>
              <div className="mt-8"><FaqList faqs={faqs.slice(0, 5)} /></div>
              {faqs.length > 5 && <Link href="/faq" className="mt-5 inline-flex items-center gap-1.5 font-semibold text-brand-700">Semua pertanyaan <ArrowIcon className="h-4 w-4" /></Link>}
            </div>
          )}
          <div id="konsultasi" className="scroll-mt-24" aria-labelledby="h-konsul" role="region">
            <div className="card relative overflow-hidden p-6 sm:p-8 lg:sticky lg:top-28">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300" />
              <p className="eyebrow">Formulir minat</p>
              <h2 id="h-konsul" className="mt-3 text-2xl leading-tight text-brand-900 md:text-3xl">Konsultasi gratis</h2>
              <p className="mt-2 text-slate-600">Isi data singkat, tim kami akan menghubungi Anda via WhatsApp.</p>
              <div className="mt-6">
                <LeadForm kind="minat" packages={packages.map((p) => ({ id: p.id, title: p.title }))} consentText={settings.consent_text} submitLabel="Kirim permintaan konsultasi" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-16 md:py-20">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-800 px-6 py-10 text-white sm:px-10 md:px-14 md:py-14">
          <StarPattern id="cta-stars" color="#e2c27a" opacity={0.14} size={72} />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="text-3xl leading-tight md:text-[2.4rem]">{settings.cta_title || "Siap merencanakan perjalanan?"}</h2>
              {settings.cta_text && <p className="mt-3 leading-relaxed text-[#cfe4d8]">{settings.cta_text}</p>}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
              <WaButton href={wa} label="Konsultasi via WhatsApp" className="btn btn-gold gap-2 px-6" fallbackHref="#konsultasi" fallbackLabel="Isi formulir konsultasi" />
              <Link href="/jadwal" className="btn btn-ghost">Lihat jadwal</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

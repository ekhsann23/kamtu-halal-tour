import { telHref } from "./format";
/**
 * Helper SEO: URL absolut, structured data (JSON-LD), dan halaman destinasi.
 * Structured data HANYA memakai data yang benar-benar ada di database (tidak ada rating, ulasan,
 * alamat, atau harga karangan). Field kosong tidak ditulis.
 */
import { siteConfig } from "@/config/site";
import type { Article, DestinationPage, SiteSettings, TourPackage } from "./types";
import { departureLabel, effectivePrice, nextDeparture, upcomingDepartures } from "./departures";
import { slugify } from "./format";

export const BRAND = "Kamtu Halal Tour";

/** Batas aman panjang judul & deskripsi sebelum dipotong Google di hasil penelusuran. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

/** Pilih kandidat judul pertama yang muat; bila tidak ada, kandidat terakhir (paling ringkas). */
export function fitTitle(candidates: string[], max = TITLE_MAX): string {
  const list = candidates.map((c) => c.trim()).filter(Boolean);
  return list.find((c) => c.length <= max) ?? list[list.length - 1] ?? BRAND;
}

/** Judul halaman paket: nama + tanggal + merek bila muat, dipersingkat bertahap bila terlalu panjang. */
export function packagePageTitle(title: string, dateLabel: string, seoTitle = ""): string {
  if (seoTitle.trim()) return fitTitle([`${seoTitle} | ${BRAND}`, seoTitle]);
  const dated = dateLabel ? `${title} — ${dateLabel}` : title;
  return fitTitle([`${dated} | ${BRAND}`, `${dated} | Kamtu`, dated, `${title} | ${BRAND}`, title]);
}

/** Potong deskripsi di batas kata agar tidak terpotong di tengah kata pada hasil penelusuran. */
export function clipDescription(text: string, max = DESCRIPTION_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:—–-]+$/, "") + "…";
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${siteConfig.url}${path.startsWith("/") ? "" : "/"}${path}`;
}

type Json = Record<string, unknown>;

/** Hapus nilai kosong ("" / null / undefined / [] ) agar JSON-LD tidak berisi properti kosong. */
function compact<T extends Json>(o: T): T {
  const out: Json = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === "" || v === null || v === undefined) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out as T;
}

export function organizationLd(s: SiteSettings): Json {
  const sameAs = [s.instagram_url, s.facebook_url, s.tiktok_url, s.youtube_url].filter(Boolean);
  return compact({
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": absoluteUrl("/#organization"),
    name: s.brand_name || BRAND,
    alternateName: ["Kamtu Tour Travel", "Kamtu Tour & Travel"].filter((n) => n !== s.brand_name),
    legalName: s.company_legal_name,
    url: absoluteUrl("/"),
    logo: s.logo_url ? absoluteUrl(s.logo_url) : "",
    image: s.logo_url ? absoluteUrl(s.logo_url) : "",
    email: s.email,
    telephone: s.phone_number ? telHref(s.phone_number).slice(4) : s.whatsapp_number ? `+${s.whatsapp_number}` : "",
    // Alamat hanya ditulis bila admin sudah mengisinya (tidak dikarang).
    address: s.address ? { "@type": "PostalAddress", streetAddress: s.address, addressCountry: "ID" } : "",
    sameAs,
    contactPoint: s.whatsapp_number
      ? [{ "@type": "ContactPoint", telephone: `+${s.whatsapp_number}`, contactType: "customer service", availableLanguage: ["id"] }]
      : "",
  });
}

export function websiteLd(s: SiteSettings): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: s.brand_name || BRAND,
    alternateName: ["Kamtu Tour Travel", "Kamtu Tour"],
    url: absoluteUrl("/"),
    inLanguage: "id-ID",
    publisher: { "@id": absoluteUrl("/#organization") },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

/**
 * TouristTrip untuk halaman paket. Offer hanya ditulis bila harga tampil di halaman
 * (harga publik, IDR). Ketersediaan hanya bila status jadwal sudah diverifikasi admin.
 */
export function touristTripLd(pkg: TourPackage, s: SiteSettings): Json {
  const url = absoluteUrl(`/paket/${pkg.slug}`);
  const next = nextDeparture(pkg);
  const upcoming = upcomingDepartures(pkg);
  const image = [pkg.seo_image, pkg.cover_image].filter((x) => x && !x.endsWith(".svg")).map(absoluteUrl);
  const offers = upcoming
    .map((d) => {
      const price = effectivePrice(pkg, d).price;
      if (price == null) return null;
      const availability =
        d.status_verified && d.status === "penuh"
          ? "https://schema.org/SoldOut"
          : d.status_verified && d.status
            ? "https://schema.org/InStock"
            : undefined;
      return compact({
        "@type": "Offer",
        price: String(price),
        priceCurrency: "IDR",
        name: `Keberangkatan ${departureLabel(d)}`,
        url,
        availability,
        offeredBy: { "@id": absoluteUrl("/#organization") },
      });
    })
    .filter(Boolean);
  const itinerary =
    pkg.itinerary.length > 0
      ? {
          "@type": "ItemList",
          itemListElement: pkg.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title })),
        }
      : "";
  return compact({
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "@id": `${url}#trip`,
    name: pkg.title,
    description: pkg.seo_description || pkg.summary,
    url,
    image,
    touristType: ["Wisatawan Muslim", pkg.trip_type].filter(Boolean),
    // Destinasi diambil dari kolom negara & kota paket.
    itinerary,
    provider: { "@id": absoluteUrl("/#organization"), "@type": "TravelAgency", name: s.brand_name || BRAND, url: absoluteUrl("/") },
    offers: offers.length ? offers : "",
    // Jadwal terdekat (Trip.departureTime / arrivalTime).
    departureTime: next?.start_date ?? pkg.start_date ?? "",
    arrivalTime: next?.end_date ?? pkg.end_date ?? "",
    contentLocation: pkg.destinations.map((d) => ({ "@type": "Country", name: d })),
  });
}

export function articleLd(a: Article, s: SiteSettings): Json {
  const url = absoluteUrl(`/artikel/${a.slug}`);
  return compact({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title.slice(0, 110),
    description: a.seo_description || a.excerpt,
    image: a.cover_image && !a.cover_image.endsWith(".svg") ? [absoluteUrl(a.cover_image)] : "",
    datePublished: a.published_at ?? "",
    dateModified: a.updated_at,
    mainEntityOfPage: url,
    articleSection: a.category,
    inLanguage: "id-ID",
    author: a.author_name
      ? { "@type": "Person", name: a.author_name }
      : { "@type": "Organization", name: s.brand_name || BRAND, url: absoluteUrl("/") },
    publisher: { "@id": absoluteUrl("/#organization"), "@type": "Organization", name: s.brand_name || BRAND },
  });
}

/** Aman untuk disisipkan di <script type="application/ld+json"> (mencegah penutupan tag lebih awal). */
export function ldJson(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// ---------------- Halaman destinasi ----------------

/** Panjang minimum teks pengantar agar halaman destinasi layak diindeks (menghindari thin content). */
export const DESTINATION_MIN_INTRO = 300;

export interface Destination {
  name: string;
  slug: string;
  packages: TourPackage[];
  page: DestinationPage | null;
  /** true = konten orisinal sudah diisi admin → diindeks & masuk sitemap. */
  indexable: boolean;
}

/**
 * Nama destinasi tanpa keterangan dalam kurung, agar satu negara = satu halaman:
 * "Inggris (United Kingdom)" dan "Inggris" sama-sama menjadi "Inggris".
 */
export function destinationName(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim() || name.trim();
}

/** Slug halaman destinasi untuk nama negara (dipakai juga oleh tautan breadcrumb paket). */
export function destinationSlug(name: string): string {
  return slugify(destinationName(name));
}

/** Negara tujuan dari paket yang diterbitkan, digabung dengan konten halaman destinasi di Pengaturan. */
export function buildDestinations(packages: TourPackage[], settings: SiteSettings): Destination[] {
  const map = new Map<string, Destination>();
  for (const p of packages) {
    for (const raw of p.destinations) {
      const name = destinationName(raw);
      const slug = slugify(name);
      if (!slug) continue;
      const d = map.get(slug) ?? { name, slug, packages: [], page: null, indexable: false };
      if (!d.packages.includes(p)) d.packages.push(p);
      map.set(slug, d);
    }
  }
  for (const d of map.values()) {
    d.page = (settings.destination_pages || []).find((x) => destinationSlug(x.name) === d.slug) ?? null;
    d.indexable = Boolean(d.page && d.page.intro.trim().length >= DESTINATION_MIN_INTRO);
  }
  return [...map.values()].sort((a, b) => b.packages.length - a.packages.length || a.name.localeCompare(b.name));
}

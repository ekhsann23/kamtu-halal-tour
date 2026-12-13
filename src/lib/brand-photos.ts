/**
 * Foto bawaan beranda: foto asli peserta Kamtu di Brunei Darussalam (dipotong dari poster
 * promosi, tanpa teks). Dipakai hanya bila admin belum mengisi foto sendiri:
 * - foto hero → Admin → Pengaturan → Gambar hero (selain ilustrasi bawaan /images/destinasi/hero.svg)
 * - galeri beranda → Admin → Galeri (foto yang ditandai tampil ke publik)
 * Ganti file di public/images/beranda/ dengan versi resolusi penuh bila tersedia.
 */
export type BrandPhoto = { src: string; alt: string };

export const BRAND_PHOTOS = {
  heroArch: { src: "/images/beranda/hero-arch.webp", alt: "Dua peserta Kamtu bergandengan di depan masjid di Brunei Darussalam" },
  groupMural: { src: "/images/beranda/group-mural.webp", alt: "Rombongan peserta Kamtu berfoto di depan mural Brunei Darussalam" },
  muralTall: { src: "/images/beranda/mural-tall.webp", alt: "Peserta Kamtu di depan mural khas Brunei Darussalam" },
  mosqueWide: { src: "/images/beranda/mosque-wide.webp", alt: "Fasad masjid di Bandar Seri Begawan, Brunei Darussalam" },
} satisfies Record<string, BrandPhoto>;

/** Ilustrasi hero lama; bila masih terpasang, beranda memakai foto asli di atas. */
export const DEFAULT_HERO_ILLUSTRATION = "/images/destinasi/hero.svg";

export function heroPhoto(heroImage: string): BrandPhoto {
  if (!heroImage || heroImage === DEFAULT_HERO_ILLUSTRATION || heroImage.endsWith(".svg")) return BRAND_PHOTOS.heroArch;
  return { src: heroImage, alt: "Peserta perjalanan Kamtu Halal Tour" };
}

/**
 * Foto stok (Unsplash License — bebas dipakai komersial, sumber: images.unsplash.com/photo-<id>)
 * pengganti ilustrasi SVG bawaan. Berkas disimpan lokal di public/images/stok/.
 * - united-kingdom: photo-1505761671935-60b3a7427bad
 * - japan:          photo-1526481280693-3bfa7568e0f3
 * - turkey:         photo-1541432901042-2d8bd64b4a9b
 * - korea:          photo-1534274867514-d5b47ef89ed7
 * - travel:         photo-1436491865332-7a61a109cc05
 */
export const STOCK_PHOTOS = {
  unitedKingdom: { src: "/images/stok/united-kingdom.webp", alt: "Big Ben dan Jembatan Westminster di London, Inggris" },
  japan: { src: "/images/stok/japan.webp", alt: "Pagoda Chureito dengan latar Gunung Fuji, Jepang" },
  turkey: { src: "/images/stok/turkey.webp", alt: "Masjid Sultan Ahmed (Masjid Biru) di Istanbul, Turki" },
  korea: { src: "/images/stok/korea.webp", alt: "Cakrawala Seoul dengan Lotte World Tower, Korea Selatan" },
  travel: { src: "/images/stok/travel.webp", alt: "Pemandangan sayap pesawat di atas awan saat matahari terbit" },
} satisfies Record<string, BrandPhoto>;

const ILLUSTRATION_DIR = "/images/destinasi/";
const ILLUSTRATION_PHOTOS: Record<string, BrandPhoto> = {
  [`${ILLUSTRATION_DIR}brunei.svg`]: BRAND_PHOTOS.groupMural,
  [`${ILLUSTRATION_DIR}united-kingdom.svg`]: STOCK_PHOTOS.unitedKingdom,
  [`${ILLUSTRATION_DIR}japan.svg`]: STOCK_PHOTOS.japan,
  [`${ILLUSTRATION_DIR}generic.svg`]: STOCK_PHOTOS.travel,
  [DEFAULT_HERO_ILLUSTRATION]: BRAND_PHOTOS.heroArch,
};

export function isDefaultIllustration(src: string | null | undefined): boolean {
  return !src || src.startsWith(ILLUSTRATION_DIR);
}

/** Teks alt bawaan seed yang mendeskripsikan ilustrasi lama (src/data/seed.ts, poster-drafts.ts). */
const SEED_ILLUSTRATION_ALTS = new Set([
  "Ilustrasi masjid berkubah emas di tepi air, Bandar Seri Begawan",
  "Ilustrasi masjid berkubah emas di tepi air",
  "Ilustrasi menara jam dan jembatan kota London",
  "Ilustrasi gunung bersalju, pagoda merah, dan bunga sakura",
  "Ilustrasi koper dan pesawat",
]);

/** Alt pengganti hanya untuk teks bawaan seed; teks yang ditulis admin selalu dipertahankan. */
function altFor(alt: string, photo: BrandPhoto): string {
  return SEED_ILLUSTRATION_ALTS.has(alt.trim()) ? photo.alt : alt;
}

/** Ilustrasi SVG bawaan → foto. Gambar yang diunggah admin tidak disentuh. */
export function photoFor(src: string, alt: string): BrandPhoto {
  const p = ILLUSTRATION_PHOTOS[src];
  return p ? { src: p.src, alt: altFor(alt, p) } : { src, alt };
}

const DESTINATION_PHOTOS: [RegExp, BrandPhoto][] = [
  [/korea/i, STOCK_PHOTOS.korea],
  [/jepang|japan/i, STOCK_PHOTOS.japan],
  [/inggris|united kingdom|london/i, STOCK_PHOTOS.unitedKingdom],
  [/turki|turkey|t[üu]rkiye|istanbul/i, STOCK_PHOTOS.turkey],
  [/brunei/i, BRAND_PHOTOS.groupMural],
];

/** Sampul paket/destinasi: foto admin bila ada; bila masih ilustrasi bawaan, foto sesuai destinasi pertama yang dikenali. */
export function packageCover(p: { cover_image: string; cover_alt: string; destinations: string[] }): BrandPhoto {
  if (!isDefaultIllustration(p.cover_image)) return { src: p.cover_image, alt: p.cover_alt };
  for (const d of p.destinations) {
    const hit = DESTINATION_PHOTOS.find(([re]) => re.test(d));
    if (hit) return { src: hit[1].src, alt: altFor(p.cover_alt, hit[1]) };
  }
  return photoFor(p.cover_image || `${ILLUSTRATION_DIR}generic.svg`, p.cover_alt);
}

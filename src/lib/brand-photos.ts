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

import { z } from "zod";
import { ARTICLE_CATEGORIES } from "./types";

const text = (max: number) => z.string().trim().max(max, `Maksimal ${max} karakter`).default("");
const reqText = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `${label} wajib diisi (min. ${min} karakter)`).max(max, `${label} maksimal ${max} karakter`);
const slug = z
  .string()
  .trim()
  .min(3, "Slug minimal 3 karakter")
  .max(100)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung");
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "URL gambar harus diawali / atau https://")
  .default("");
/** Canonical khusus: kosong, path situs ini (/...), atau URL https lengkap. */
const canonicalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/.test(v), "Canonical harus diawali / atau https://")
  .default("");
const dateStr = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD")
  .nullable()
  .or(z.literal("").transform(() => null));
const money = z.number().int().min(0, "Harga tidak boleh negatif").max(10_000_000_000).nullable();
const strList = (maxItems: number, maxLen: number) =>
  z.array(z.string().trim().max(maxLen)).max(maxItems).transform((l) => l.filter(Boolean)).default([]);
const status = z.enum(["draft", "published", "archived"]);

const ymd = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi (YYYY-MM-DD)");
export const departureSchema = z
  .object({
    id: z.string().min(1).max(40),
    start_date: ymd,
    end_date: ymd,
    price: money,
    price_original: money,
    status: z.enum(["terkonfirmasi", "menunggu_konfirmasi", "tersedia", "hampir_penuh", "penuh"]).nullable(),
    status_verified: z.boolean(),
    seats_note: text(80),
    note: text(200),
  })
  .refine((d) => d.end_date >= d.start_date, { message: "Tanggal pulang tidak boleh sebelum tanggal berangkat", path: ["end_date"] });

export const packageSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug,
    title: reqText("Nama paket", 3, 160),
    status,
    is_promoted: z.boolean(),
    sort_order: z.number().int().min(0).max(9999),
    trip_type: text(60),
    edition_label: text(100),
    region: text(60),
    destinations: strList(20, 80),
    cities: strList(40, 80),
    summary: text(400),
    description: text(5000),
    cover_image: imageUrl,
    cover_alt: text(200),
    gallery: z
      .array(
        z
          .object({
            url: imageUrl,
            alt: text(200),
            caption: text(300),
            kind: z.enum(["foto", "poster"]).default("foto"),
            is_public: z.boolean().default(true),
          })
          .refine((g) => !g.is_public || !g.url || g.alt.length >= 3, { message: "Teks alternatif wajib diisi untuk gambar yang tampil publik", path: ["alt"] }),
      )
      .max(20)
      .transform((l) => l.filter((g) => g.url))
      .default([]),
    start_date: dateStr,
    end_date: dateStr,
    duration_days: z.number().int().min(1).max(90).nullable(),
    departure_city: text(100),
    price_from: money,
    price_original: money,
    price_note: text(300),
    price_tiers: z
      .array(z.object({ label: reqText("Label tipe kamar", 1, 60), price: money, note: text(150) }))
      .max(10)
      .default([]),
    airline: text(100),
    flight_info: text(1000),
    baggage: text(200),
    hotel_info: text(1000),
    transport_info: text(500),
    tour_leader_info: text(500),
    documents_info: text(1000),
    payment_terms: text(2000),
    includes: strList(40, 200),
    excludes: strList(40, 200),
    facilities_pending: strList(40, 200),
    prayer_info: text(1000),
    halal_food_info: text(1000),
    muslim_friendly_notes: text(1000),
    terms: text(4000),
    itinerary: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          title: reqText("Judul hari", 1, 200),
          date_label: text(60),
          activities: z
            .array(
              z.object({
                id: z.string().min(1).max(40),
                time: text(30),
                text: reqText("Aktivitas", 1, 500),
              }),
            )
            .max(40),
        }),
      )
      .max(45)
      .default([]),
    itinerary_is_sample: z.boolean(),
    departures: z.array(departureSchema).max(50).default([]),
    seo_title: text(70),
    seo_description: text(200),
    seo_image: imageUrl,
    canonical_url: canonicalUrl,
  })
  .refine((p) => !p.start_date || !p.end_date || p.end_date >= p.start_date, {
    message: "Tanggal selesai tidak boleh sebelum tanggal mulai",
    path: ["end_date"],
  })
  .refine((p) => p.status !== "published" || p.cover_alt || !p.cover_image, {
    message: "Isi teks alternatif foto sampul sebelum menerbitkan",
    path: ["cover_alt"],
  });

export const articleSchema = z.object({
  id: z.string().uuid().optional(),
  slug,
  title: reqText("Judul", 3, 160),
  excerpt: text(300),
  content: text(20000),
  cover_image: imageUrl,
  cover_alt: text(200),
  status,
  seo_title: text(70),
  seo_description: text(200),
  category: z.string().trim().max(80).refine((v) => v === "" || (ARTICLE_CATEGORIES as readonly string[]).includes(v), "Pilih kategori dari daftar").default(""),
  author_name: text(120),
});

export const gallerySchema = z.object({
  id: z.string().uuid().optional(),
  url: imageUrl.refine((v) => v !== "", "Pilih atau unggah gambar"),
  alt: reqText("Teks alternatif", 3, 200),
  caption: text(120),
  destination: text(80),
  sort_order: z.coerce.number().int().min(0).max(9999),
  is_published: z.boolean(),
});

export const faqSchema = z.object({
  id: z.string().uuid().optional(),
  question: reqText("Pertanyaan", 3, 300),
  answer: reqText("Jawaban", 3, 3000),
  sort_order: z.coerce.number().int().min(0).max(9999),
  is_published: z.boolean(),
});

export const testimonialSchema = z.object({
  id: z.string().uuid().optional(),
  name: reqText("Nama", 2, 100),
  origin: text(100),
  trip: text(160),
  content: reqText("Isi testimoni", 5, 1500),
  sort_order: z.coerce.number().int().min(0).max(9999),
  is_published: z.boolean(),
});

const waRegex = /^\+?[0-9]{9,15}$/;
export function normalizeWhatsapp(input: string): string {
  let v = input.replace(/[\s\-().]/g, "");
  if (v.startsWith("+")) v = "+" + v.slice(1).replace(/\D/g, "");
  else v = v.replace(/\D/g, "");
  if (v.startsWith("08")) v = "62" + v.slice(1);
  return v;
}

export const leadSchema = z.object({
  kind: z.enum(["minat", "kontak"]),
  name: reqText("Nama", 2, 100),
  whatsapp: z
    .string()
    .trim()
    .transform(normalizeWhatsapp)
    .refine((v) => waRegex.test(v), "Nomor WhatsApp tidak valid (contoh: 0812xxxxxxx)"),
  participants: z
    .union([z.literal("").transform(() => null), z.coerce.number().int("Jumlah peserta harus bilangan bulat").min(1, "Minimal 1 orang").max(100, "Maksimal 100 orang")])
    .nullable(),
  package_id: z.string().uuid().nullable().or(z.literal("").transform(() => null)),
  message: text(2000),
  departure_label: text(120),
  consent: z.literal(true, { message: "Anda perlu menyetujui penggunaan data kontak" }),
  source_url: text(500),
  utm_source: text(100),
  utm_medium: text(100),
  utm_campaign: text(150),
  utm_content: text(150),
  utm_term: text(150),
  gclid: text(200),
  landing_page: text(500),
  referrer: text(300),
});

export const settingsSchema = z.object({
  brand_name: reqText("Nama brand", 2, 80),
  site_title: reqText("Judul situs", 5, 90),
  tagline: text(140),
  logo_url: imageUrl,
  whatsapp_number: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[+0-9\s\-().]+$/.test(v), "Nomor WhatsApp hanya boleh berisi angka")
    .transform((v) => normalizeWhatsapp(v).replace(/^\+/, ""))
    .refine((v) => v === "" || /^[1-9][0-9]{7,14}$/.test(v), "Nomor WhatsApp harus format internasional, mis. 6281234567890"),
  whatsapp_display: text(40),
  phone_number: z
    .string()
    .trim()
    .max(30, "Maksimal 30 karakter")
    .refine((v) => v === "" || (/^[+0-9\s\-().]+$/.test(v) && v.replace(/\D/g, "").length >= 8), "Nomor telepon hanya boleh berisi angka (min. 8 digit)")
    .default(""),
  whatsapp_greeting: text(300),
  instagram_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "URL harus diawali https://"),
  facebook_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "URL harus diawali https://"),
  tiktok_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "URL harus diawali https://"),
  youtube_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "URL harus diawali https://"),
  email: z.string().trim().max(120).refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Email tidak valid"),
  address: text(400),
  maps_url: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\//.test(v), "URL harus diawali https://"),
  operating_hours: text(200),
  hero_title: reqText("Judul hero", 5, 120),
  hero_subtitle: text(300),
  hero_image: imageUrl,
  hero_badges: strList(8, 40),
  highlights: z
    .array(z.object({ title: text(80), description: text(300) }))
    .max(8)
    .transform((l) => l.filter((h) => h.title)),
  price_disclaimer: text(500),
  consent_text: reqText("Teks persetujuan", 10, 500),
  privacy_policy: text(20000),
  promo_enabled: z.boolean(),
  promo_text: text(160),
  promo_link: z.string().trim().max(300).refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Tautan harus diawali / atau https://"),
  cta_title: text(120),
  cta_text: text(400),
  company_profile: text(5000),
  company_legal_name: text(150),
  company_license: text(200),
  booking_steps: z.array(z.object({ title: text(80), description: text(400) })).max(8).transform((l) => l.filter((x) => x.title)),
  travel_process: z.array(z.object({ title: text(80), description: text(600) })).max(8).transform((l) => l.filter((x) => x.title)),
  halal_service_info: text(3000),
  assistance_info: text(3000),
  payment_policy: text(5000),
  cancellation_policy: text(5000),
  seo_home_description: text(170),
  destination_pages: z
    .array(
      z.object({
        name: text(80),
        seo_title: text(70),
        seo_description: text(170),
        intro: text(8000),
      }),
    )
    .max(30)
    .transform((l) => l.filter((d) => d.name))
    .default([]),
});

export type FieldErrors = Record<string, string>;
export function zodErrors(err: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of err.issues) {
    const k = issue.path.join(".") || "_form";
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}

export const reviewItemSchema = z.object({
  id: z.string().uuid().optional(),
  package_id: z.string().uuid(),
  text: reqText("Catatan", 3, 500),
  done: z.boolean().default(false),
  source: text(40),
});

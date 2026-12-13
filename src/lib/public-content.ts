import type { Article, Faq, Highlight, ItineraryDay, SiteSettings, Step, TourPackage } from "./types";
import { CONFIRM } from "./types";

/**
 * ATURAN TAMPILAN PUBLIK
 * Konten yang masih bertanda [PERLU DIKONFIRMASI] atau berawalan [CONTOH] TIDAK ditampilkan
 * ke pengunjung (tidak dikarang, tidak ditampilkan mentah). Bagian itu disembunyikan dan
 * pengunjung diarahkan bertanya ke tim. Admin melihat daftarnya di Admin → Kesiapan konten.
 * Begitu admin mengganti teksnya (menghapus penanda), konten otomatis tampil.
 */
export const SAMPLE = "[CONTOH]";

export function isPlaceholder(text: string | null | undefined): boolean {
  if (!text) return false;
  const t = text.trim();
  return t.includes(CONFIRM) || t.toUpperCase().startsWith(SAMPLE);
}

/** Teks aman untuk publik: kosong bila masih placeholder. */
export function publicText(text: string | null | undefined): string {
  return text && !isPlaceholder(text) ? text : "";
}

const publicList = (xs: string[]) => xs.filter((x) => x.trim() && !isPlaceholder(x));
const publicSteps = <T extends Step | Highlight>(xs: T[]) =>
  xs.filter((x) => !isPlaceholder(x.title)).map((x) => ({ ...x, description: publicText(x.description) }));

/** Itinerary contoh (atau yang masih bertanda) tidak ditampilkan; publik melihat ajakan meminta itinerary. */
export function itineraryIsPublic(pkg: Pick<TourPackage, "itinerary" | "itinerary_is_sample">): boolean {
  if (pkg.itinerary_is_sample || pkg.itinerary.length === 0) return false;
  return !pkg.itinerary.some((d) => isPlaceholder(d.title) || d.activities.some((a) => isPlaceholder(a.text)));
}

export function publicSettings(s: SiteSettings): SiteSettings {
  const keys: (keyof SiteSettings)[] = [
    "tagline", "whatsapp_display", "phone_number", "email", "address", "operating_hours", "hero_subtitle", "price_disclaimer",
    "promo_text", "cta_text", "company_profile", "company_legal_name", "company_license", "halal_service_info",
    "assistance_info", "payment_policy", "cancellation_policy",
  ];
  const out = { ...s } as SiteSettings;
  for (const k of keys) (out as unknown as Record<string, unknown>)[k] = publicText(s[k] as string);
  out.hero_badges = publicList(s.hero_badges);
  out.highlights = publicSteps(s.highlights);
  out.booking_steps = publicSteps(s.booking_steps);
  out.travel_process = publicSteps(s.travel_process);
  if (!out.promo_text) out.promo_enabled = false;
  return out;
}

export function publicPackage(p: TourPackage): TourPackage {
  const showItin = itineraryIsPublic(p);
  return {
    ...p,
    edition_label: publicText(p.edition_label),
    summary: publicText(p.summary),
    description: publicText(p.description),
    departure_city: publicText(p.departure_city),
    price_note: publicText(p.price_note),
    price_tiers: p.price_tiers.filter((t) => !isPlaceholder(t.label)).map((t) => ({ ...t, note: publicText(t.note) })),
    airline: publicText(p.airline),
    flight_info: publicText(p.flight_info),
    baggage: publicText(p.baggage),
    hotel_info: publicText(p.hotel_info),
    transport_info: publicText(p.transport_info),
    tour_leader_info: publicText(p.tour_leader_info),
    documents_info: publicText(p.documents_info),
    payment_terms: publicText(p.payment_terms),
    includes: publicList(p.includes),
    excludes: publicList(p.excludes),
    facilities_pending: publicList(p.facilities_pending ?? []),
    // Hanya gambar yang disetujui tampil publik, ber-URL, dan punya teks alternatif.
    gallery: (p.gallery ?? []).filter((g) => g.is_public !== false && g.url && !isPlaceholder(g.alt) && !isPlaceholder(g.caption)),
    prayer_info: publicText(p.prayer_info),
    halal_food_info: publicText(p.halal_food_info),
    muslim_friendly_notes: publicText(p.muslim_friendly_notes),
    terms: publicText(p.terms),
    itinerary: showItin ? p.itinerary : [],
    // true = ada itinerary tetapi belum final → tampilkan ajakan "minta itinerary".
    itinerary_is_sample: !showItin && p.itinerary.length > 0 ? true : p.itinerary_is_sample && !showItin,
    departures: p.departures.map((d) => ({ ...d, note: publicText(d.note), seats_note: publicText(d.seats_note) })),
    seo_title: publicText(p.seo_title),
    seo_description: publicText(p.seo_description),
  };
}

export const articleIsPublic = (a: Pick<Article, "title" | "excerpt" | "content">) =>
  !isPlaceholder(a.title) && !a.content.includes(CONFIRM) && !a.excerpt.includes(CONFIRM);
export const faqIsPublic = (f: Pick<Faq, "question" | "answer">) => !isPlaceholder(f.question) && !isPlaceholder(f.answer);

/** Label topik informasi paket yang belum dikonfirmasi (untuk "akan diinformasikan tim kami"). */
export function pendingPackageTopics(p: TourPackage): string[] {
  const fields: [string, string][] = [
    ["Kota keberangkatan", p.departure_city], ["Penerbangan", p.flight_info], ["Bagasi", p.baggage], ["Hotel", p.hotel_info],
    ["Transportasi", p.transport_info], ["Tour leader", p.tour_leader_info], ["Dokumen & visa", p.documents_info],
    ["Ketentuan pembayaran", p.payment_terms], ["Tipe kamar & harga", p.price_note],
  ];
  return fields.filter(([, v]) => isPlaceholder(v)).map(([l]) => l);
}

// ---------------------------------------------------------------------------
// Kesiapan konten (khusus admin)
// ---------------------------------------------------------------------------
export interface Gap {
  area: string;
  item: string;
  hint: string;
  href: string;
  /** "kritis" = memengaruhi konversi iklan langsung (WA, harga, jadwal). */
  level: "kritis" | "penting" | "opsional";
}

function itinGaps(days: ItineraryDay[]): number {
  return days.reduce((n, d) => n + (isPlaceholder(d.title) ? 1 : 0) + d.activities.filter((a) => isPlaceholder(a.text)).length, 0);
}

export function packageGaps(p: TourPackage): Gap[] {
  const href = `/admin/paket/${p.id}`;
  const g: Gap[] = [];
  const add = (item: string, hint: string, level: Gap["level"] = "penting") => g.push({ area: p.title, item, hint, href, level });
  if (p.price_from == null && !p.departures.some((d) => d.price != null)) add("Harga", "Isi harga mulai dari (atau harga per jadwal).", "kritis");
  if (!p.departures.length && !p.start_date) add("Jadwal keberangkatan", "Tambahkan minimal satu jadwal.", "kritis");
  if (p.itinerary_is_sample || p.itinerary.length === 0) add("Itinerary final", "Itinerary contoh tidak ditampilkan ke publik. Isi itinerary final lalu hapus centang \"itinerary contoh\".");
  else if (itinGaps(p.itinerary)) add("Itinerary", `${itinGaps(p.itinerary)} baris itinerary masih bertanda ${CONFIRM}.`);
  for (const t of pendingPackageTopics(p)) add(t, `Masih bertanda ${CONFIRM} sehingga disembunyikan dari publik.`);
  if (!p.prayer_info && !p.halal_food_info) add("Info salat & makanan halal", "Kosong — bagian ibadah & makanan halal tidak tampil.", "opsional");
  if (!p.includes.length || p.includes.some(isPlaceholder)) add("Fasilitas termasuk", "Lengkapi daftar fasilitas termasuk.");
  if (!p.excludes.length || p.excludes.some(isPlaceholder)) add("Biaya tidak termasuk", "Lengkapi daftar biaya di luar paket (transparansi harga).");
  if (!p.cover_image || p.cover_image.startsWith("/images/")) add("Foto paket", "Masih memakai ilustrasi bawaan. Unggah foto milik Kamtu / berlisensi.", "opsional");
  const hidden = (p.gallery ?? []).filter((g) => g.is_public === false).length;
  if (hidden) add("Poster/foto disembunyikan", `${hidden} gambar belum disetujui tampil publik (centang "Tampil ke publik" setelah klaim di poster diverifikasi).`, "opsional");
  if (isPlaceholder(p.summary) || isPlaceholder(p.description)) add("Ringkasan/deskripsi", `Masih bertanda ${CONFIRM}.`);
  return g;
}

export function settingsGaps(s: SiteSettings, hasValidWa: boolean): Gap[] {
  const href = "/admin/pengaturan";
  const g: Gap[] = [];
  const add = (item: string, hint: string, level: Gap["level"] = "penting") => g.push({ area: "Pengaturan & kontak", item, hint, href, level });
  if (!hasValidWa) add("Nomor WhatsApp", "Tanpa nomor, semua tombol WhatsApp diarahkan ke formulir.", "kritis");
  const check = (v: string, item: string, level: Gap["level"] = "penting") => {
    if (!v) add(item, "Belum diisi (bagian ini tidak tampil).", level);
    else if (isPlaceholder(v)) add(item, `Masih bertanda ${CONFIRM} sehingga disembunyikan.`, level);
  };
  check(s.address, "Alamat kantor");
  check(s.operating_hours, "Jam operasional", "opsional");
  check(s.email, "Email resmi", "opsional");
  if (!s.instagram_url && !s.facebook_url && !s.tiktok_url && !s.youtube_url) add("Media sosial", "Belum ada tautan media sosial resmi.", "opsional");
  check(s.company_profile, "Profil perusahaan");
  check(s.company_legal_name, "Nama badan usaha", "opsional");
  check(s.company_license, "Nomor izin usaha (bila ada)", "opsional");
  check(s.payment_policy, "Kebijakan pembayaran");
  check(s.cancellation_policy, "Kebijakan pembatalan");
  check(s.halal_service_info, "Info layanan halal");
  check(s.assistance_info, "Info pendampingan / tour leader", "opsional");
  const stepGaps = [...s.booking_steps, ...s.travel_process, ...s.highlights].filter((x) => isPlaceholder(x.description) || isPlaceholder(x.title)).length;
  if (stepGaps) add("Tahapan & keunggulan", `${stepGaps} deskripsi masih bertanda ${CONFIRM} (judulnya tetap tampil, deskripsinya disembunyikan).`, "opsional");
  return g;
}

export function articleGaps(articles: Article[]): Gap[] {
  return articles
    .filter((a) => a.status === "published" && !articleIsPublic(a))
    .map((a) => ({ area: "Artikel", item: a.title, hint: "Berlabel contoh / bertanda konfirmasi — tidak ditampilkan ke publik. Tulis ulang atau arsipkan.", href: `/admin/artikel/${a.id}`, level: "opsional" as const }));
}

export function faqGaps(faqs: Faq[]): Gap[] {
  return faqs
    .filter((f) => f.is_published && !faqIsPublic(f))
    .map((f) => ({ area: "FAQ", item: f.question, hint: "Jawaban masih bertanda konfirmasi — disembunyikan dari publik.", href: "/admin/faq", level: "penting" as const }));
}

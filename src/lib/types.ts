export type PublishStatus = "draft" | "published" | "archived";

export const CONFIRM = "[PERLU DIKONFIRMASI]";

export type ImageKind = "foto" | "poster";

/** Gambar paket (foto atau poster promosi). Urutan = urutan di array. */
export interface ImageRef {
  url: string;
  alt: string;
  caption: string;
  kind: ImageKind;
  /** false = hanya terlihat admin (mis. poster yang memuat klaim yang belum diverifikasi). */
  is_public: boolean;
}

/** Catatan tinjauan admin per paket — TIDAK pernah ditampilkan ke publik (tabel khusus admin). */
export interface ReviewItem {
  id: string;
  package_id: string;
  text: string;
  done: boolean;
  source: string; // mis. "poster" atau "admin"
  created_at: string;
}

export interface ItineraryActivity {
  id: string;
  time: string; // opsional, mis. "08.00" atau kosong
  text: string;
}

export interface ItineraryDay {
  id: string;
  title: string; // mis. "Tiba di Bandar Seri Begawan"
  date_label: string; // opsional, mis. "Jumat, 19 Mar"
  activities: ItineraryActivity[];
}

export interface PriceTier {
  label: string; // mis. "Quad", "Triple", "Double", "Anak"
  price: number | null;
  note: string;
}

export type DepartureStatus = "terkonfirmasi" | "menunggu_konfirmasi" | "tersedia" | "hampir_penuh" | "penuh";
export const DEPARTURE_STATUSES: { value: DepartureStatus; label: string; tone: string }[] = [
  { value: "terkonfirmasi", label: "Terkonfirmasi berangkat", tone: "bg-green-100 text-green-900 border-green-300" },
  { value: "menunggu_konfirmasi", label: "Menunggu konfirmasi", tone: "bg-slate-100 text-slate-800 border-slate-300" },
  { value: "tersedia", label: "Tersedia", tone: "bg-sky-100 text-sky-900 border-sky-300" },
  { value: "hampir_penuh", label: "Hampir penuh", tone: "bg-amber-100 text-amber-900 border-amber-300" },
  { value: "penuh", label: "Penuh", tone: "bg-red-100 text-red-900 border-red-300" },
];

/** Satu jadwal keberangkatan. Status hanya ditampilkan bila diisi DAN diverifikasi admin. */
export interface Departure {
  id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;
  price: number | null; // kosong = pakai harga "mulai dari" paket
  price_original: number | null;
  status: DepartureStatus | null;
  status_verified: boolean;
  seats_note: string; // mis. "Sisa 8 kursi" — hanya bila datanya pasti
  note: string;
}

export interface TourPackage {
  id: string;
  slug: string;
  title: string;
  status: PublishStatus;
  is_promoted: boolean;
  sort_order: number;
  trip_type: string; // mis. "Open Trip"
  edition_label: string; // mis. "Edisi Lebaran + Open House"
  region: string; // mis. "Asia", "Eropa", "Turki"
  destinations: string[]; // negara
  cities: string[];
  summary: string;
  description: string;
  cover_image: string;
  cover_alt: string;
  gallery: ImageRef[];
  start_date: string | null; // YYYY-MM-DD
  end_date: string | null;
  duration_days: number | null;
  departure_city: string;
  price_from: number | null;
  price_original: number | null;
  price_note: string;
  price_tiers: PriceTier[];
  airline: string;
  flight_info: string;
  baggage: string;
  hotel_info: string;
  transport_info: string;
  tour_leader_info: string;
  documents_info: string;
  payment_terms: string;
  includes: string[];
  excludes: string[];
  /** Fasilitas yang belum pasti termasuk/tidak — ditampilkan sebagai "tanyakan ke tim kami". */
  facilities_pending: string[];
  prayer_info: string;
  halal_food_info: string;
  muslim_friendly_notes: string;
  terms: string;
  itinerary: ItineraryDay[];
  itinerary_is_sample: boolean;
  departures: Departure[];
  seo_title: string;
  seo_description: string;
  /** Gambar untuk Google/berbagi tautan (og:image). Kosong = foto sampul / gambar otomatis. */
  seo_image: string;
  /** Canonical khusus (jarang diperlukan). Kosong = URL halaman paket ini sendiri. */
  canonical_url: string;
  created_at: string;
  updated_at: string;
}

/** Kategori artikel/panduan perjalanan. */
export const ARTICLE_CATEGORIES = [
  "Tips wisata halal",
  "Panduan perjalanan internasional",
  "Persiapan traveling",
  "Destinasi Muslim-friendly",
  "Informasi open trip",
  "Tips perjalanan keluarga",
] as const;

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string; // teks sederhana: "## " = subjudul, "- " = poin
  cover_image: string;
  cover_alt: string;
  status: PublishStatus;
  published_at: string | null;
  seo_title: string;
  seo_description: string;
  category: string;
  /** Penanggung jawab konten (opsional, tampil bila diisi). */
  author_name: string;
  created_at: string;
  updated_at: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_published: boolean;
}

export interface GalleryItem {
  id: string;
  url: string;
  alt: string;
  caption: string;
  destination: string;
  sort_order: number;
  is_published: boolean;
}

export interface Testimonial {
  id: string;
  name: string;
  origin: string;
  trip: string;
  content: string;
  sort_order: number;
  is_published: boolean;
}

export type LeadStatus = "baru" | "dihubungi" | "follow_up" | "deal" | "batal";
export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: "baru", label: "Baru" },
  { value: "dihubungi", label: "Sudah dihubungi" },
  { value: "follow_up", label: "Perlu follow-up" },
  { value: "deal", label: "Deal / daftar" },
  { value: "batal", label: "Tidak lanjut" },
];

export interface Lead {
  id: string;
  created_at: string;
  kind: "minat" | "kontak";
  name: string;
  whatsapp: string;
  participants: number | null;
  package_id: string | null;
  package_title: string;
  message: string;
  departure_label: string;
  consent: boolean;
  source_url: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  /** ID klik Google Ads (dari URL iklan) — untuk mencocokkan konversi offline bila diperlukan. */
  gclid: string;
  /** Halaman pertama yang dibuka pengunjung pada sesi itu. */
  landing_page: string;
  /** Domain asal kunjungan (mis. www.google.com), tanpa path. */
  referrer: string;
  status: LeadStatus;
  admin_note: string;
}

export type NewLead = Omit<Lead, "id" | "created_at" | "status" | "admin_note">;

export interface Highlight {
  title: string;
  description: string;
}

export interface Step {
  title: string;
  description: string;
}

export interface SiteSettings {
  brand_name: string;
  site_title: string;
  tagline: string;
  logo_url: string;
  whatsapp_number: string; // format internasional tanpa "+", mis. 62812xxxx
  whatsapp_display: string;
  /** Telepon kantor untuk panggilan biasa (opsional). Kosong = tidak ada tombol telepon. */
  phone_number: string;
  whatsapp_greeting: string;
  instagram_url: string;
  facebook_url: string;
  tiktok_url: string;
  youtube_url: string;
  email: string;
  address: string;
  maps_url: string;
  operating_hours: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image: string;
  hero_badges: string[];
  highlights: Highlight[];
  price_disclaimer: string;
  consent_text: string;
  privacy_policy: string;
  // --- Konten promosi ---
  promo_enabled: boolean;
  promo_text: string;
  promo_link: string;
  cta_title: string;
  cta_text: string;
  // --- Kepercayaan & informasi perusahaan ---
  company_profile: string;
  company_legal_name: string; // tampil hanya bila diisi
  company_license: string; // nomor izin usaha — tampil hanya bila diisi
  booking_steps: Step[];
  travel_process: Step[];
  halal_service_info: string;
  assistance_info: string;
  payment_policy: string;
  cancellation_policy: string;
  // --- SEO ---
  /** Meta description beranda. Kosong = memakai subjudul hero. */
  seo_home_description: string;
  /** Teks pengantar halaman destinasi (/destinasi/...). Halaman hanya diindeks bila teksnya diisi. */
  destination_pages: DestinationPage[];
}

export interface DestinationPage {
  /** Nama destinasi persis seperti di kolom "Destinasi" paket, mis. "Brunei Darussalam". */
  name: string;
  seo_title: string;
  seo_description: string;
  /** Konten orisinal tentang destinasi (format: ## subjudul, - poin). */
  intro: string;
}

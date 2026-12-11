export type PublishStatus = "draft" | "published" | "archived";

export const CONFIRM = "[PERLU DIKONFIRMASI]";

export interface ImageRef {
  url: string;
  alt: string;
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
  prayer_info: string;
  halal_food_info: string;
  muslim_friendly_notes: string;
  terms: string;
  itinerary: ItineraryDay[];
  itinerary_is_sample: boolean;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
}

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
  consent: boolean;
  source_url: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  status: LeadStatus;
  admin_note: string;
}

export type NewLead = Omit<Lead, "id" | "created_at" | "status" | "admin_note">;

export interface Highlight {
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
}

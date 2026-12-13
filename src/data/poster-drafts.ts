import type { Departure, TourPackage } from "../lib/types";

/**
 * DRAF PAKET DARI 5 POSTER KAMTU (diberikan klien, Desember 2026).
 *
 * Aturan pengisian:
 * - Hanya data yang TERTULIS di poster. Yang tidak tertulis dibiarkan kosong (tidak tampil)
 *   atau dimasukkan ke "belum dikonfirmasi" / catatan tinjauan admin.
 * - Durasi tidak diisi: dihitung otomatis dari tanggal di poster.
 * - Itinerary kosong (poster tidak memuat jadwal kegiatan) → publik melihat "sedang difinalkan".
 * - Semua draf (tidak terbit otomatis). Poster disembunyikan dari publik sampai admin menyetujui,
 *   karena poster memuat nomor WA, nomor PPIU, dan/atau klaim ulasan yang belum diverifikasi.
 * - Nomor PPIU dan klaim "350+ Google Reviews" HANYA dicatat di catatan tinjauan (khusus admin).
 */

export interface PosterDraft {
  key: string;
  /** Nama file di src/data/poster-import/ */
  file: string;
  posterAlt: string;
  pkg: Omit<TourPackage, "id" | "created_at" | "updated_at" | "gallery">;
  /** Catatan tinjauan untuk draf ini (khusus admin). */
  reviews: string[];
  /** Catatan untuk paket LAMA yang terkait (dicari berdasarkan slug; data paket lama tidak diubah). */
  relatedReviews: { slug: string; text: string }[];
}

const dep = (id: string, start: string, end: string, price: number, original: number | null): Departure => ({
  id, start_date: start, end_date: end, price, price_original: original, status: null, status_verified: false, seats_note: "", note: "",
});

const base = {
  status: "draft" as const,
  is_promoted: false,
  sort_order: 0,
  description: "",
  cover_image: "/images/destinasi/generic.svg",
  cover_alt: "Ilustrasi koper dan pesawat",
  start_date: null,
  end_date: null,
  duration_days: null,
  departure_city: "",
  price_tiers: [],
  flight_info: "",
  documents_info: "",
  payment_terms: "",
  excludes: [],
  prayer_info: "",
  halal_food_info: "",
  muslim_friendly_notes: "",
  terms: "",
  itinerary: [],
  itinerary_is_sample: true, // belum ada itinerary resmi → publik melihat "sedang difinalkan"
  seo_title: "",
  seo_description: "",
  seo_image: "",
  canonical_url: "",
};

const WA_POSTER = "Poster mencantumkan WhatsApp 0857-8888-2728, Instagram kamtu.halaltour, dan Facebook \"Kamtu Tour & Travel\". Pastikan nomor & akun resmi di Pengaturan — tidak diubah otomatis.";
const PUBLISH_POSTER = "Setujui poster untuk publik: centang \"Tampil ke publik\" pada poster di bagian Foto & poster (saat ini disembunyikan).";
const COMMON = [
  "Isi itinerary resmi per hari — poster tidak memuat jadwal kegiatan.",
  "Isi kota keberangkatan dan rincian penerbangan (rute, jam, transit).",
  "Isi ketentuan DP, pelunasan, pembatalan, serta dokumen/visa yang diperlukan.",
  "Lengkapi daftar biaya TIDAK termasuk.",
  "Ganti foto sampul (saat ini ilustrasi umum) dengan foto destinasi milik Kamtu/berlisensi, lalu isi teks alternatifnya.",
];
const PPIU = "Poster mencantumkan nomor PPIU 03062200430040002. Verifikasi ke sistem resmi Kemenag sebelum mengisi Pengaturan → Nomor izin usaha. Nomor ini TIDAK ditampilkan di situs sampai dikonfirmasi.";
const GOOGLE = "Poster memuat klaim \"350+ Google Reviews\". Klaim TIDAK ditampilkan di situs. Verifikasi bukti & angkanya; bila belum terverifikasi, jangan tampilkan poster ini ke publik (atau unggah versi poster tanpa klaim).";

const umrahCommon = {
  ...base,
  trip_type: "Umrah",
  edition_label: "",
  region: "Timur Tengah",
  destinations: ["Arab Saudi"],
  cities: ["Madinah", "Makkah"],
  price_note: "Harga poster untuk kamar quad.",
  hotel_info: "Madinah: Dar Al Naeem (bintang 4)\nMakkah: Pullman Zamzam Tower (bintang 5)",
  transport_info: "Private bus",
  tour_leader_info: "Tour leader / muthawif",
};
const umrahIncludes = (bagasi: string) => [
  "Hotel Madinah bintang 4 — Dar Al Naeem",
  "Hotel Makkah bintang 5 — Pullman Zamzam Tower",
  "Makan 3x fullboard di Madinah",
  "Sarapan di Makkah",
  "Air zamzam",
  bagasi,
  "Visa",
  "Private bus",
  "Tour leader / muthawif",
];
const umrahPending = (airline: string) => [
  `Tiket pesawat pulang-pergi (poster mencantumkan maskapai ${airline}; rincian penerbangan belum ada)`,
  "Makan siang & makan malam di Makkah (poster hanya mencantumkan sarapan)",
];

export const posterDrafts: PosterDraft[] = [
  {
    key: "umrah-garuda",
    file: "umrah-premium-comfort-garuda-2027.webp",
    posterAlt: "Poster promosi Umrah Premium Comfort Pelataran bersama Garuda Indonesia: Rp35,95 juta kamar quad, jadwal 15–22 Juni, 22–29 Juni, dan 24–31 Juli 2027",
    pkg: {
      ...umrahCommon,
      slug: "umrah-premium-comfort-pelataran-garuda-indonesia-2027",
      title: "Umrah Premium Comfort Pelataran — Garuda Indonesia",
      summary: "Umrah Madinah & Makkah bersama Garuda Indonesia. Hotel Madinah bintang 4 Dar Al Naeem dan hotel Makkah bintang 5 Pullman Zamzam Tower.",
      price_from: 35_950_000,
      price_original: 52_000_000,
      price_tiers: [{ label: "Quad", price: 35_950_000, note: "Sesuai poster" }],
      airline: "Garuda Indonesia",
      baggage: "Bagasi 23 kg",
      includes: umrahIncludes("Bagasi 23 kg"),
      facilities_pending: umrahPending("Garuda Indonesia"),
      departures: [
        dep("p1", "2027-06-15", "2027-06-22", 35_950_000, 52_000_000),
        dep("p2", "2027-06-22", "2027-06-29", 35_950_000, 52_000_000),
        dep("p3", "2027-07-24", "2027-07-31", 35_950_000, 52_000_000),
      ],
    },
    reviews: [
      "Konfirmasi paket & ketiga jadwal (15–22 Jun, 22–29 Jun, 24–31 Jul 2027) masih dibuka.",
      "Konfirmasi harga Rp35,95 jt (quad), harga coret Rp52,0 jt, dan masa berlaku promo.",
      "Lengkapi harga tipe kamar lain (triple/double) dan apakah harga berlaku per orang.",
      "Durasi saat ini dihitung otomatis dari tanggal poster (8 hari) — konfirmasi.",
      PPIU,
      ...COMMON,
      WA_POSTER,
      PUBLISH_POSTER,
    ],
    relatedReviews: [],
  },
  {
    key: "umrah-oman",
    file: "umrah-premium-comfort-oman-air-2027.webp",
    posterAlt: "Poster promosi Umrah Premium Comfort Pelataran bersama Oman Air: Rp32,95 juta kamar quad, jadwal 7–15 Juni dan 8–16 Juni 2027",
    pkg: {
      ...umrahCommon,
      slug: "umrah-premium-comfort-pelataran-oman-air-2027",
      title: "Umrah Premium Comfort Pelataran — Oman Air",
      summary: "Umrah Madinah & Makkah bersama Oman Air. Hotel Madinah bintang 4 Dar Al Naeem dan hotel Makkah bintang 5 Pullman Zamzam Tower.",
      price_from: 32_950_000,
      price_original: 49_000_000,
      price_tiers: [{ label: "Quad", price: 32_950_000, note: "Sesuai poster" }],
      airline: "Oman Air",
      baggage: "Bagasi 30 kg",
      includes: umrahIncludes("Bagasi 30 kg"),
      facilities_pending: umrahPending("Oman Air"),
      departures: [
        dep("p1", "2027-06-07", "2027-06-15", 32_950_000, 49_000_000),
        dep("p2", "2027-06-08", "2027-06-16", 32_950_000, 49_000_000),
      ],
    },
    reviews: [
      "Konfirmasi paket & kedua jadwal (7–15 Jun dan 8–16 Jun 2027 — hanya berselisih 1 hari) masih dibuka.",
      "Konfirmasi harga Rp32,95 jt (quad), harga coret Rp49,0 jt, dan masa berlaku promo.",
      "Lengkapi harga tipe kamar lain (triple/double) dan apakah harga berlaku per orang.",
      "Durasi saat ini dihitung otomatis dari tanggal poster (9 hari) — konfirmasi.",
      PPIU,
      ...COMMON,
      WA_POSTER,
      PUBLISH_POSTER,
    ],
    relatedReviews: [],
  },
  {
    key: "korea-brunei",
    file: "south-korea-brunei-batch-2-jan-2027.webp",
    posterAlt: "Poster promosi South Korea + Brunei Darussalam Batch 2: Bandar Seri Begawan, Seoul, Nami Island, 19–24 Januari 2027, Rp10,9 juta, Royal Brunei Airlines",
    pkg: {
      ...base,
      slug: "south-korea-brunei-darussalam-batch-2-januari-2027",
      title: "South Korea + Brunei Darussalam — Batch 2",
      trip_type: "",
      edition_label: "Batch 2",
      region: "Asia",
      destinations: ["Korea Selatan", "Brunei Darussalam"],
      cities: ["Bandar Seri Begawan", "Seoul", "Nami Island"],
      summary: "Perjalanan ke Bandar Seri Begawan, Seoul, dan Nami Island bersama Royal Brunei Airlines.",
      price_from: 10_900_000,
      price_original: 18_500_000,
      price_note: "",
      airline: "Royal Brunei Airlines",
      baggage: "Bagasi 20 kg",
      hotel_info: "",
      transport_info: "Private bus",
      tour_leader_info: "Tour leader",
      includes: ["Hotel", "Tiket pesawat", "Makan (sesuai poster: \"Meals\")", "Private bus", "Tour leader", "Bagasi 20 kg", "Air mineral"],
      facilities_pending: ["Rincian makan (jumlah per hari) — poster hanya menulis \"Meals\"", "Visa / izin masuk Korea Selatan (tidak tercantum di poster)"],
      departures: [dep("p1", "2027-01-19", "2027-01-24", 10_900_000, 18_500_000)],
    },
    reviews: [
      "Konfirmasi paket & jadwal 19–24 Januari 2027 masih dibuka (poster: Batch 2).",
      "Konfirmasi harga Rp10,9 jt, harga coret Rp18,5 jt, masa berlaku promo, dan tipe kamar.",
      "Durasi saat ini dihitung otomatis dari tanggal poster (6 hari) — konfirmasi.",
      "Isi jenis perjalanan (mis. Open Trip) bila sesuai, nama hotel, dan rincian makan.",
      GOOGLE,
      ...COMMON,
      WA_POSTER,
      PUBLISH_POSTER,
    ],
    relatedReviews: [],
  },
  {
    key: "brunei-jan-feb",
    file: "brunei-darussalam-jan-feb-2027.webp",
    posterAlt: "Poster promosi Brunei Darussalam, Bandar Seri Begawan: jadwal 8–10, 15–17, 29–31 Januari dan 5–7 Februari 2027, Rp5,9 juta, Royal Brunei Airlines",
    pkg: {
      ...base,
      slug: "brunei-darussalam-bandar-seri-begawan-januari-februari-2027",
      title: "Brunei Darussalam — Bandar Seri Begawan (Januari–Februari 2027)",
      trip_type: "",
      edition_label: "",
      region: "Asia",
      destinations: ["Brunei Darussalam"],
      cities: ["Bandar Seri Begawan"],
      summary: "Perjalanan singkat ke Bandar Seri Begawan bersama Royal Brunei Airlines, empat pilihan jadwal Januari–Februari 2027.",
      price_from: 5_900_000,
      price_original: 6_900_000,
      price_note: "",
      airline: "Royal Brunei Airlines",
      baggage: "Bagasi 20 kg",
      hotel_info: "",
      transport_info: "Private bus",
      tour_leader_info: "Tour leader",
      includes: ["Hotel", "Tiket pesawat", "Tiket museum", "Private bus", "Tour leader", "Bagasi 20 kg"],
      facilities_pending: ["Makan (tidak tercantum di poster)"],
      departures: [
        dep("p1", "2027-01-08", "2027-01-10", 5_900_000, 6_900_000),
        dep("p2", "2027-01-15", "2027-01-17", 5_900_000, 6_900_000),
        dep("p3", "2027-01-29", "2027-01-31", 5_900_000, 6_900_000),
        dep("p4", "2027-02-05", "2027-02-07", 5_900_000, 6_900_000),
      ],
    },
    reviews: [
      "Konfirmasi paket & keempat jadwal (8–10, 15–17, 29–31 Jan; 5–7 Feb 2027) masih dibuka.",
      "Konfirmasi harga Rp5,9 jt, harga coret Rp6,9 jt, masa berlaku promo, dan tipe kamar.",
      "Durasi saat ini dihitung otomatis dari tanggal poster (3 hari) — konfirmasi.",
      "Konflik: website sudah punya paket \"Brunei Darussalam — Edisi Lebaran + Open House\" (19–21 Mar 2027, Rp6,15 jt). Draf ini dibuat terpisah — putuskan apakah keduanya ditampilkan.",
      "Isi jenis perjalanan (mis. Open Trip) bila sesuai, nama hotel, dan info makan.",
      GOOGLE,
      ...COMMON,
      WA_POSTER,
      PUBLISH_POSTER,
    ],
    relatedReviews: [
      {
        slug: "brunei-darussalam-edisi-lebaran-open-house-maret-2027",
        text: "Ada poster baru Brunei Jan–Feb 2027 (Rp5,9 jt) — dibuat sebagai draf terpisah. Pastikan paket Maret 2027 ini (harga & jadwal) masih berlaku.",
      },
    ],
  },
  {
    key: "uk-brunei-maret",
    file: "united-kingdom-brunei-maret-2027.webp",
    posterAlt: "Poster promosi United Kingdom + Brunei Darussalam: 13–23 Maret 2027, Rp37,9 juta, DP Rp8,5 juta, Royal Brunei Airlines",
    pkg: {
      ...base,
      slug: "united-kingdom-brunei-darussalam-13-23-maret-2027",
      title: "United Kingdom + Brunei Darussalam — 13–23 Maret 2027",
      trip_type: "",
      edition_label: "",
      region: "Eropa",
      destinations: ["Inggris", "Brunei Darussalam"],
      cities: ["Bandar Seri Begawan", "London", "Bourton-on-the-Water", "Liverpool", "Manchester", "York", "Edinburgh", "Glasgow", "Bicester", "Cambridge", "Windermere"],
      summary: "Perjalanan Inggris dan Skotlandia via Bandar Seri Begawan bersama Royal Brunei Airlines.",
      price_from: 37_900_000,
      price_original: null, // poster terbaca 46,9 jt, brief 45,9 jt → dikosongkan sampai dikonfirmasi
      price_note: "",
      airline: "Royal Brunei Airlines",
      baggage: "Bagasi 20 kg",
      hotel_info: "",
      transport_info: "Private bus",
      tour_leader_info: "Tour leader",
      payment_terms: "DP Rp8,5 juta; pelunasan setelah visa disetujui (sesuai poster).",
      includes: ["Hotel", "Tiket pesawat", "Sarapan", "Private bus", "Tour leader", "Bagasi 20 kg", "Dokumentasi", "Brunei city tour", "Tipping"],
      facilities_pending: ["Makan siang & makan malam (poster hanya mencantumkan sarapan)", "Biaya & pengurusan visa Inggris (tidak tercantum sebagai termasuk)"],
      departures: [dep("p1", "2027-03-13", "2027-03-23", 37_900_000, null)],
    },
    reviews: [
      "Konfirmasi paket & jadwal 13–23 Maret 2027 masih dibuka.",
      "Konfirmasi harga Rp37,9 jt, masa berlaku promo, dan tipe kamar.",
      "Harga coret belum diisi: poster terbaca Rp46,9 jt, sedangkan brief tertulis Rp45,9 jt. Isi setelah dikonfirmasi.",
      "Durasi saat ini dihitung otomatis dari tanggal poster (11 hari) — konfirmasi.",
      "Konflik: website sudah punya paket \"United Kingdom + Brunei Darussalam\" 20–30 Mar 2027 (Rp28,9 jt). Data lama tidak diubah — tentukan mana yang berlaku lalu arsipkan yang tidak berlaku.",
      "Konfirmasi ketentuan DP Rp8,5 jt & pelunasan setelah visa disetujui, termasuk bila visa ditolak.",
      "Poster ini mencantumkan WhatsApp 0813-1729-5505 — BERBEDA dari poster lain (0857-8888-2728). Pastikan nomor resmi di Pengaturan.",
      "Isi jenis perjalanan (mis. Open Trip) bila sesuai dan nama hotel.",
      ...COMMON,
      PUBLISH_POSTER,
    ],
    relatedReviews: [
      {
        slug: "united-kingdom-brunei-edisi-lebaran-maret-2027",
        text: "Ada poster baru UK + Brunei 13–23 Mar 2027 (Rp37,9 jt) — dibuat sebagai draf terpisah. Bandingkan dengan jadwal 20–30 Mar 2027 (Rp28,9 jt) di paket ini.",
      },
    ],
  },
];

/** Catatan untuk paket lama yang tidak muncul di poster terbaru (ditambahkan sekali, saat impor apa pun). */
export const globalRelatedReviews: { slug: string; text: string }[] = [
  {
    slug: "japan-brunei-tokyo-april-2027",
    text: "Paket Japan + Brunei tidak ada di poster terbaru (Des 2026). Konfirmasi apakah masih dibuka; bila tidak, arsipkan.",
  },
];

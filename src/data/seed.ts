import type { Article, Departure, Faq, GalleryItem, SiteSettings, Testimonial, TourPackage, ItineraryDay } from "../lib/types";
import { CONFIRM } from "../lib/types";

/**
 * DATA AWAL. Sumber: poster promosi yang dilampirkan klien.
 * - Yang terbaca jelas di poster ditulis apa adanya (nama paket, kota, tanggal, harga, maskapai, fasilitas).
 * - Yang tidak ada di poster ditandai [PERLU DIKONFIRMASI] atau dibiarkan kosong (bagian kosong tidak ditampilkan).
 * - Itinerary di bawah adalah CONTOH kerangka (itinerary_is_sample = true) sampai diganti admin.
 */

const now = "2026-12-11T00:00:00.000Z";

function sampleItinerary(days: { title: string; acts: string[] }[]): ItineraryDay[] {
  return days.map((d, i) => ({
    id: `d${i + 1}`,
    title: d.title,
    date_label: "",
    activities: d.acts.map((t, j) => ({ id: `d${i + 1}a${j + 1}`, time: "", text: t })),
  }));
}

/** Jadwal dari poster. Status sengaja kosong: poster tidak menyebut ketersediaan kursi. */
function dep(id: string, start: string, end: string): Departure {
  return { id, start_date: start, end_date: end, price: null, price_original: null, status: null, status_verified: false, seats_note: "", note: "" };
}

const basePkg = {
  status: "published" as const,
  seo_image: "",
  canonical_url: "",
  trip_type: "Open Trip",
  gallery: [],
  price_tiers: [],
  departure_city: CONFIRM,
  price_note: `Harga promo dari poster. Tipe kamar dan ketentuan harga ${CONFIRM}`,
  airline: "Royal Brunei Airlines",
  flight_info: `Rute dan jadwal penerbangan ${CONFIRM}`,
  baggage: "Bagasi 20 kg",
  documents_info: `Paspor dan dokumen perjalanan yang diperlukan ${CONFIRM}`,
  payment_terms: `${CONFIRM} — uang muka, pelunasan, dan kebijakan pembatalan.`,
  excludes: [],
  prayer_info: "",
  halal_food_info: "",
  muslim_friendly_notes: "",
  terms: "",
  itinerary_is_sample: true,
  facilities_pending: [] as string[],
  description: "",
  created_at: now,
  updated_at: now,
};

export const seedPackages: TourPackage[] = [
  {
    ...basePkg,
    id: "6a1f3e1e-0b5d-4d0c-9a01-000000000001",
    slug: "brunei-darussalam-edisi-lebaran-open-house-maret-2027",
    title: "Brunei Darussalam — Edisi Lebaran + Open House",
    is_promoted: true,
    sort_order: 1,
    edition_label: "Edisi Lebaran + Open House",
    region: "Asia Tenggara",
    destinations: ["Brunei Darussalam"],
    cities: ["Bandar Seri Begawan"],
    summary:
      "Liburan singkat 3 hari di Bandar Seri Begawan pada momen Lebaran, termasuk tiket museum, private bus, dan tour leader.",
    cover_image: "/images/destinasi/brunei.svg",
    cover_alt: "Ilustrasi masjid berkubah emas di tepi air, Bandar Seri Begawan",
    start_date: "2027-03-19",
    end_date: "2027-03-21",
    duration_days: 3,
    departures: [dep("j1", "2027-03-19", "2027-03-21")],
    price_from: 6150000,
    price_original: 7200000,
    hotel_info: `Hotel termasuk dalam paket. Nama dan kelas hotel ${CONFIRM}`,
    transport_info: "Private bus selama program",
    tour_leader_info: "Didampingi tour leader",
    includes: ["Hotel", "Tiket pesawat", "Tiket museum", "Private bus", "Tour leader", "Sarapan (breakfast)", "Bagasi 20 kg"],
    itinerary: sampleItinerary([
      { title: `Keberangkatan & tiba di Bandar Seri Begawan ${CONFIRM}`, acts: ["Berkumpul di bandara keberangkatan", "Penerbangan dengan Royal Brunei Airlines", "Check-in hotel"] },
      { title: `City tour & suasana Open House Lebaran ${CONFIRM}`, acts: ["Sarapan di hotel", "Kunjungan museum (tiket termasuk)", "Program Open House — detail menyusul"] },
      { title: `Kepulangan ${CONFIRM}`, acts: ["Sarapan di hotel", "Check-out dan menuju bandara"] },
    ]),
    seo_title: "Paket Tour Brunei Darussalam Edisi Lebaran 19–21 Maret 2027",
    seo_description:
      "Open trip Brunei Darussalam edisi Lebaran + Open House, 19–21 Maret 2027 bersama Royal Brunei Airlines. Hotel, tiket pesawat, tiket museum, private bus, tour leader.",
  },
  {
    ...basePkg,
    id: "6a1f3e1e-0b5d-4d0c-9a01-000000000002",
    slug: "united-kingdom-brunei-edisi-lebaran-maret-2027",
    title: "United Kingdom + Brunei Darussalam — Edisi Lebaran + Open House",
    is_promoted: true,
    sort_order: 2,
    edition_label: "Edisi Lebaran + Open House",
    region: "Eropa",
    destinations: ["Inggris (United Kingdom)", "Brunei Darussalam"],
    cities: [
      "Bandar Seri Begawan", "London", "Bourton-on-the-Water", "Liverpool", "Manchester",
      "York", "Edinburgh", "Glasgow", "Bicester", "Cambridge", "Windermere",
    ],
    summary:
      "Perjalanan 11 hari menjelajah Inggris dan Skotlandia — London hingga Edinburgh — dengan singgah di Bandar Seri Begawan.",
    cover_image: "/images/destinasi/united-kingdom.svg",
    cover_alt: "Ilustrasi menara jam dan jembatan kota London",
    start_date: "2027-03-20",
    end_date: "2027-03-30",
    duration_days: 11,
    departures: [dep("j1", "2027-03-20", "2027-03-30")],
    price_from: 28900000,
    price_original: 35900000,
    hotel_info: `Hotel termasuk dalam paket. Nama dan kelas hotel ${CONFIRM}`,
    transport_info: "Private bus selama program",
    tour_leader_info: "Didampingi tour leader",
    documents_info: `Paspor dan visa Inggris. Ketentuan dan bantuan pengurusan visa ${CONFIRM}`,
    includes: ["Hotel", "Tiket pesawat", "Sarapan (breakfast)", "Private bus", "Tour leader", "Bagasi 20 kg", "Dokumentasi", "Brunei city tour", "Tipping"],
    itinerary: sampleItinerary([
      { title: `Keberangkatan via Bandar Seri Begawan ${CONFIRM}`, acts: ["Penerbangan dengan Royal Brunei Airlines", "Brunei city tour"] },
      { title: `London ${CONFIRM}`, acts: ["Tiba di London", "Program kota London"] },
      { title: `Cotswolds & Bicester ${CONFIRM}`, acts: ["Bourton-on-the-Water", "Bicester"] },
      { title: `Inggris Utara ${CONFIRM}`, acts: ["Liverpool", "Manchester", "Windermere"] },
      { title: `Skotlandia ${CONFIRM}`, acts: ["Glasgow", "Edinburgh"] },
      { title: `York & Cambridge ${CONFIRM}`, acts: ["York", "Cambridge"] },
      { title: `Kepulangan ${CONFIRM}`, acts: ["Menuju bandara", "Penerbangan pulang via Bandar Seri Begawan"] },
    ]),
    seo_title: "Paket Tour Inggris + Brunei Edisi Lebaran 20–30 Maret 2027",
    seo_description:
      "Open trip United Kingdom + Brunei 11 hari: London, Liverpool, Manchester, York, Edinburgh, Glasgow, Cambridge, Windermere. 20–30 Maret 2027 bersama Royal Brunei Airlines.",
  },
  {
    ...basePkg,
    id: "6a1f3e1e-0b5d-4d0c-9a01-000000000003",
    slug: "japan-brunei-tokyo-april-2027",
    title: "Japan + Brunei Darussalam — Tokyo",
    is_promoted: true,
    sort_order: 3,
    edition_label: "",
    region: "Asia Timur",
    destinations: ["Jepang", "Brunei Darussalam"],
    cities: ["Bandar Seri Begawan", "Tokyo"],
    summary:
      "Enam hari menikmati Tokyo dengan transportasi umum bersama tour leader, singgah di Bandar Seri Begawan.",
    cover_image: "/images/destinasi/japan.svg",
    cover_alt: "Ilustrasi gunung bersalju, pagoda merah, dan bunga sakura",
    start_date: "2027-04-22",
    end_date: "2027-04-27",
    duration_days: 6,
    departures: [dep("j1", "2027-04-22", "2027-04-27")],
    price_from: 13900000,
    price_original: 15900000,
    hotel_info: `Hotel termasuk dalam paket. Nama dan kelas hotel ${CONFIRM}`,
    transport_info: "Transportasi umum (public transport) selama di Tokyo",
    tour_leader_info: "Didampingi tour leader",
    documents_info: `Paspor dan visa/visa waiver Jepang ${CONFIRM}`,
    includes: ["Hotel", "Tiket pesawat", "Bagasi 20 kg", "Public transport", "Tour leader"],
    itinerary: sampleItinerary([
      { title: `Keberangkatan via Bandar Seri Begawan ${CONFIRM}`, acts: ["Penerbangan dengan Royal Brunei Airlines"] },
      { title: `Tiba di Tokyo ${CONFIRM}`, acts: ["Check-in hotel", "Orientasi transportasi umum"] },
      { title: `Eksplorasi Tokyo ${CONFIRM}`, acts: ["Program kota — detail menyusul"] },
      { title: `Kepulangan ${CONFIRM}`, acts: ["Menuju bandara"] },
    ]),
    seo_title: "Paket Tour Jepang (Tokyo) + Brunei 22–27 April 2027",
    seo_description:
      "Open trip Japan + Brunei Darussalam: Tokyo dan Bandar Seri Begawan, 22–27 April 2027 bersama Royal Brunei Airlines. Hotel, tiket pesawat, bagasi 20 kg, tour leader.",
  },
];

export const seedArticles: Article[] = [
  {
    id: "7b2f3e1e-0b5d-4d0c-9a01-000000000001",
    slug: "contoh-checklist-persiapan-perjalanan-luar-negeri",
    title: "[CONTOH] Checklist persiapan sebelum perjalanan ke luar negeri",
    excerpt:
      "Artikel contoh untuk menunjukkan format panduan. Ganti atau hapus dari menu Admin → Artikel.",
    content: [
      "Ini adalah artikel CONTOH. Isi di bawah berupa daftar umum yang perlu ditinjau dan disesuaikan oleh tim Kamtu sebelum dipublikasikan.",
      "## Dokumen",
      "- Periksa masa berlaku paspor dan ketentuan negara tujuan.",
      "- Simpan salinan digital dokumen penting.",
      "## Ibadah selama perjalanan",
      "- Siapkan perlengkapan salat yang ringkas.",
      "- Tanyakan kepada tour leader tentang jadwal dan tempat salat di setiap kota.",
      "## Barang bawaan",
      "- Cek batas bagasi pada informasi paket.",
      "- Bawa obat pribadi dan pakaian sesuai cuaca.",
    ].join("\n"),
    cover_image: "/images/destinasi/generic.svg",
    cover_alt: "Ilustrasi koper dan pesawat",
    status: "published",
    published_at: now,
    seo_title: "",
    seo_description: "",
    category: "Persiapan traveling",
    author_name: "",
    created_at: now,
    updated_at: now,
  },
];

export const seedFaqs: Faq[] = [
  {
    id: "8c2f3e1e-0b5d-4d0c-9a01-000000000001",
    question: "Bagaimana cara mendaftar paket?",
    answer:
      "Pilih paket, lalu tekan tombol WhatsApp atau isi formulir minat di halaman paket. Tim kami akan menghubungi Anda untuk menjelaskan ketersediaan kursi dan langkah pendaftaran.",
    sort_order: 1,
    is_published: true,
  },
  {
    id: "8c2f3e1e-0b5d-4d0c-9a01-000000000002",
    question: "Apa saja yang sudah termasuk dalam harga?",
    answer:
      "Setiap halaman paket mencantumkan daftar fasilitas yang termasuk dan tidak termasuk. Harga, jadwal, dan ketersediaan dapat berubah, jadi pastikan kembali saat konsultasi.",
    sort_order: 2,
    is_published: true,
  },
  {
    id: "8c2f3e1e-0b5d-4d0c-9a01-000000000003",
    question: "Bagaimana dengan makanan halal dan waktu salat?",
    answer: `Informasi tentang waktu salat dan pilihan makanan halal dicantumkan di halaman masing-masing paket bila tersedia. Kebijakan umum Kamtu ${CONFIRM}`,
    sort_order: 3,
    is_published: true,
  },
  {
    id: "8c2f3e1e-0b5d-4d0c-9a01-000000000004",
    question: "Berapa uang muka dan bagaimana cara pembayarannya?",
    answer: `${CONFIRM} Ketentuan pembayaran akan dijelaskan oleh tim kami saat konsultasi.`,
    sort_order: 4,
    is_published: true,
  },
];

export const seedTestimonials: Testimonial[] = [];

/** Galeri awal berisi ilustrasi buatan sendiri. Ganti dengan foto milik Kamtu lewat Admin → Galeri. */
export const seedGallery: GalleryItem[] = [
  { id: "9d2f3e1e-0b5d-4d0c-9a01-000000000001", url: "/images/destinasi/brunei.svg", alt: "Ilustrasi masjid berkubah emas di tepi air", caption: "Bandar Seri Begawan", destination: "Brunei Darussalam", sort_order: 1, is_published: true },
  { id: "9d2f3e1e-0b5d-4d0c-9a01-000000000002", url: "/images/destinasi/united-kingdom.svg", alt: "Ilustrasi menara jam dan jembatan kota London", caption: "London", destination: "Inggris", sort_order: 2, is_published: true },
  { id: "9d2f3e1e-0b5d-4d0c-9a01-000000000003", url: "/images/destinasi/japan.svg", alt: "Ilustrasi gunung bersalju, pagoda merah, dan bunga sakura", caption: "Tokyo", destination: "Jepang", sort_order: 3, is_published: true },
];

export const seedSettings: SiteSettings = {
  brand_name: "Kamtu Halal Tour",
  site_title: "Kamtu Halal Tour | Open Trip Halal Brunei, Asia, Eropa & Turki",
  tagline: "Liburan nyaman, salat terjaga.",
  logo_url: "/brand/kamtu-logo.png",
  whatsapp_number: "", // [PERLU DIKONFIRMASI] isi dari Admin → Pengaturan, format 62xxxxxxxxxx
  whatsapp_display: "",
  phone_number: "",
  whatsapp_greeting: "Assalamu'alaikum Kamtu Halal Tour, saya ingin konsultasi paket perjalanan.",
  instagram_url: "https://www.instagram.com/kamtu.halaltour/",
  facebook_url: "",
  tiktok_url: "",
  youtube_url: "",
  email: "",
  address: "",
  maps_url: "",
  operating_hours: "",
  hero_title: "Liburan nyaman ke luar negeri, salat tetap terjaga",
  hero_subtitle:
    "Open trip ke Brunei, Asia, dan Eropa bersama tour leader. Pilih paket, lalu konsultasikan langsung dengan tim kami lewat WhatsApp.",
  hero_image: "/images/destinasi/hero.svg",
  hero_badges: ["Brunei Darussalam", "Inggris", "Jepang", "Turki"],
  highlights: [
    {
      title: "Didampingi tour leader",
      description: "Paket yang sedang dibuka saat ini sudah termasuk tour leader selama perjalanan.",
    },
    {
      title: "#SholatTerjaga",
      description: "Kami merencanakan perjalanan dengan memperhatikan waktu ibadah. Detail per paket dapat ditanyakan ke tim kami.",
    },
    {
      title: "Fasilitas jelas sejak awal",
      description: "Setiap paket mencantumkan tanggal, harga, maskapai, bagasi, dan fasilitas yang termasuk.",
    },
    {
      title: "Konsultasi langsung",
      description: "Tanyakan detail paket lewat WhatsApp atau tinggalkan data Anda, tim kami akan menghubungi.",
    },
  ],
  price_disclaimer:
    "Harga, jadwal, dan ketersediaan kursi dapat berubah sewaktu-waktu. Konfirmasikan kembali kepada tim kami sebelum melakukan pembayaran.",
  consent_text:
    "Saya setuju data kontak saya (nama dan nomor WhatsApp) digunakan oleh Kamtu Halal Tour untuk menghubungi saya terkait paket ini, sesuai Kebijakan Privasi.",
  privacy_policy: "",
  promo_enabled: true,
  promo_text: "Open trip Edisi Lebaran 2027 ke Brunei & Inggris sudah dibuka.",
  promo_link: "/jadwal",
  cta_title: "Masih bingung pilih paket?",
  cta_text: "Ceritakan rencana Anda — jumlah peserta, waktu cuti, dan destinasi impian. Tim kami bantu carikan pilihan yang pas.",
  company_profile: `Kamtu Halal Tour (Kamtu Tour & Travel) menyelenggarakan open trip ke luar negeri untuk keluarga, pasangan, dan rombongan Muslim Indonesia, dengan perhatian pada waktu ibadah dan kenyamanan perjalanan. ${CONFIRM} — lengkapi profil, tahun berdiri, dan alamat kantor.`,
  company_legal_name: "",
  company_license: "",
  booking_steps: [
    { title: "Pilih paket & jadwal", description: "Bandingkan tanggal, harga, dan fasilitas di halaman paket atau jadwal keberangkatan." },
    { title: "Konsultasi", description: "Chat via WhatsApp atau isi formulir. Tim kami menjelaskan ketersediaan kursi dan detail perjalanan." },
    { title: "Daftar & bayar uang muka", description: `Kirim data peserta dan lakukan pembayaran sesuai ketentuan ${CONFIRM}.` },
    { title: "Persiapan & berangkat", description: "Kami informasikan dokumen, perlengkapan, dan jadwal kumpul sebelum keberangkatan." },
  ],
  travel_process: [
    { title: "Sebelum berangkat", description: `Pengumpulan dokumen, informasi itinerary final, dan briefing perjalanan ${CONFIRM}.` },
    { title: "Selama perjalanan", description: "Didampingi tour leader sesuai fasilitas paket. Waktu ibadah diperhatikan dalam penyusunan jadwal." },
    { title: "Setelah pulang", description: `Dokumentasi perjalanan untuk paket yang mencantumkan fasilitas dokumentasi ${CONFIRM}.` },
  ],
  halal_service_info: `Kami menyusun perjalanan dengan memperhatikan waktu salat dan pilihan makanan halal. Rincian per paket (lokasi salat, jenis makanan) dicantumkan di halaman paket bila sudah tersedia. ${CONFIRM}`,
  assistance_info: "Paket yang sedang dibuka saat ini sudah termasuk tour leader. Fasilitas lain berbeda per paket — lihat daftar \"Termasuk\" di masing-masing paket.",
  payment_policy: `${CONFIRM} Jelaskan besaran uang muka, batas pelunasan, dan metode pembayaran resmi.`,
  seo_home_description: "",
  destination_pages: [],
  cancellation_policy: `${CONFIRM} Jelaskan ketentuan pembatalan, pengembalian dana, dan penggantian peserta.`,
};

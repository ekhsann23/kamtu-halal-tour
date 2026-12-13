/**
 * Pelacakan GA4 / Google Ads (sisi browser) + atribusi sumber kunjungan.
 *
 * - Semua ID dibaca dari environment (NEXT_PUBLIC_*). Tidak ada ID yang ditanam di kode.
 *   Bila NEXT_PUBLIC_GA_MEASUREMENT_ID kosong, tidak ada skrip Google yang dimuat dan track() tidak melakukan apa-apa.
 * - Event TIDAK pernah membawa data pribadi (nama, nomor WhatsApp, isi pesan). Hanya slug/judul paket & lokasi tombol.
 * - Atribusi (utm_*, gclid, halaman pertama, domain asal) disimpan di sessionStorage (bukan cookie) dan baru
 *   dikirim ke server bersama formulir yang disetujui pengunjung.
 */

export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
export const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "";
/** Label konversi Google Ads (opsional, hanya bila TIDAK mengimpor konversi dari GA4 — lihat docs/SEO-GOOGLE-SETUP.md). */
export const ADS_LEAD_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL || "";
export const ADS_WA_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_WA_LABEL || "";

export const CONSENT_KEY = "kamtu_consent";
const ATTR_KEY = "kamtu_attr";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

export type EventName =
  | "whatsapp_click"
  | "phone_click"
  | "consult_click"
  | "view_package"
  | "search_package"
  | "filter_package"
  | "form_start"
  | "generate_lead";

export function track(name: EventName, params: Record<string, string | number | undefined> = {}) {
  if (typeof window === "undefined" || !GA_ID || typeof window.gtag !== "function") return;
  const clean: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") clean[k] = typeof v === "string" ? v.slice(0, 100) : v;
  window.gtag("event", name, clean);
  // Konversi langsung ke Google Ads (opsional). Pakai SALAH SATU: impor dari GA4 ATAU label ini — jangan keduanya.
  const label = name === "generate_lead" ? ADS_LEAD_LABEL : name === "whatsapp_click" ? ADS_WA_LABEL : "";
  if (ADS_ID && label) window.gtag("event", "conversion", { send_to: `${ADS_ID}/${label}` });
}

export interface Attribution {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  gclid: string;
  landing_page: string;
  referrer: string;
}

const EMPTY: Attribution = { utm_source: "", utm_medium: "", utm_campaign: "", utm_content: "", utm_term: "", gclid: "", landing_page: "", referrer: "" };

/** Domain asal kunjungan dari luar situs (tanpa path/query agar tidak membawa data pribadi). */
function externalReferrerHost(): string {
  try {
    if (!document.referrer) return "";
    const u = new URL(document.referrer);
    return u.host === window.location.host ? "" : u.host.slice(0, 300);
  } catch {
    return "";
  }
}

/**
 * Dipanggil di setiap halaman. Sentuhan pertama dalam sesi disimpan; kunjungan baru dari iklan/kampanye
 * (URL ber-utm atau gclid) menggantikan atribusi sebelumnya (last non-direct click).
 */
export function captureAttribution() {
  if (typeof window === "undefined") return;
  try {
    const p = new URLSearchParams(window.location.search);
    const hasCampaign = ["utm_source", "utm_medium", "utm_campaign", "gclid"].some((k) => p.get(k));
    if (sessionStorage.getItem(ATTR_KEY) && !hasCampaign) return;
    const a: Attribution = {
      utm_source: p.get("utm_source")?.slice(0, 100) || "",
      utm_medium: p.get("utm_medium")?.slice(0, 100) || "",
      utm_campaign: p.get("utm_campaign")?.slice(0, 150) || "",
      utm_content: p.get("utm_content")?.slice(0, 150) || "",
      utm_term: p.get("utm_term")?.slice(0, 150) || "",
      gclid: p.get("gclid")?.slice(0, 200) || "",
      landing_page: window.location.pathname.slice(0, 500),
      referrer: externalReferrerHost(),
    };
    sessionStorage.setItem(ATTR_KEY, JSON.stringify(a));
  } catch {
    /* sessionStorage diblokir — abaikan */
  }
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = sessionStorage.getItem(ATTR_KEY);
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Partial<Attribution>) };
  } catch {
    /* abaikan */
  }
  // Fallback: baca langsung dari URL saat ini.
  const p = new URLSearchParams(window.location.search);
  return {
    ...EMPTY,
    utm_source: p.get("utm_source")?.slice(0, 100) || "",
    utm_medium: p.get("utm_medium")?.slice(0, 100) || "",
    utm_campaign: p.get("utm_campaign")?.slice(0, 150) || "",
    landing_page: window.location.pathname.slice(0, 500),
  };
}

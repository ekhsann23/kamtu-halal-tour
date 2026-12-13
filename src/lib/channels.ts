import type { Lead } from "./types";

/** Kanal sumber lead (dihitung dari data yang tersimpan; tidak ada data yang ditebak). */
export type Channel = "google_ads" | "google_organic" | "social" | "other_campaign" | "referral" | "direct";

export const CHANNEL_LABELS: Record<Channel, string> = {
  google_ads: "Google Ads",
  google_organic: "Google organik",
  social: "Media sosial",
  other_campaign: "Kampanye lain (UTM)",
  referral: "Situs lain",
  direct: "Langsung / tidak diketahui",
};

const PAID = /^(cpc|ppc|paid|paidsearch|paid_search|sem)$/i;
const SOCIAL = /(facebook|instagram|tiktok|youtube|twitter|x\.com|t\.co|linkedin|whatsapp|threads)/i;

export function leadChannel(l: Pick<Lead, "utm_source" | "utm_medium" | "gclid" | "referrer">): Channel {
  const src = (l.utm_source || "").toLowerCase();
  if (l.gclid || (src === "google" && PAID.test(l.utm_medium || ""))) return "google_ads";
  if (src) {
    if (SOCIAL.test(src)) return "social";
    if (src === "google" && /organic/i.test(l.utm_medium || "")) return "google_organic";
    return "other_campaign";
  }
  const ref = (l.referrer || "").toLowerCase();
  if (/(^|\.)google\.[a-z.]+$/.test(ref)) return "google_organic";
  if (ref && SOCIAL.test(ref)) return "social";
  if (ref) return "referral";
  return "direct";
}

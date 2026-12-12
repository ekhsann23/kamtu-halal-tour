import type { SiteSettings, TourPackage } from "./types";
import { siteConfig } from "@/config/site";
import { formatDateRange } from "./format";

export function waNumber(settings: Pick<SiteSettings, "whatsapp_number">): string {
  const n = (settings.whatsapp_number || siteConfig.fallbackWhatsapp || "").replace(/\D/g, "");
  // Hanya terima nomor internasional yang masuk akal (8–15 digit, tidak diawali 0)
  if (n.length < 8 || n.length > 15 || n.startsWith("0")) return "";
  return n;
}

export function waLink(settings: SiteSettings, message: string): string | null {
  const n = waNumber(settings);
  if (!n) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
}

export function generalWaMessage(settings: SiteSettings): string {
  return (
    settings.whatsapp_greeting ||
    `Assalamu'alaikum ${settings.brand_name}, saya ingin konsultasi paket perjalanan.`
  );
}

export function packageWaMessage(
  settings: SiteSettings,
  pkg: Pick<TourPackage, "title" | "slug" | "start_date" | "end_date">,
  extra?: { name?: string; participants?: number | null; departure?: { start_date: string; end_date: string } | null; departureLabel?: string; ask?: string },
): string {
  const url = `${siteConfig.url}/paket/${pkg.slug}`;
  const when = extra?.departureLabel
    ? extra.departureLabel
    : extra?.departure
      ? formatDateRange(extra.departure.start_date, extra.departure.end_date)
      : formatDateRange(pkg.start_date, pkg.end_date);
  const lines = [
    `Assalamu'alaikum ${settings.brand_name}, saya tertarik dengan paket:`,
    `*${pkg.title}*`,
    `${extra?.departure || extra?.departureLabel ? "Jadwal pilihan" : "Tanggal"}: ${when}`,
  ];
  if (extra?.name) lines.push(`Nama: ${extra.name}`);
  if (extra?.participants) lines.push(`Jumlah peserta: ${extra.participants} orang`);
  lines.push(`Link paket: ${url}`, "", extra?.ask || "Mohon info lebih lanjut. Terima kasih.");
  return lines.join("\n");
}

/** Tautan WA untuk satu paket (opsional: jadwal tertentu). null bila nomor belum diatur. */
export function packageWaLink(
  settings: SiteSettings,
  pkg: Pick<TourPackage, "title" | "slug" | "start_date" | "end_date">,
  departure?: { start_date: string; end_date: string } | null,
): string | null {
  return waLink(settings, packageWaMessage(settings, pkg, { departure }));
}

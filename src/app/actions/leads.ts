"use server";

import { repo } from "@/lib/data";
import { leadSchema, zodErrors, type FieldErrors } from "@/lib/validation";
import { packageWaMessage, waLink, generalWaMessage } from "@/lib/whatsapp";
import { departureLabel } from "@/lib/departures";
import { headers } from "next/headers";
import { clientIp, turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";

export interface LeadState {
  ok: boolean;
  message: string;
  errors: FieldErrors;
  waUrl?: string | null;
  values?: Record<string, string>;
}

const recent = new Map<string, number[]>();
function rateLimited(key: string, max = 5): boolean {
  const now = Date.now();
  const list = (recent.get(key) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  recent.set(key, list);
  return list.length > max;
}

export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  const raw = Object.fromEntries(
    ["kind", "name", "whatsapp", "participants", "package_id", "message", "departure_label", "source_url", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "landing_page", "referrer"].map(
      (k) => [k, String(formData.get(k) ?? "")],
    ),
  );
  // Honeypot anti-spam: kolom tersembunyi yang tidak diisi manusia.
  if (String(formData.get("website") ?? "") !== "") {
    return { ok: true, message: "Terima kasih, data Anda sudah kami terima.", errors: {} };
  }
  const parsed = leadSchema.safeParse({ ...raw, consent: formData.get("consent") === "on" });
  if (!parsed.success) {
    return { ok: false, message: "Periksa kembali isian yang ditandai.", errors: zodErrors(parsed.error), values: raw };
  }
  const ip = clientIp(await headers());
  if (rateLimited(parsed.data.whatsapp) || (ip && rateLimited("ip:" + ip, 10))) {
    return { ok: false, message: "Terlalu banyak pengiriman. Silakan coba lagi beberapa menit lagi.", errors: {}, values: raw };
  }
  if (turnstileEnabled()) {
    const t = await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), ip);
    if (!t.ok) {
      return {
        ok: false,
        message:
          t.reason === "unavailable"
            ? "Verifikasi anti-spam sedang tidak tersedia. Silakan coba lagi sebentar lagi atau hubungi kami via WhatsApp."
            : "Mohon selesaikan verifikasi anti-spam di atas tombol kirim, lalu kirim ulang.",
        errors: {},
        values: raw,
      };
    }
  }

  const r = repo();
  try {
    const settings = await r.getSettings();
    let packageTitle = "";
    let waUrl: string | null = null;
    const pkg = parsed.data.package_id ? await r.getPackageById(parsed.data.package_id) : null;
    if (pkg && pkg.status === "published") {
      packageTitle = pkg.title;
      // Hanya terima label yang memang salah satu jadwal paket ini.
      const label = pkg.departures.some((d) => departureLabel(d) === parsed.data.departure_label) ? parsed.data.departure_label : "";
      parsed.data.departure_label = label;
      waUrl = waLink(
        settings,
        packageWaMessage(settings, pkg, { name: parsed.data.name, participants: parsed.data.participants, departureLabel: label || undefined }),
      );
    } else {
      parsed.data.departure_label = "";
      waUrl = waLink(settings, generalWaMessage(settings));
    }
    await r.createLead({
      ...parsed.data,
      package_id: pkg && pkg.status === "published" ? pkg.id : null,
      package_title: packageTitle,
      consent: true,
    });
    return {
      ok: true,
      message:
        parsed.data.kind === "kontak"
          ? "Terima kasih, pesan Anda sudah kami terima. Tim kami akan menghubungi Anda melalui WhatsApp."
          : "Terima kasih, data minat Anda sudah kami terima. Tim kami akan menghubungi Anda melalui WhatsApp.",
      errors: {},
      waUrl,
    };
  } catch (e) {
    if (/RATE_LIMIT/.test(String((e as Error)?.message))) {
      return { ok: false, message: "Terlalu banyak pengiriman. Silakan coba lagi beberapa menit lagi.", errors: {}, values: raw };
    }
    console.error("submitLead", e);
    return {
      ok: false,
      message: "Maaf, data belum berhasil dikirim karena gangguan sistem. Silakan coba lagi atau hubungi kami via WhatsApp.",
      errors: {},
      values: raw,
    };
  }
}

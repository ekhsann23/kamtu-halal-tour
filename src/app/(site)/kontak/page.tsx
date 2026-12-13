import type { Metadata } from "next";
import { getPublishedPackages, getSettings } from "@/lib/data/cached";
import { LeadForm } from "@/components/site/LeadForm";
import { WaButton } from "@/components/site/WaButton";
import { generalWaMessage, waLink } from "@/lib/whatsapp";
import { ClockIcon, FacebookIcon, InstagramIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/site/icons";
import { telHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi Kamtu Halal Tour via WhatsApp atau formulir kontak untuk konsultasi paket perjalanan.",
  alternates: { canonical: "/kontak" },
};

export default async function ContactPage() {
  const [s, packages] = await Promise.all([getSettings(), getPublishedPackages()]);
  const wa = waLink(s, generalWaMessage(s));
  const items = [
    wa && { icon: <WhatsAppIcon />, label: "WhatsApp", value: s.whatsapp_display || "Chat sekarang", href: wa },
    s.phone_number && { icon: <PhoneIcon />, label: "Telepon kantor", value: s.phone_number, href: telHref(s.phone_number) },
    s.instagram_url && { icon: <InstagramIcon />, label: "Instagram", value: s.instagram_url.replace(/^https:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, ""), href: s.instagram_url },
    s.facebook_url && { icon: <FacebookIcon />, label: "Facebook", value: "Kunjungi halaman", href: s.facebook_url },
    s.tiktok_url && { icon: null, label: "TikTok", value: "Kunjungi profil", href: s.tiktok_url },
    s.email && { icon: null, label: "Email", value: s.email, href: `mailto:${s.email}` },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: string; href: string }[];

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Kontak</p>
      <h1 className="page-title">Hubungi kami</h1>
      <p className="page-lead">Konsultasikan rencana perjalanan Anda. Cara tercepat adalah melalui WhatsApp.</p>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          {wa && <WaButton href={wa} label="Chat WhatsApp sekarang" className="btn btn-wa w-full sm:w-auto" />}
          {items.length > 0 && (
            <ul className="card divide-y divide-[#efe6d3] overflow-hidden">
              {items.map((i) => (
                <li key={i.label}>
                  <a href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex items-center gap-4 p-5 transition hover:bg-ivory">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">{i.icon}</span>
                    <span><span className="block text-sm text-slate-600">{i.label}</span><span className="font-semibold text-brand-900">{i.value}</span></span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {(s.address || s.operating_hours) && (
            <div className="card space-y-4 p-6">
              {s.address && (
                <p className="flex gap-3"><PinIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
                  <span><span className="block text-sm text-slate-600">Alamat</span><span className="whitespace-pre-line">{s.address}</span>
                    {s.maps_url && <a href={s.maps_url} target="_blank" rel="noopener noreferrer" className="mt-1 block font-semibold text-brand-700 underline">Buka di peta</a>}
                  </span>
                </p>
              )}
              {s.operating_hours && (
                <p className="flex gap-3"><ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
                  <span><span className="block text-sm text-slate-600">Jam operasional</span>{s.operating_hours}</span>
                </p>
              )}
            </div>
          )}
        </div>
        <div className="card relative overflow-hidden p-6 md:p-8">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300" />
          <LeadForm kind="kontak" title="Kirim pesan" headingLevel={2} packages={packages.map((p) => ({ id: p.id, title: p.title }))} consentText={s.consent_text} />
        </div>
      </div>
    </div>
  );
}

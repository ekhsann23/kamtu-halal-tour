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
    <div className="container-page py-10">
      <h1 className="text-3xl font-extrabold text-brand-800 md:text-4xl">Hubungi kami</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Konsultasikan rencana perjalanan Anda. Cara tercepat adalah melalui WhatsApp.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          {wa && <WaButton href={wa} label="Chat WhatsApp sekarang" className="btn btn-wa w-full sm:w-auto" />}
          {items.length > 0 && (
            <ul className="card divide-y divide-slate-200">
              {items.map((i) => (
                <li key={i.label}>
                  <a href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex items-center gap-3 p-4 hover:bg-brand-50">
                    <span className="text-brand-600">{i.icon}</span>
                    <span><span className="block text-sm text-slate-500">{i.label}</span><span className="font-semibold">{i.value}</span></span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {(s.address || s.operating_hours) && (
            <div className="card space-y-3 p-5">
              {s.address && (
                <p className="flex gap-3"><PinIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <span><span className="block text-sm text-slate-500">Alamat</span><span className="whitespace-pre-line">{s.address}</span>
                    {s.maps_url && <a href={s.maps_url} target="_blank" rel="noopener noreferrer" className="mt-1 block font-semibold text-brand-700 underline">Buka di peta</a>}
                  </span>
                </p>
              )}
              {s.operating_hours && (
                <p className="flex gap-3"><ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <span><span className="block text-sm text-slate-500">Jam operasional</span>{s.operating_hours}</span>
                </p>
              )}
            </div>
          )}
        </div>
        <div className="card p-5 md:p-6">
          <LeadForm kind="kontak" title="Kirim pesan" packages={packages.map((p) => ({ id: p.id, title: p.title }))} consentText={s.consent_text} />
        </div>
      </div>
    </div>
  );
}

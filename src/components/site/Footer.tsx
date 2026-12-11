import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "./icons";
import { waLink, generalWaMessage } from "@/lib/whatsapp";

export function Footer({ settings }: { settings: SiteSettings }) {
  const wa = waLink(settings, generalWaMessage(settings));
  const socials = [
    settings.instagram_url && { href: settings.instagram_url, label: "Instagram", icon: <InstagramIcon /> },
    settings.facebook_url && { href: settings.facebook_url, label: "Facebook", icon: <FacebookIcon /> },
    settings.tiktok_url && { href: settings.tiktok_url, label: "TikTok", icon: null },
    settings.youtube_url && { href: settings.youtube_url, label: "YouTube", icon: null },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  return (
    <footer className="mt-16 bg-brand-900 text-brand-50">
      <div className="container-page grid gap-8 py-12 md:grid-cols-3">
        <div>
          <p className="text-xl font-extrabold text-white">{settings.brand_name}</p>
          {settings.tagline && <p className="mt-2 text-brand-100">{settings.tagline}</p>}
        </div>
        <div>
          <h2 className="font-bold text-white">Kontak</h2>
          <ul className="mt-3 space-y-2 text-brand-100">
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                  <WhatsAppIcon /> {settings.whatsapp_display || "WhatsApp"}
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a>
              </li>
            )}
            {settings.address && <li className="whitespace-pre-line">{settings.address}</li>}
            {settings.operating_hours && <li>Jam operasional: {settings.operating_hours}</li>}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Media sosial">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-brand-200/40 px-3 py-2 text-sm hover:bg-white/10"
                  >
                    {s.icon}
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="font-bold text-white">Tautan</h2>
          <ul className="mt-3 space-y-2 text-brand-100">
            <li><Link href="/paket" className="hover:text-white">Semua paket</Link></li>
            <li><Link href="/artikel" className="hover:text-white">Panduan perjalanan</Link></li>
            <li><Link href="/kontak" className="hover:text-white">Kontak</Link></li>
            <li><Link href="/kebijakan-privasi" className="hover:text-white">Kebijakan privasi</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-sm text-brand-200">
        © {new Date().getFullYear()} {settings.brand_name}
      </div>
    </footer>
  );
}

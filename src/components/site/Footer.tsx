import Link from "next/link";
import Image from "next/image";
import type { SiteSettings } from "@/lib/types";
import { FacebookIcon, InstagramIcon, PhoneIcon, WhatsAppIcon } from "./icons";
import { telHref } from "@/lib/format";
import { waLink, generalWaMessage } from "@/lib/whatsapp";

export function Footer({ settings, showArticles = true }: { settings: SiteSettings; showArticles?: boolean }) {
  const wa = waLink(settings, generalWaMessage(settings));
  const socials = [
    settings.instagram_url && { href: settings.instagram_url, label: "Instagram", icon: <InstagramIcon /> },
    settings.facebook_url && { href: settings.facebook_url, label: "Facebook", icon: <FacebookIcon /> },
    settings.tiktok_url && { href: settings.tiktok_url, label: "TikTok", icon: null },
    settings.youtube_url && { href: settings.youtube_url, label: "YouTube", icon: null },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  const heading = "text-lg text-gold-300";
  const link = "transition-colors hover:text-white";

  return (
    <footer className="relative mt-16 overflow-hidden bg-kamtu-950 pb-24 text-[#b5ccc1] md:pb-0">
      {/* Garis emas tipis sebagai pemisah atas */}
      <div aria-hidden="true" className="h-px bg-gradient-to-r from-transparent via-gold-500/70 to-transparent" />
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          {settings.logo_url ? (
            <span className="inline-block rounded-2xl bg-white px-4 py-3">
              <Image src={settings.logo_url} alt={settings.brand_name} width={150} height={57} className="h-11 w-auto" />
            </span>
          ) : (
            <p className="font-serif text-2xl text-white">{settings.brand_name}</p>
          )}
          {settings.tagline && <p className="mt-4 max-w-xs leading-relaxed">{settings.tagline}</p>}
          {/* Nama badan usaha & izin hanya tampil bila diisi admin — tidak ada klaim legalitas otomatis. */}
          {(settings.company_legal_name || settings.company_license) && (
            <dl className="mt-4 space-y-1 text-sm">
              {settings.company_legal_name && (<div><dt className="sr-only">Nama perusahaan</dt><dd>{settings.company_legal_name}</dd></div>)}
              {settings.company_license && (<div><dt className="inline">Izin usaha: </dt><dd className="inline">{settings.company_license}</dd></div>)}
            </dl>
          )}
          {socials.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Media sosial">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-500/40 px-4 text-sm transition-colors hover:border-gold-300 hover:text-white"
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
          <h2 className={heading}>Kontak</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2.5 ${link}`}>
                  <WhatsAppIcon className="h-5 w-5 text-gold-300" /> {settings.whatsapp_display || "WhatsApp"}
                </a>
              </li>
            )}
            {settings.phone_number && (
              <li>
                <a href={telHref(settings.phone_number)} className={`inline-flex items-center gap-2.5 ${link}`} data-track="telepon">
                  <PhoneIcon className="h-5 w-5 text-gold-300" /> {settings.phone_number}
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className={`break-all ${link}`}>{settings.email}</a>
              </li>
            )}
            {settings.address && <li className="whitespace-pre-line leading-relaxed">{settings.address}</li>}
            {settings.operating_hours && <li>Jam operasional: {settings.operating_hours}</li>}
          </ul>
        </div>
        <div>
          <h2 className={heading}>Perjalanan</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            <li><Link href="/paket" className={link}>Semua paket</Link></li>
            <li><Link href="/jadwal" className={link}>Jadwal keberangkatan</Link></li>
            <li><Link href="/destinasi" className={link}>Destinasi open trip</Link></li>
            <li><Link href="/galeri" className={link}>Galeri destinasi</Link></li>
            {showArticles && <li><Link href="/artikel" className={link}>Panduan perjalanan</Link></li>}
          </ul>
        </div>
        <div>
          <h2 className={heading}>Informasi</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            <li><Link href="/tentang" className={link}>Tentang & layanan halal</Link></li>
            <li><Link href="/ketentuan" className={link}>Pembayaran & pembatalan</Link></li>
            <li><Link href="/faq" className={link}>FAQ</Link></li>
            <li><Link href="/kontak" className={link}>Kontak</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gold-500/20">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-sm sm:flex-row">
          <p>© {new Date().getFullYear()} {settings.brand_name}</p>
          <p className="flex gap-4">
            <Link href="/kebijakan-privasi" className={link}>Kebijakan privasi</Link>
            <Link href="/ketentuan" className={link}>Ketentuan</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

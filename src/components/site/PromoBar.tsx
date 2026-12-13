import Link from "next/link";
import type { SiteSettings } from "@/lib/types";

export function PromoBar({ settings }: { settings: SiteSettings }) {
  if (!settings.promo_enabled || !settings.promo_text) return null;
  const inner = (
    <>
      <span>{settings.promo_text}</span>
      {settings.promo_link && <span className="ml-1.5 whitespace-nowrap font-extrabold underline underline-offset-2">Lihat →</span>}
    </>
  );
  return (
    <div className="bg-sun-400 text-ink">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 py-1.5 text-center text-[13px] font-semibold leading-snug sm:py-2 sm:text-sm">
        {settings.promo_link ? (
          settings.promo_link.startsWith("/") ? (
            <Link href={settings.promo_link} className="inline">{inner}</Link>
          ) : (
            <a href={settings.promo_link} target="_blank" rel="noopener noreferrer" className="inline">{inner}</a>
          )
        ) : inner}
      </div>
    </div>
  );
}

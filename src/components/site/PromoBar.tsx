import Link from "next/link";
import type { SiteSettings } from "@/lib/types";

export function PromoBar({ settings }: { settings: SiteSettings }) {
  if (!settings.promo_enabled || !settings.promo_text) return null;
  const inner = (
    <>
      <span>{settings.promo_text}</span>
      {settings.promo_link && <span className="font-extrabold underline underline-offset-2">Lihat →</span>}
    </>
  );
  return (
    <div className="bg-sun-400 text-ink">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 py-2 text-center text-sm font-semibold">
        {settings.promo_link ? (
          settings.promo_link.startsWith("/") ? (
            <Link href={settings.promo_link} className="flex flex-wrap justify-center gap-x-3">{inner}</Link>
          ) : (
            <a href={settings.promo_link} target="_blank" rel="noopener noreferrer" className="flex flex-wrap justify-center gap-x-3">{inner}</a>
          )
        ) : inner}
      </div>
    </div>
  );
}

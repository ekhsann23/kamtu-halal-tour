import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { FloatingWa } from "@/components/site/FloatingWa";
import { PromoBar } from "@/components/site/PromoBar";
import { Analytics } from "@/components/site/Analytics";
import { getPublicArticles, getSettings } from "@/lib/data/cached";
import { generalWaMessage, waLink } from "@/lib/whatsapp";

// Konten diubah dari admin dan harus langsung tampil.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, articles] = await Promise.all([getSettings(), getPublicArticles()]);
  const showArticles = articles.length > 0;
  const wa = waLink(settings, generalWaMessage(settings));
  return (
    <>
      <a href="#konten" className="sr-only-focusable absolute left-2 top-2 z-50 rounded bg-white px-3 py-2 font-semibold">
        Lewati ke konten
      </a>
      <PromoBar settings={settings} />
      <Header brand={settings.brand_name} logoUrl={settings.logo_url} waHref={wa} waDisplay={settings.whatsapp_display} showArticles={showArticles} />
      <main id="konten">{children}</main>
      <Footer settings={settings} showArticles={showArticles} />
      <FloatingWa href={wa} />
      <Analytics />
    </>
  );
}

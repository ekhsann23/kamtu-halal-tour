import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { getSettings } from "@/lib/data/cached";
import { generalWaMessage, waLink } from "@/lib/whatsapp";

// Konten diubah dari admin dan harus langsung tampil.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <Header brand={settings.brand_name} logoUrl={settings.logo_url} waHref={waLink(settings, generalWaMessage(settings))} />
      <main id="konten">{children}</main>
      <Footer settings={settings} />
    </>
  );
}

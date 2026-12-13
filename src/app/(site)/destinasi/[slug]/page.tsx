import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageCard } from "@/components/site/PackageCard";
import { ScheduleList } from "@/components/site/ScheduleList";
import { SimpleContent } from "@/components/site/SimpleContent";
import { WaButton } from "@/components/site/WaButton";
import { JsonLd } from "@/components/site/JsonLd";
import { nextDeparture, scheduleRows } from "@/lib/departures";
import { packageWaLink, waLink } from "@/lib/whatsapp";
import { formatJuta } from "@/lib/format";
import { absoluteUrl, breadcrumbLd, buildDestinations } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const [packages, settings] = await Promise.all([getPublishedPackages(), getSettings()]);
  const dest = buildDestinations(packages, settings).find((d) => d.slug === slug);
  return dest ? { dest, settings } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return { title: "Destinasi tidak ditemukan", robots: { index: false } };
  const { dest } = data;
  const prices = dest.packages.map((p) => p.price_from).filter((x): x is number => x != null);
  const title = dest.page?.seo_title || `Open Trip ${dest.name} — Paket Wisata Halal ${dest.name}`;
  const description =
    dest.page?.seo_description ||
    `Paket open trip ${dest.name} bersama Kamtu Halal Tour: ${dest.packages.length} paket tersedia${prices.length ? `, mulai IDR ${formatJuta(Math.min(...prices))}` : ""}. Lihat jadwal, itinerary, dan fasilitas, lalu konsultasi via WhatsApp.`;
  return {
    title: { absolute: `${title} | Kamtu Halal Tour` },
    description: description.slice(0, 170),
    alternates: { canonical: `/destinasi/${dest.slug}` },
    openGraph: { title, description, url: `/destinasi/${dest.slug}`, type: "website", images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
    // Tanpa konten orisinal dari admin, halaman ini hanya daftar paket → tidak diindeks (hindari thin/duplicate content).
    ...(dest.indexable ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function DestinationPage({ params }: Params) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { dest, settings } = data;
  const rows = scheduleRows(dest.packages);
  const wa = waLink(settings, `${settings.whatsapp_greeting || "Assalamu'alaikum"}\nSaya ingin bertanya tentang open trip ${dest.name}.`);

  return (
    <div className="container-page py-10">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Beranda", path: "/" },
            { name: "Destinasi", path: "/destinasi" },
            { name: `Open trip ${dest.name}`, path: `/destinasi/${dest.slug}` },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `Paket open trip ${dest.name}`,
            itemListElement: dest.packages.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/paket/${p.slug}`), name: p.title })),
          },
        ]}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
        <ol className="flex flex-wrap gap-1">
          <li><Link href="/" className="hover:underline">Beranda</Link> /</li>
          <li><Link href="/destinasi" className="hover:underline">Destinasi</Link> /</li>
          <li aria-current="page" className="font-semibold text-ink">Open trip {dest.name}</li>
        </ol>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold text-brand-800 md:text-4xl">Open trip {dest.name}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        {dest.packages.length} paket {settings.brand_name} dengan tujuan {dest.name}. Bandingkan jadwal, harga, dan fasilitas, lalu konsultasikan langsung dengan tim kami.
      </p>

      {dest.page?.intro && (
        <div className="mt-6 max-w-3xl text-slate-800"><SimpleContent text={dest.page.intro} /></div>
      )}

      <section aria-labelledby="h-dpkg" className="mt-10">
        <h2 id="h-dpkg" className="text-2xl font-extrabold text-brand-800">Paket open trip {dest.name}</h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {dest.packages.map((p) => (
            <li key={p.id} className="flex"><PackageCard pkg={p} headingLevel={3} waHref={packageWaLink(settings, p, nextDeparture(p))} /></li>
          ))}
        </ul>
      </section>

      {rows.length > 0 && (
        <section aria-labelledby="h-djadwal" className="mt-12">
          <h2 id="h-djadwal" className="text-2xl font-extrabold text-brand-800">Jadwal keberangkatan ke {dest.name}</h2>
          <div className="mt-6"><ScheduleList rows={rows} settings={settings} caption={`Jadwal open trip ${dest.name}`} /></div>
        </section>
      )}

      <section className="mt-12 rounded-3xl bg-brand-50 p-6 md:p-8">
        <h2 className="text-2xl font-extrabold text-brand-800">Konsultasi open trip {dest.name}</h2>
        <p className="mt-2 max-w-xl text-slate-700">Tanyakan ketersediaan kursi, itinerary, dan rincian biaya kepada tim {settings.brand_name}.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <WaButton href={wa} label="Tanya via WhatsApp" className="btn btn-wa" fallbackHref="/kontak" fallbackLabel="Hubungi kami" />
          <Link href="/paket" className="btn btn-outline">Semua paket</Link>
        </div>
      </section>
    </div>
  );
}

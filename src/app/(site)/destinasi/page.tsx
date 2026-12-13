import type { Metadata } from "next";
import Link from "next/link";
import { Img } from "@/components/site/Img";
import { isDefaultIllustration, packageCover } from "@/lib/brand-photos";
import { getPublishedPackages, getSettings } from "@/lib/data/cached";
import { buildDestinations } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [packages, settings] = await Promise.all([getPublishedPackages(), getSettings()]);
  const list = buildDestinations(packages, settings);
  return {
    title: "Destinasi Open Trip Halal",
    description: `Destinasi open trip halal Kamtu Halal Tour${list.length ? `: ${list.map((d) => d.name).join(", ")}` : ""}. Lihat paket dan jadwal keberangkatan per negara.`.slice(0, 170),
    alternates: { canonical: "/destinasi" },
    ...(list.some((d) => d.indexable) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function DestinationsIndex() {
  const [packages, settings] = await Promise.all([getPublishedPackages(), getSettings()]);
  const list = buildDestinations(packages, settings);
  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Destinasi</p>
      <h1 className="page-title">Destinasi open trip</h1>
      <p className="page-lead">Negara tujuan dari paket {settings.brand_name} yang sedang dibuka.</p>
      {list.length ? (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => (
            <li key={d.slug} className="card group relative overflow-hidden p-2 transition hover:-translate-y-0.5 hover:shadow-[0_24px_40px_-26px_rgb(7_61_46/0.45)]">
              {(
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-100">
                  <Img src={packageCover({ cover_image: d.packages.find((p) => !isDefaultIllustration(p.cover_image))?.cover_image || "", cover_alt: "", destinations: [d.name] }).src} alt="" sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                </div>
              )}
              <div className="px-3 pb-3 pt-4">
                <h2 className="text-xl text-brand-900"><Link href={`/destinasi/${d.slug}`} className="after:absolute after:inset-0">Open trip {d.name}</Link></h2>
                <p className="mt-1 text-sm text-slate-600">{d.packages.length} paket tersedia</p>
                <span className="mt-3 inline-block font-semibold text-brand-700">Lihat paket →</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card mt-8 p-6 text-slate-600">Belum ada paket yang dibuka. <Link href="/kontak" className="font-semibold text-brand-700 underline">Hubungi kami</Link> untuk info jadwal terbaru.</p>
      )}
    </div>
  );
}

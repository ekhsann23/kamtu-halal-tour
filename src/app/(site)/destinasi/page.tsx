import type { Metadata } from "next";
import Link from "next/link";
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
    <div className="container-page py-10">
      <h1 className="text-3xl font-extrabold text-brand-800 md:text-4xl">Destinasi open trip</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Negara tujuan dari paket {settings.brand_name} yang sedang dibuka.</p>
      {list.length ? (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => (
            <li key={d.slug} className="card relative p-5">
              <h2 className="text-lg font-bold"><Link href={`/destinasi/${d.slug}`} className="after:absolute after:inset-0">Open trip {d.name}</Link></h2>
              <p className="mt-1 text-sm text-slate-600">{d.packages.length} paket tersedia</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card mt-8 p-6 text-slate-600">Belum ada paket yang dibuka. <Link href="/kontak" className="font-semibold text-brand-700 underline">Hubungi kami</Link> untuk info jadwal terbaru.</p>
      )}
    </div>
  );
}

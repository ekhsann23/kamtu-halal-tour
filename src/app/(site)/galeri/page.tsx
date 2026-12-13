import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { GalleryGrid } from "@/components/site/GalleryGrid";

export const metadata: Metadata = {
  title: "Galeri Destinasi",
  description: "Galeri foto destinasi dan momen perjalanan open trip halal Kamtu Halal Tour ke Brunei, Asia, dan Eropa bersama tour leader.",
  alternates: { canonical: "/galeri" },
};

export default async function GalleryPage() {
  const items = (await repo().listGallery()).filter((g) => g.is_published);
  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Galeri</p>
      <h1 className="page-title">Galeri destinasi</h1>
      {items.length ? <div className="mt-6"><GalleryGrid items={items} /></div> : <p className="card mt-6 p-6 text-slate-600">Galeri segera diperbarui.</p>}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/cached";
import { SimpleContent } from "@/components/site/SimpleContent";

export const metadata: Metadata = {
  title: "Ketentuan Pembayaran & Pembatalan",
  description: "Ketentuan pembayaran, pelunasan, dan pembatalan open trip Kamtu Halal Tour.",
  alternates: { canonical: "/ketentuan" },
};

export default async function TermsPage() {
  const s = await getSettings();
  return (
    <div className="container-page max-w-3xl py-12 md:py-16">
      <p className="eyebrow">Ketentuan</p>
      <h1 className="page-title">Ketentuan pembayaran & pembatalan</h1>
      <p className="page-lead">Ketentuan umum ini berlaku untuk semua paket kecuali disebutkan lain di halaman paket.</p>
      <section aria-labelledby="h-bayar" className="mt-8">
        <h2 id="h-bayar" className="section-title">Pembayaran</h2>
        <div className="mt-3 text-slate-800">{s.payment_policy ? <SimpleContent text={s.payment_policy} /> : <p>Hubungi kami untuk ketentuan pembayaran.</p>}</div>
      </section>
      <section aria-labelledby="h-batal" className="mt-8">
        <h2 id="h-batal" className="section-title">Pembatalan & pengembalian dana</h2>
        <div className="mt-3 text-slate-800">{s.cancellation_policy ? <SimpleContent text={s.cancellation_policy} /> : <p>Hubungi kami untuk ketentuan pembatalan.</p>}</div>
      </section>
      {s.price_disclaimer && <p className="soft-panel mt-10 text-sm text-slate-700">{s.price_disclaimer}</p>}
      <p className="mt-6 text-sm text-slate-600">Lihat juga <Link href="/kebijakan-privasi" className="font-semibold text-brand-700 underline">kebijakan privasi</Link> dan <Link href="/faq" className="font-semibold text-brand-700 underline">FAQ</Link>.</p>
    </div>
  );
}

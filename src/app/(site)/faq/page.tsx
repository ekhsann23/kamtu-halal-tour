import type { Metadata } from "next";
import Link from "next/link";
import { repo } from "@/lib/data";
import { getSettings } from "@/lib/data/cached";
import { FaqList } from "@/components/site/FaqList";
import { WaButton } from "@/components/site/WaButton";
import { generalWaMessage, waLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Pertanyaan Umum (FAQ)",
  description: "Jawaban atas pertanyaan yang sering diajukan seputar open trip Kamtu Halal Tour.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const [faqs, settings] = await Promise.all([repo().listFaqs(), getSettings()]);
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-3xl font-extrabold text-brand-800">Pertanyaan umum</h1>
      {faqs.length ? <div className="mt-6"><FaqList faqs={faqs} /></div> : <p className="card mt-6 p-6 text-slate-600">Belum ada FAQ. Silakan tanyakan langsung kepada tim kami.</p>}
      <div className="mt-8 rounded-2xl bg-brand-50 p-6">
        <p className="font-bold">Pertanyaan Anda belum terjawab?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <WaButton href={waLink(settings, generalWaMessage(settings))} label="Tanya via WhatsApp" className="btn btn-wa" />
          <Link href="/kontak" className="btn btn-outline">Kirim pesan</Link>
        </div>
      </div>
    </div>
  );
}

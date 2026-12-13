import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data/cached";
import { SimpleContent } from "@/components/site/SimpleContent";
import { Steps } from "@/components/site/Steps";
import { WaButton } from "@/components/site/WaButton";
import { MosqueIcon, UsersIcon } from "@/components/site/icons";
import { generalWaMessage, waLink } from "@/lib/whatsapp";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: `Tentang ${s.brand_name}`,
    description: `Profil ${s.brand_name}, proses perjalanan, layanan wisata halal, dan pendampingan selama trip.`,
    alternates: { canonical: "/tentang" },
  };
}

export default async function AboutPage() {
  const s = await getSettings();
  const wa = waLink(s, generalWaMessage(s));
  return (
    <>
      <section className="px-3 pt-3 sm:px-5 sm:pt-5">
       <div className="mx-auto max-w-[87rem] rounded-[1.75rem] bg-cream sm:rounded-[2rem]">
        <div className="container-page max-w-4xl py-12 md:py-20">
          <p className="eyebrow">Tentang kami</p>
          <h1 className="page-title">Tentang {s.brand_name}</h1>
          {s.company_profile && <div className="mt-5 text-lg leading-relaxed text-slate-700"><SimpleContent text={s.company_profile} /></div>}
          {(s.company_legal_name || s.company_license) && (
            <dl className="card mt-6 grid gap-3 p-5 sm:grid-cols-2">
              {s.company_legal_name && <div><dt className="text-sm text-slate-600">Nama perusahaan</dt><dd className="font-semibold text-brand-900">{s.company_legal_name}</dd></div>}
              {s.company_license && <div><dt className="text-sm text-slate-600">Izin usaha</dt><dd className="font-semibold text-brand-900">{s.company_license}</dd></div>}
            </dl>
          )}
        </div>
       </div>
      </section>

      {s.travel_process.length > 0 && (
        <section aria-labelledby="h-proses" className="container-page py-14 md:py-20">
          <p className="eyebrow">Proses</p>
          <h2 id="h-proses" className="section-title mt-3">Proses perjalanan bersama kami</h2>
          <div className="mt-8"><Steps steps={s.travel_process} tone="brand" /></div>
        </section>
      )}

      <section className="container-page grid gap-6 pb-14 md:grid-cols-2 md:pb-20">
        {s.halal_service_info && (
          <div className="card p-6" aria-labelledby="h-halal" role="region">
            <h2 id="h-halal" className="flex items-center gap-3 text-xl text-brand-900"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50"><MosqueIcon className="h-6 w-6 text-brand-700" /></span> Layanan wisata halal</h2>
            <div className="mt-4 leading-relaxed text-slate-600"><SimpleContent text={s.halal_service_info} /></div>
          </div>
        )}
        {s.assistance_info && (
          <div className="card p-6" aria-labelledby="h-damping" role="region">
            <h2 id="h-damping" className="flex items-center gap-3 text-xl text-brand-900"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50"><UsersIcon className="h-6 w-6 text-brand-700" /></span> Fasilitas & pendampingan</h2>
            <div className="mt-4 leading-relaxed text-slate-600"><SimpleContent text={s.assistance_info} /></div>
          </div>
        )}
      </section>

      <section className="container-page pb-16">
        <div className="rounded-[2rem] bg-brand-800 p-8 text-white md:p-12">
          <h2 className="text-2xl md:text-3xl">Informasi penting sebelum mendaftar</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            <li><Link href="/ketentuan" className="btn btn-ghost btn-sm">Pembayaran & pembatalan</Link></li>
            <li><Link href="/faq" className="btn btn-ghost btn-sm">FAQ</Link></li>
            <li><Link href="/kebijakan-privasi" className="btn btn-ghost btn-sm">Kebijakan privasi</Link></li>
            <li><Link href="/kontak" className="btn btn-ghost btn-sm">Kontak resmi</Link></li>
          </ul>
          <div className="mt-6"><WaButton href={wa} label="Konsultasi via WhatsApp" className="btn btn-gold gap-2" /></div>
        </div>
      </section>
    </>
  );
}

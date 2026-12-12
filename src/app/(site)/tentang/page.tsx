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
      <section className="bg-brand-50">
        <div className="container-page max-w-4xl py-12">
          <h1 className="text-3xl font-extrabold text-brand-800 md:text-4xl">Tentang {s.brand_name}</h1>
          {s.company_profile && <div className="mt-4 text-lg text-slate-800"><SimpleContent text={s.company_profile} /></div>}
          {(s.company_legal_name || s.company_license) && (
            <dl className="card mt-6 grid gap-3 p-5 sm:grid-cols-2">
              {s.company_legal_name && <div><dt className="text-sm text-slate-500">Nama perusahaan</dt><dd className="font-bold">{s.company_legal_name}</dd></div>}
              {s.company_license && <div><dt className="text-sm text-slate-500">Izin usaha</dt><dd className="font-bold">{s.company_license}</dd></div>}
            </dl>
          )}
        </div>
      </section>

      {s.travel_process.length > 0 && (
        <section aria-labelledby="h-proses" className="container-page py-12">
          <h2 id="h-proses" className="text-2xl font-extrabold text-brand-800 md:text-3xl">Proses perjalanan bersama kami</h2>
          <div className="mt-6"><Steps steps={s.travel_process} tone="brand" /></div>
        </section>
      )}

      <section className="container-page grid gap-6 pb-12 md:grid-cols-2">
        {s.halal_service_info && (
          <div className="card p-6" aria-labelledby="h-halal" role="region">
            <h2 id="h-halal" className="flex items-center gap-2 text-xl font-extrabold text-brand-800"><MosqueIcon className="h-6 w-6 text-leaf-600" /> Layanan wisata halal</h2>
            <div className="mt-3 text-slate-700"><SimpleContent text={s.halal_service_info} /></div>
          </div>
        )}
        {s.assistance_info && (
          <div className="card p-6" aria-labelledby="h-damping" role="region">
            <h2 id="h-damping" className="flex items-center gap-2 text-xl font-extrabold text-brand-800"><UsersIcon className="h-6 w-6 text-brand-600" /> Fasilitas & pendampingan</h2>
            <div className="mt-3 text-slate-700"><SimpleContent text={s.assistance_info} /></div>
          </div>
        )}
      </section>

      <section className="container-page">
        <div className="rounded-3xl bg-brand-700 p-8 text-white">
          <h2 className="text-2xl font-extrabold">Informasi penting sebelum mendaftar</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            <li><Link href="/ketentuan" className="btn btn-light btn-sm">Pembayaran & pembatalan</Link></li>
            <li><Link href="/faq" className="btn btn-light btn-sm">FAQ</Link></li>
            <li><Link href="/kebijakan-privasi" className="btn btn-light btn-sm">Kebijakan privasi</Link></li>
            <li><Link href="/kontak" className="btn btn-light btn-sm">Kontak resmi</Link></li>
          </ul>
          <div className="mt-6"><WaButton href={wa} label="Konsultasi via WhatsApp" className="btn btn-wa" /></div>
        </div>
      </section>
    </>
  );
}

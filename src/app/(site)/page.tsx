import Link from "next/link";
import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { getPublishedPackages, getSettings } from "@/lib/data/cached";
import { PackageCard } from "@/components/site/PackageCard";
import { Img } from "@/components/site/Img";
import { WaButton } from "@/components/site/WaButton";
import { Marked } from "@/components/site/Marked";
import { generalWaMessage, waLink } from "@/lib/whatsapp";
import { CheckIcon } from "@/components/site/icons";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { absolute: s.site_title },
    description: s.hero_subtitle,
    alternates: { canonical: "/" },
    openGraph: { title: s.site_title, description: s.hero_subtitle, url: "/" },
  };
}

export default async function HomePage() {
  const r = repo();
  const [settings, packages, faqs, testimonials, articles] = await Promise.all([
    getSettings(),
    getPublishedPackages(),
    r.listFaqs(),
    r.listTestimonials(),
    r.listArticles(),
  ]);
  const promoted = packages.filter((p) => p.is_promoted);
  const featured = (promoted.length ? promoted : packages).slice(0, 6);
  const wa = waLink(settings, generalWaMessage(settings));

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-brand-700 text-white">
        <div className="absolute inset-0 -z-10">
          <Img src={settings.hero_image} alt="" sizes="100vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/90 via-brand-800/70 to-brand-700/10" />
        <div className="container-page py-16 md:py-24">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">#LiburanNyaman · #SholatTerjaga</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight md:text-6xl">{settings.hero_title}</h1>
          {settings.hero_subtitle && <p className="mt-4 max-w-xl text-lg text-brand-50 md:text-xl">{settings.hero_subtitle}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/paket" className="btn bg-sun-400 text-ink hover:bg-sun-300">Lihat Paket</Link>
            <WaButton href={wa} label="Tanya via WhatsApp" className="btn btn-wa" fallbackLabel="Hubungi Kami" />
          </div>
          {settings.hero_badges.length > 0 && (
            <div className="mt-8">
              <p className="text-sm font-semibold text-brand-100">Destinasi unggulan</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {settings.hero_badges.map((b) => (
                  <li key={b}>
                    <Link href={`/paket?q=${encodeURIComponent(b)}`} className="inline-block rounded-full border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
                      {b}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* PAKET UNGGULAN */}
      <section aria-labelledby="h-paket" className="container-page py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="h-paket" className="text-3xl font-extrabold text-brand-800">Paket pilihan</h2>
            <p className="mt-1 text-slate-600">Jadwal keberangkatan terdekat yang sedang kami buka.</p>
          </div>
          <Link href="/paket" className="font-bold text-brand-700 underline underline-offset-4">Semua paket →</Link>
        </div>
        {featured.length ? (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <li key={p.id} className="flex"><PackageCard pkg={p} /></li>
            ))}
          </ul>
        ) : (
          <p className="card mt-8 p-6 text-slate-600">Paket baru segera hadir. Hubungi kami untuk info jadwal terbaru.</p>
        )}
      </section>

      {/* KEUNGGULAN */}
      {settings.highlights.length > 0 && (
        <section aria-labelledby="h-why" className="bg-brand-50 py-14">
          <div className="container-page">
            <h2 id="h-why" className="text-3xl font-extrabold text-brand-800">Kenapa berangkat bersama {settings.brand_name}?</h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {settings.highlights.map((h) => (
                <li key={h.title} className="card p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-leaf-500 text-white"><CheckIcon /></span>
                  <h3 className="mt-3 text-lg font-bold">{h.title}</h3>
                  <p className="mt-1 text-slate-700"><Marked text={h.description} /></p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* CARA DAFTAR */}
      <section aria-labelledby="h-steps" className="container-page py-14">
        <h2 id="h-steps" className="text-3xl font-extrabold text-brand-800">Cara mendaftar</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ["Pilih paket", "Bandingkan tanggal, harga, dan fasilitas di halaman paket."],
            ["Tanya atau isi formulir", "Chat via WhatsApp atau isi formulir minat di halaman paket."],
            ["Tim kami menghubungi", "Kami jelaskan ketersediaan kursi dan langkah pendaftaran berikutnya."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-500 text-lg font-extrabold text-white">{i + 1}</span>
              <div>
                <h3 className="text-lg font-bold">{t}</h3>
                <p className="text-slate-700">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* TESTIMONI — hanya tampil bila ada testimoni nyata yang diterbitkan admin */}
      {testimonials.length > 0 && (
        <section aria-labelledby="h-testi" className="bg-brand-50 py-14">
          <div className="container-page">
            <h2 id="h-testi" className="text-3xl font-extrabold text-brand-800">Cerita jamaah</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {testimonials.map((t) => (
                <li key={t.id} className="card p-5">
                  <blockquote className="text-slate-700">“{t.content}”</blockquote>
                  <p className="mt-3 font-bold">{t.name}</p>
                  <p className="text-sm text-slate-500">{[t.origin, t.trip].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ARTIKEL */}
      {articles.length > 0 && (
        <section aria-labelledby="h-art" className="container-page py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="h-art" className="text-3xl font-extrabold text-brand-800">Panduan perjalanan</h2>
            <Link href="/artikel" className="font-bold text-brand-700 underline underline-offset-4">Semua artikel →</Link>
          </div>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {articles.slice(0, 3).map((a) => (
              <li key={a.id} className="card relative overflow-hidden">
                <div className="relative aspect-[16/9] bg-brand-100"><Img src={a.cover_image} alt={a.cover_alt} sizes="(max-width: 768px) 100vw, 33vw" /></div>
                <div className="p-5">
                  <h3 className="font-bold"><Link href={`/artikel/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h3>
                  {a.published_at && <p className="mt-1 text-sm text-slate-500">{formatDate(a.published_at.slice(0, 10))}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section aria-labelledby="h-faq" className="container-page py-14">
          <h2 id="h-faq" className="text-3xl font-extrabold text-brand-800">Pertanyaan umum</h2>
          <div className="mt-6 max-w-3xl space-y-3">
            {faqs.map((f) => (
              <details key={f.id} className="card group p-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-bold">
                  {f.question}
                  <span aria-hidden="true" className="text-2xl text-brand-600 transition group-open:rotate-45">+</span>
                </summary>
                <div className="px-5 pb-5 text-slate-700"><Marked text={f.answer} /></div>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-page">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 p-8 text-white md:p-12">
          <h2 className="text-2xl font-extrabold md:text-3xl">Masih bingung pilih paket?</h2>
          <p className="mt-2 max-w-xl text-brand-50">Ceritakan rencana Anda — jumlah peserta, waktu cuti, dan destinasi impian. Tim kami bantu carikan pilihan yang pas.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <WaButton href={wa} label="Konsultasi via WhatsApp" className="btn btn-wa" />
            <Link href="/kontak" className="btn btn-light">Kirim pesan</Link>
          </div>
        </div>
      </section>
    </>
  );
}

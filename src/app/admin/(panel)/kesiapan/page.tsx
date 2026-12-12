import Link from "next/link";
import { repo } from "@/lib/data";
import { waNumber } from "@/lib/whatsapp";
import { GapList } from "@/components/admin/GapList";
import { articleGaps, faqGaps, packageGaps, settingsGaps, type Gap } from "@/lib/public-content";

export const metadata = { title: "Kesiapan konten" };

const ORDER: Gap["level"][] = ["kritis", "penting", "opsional"];

export default async function ReadinessPage() {
  const r = repo();
  const [packages, settings, articles, faqs, testimonials] = await Promise.all([
    r.listPackages({ includeUnpublished: true }),
    r.getSettings(),
    r.listArticles({ includeUnpublished: true }),
    r.listFaqs({ includeUnpublished: true }),
    r.listTestimonials({ includeUnpublished: true }),
  ]);
  const live = packages.filter((p) => p.status === "published");
  const gaps = [
    ...settingsGaps(settings, Boolean(waNumber(settings))),
    ...live.flatMap(packageGaps),
    ...faqGaps(faqs),
    ...articleGaps(articles),
  ].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level));
  const count = (l: Gap["level"]) => gaps.filter((g) => g.level === l).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800">Kesiapan konten</h1>
        <p className="mt-1 max-w-3xl text-slate-700">
          Daftar data yang masih perlu dilengkapi atau dikonfirmasi sebelum iklan berjalan. Teks bertanda
          <strong> [PERLU DIKONFIRMASI]</strong>, itinerary contoh, dan artikel berlabel <strong>[CONTOH]</strong> otomatis
          <strong> disembunyikan</strong> dari pengunjung; isi data aslinya untuk menampilkannya. Jangan mengisi angka, alamat,
          ulasan, atau sertifikasi yang belum pasti.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        <li className="card p-4"><p className="text-sm text-slate-600">Kritis (memengaruhi iklan)</p><p className="text-3xl font-extrabold text-red-700">{count("kritis")}</p></li>
        <li className="card p-4"><p className="text-sm text-slate-600">Penting</p><p className="text-3xl font-extrabold text-amber-700">{count("penting")}</p></li>
        <li className="card p-4"><p className="text-sm text-slate-600">Opsional</p><p className="text-3xl font-extrabold">{count("opsional")}</p></li>
      </ul>
      <section className="card p-5" aria-labelledby="h-gaps">
        <h2 id="h-gaps" className="font-extrabold">Yang perlu dilengkapi ({gaps.length})</h2>
        {gaps.length ? <div className="mt-3"><GapList gaps={gaps} /></div> : <p className="mt-2 text-leaf-600">Semua data penting sudah lengkap.</p>}
      </section>
      <section className="card p-5 text-sm text-slate-700" aria-labelledby="h-trust">
        <h2 id="h-trust" className="font-extrabold text-ink">Bukti kepercayaan</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Testimoni terbit: <strong>{testimonials.filter((t) => t.is_published).length}</strong>. Hanya terbitkan testimoni nyata yang sudah diizinkan peserta (<Link href="/admin/testimoni" className="text-brand-700 underline">kelola</Link>).</li>
          <li>Nomor izin usaha & nama badan usaha tampil hanya bila diisi di <Link href="/admin/pengaturan" className="text-brand-700 underline">Pengaturan</Link>.</li>
          <li>Galeri: unggah foto perjalanan milik Kamtu atau foto berlisensi bebas (<Link href="/admin/galeri" className="text-brand-700 underline">kelola</Link>).</li>
        </ul>
      </section>
    </div>
  );
}

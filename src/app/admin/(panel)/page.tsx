import Link from "next/link";
import { repo } from "@/lib/data";
import { waNumber } from "@/lib/whatsapp";
import { CONFIRM } from "@/lib/types";
import { upcomingDepartures } from "@/lib/departures";

export default async function Dashboard() {
  const r = repo();
  const [packages, leads, settings, articles] = await Promise.all([r.listPackages({ includeUnpublished: true }), r.listLeads(), r.getSettings(), r.listArticles({ includeUnpublished: true })]);
  const published = packages.filter((p) => p.status === "published").length;
  const newLeads = leads.filter((l) => l.status === "baru").length;
  const needConfirm = packages.filter((p) => JSON.stringify(p).includes(CONFIRM) && p.status !== "archived");
  const todo = [
    !waNumber(settings) && { text: "Nomor WhatsApp belum diatur — tombol WhatsApp diarahkan ke formulir.", href: "/admin/pengaturan" },
    !settings.address && { text: "Alamat kantor belum diisi (opsional, tidak ditampilkan bila kosong).", href: "/admin/pengaturan" },
    needConfirm.length > 0 && { text: `${needConfirm.length} paket masih memuat penanda ${CONFIRM}.`, href: "/admin/paket" },
    packages.some((p) => p.status === "published" && upcomingDepartures(p).length === 0) && { text: "Ada paket terbit tanpa jadwal keberangkatan mendatang.", href: "/admin/jadwal" },
    packages.some((p) => p.departures.some((d) => !d.status || !d.status_verified)) && { text: "Ada jadwal yang statusnya belum diisi/diverifikasi (status tidak ditampilkan di situs).", href: "/admin/jadwal" },
    [settings.payment_policy, settings.cancellation_policy, settings.company_profile].some((x) => x.includes(CONFIRM)) && { text: `Profil perusahaan atau kebijakan pembayaran/pembatalan masih memuat ${CONFIRM}.`, href: "/admin/pengaturan" },
    packages.some((p) => p.itinerary_is_sample && p.status === "published") && { text: "Ada paket terbit dengan itinerary contoh.", href: "/admin/paket" },
    articles.some((a) => a.title.startsWith("[CONTOH]") && a.status === "published") && { text: "Artikel contoh masih terbit.", href: "/admin/artikel" },
  ].filter(Boolean) as { text: string; href: string }[];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-brand-800">Dasbor</h1>
      <ul className="grid gap-4 sm:grid-cols-3">
        <li className="card p-5"><p className="text-sm text-slate-600">Paket terbit</p><p className="text-3xl font-extrabold">{published}</p><p className="text-xs text-slate-500">dari {packages.length} paket</p></li>
        <li className="card p-5"><p className="text-sm text-slate-600">Data minat baru</p><p className="text-3xl font-extrabold text-accent-600">{newLeads}</p><p className="text-xs text-slate-500">dari {leads.length} total</p></li>
        <li className="card p-5"><p className="text-sm text-slate-600">Artikel</p><p className="text-3xl font-extrabold">{articles.length}</p></li>
      </ul>
      {todo.length > 0 && (
        <section className="card p-5" aria-labelledby="todo">
          <h2 id="todo" className="font-extrabold">Perlu dilengkapi</h2>
          <ul className="mt-3 space-y-2">
            {todo.map((t) => (
              <li key={t.text}><Link href={t.href} className="text-brand-700 underline">{t.text}</Link></li>
            ))}
          </ul>
        </section>
      )}
      <section className="card p-5" aria-labelledby="recent">
        <div className="flex items-center justify-between">
          <h2 id="recent" className="font-extrabold">Data minat terbaru</h2>
          <Link href="/admin/minat" className="text-sm font-semibold text-brand-700 underline">Semua</Link>
        </div>
        {leads.length ? (
          <ul className="mt-3 divide-y">
            {leads.slice(0, 5).map((l) => (
              <li key={l.id} className="py-2 text-sm">
                <span className="font-semibold">{l.name}</span> — {l.package_title || (l.kind === "kontak" ? "Pesan kontak" : "Belum memilih paket")}
                <span className="text-slate-500"> · {new Date(l.created_at).toLocaleString("id-ID")}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-600">Belum ada data minat.</p>
        )}
      </section>
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/paket/baru" className="btn btn-primary">+ Paket baru</Link>
        <Link href="/admin/artikel/baru" className="btn btn-outline">+ Artikel baru</Link>
      </div>
    </div>
  );
}

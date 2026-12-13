import { PageHeader } from "@/components/admin/PageHeader";
import Link from "next/link";
import Image from "next/image";
import { repo } from "@/lib/data";
import { posterDrafts } from "@/data/poster-drafts";
import { formatDateRange, formatIDR } from "@/lib/format";
import { getDataMode } from "@/config/site";
import { StatusBadge } from "@/components/admin/ui";
import { importPostersAction } from "../../actions";
import umrahGaruda from "@/data/poster-import/umrah-premium-comfort-garuda-2027.webp";
import umrahOman from "@/data/poster-import/umrah-premium-comfort-oman-air-2027.webp";
import korea from "@/data/poster-import/south-korea-brunei-batch-2-jan-2027.webp";
import brunei from "@/data/poster-import/brunei-darussalam-jan-feb-2027.webp";
import uk from "@/data/poster-import/united-kingdom-brunei-maret-2027.webp";

export const metadata = { title: "Impor draf dari poster" };

const THUMBS: Record<string, typeof uk> = {
  "umrah-garuda": umrahGaruda,
  "umrah-oman": umrahOman,
  "korea-brunei": korea,
  "brunei-jan-feb": brunei,
  "uk-brunei-maret": uk,
};

const LABEL = { dibuat: "Draf dibuat & poster terunggah", "sudah-ada": "Sudah ada — tidak ditimpa", gagal: "Gagal" } as const;

export default async function ImportPostersPage({ searchParams }: { searchParams: Promise<{ h?: string | string[] }> }) {
  const sp = await searchParams;
  const results = (Array.isArray(sp.h) ? sp.h : sp.h ? [sp.h] : []).map((h) => {
    const [key, outcome, ...msg] = h.split(":");
    return { key, outcome: outcome as keyof typeof LABEL, message: msg.join(":") };
  });
  const r = repo();
  const existing = await Promise.all(posterDrafts.map((d) => r.getPackageBySlug(d.pkg.slug, { includeUnpublished: true })));
  const pending = existing.filter((x) => !x).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Impor draf dari poster"
        description={<>
          Membuat paket <strong>draf</strong> dari 5 poster Kamtu dan mengunggah posternya ke penyimpanan situs
          ({getDataMode() === "supabase" ? "Supabase Storage, bucket media" : "folder lokal data/uploads"}). Hanya data yang tertulis di poster
          yang diisi; sisanya masuk <strong>Daftar tinjauan</strong>. Paket lama tidak diubah atau ditimpa, dan tidak ada yang terbit otomatis.
          Poster disembunyikan dari publik sampai Anda menyetujuinya.
        </>}
      />

      {results.length > 0 && (
        <section role="status" className="card p-4" aria-label="Hasil impor">
          <ul className="space-y-1 text-sm">
            {results.map((x) => {
              const d = posterDrafts.find((p) => p.key === x.key);
              return (
                <li key={x.key} className={x.outcome === "gagal" ? "text-red-800" : "text-slate-800"}>
                  <strong>{d?.pkg.title ?? x.key}:</strong> {LABEL[x.outcome] ?? x.outcome}{x.message ? ` — ${x.message}` : ""}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {pending > 1 && (
        <form action={importPostersAction}>
          <input type="hidden" name="key" value="semua" />
          <button className="btn btn-primary">Impor {pending} poster yang belum ada sebagai draf</button>
        </form>
      )}

      <ul className="grid gap-5 lg:grid-cols-2">
        {posterDrafts.map((d, i) => {
          const pkg = existing[i];
          const deps = d.pkg.departures;
          return (
            <li key={d.key} className="card flex flex-col gap-4 p-4 sm:flex-row" data-testid="poster-row">
              <Image src={THUMBS[d.key]} alt={d.posterAlt} className="h-44 w-auto shrink-0 self-start rounded-lg border object-cover" sizes="140px" />
              <div className="min-w-0 flex-1 text-sm">
                <h2 className="text-base font-extrabold text-ink">{d.pkg.title}</h2>
                <p className="mt-1 text-slate-600">{d.pkg.cities.join(" · ")}</p>
                <p className="mt-1 flex flex-wrap gap-x-2"><strong>{formatIDR(d.pkg.price_from)}</strong>{d.pkg.price_original ? <span className="text-slate-500 line-through">{formatIDR(d.pkg.price_original)}</span> : null}</p>
                <ul className="mt-1 text-slate-700">{deps.map((x) => <li key={x.id}>{formatDateRange(x.start_date, x.end_date)}</li>)}</ul>
                <p className="mt-1 text-slate-600">{d.reviews.length} catatan tinjauan</p>
                <div className="mt-3">
                  {pkg ? (
                    <p className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={pkg.status} />
                      <Link href={`/admin/paket/${pkg.id}`} className="font-semibold text-brand-700 underline">Tinjau & edit</Link>
                      <Link href={`/admin/paket/${pkg.id}/pratinjau?tampilan=ponsel`} className="font-semibold text-brand-700 underline">Pratinjau ponsel</Link>
                    </p>
                  ) : (
                    <form action={importPostersAction}>
                      <input type="hidden" name="key" value={d.key} />
                      <button className="btn btn-outline btn-sm">Impor sebagai draf</button>
                    </form>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

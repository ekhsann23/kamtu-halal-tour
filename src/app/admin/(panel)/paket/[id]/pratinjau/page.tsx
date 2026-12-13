import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { PackageDetail } from "@/components/site/PackageDetail";
import { StatusBadge } from "@/components/admin/ui";
import { GapList } from "@/components/admin/GapList";
import { ReviewPanel } from "@/components/admin/ReviewPanel";
import { packageGaps, pendingPackageTopics, publicPackage, publicSettings } from "@/lib/public-content";
import { setPackageStatusAction } from "../../../../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tampilan?: string; perlu_konfirmasi?: string }> };

export default async function PreviewPackage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const mobile = sp.tampilan === "ponsel";
  const r = repo();
  const [pkg, settings, all, reviews] = await Promise.all([r.getPackageById(id), r.getSettings(), r.listPackages(), r.listReviewItems(id)]);
  if (!pkg) notFound();
  const gaps = packageGaps(pkg);
  const open = reviews.filter((x) => !x.done).length;
  const hiddenImages = pkg.gallery.filter((g) => !g.is_public).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sun-300 p-4">
        <p className="font-bold">Pratinjau versi tersimpan <StatusBadge status={pkg.status} /></p>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Ukuran layar pratinjau" className="flex rounded-full bg-white/70 p-1">
            <Link role="tab" aria-selected={!mobile} href={`/admin/paket/${pkg.id}/pratinjau`} className={`rounded-full px-4 py-1.5 text-sm font-bold ${!mobile ? "bg-white shadow" : ""}`}>Desktop</Link>
            <Link role="tab" aria-selected={mobile} href={`/admin/paket/${pkg.id}/pratinjau?tampilan=ponsel`} className={`rounded-full px-4 py-1.5 text-sm font-bold ${mobile ? "bg-white shadow" : ""}`}>Ponsel</Link>
          </div>
          <Link href={`/admin/paket/${pkg.id}`} className="btn btn-outline btn-sm">Kembali ke editor</Link>
        </div>
      </div>

      {pkg.status !== "published" && (
        <form action={setPackageStatusAction} className="card flex flex-wrap items-center gap-3 p-4">
          <input type="hidden" name="id" value={pkg.id} />
          <input type="hidden" name="status" value="published" />
          {open > 0 && (
            <label className="flex items-start gap-2 text-sm text-amber-900">
              <input type="checkbox" name="confirm_reviewed" value="1" className="mt-0.5 h-5 w-5 accent-brand-700" />
              <span><strong>Saya sudah meninjau data paket ini</strong> ({open} catatan tinjauan belum dicentang).</span>
            </label>
          )}
          <button className="btn btn-primary btn-sm">Terbitkan sekarang</button>
          {sp.perlu_konfirmasi && <p role="alert" className="w-full text-sm font-semibold text-red-700">Belum diterbitkan: centang konfirmasi peninjauan terlebih dahulu.</p>}
        </form>
      )}

      <div className="card p-4">
        <p className="text-sm text-slate-700">
          Pratinjau ini sama persis dengan yang dilihat pengunjung. Teks bertanda <strong>[PERLU DIKONFIRMASI]</strong>, itinerary contoh,
          dan gambar yang tidak dicentang &quot;Tampil ke publik&quot;{hiddenImages ? ` (${hiddenImages} gambar)` : ""} <strong>disembunyikan</strong> dari publik.
        </p>
        {gaps.length > 0 ? <div className="mt-3"><GapList gaps={gaps} showArea={false} /></div> : <p className="mt-2 font-semibold text-leaf-600">Semua data penting paket ini sudah lengkap.</p>}
      </div>

      <ReviewPanel packageId={pkg.id} items={reviews} back="pratinjau" />

      {mobile ? (
        <div className="flex justify-center">
          <div className="rounded-[2.5rem] border-[10px] border-slate-800 bg-slate-800 shadow-xl">
            <iframe
              src={`/admin/bingkai/paket/${pkg.id}`}
              title={`Pratinjau ponsel: ${pkg.title}`}
              className="h-[760px] w-[390px] rounded-[1.8rem] bg-white"
              data-testid="mobile-preview-frame"
            />
          </div>
        </div>
      ) : (
        <div className="adm-public overflow-hidden rounded-2xl border bg-white">
          <PackageDetail pkg={publicPackage(pkg)} pendingTopics={pendingPackageTopics(pkg)} settings={publicSettings(settings)} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} preview />
        </div>
      )}
    </div>
  );
}

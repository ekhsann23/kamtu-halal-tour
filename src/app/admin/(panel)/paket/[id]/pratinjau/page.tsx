import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { PackageDetail } from "@/components/site/PackageDetail";
import { StatusBadge } from "@/components/admin/ui";
import { GapList } from "@/components/admin/GapList";
import { packageGaps, pendingPackageTopics, publicPackage, publicSettings } from "@/lib/public-content";
import { setPackageStatusAction } from "../../../../actions";

export default async function PreviewPackage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = repo();
  const [pkg, settings, all] = await Promise.all([r.getPackageById(id), r.getSettings(), r.listPackages()]);
  if (!pkg) notFound();
  const gaps = packageGaps(pkg);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sun-300 p-4">
        <p className="font-bold">Pratinjau versi tersimpan <StatusBadge status={pkg.status} /></p>
        <div className="flex gap-2">
          <Link href={`/admin/paket/${pkg.id}`} className="btn btn-outline btn-sm">Kembali ke editor</Link>
          {pkg.status !== "published" && (
            <form action={setPackageStatusAction}>
              <input type="hidden" name="id" value={pkg.id} />
              <input type="hidden" name="status" value="published" />
              <button className="btn btn-primary btn-sm">Terbitkan sekarang</button>
            </form>
          )}
        </div>
      </div>
      <div className="card p-4">
        <p className="text-sm text-slate-700">Pratinjau ini sama persis dengan yang dilihat pengunjung. Teks bertanda <strong>[PERLU DIKONFIRMASI]</strong> dan itinerary contoh <strong>disembunyikan</strong> dari publik.</p>
        {gaps.length > 0 ? <div className="mt-3"><GapList gaps={gaps} showArea={false} /></div> : <p className="mt-2 font-semibold text-leaf-600">Semua data penting paket ini sudah lengkap.</p>}
      </div>
      <div className="overflow-hidden rounded-2xl border bg-white">
        <PackageDetail pkg={publicPackage(pkg)} pendingTopics={pendingPackageTopics(pkg)} settings={publicSettings(settings)} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} preview />
      </div>
    </div>
  );
}

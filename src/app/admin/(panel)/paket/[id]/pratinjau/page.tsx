import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { PackageDetail } from "@/components/site/PackageDetail";
import { StatusBadge } from "@/components/admin/ui";
import { setPackageStatusAction } from "../../../../actions";

export default async function PreviewPackage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = repo();
  const [pkg, settings, all] = await Promise.all([r.getPackageById(id), r.getSettings(), r.listPackages()]);
  if (!pkg) notFound();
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
      <div className="overflow-hidden rounded-2xl border bg-white">
        <PackageDetail pkg={pkg} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} preview />
      </div>
    </div>
  );
}

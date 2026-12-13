import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { PackageEditor } from "@/components/admin/PackageEditor";
import { ReviewPanel } from "@/components/admin/ReviewPanel";

export default async function EditPackage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string; catatan_gagal?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const r = repo();
  const [pkg, settings, all, reviews] = await Promise.all([r.getPackageById(id), r.getSettings(), r.listPackages(), r.listReviewItems(id)]);
  if (!pkg) notFound();
  return (
    <div className="space-y-4">
      <Link href="/admin/paket" className="text-sm font-semibold text-brand-700 hover:underline">← Daftar paket</Link>
      <PageHeader
        title={<>Edit: {pkg.title}</>}
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusBadge status={pkg.status} /> <span>/paket/{pkg.slug}</span></span>}
        actions={<Link href={`/admin/paket/${pkg.id}/pratinjau`} className="btn btn-outline btn-sm">Pratinjau desktop & ponsel (versi tersimpan)</Link>}
      />
      {sp.baru && <p role="status" className="adm-alert adm-alert-ok">Paket baru tersimpan.</p>}
      {sp.catatan_gagal && <p role="alert" className="adm-alert adm-alert-error">Catatan minimal 3 karakter.</p>}
      <ReviewPanel packageId={pkg.id} items={reviews} />
      <PackageEditor key={pkg.id} initial={pkg} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} openReviews={reviews.filter((x) => !x.done).length} />
    </div>
  );
}

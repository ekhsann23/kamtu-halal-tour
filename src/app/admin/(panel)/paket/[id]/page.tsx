import Link from "next/link";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { PackageEditor } from "@/components/admin/PackageEditor";

export default async function EditPackage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const r = repo();
  const [pkg, settings, all] = await Promise.all([r.getPackageById(id), r.getSettings(), r.listPackages()]);
  if (!pkg) notFound();
  return (
    <div className="space-y-4">
      <Link href="/admin/paket" className="text-sm text-brand-700 underline">← Daftar paket</Link>
      <h1 className="text-2xl font-extrabold text-brand-800">Edit: {pkg.title}</h1>
      {sp.baru && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-900">Paket baru tersimpan.</p>}
      <PackageEditor key={pkg.id} initial={pkg} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} />
    </div>
  );
}

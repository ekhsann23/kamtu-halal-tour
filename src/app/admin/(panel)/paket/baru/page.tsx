import Link from "next/link";
import { repo } from "@/lib/data";
import { PackageEditor, emptyPackage } from "@/components/admin/PackageEditor";

export default async function NewPackage() {
  const r = repo();
  const [settings, all] = await Promise.all([r.getSettings(), r.listPackages()]);
  return (
    <div className="space-y-4">
      <Link href="/admin/paket" className="text-sm text-brand-700 underline">← Daftar paket</Link>
      <h1 className="text-2xl font-extrabold text-brand-800">Paket baru</h1>
      <PackageEditor initial={emptyPackage} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} />
    </div>
  );
}

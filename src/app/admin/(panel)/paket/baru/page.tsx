import { PageHeader } from "@/components/admin/PageHeader";
import Link from "next/link";
import { repo } from "@/lib/data";
import { PackageEditor, emptyPackage } from "@/components/admin/PackageEditor";

export default async function NewPackage() {
  const r = repo();
  const [settings, all] = await Promise.all([r.getSettings(), r.listPackages()]);
  return (
    <div className="space-y-4">
      <Link href="/admin/paket" className="text-sm font-semibold text-brand-700 hover:underline">← Daftar paket</Link>
      <PageHeader title="Paket baru" description="Disimpan sebagai draf sampai Anda menerbitkannya." />
      <PackageEditor initial={emptyPackage} settings={settings} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} />
    </div>
  );
}

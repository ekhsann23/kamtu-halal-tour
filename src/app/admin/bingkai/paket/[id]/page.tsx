import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth";
import { PackageDetail } from "@/components/site/PackageDetail";
import { pendingPackageTopics, publicPackage, publicSettings } from "@/lib/public-content";

export const metadata: Metadata = { title: "Pratinjau ponsel", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Halaman tanpa menu admin, dimuat di dalam bingkai ponsel pada halaman pratinjau (khusus admin). */
export default async function FramePreview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const r = repo();
  const [pkg, settings, all] = await Promise.all([r.getPackageById(id), r.getSettings(), r.listPackages()]);
  if (!pkg) notFound();
  return (
    <main className="bg-white">
      <PackageDetail pkg={publicPackage(pkg)} pendingTopics={pendingPackageTopics(pkg)} settings={publicSettings(settings)} allPackages={all.map((p) => ({ id: p.id, title: p.title }))} preview />
    </main>
  );
}

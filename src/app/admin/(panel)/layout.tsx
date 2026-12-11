import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDataMode } from "@/config/site";
import { logoutAction } from "../actions";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh bg-slate-50 md:flex">
      <aside className="border-b bg-brand-900 text-white md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-0">
        <div className="flex items-center justify-between p-4 md:block">
          <Link href="/admin" className="text-lg font-extrabold">Kamtu Admin</Link>
          <p className="hidden truncate text-xs text-brand-200 md:mt-1 md:block">{admin.email}</p>
        </div>
        <AdminNav />
        <div className="space-y-2 p-4">
          <Link href="/" target="_blank" className="block text-sm text-brand-100 underline">Lihat situs ↗</Link>
          <form action={logoutAction}>
            <button type="submit" className="text-sm font-semibold text-sun-300 underline">Keluar</button>
          </form>
          {getDataMode() === "local" && <p className="text-xs text-amber-200">Mode lokal (data di folder data/)</p>}
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</div>
    </div>
  );
}

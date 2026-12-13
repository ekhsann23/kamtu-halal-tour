import type { Metadata } from "next";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { getDataMode } from "@/config/site";
import { getSettings } from "@/lib/data/cached";
import { repo } from "@/lib/data";
import { logoutAction } from "../actions";
import { AdminShell } from "@/components/admin/AdminShell";
import { NAV_COOKIE } from "@/components/admin/nav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [settings, jar, leads] = await Promise.all([getSettings(), cookies(), repo().listLeads()]);
  const fresh = leads.filter((l) => l.status === "baru").sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <AdminShell
      email={admin.email}
      brand={settings.brand_name || "Kamtu Halal Tour"}
      logoUrl={settings.logo_url}
      localMode={getDataMode() === "local"}
      initialCollapsed={jar.get(NAV_COOKIE)?.value === "ciut"}
      newLeads={fresh.length}
      notifications={fresh.slice(0, 6).map((l) => ({
        id: l.id,
        name: l.name,
        what: l.package_title || (l.kind === "kontak" ? "Pesan kontak" : "Belum memilih paket"),
        at: l.created_at,
      }))}
      logout={logoutAction}
    >
      {children}
    </AdminShell>
  );
}

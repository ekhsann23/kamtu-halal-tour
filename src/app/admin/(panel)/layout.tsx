import type { Metadata } from "next";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { getDataMode } from "@/config/site";
import { getSettings } from "@/lib/data/cached";
import { repo } from "@/lib/data";
import { logoutAction } from "../actions";
import { AdminShell } from "@/components/admin/AdminShell";
import { NAV_COOKIE } from "@/components/admin/nav";
import { PasswordForm } from "@/components/admin/AccountForms";

function FirstPassword({ email, logout }: { email: string; logout: () => Promise<void> }) {
  return (
    <main id="adm-main" className="adm grid min-h-dvh place-items-center bg-[var(--adm-canvas)] px-4 py-10">
      <div className="card w-full max-w-md p-6">
        <h1 className="adm-h1">Buat kata sandi baru</h1>
        <p className="adm-lead">
          Akun <strong className="break-all">{email}</strong> baru dibuat. Demi keamanan, buat kata sandi pribadi sebelum memakai admin.
          Kata sandi sementara tidak bisa dipakai lagi setelah ini.
        </p>
        <div className="mt-5">
          <PasswordForm email={email} mustChange />
        </div>
        <form action={logout} className="mt-4 border-t border-slate-100 pt-4">
          <button type="submit" className="btn btn-outline btn-sm">Keluar</button>
        </form>
      </div>
    </main>
  );
}

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin({ allowMustChange: true });
  if (admin.mustChangePassword) {
    // Akun baru (undangan / kata sandi sementara): hanya boleh membuat kata sandi dulu.
    return <FirstPassword email={admin.email} logout={logoutAction} />;
  }
  const [settings, jar, leads] = await Promise.all([getSettings(), cookies(), repo().listLeads()]);
  const fresh = leads.filter((l) => l.status === "baru").sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <AdminShell
      email={admin.email}
      role={admin.role}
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

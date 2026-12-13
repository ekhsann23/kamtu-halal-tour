import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/auth/roles";
import { PageHeader } from "@/components/admin/PageHeader";
import { PasswordForm } from "@/components/admin/AccountForms";

export const metadata: Metadata = { title: "Akun saya" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <div className="space-y-6">
      <PageHeader title="Akun saya" description="Informasi akun yang sedang login dan penggantian kata sandi." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="card p-5" aria-labelledby="akun-info">
          <h2 id="akun-info" className="font-extrabold">Profil</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="font-semibold text-slate-500">Email</dt>
              <dd className="break-all font-bold text-ink" data-testid="akun-email">{admin.email}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Peran</dt>
              <dd>
                <span className={`adm-badge ${admin.role === "admin" ? "adm-badge-info" : "adm-badge-muted"}`} data-testid="akun-peran">
                  {ROLE_LABEL[admin.role]}
                </span>
                <p className="mt-2 text-slate-600">{ROLE_DESCRIPTION[admin.role]}</p>
              </dd>
            </div>
          </dl>
        </section>
        <section className="card p-5" aria-labelledby="akun-sandi">
          <h2 id="akun-sandi" className="font-extrabold">Ganti kata sandi</h2>
          {admin.envAccount ? (
            <div className="adm-alert adm-alert-info mt-3">
              <p>
                Akun ini adalah admin <strong>mode lokal</strong> dari berkas <code>.env.local</code>. Untuk mengganti kata sandinya,
                buat hash baru dengan <code>npm run hash-password -- &quot;kata sandi baru&quot;</code>, ganti nilai{" "}
                <code>LOCAL_ADMIN_PASSWORD_HASH</code>, lalu jalankan ulang server. Di situs online (mode Supabase) kata sandi diganti
                langsung dari halaman ini.
              </p>
            </div>
          ) : (
            <div className="mt-3">
              <PasswordForm email={admin.email} mustChange={false} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

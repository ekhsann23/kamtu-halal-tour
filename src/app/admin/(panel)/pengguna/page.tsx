import type { Metadata } from "next";
import { requireFullAdmin } from "@/lib/auth";
import { inviteAvailable, listUsers } from "@/lib/auth/users";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/auth/roles";
import { getDataMode } from "@/config/site";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/admin/PageHeader";
import { AddUserForm, RoleForm } from "@/components/admin/AccountForms";
import { ConfirmDelete } from "@/components/admin/ui";
import { removeUserAction } from "../../akun-actions";

export const metadata: Metadata = { title: "Pengguna" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; galat?: string }> }) {
  const me = await requireFullAdmin();
  const sp = await searchParams;
  const localMode = getDataMode() === "local";
  const canInvite = inviteAvailable();
  const { users, setupError } = await listUsers();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengguna"
        description="Akun yang bisa masuk ke admin. Admin punya akses penuh; Manager mengelola konten dan permintaan konsultasi."
      />

      {sp.ok && <p role="status" className="adm-alert adm-alert-ok">{sp.ok}</p>}
      {sp.galat && <p role="alert" className="adm-alert adm-alert-error">{sp.galat}</p>}
      {setupError && <p role="alert" className="adm-alert adm-alert-warn">{setupError}</p>}

      <section className="card p-5" aria-labelledby="tambah-pengguna">
        <h2 id="tambah-pengguna" className="font-extrabold">Tambah pengguna</h2>
        {!localMode && !canInvite && (
          <div className="adm-alert adm-alert-info mt-3">
            <div>
              <p className="font-bold">Undangan dari sini belum aktif.</p>
              <p className="mt-1">
                Saat ini Anda hanya bisa memberi akses ke email yang <strong>sudah punya akun</strong> di Supabase
                (Authentication → Users → Add user). Agar bisa mengundang atau membuat akun langsung dari halaman ini, isi
                variabel <code>SUPABASE_SECRET_KEY</code> di Netlify (hanya server). Panduannya ada di <code>docs/DEPLOYMENT.md</code>.
              </p>
            </div>
          </div>
        )}
        <div className="mt-4">
          <AddUserForm inviteAvailable={canInvite} localMode={localMode} />
        </div>
      </section>

      <section className="card overflow-hidden" aria-labelledby="daftar-pengguna">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 id="daftar-pengguna" className="font-extrabold">Daftar pengguna</h2>
          <span className="text-sm text-slate-500">{users.length} akun</span>
        </div>
        {users.length === 0 ? (
          <p className="p-5 text-slate-600">Belum ada pengguna yang bisa ditampilkan.</p>
        ) : (
          <ul className="divide-y divide-slate-100" data-testid="daftar-pengguna">
            {users.map((u) => {
              const self = u.id === me.id;
              return (
                <li key={u.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between" data-testid="baris-pengguna">
                  <div className="min-w-0">
                    <p className="break-all font-bold text-ink">
                      {u.email}
                      {self && <span className="ml-2 text-sm font-semibold text-slate-500">(Anda)</span>}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className={`adm-badge ${u.role === "admin" ? "adm-badge-info" : "adm-badge-muted"}`}>{ROLE_LABEL[u.role]}</span>
                      {u.mustChangePassword && <span className="adm-badge adm-badge-warn">{u.confirmed ? "Belum mengganti kata sandi" : "Undangan belum diterima"}</span>}
                      {u.envAccount && <span className="adm-badge adm-badge-muted">Dari .env.local</span>}
                      {u.createdAt && <span>Ditambahkan {formatDate(u.createdAt.slice(0, 10))}</span>}
                      {u.lastSignInAt && <span>· Login terakhir {formatDate(u.lastSignInAt.slice(0, 10))}</span>}
                    </div>
                  </div>
                  {self || u.envAccount ? (
                    <p className="text-sm text-slate-500">{self ? "Peran & akses akun sendiri tidak bisa diubah." : "Diatur lewat .env.local."}</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <RoleForm id={u.id} role={u.role} email={u.email} />
                      <ConfirmDelete
                        action={removeUserAction}
                        id={u.id}
                        label="Cabut akses"
                        title={`Cabut akses ${u.email}?`}
                        description="Akun ini tidak bisa lagi masuk ke admin. Data paket, artikel, dan permintaan tidak terhapus. Akses bisa diberikan lagi kapan saja."
                        confirmLabel="Ya, cabut akses"
                        pendingText="Mencabut…"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card p-5 text-sm text-slate-700" aria-labelledby="hak-akses">
        <h2 id="hak-akses" className="font-extrabold text-ink">Hak akses per peran</h2>
        <dl className="mt-3 space-y-2">
          {(["admin", "manager"] as const).map((r) => (
            <div key={r}>
              <dt className="font-bold">{ROLE_LABEL[r]}</dt>
              <dd>{ROLE_DESCRIPTION[r]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

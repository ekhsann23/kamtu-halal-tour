import Link from "next/link";
import { repo } from "@/lib/data";
import { getDataMode } from "@/config/site";
import { waNumber } from "@/lib/whatsapp";
import { articleGaps, packageGaps, settingsGaps } from "@/lib/public-content";
import { departureLabel, todayJakarta, upcomingDepartures, visibleStatus } from "@/lib/departures";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/ui";
import { Icon } from "@/components/admin/Icon";

const LEAD_BADGE: Record<LeadStatus, string> = {
  baru: "adm-badge-danger",
  dihubungi: "adm-badge-info",
  follow_up: "adm-badge-warn",
  deal: "adm-badge-ok",
  batal: "adm-badge-muted",
};

function Stat({ label, value, sub, href, tone = "" }: { label: string; value: number; sub: string; href: string; tone?: string }) {
  return (
    <li>
      <Link href={href} className="card adm-stat h-full hover:border-brand-200">
        <span className="text-sm font-semibold text-slate-600">{label}</span>
        <span className={`adm-stat-value ${tone}`}>{value}</span>
        <span className="text-xs text-slate-500">{sub}</span>
      </Link>
    </li>
  );
}

export default async function Dashboard() {
  const r = repo();
  const [packages, leads, settings, articles, reviews] = await Promise.all([
    r.listPackages({ includeUnpublished: true }),
    r.listLeads(),
    r.getSettings(),
    r.listArticles({ includeUnpublished: true }),
    r.listReviewItems(),
  ]);
  const today = todayJakarta();
  const by = (s: string) => packages.filter((p) => p.status === s).length;
  const published = packages.filter((p) => p.status === "published");
  const newLeads = leads.filter((l) => l.status === "baru");

  // Jadwal mendatang di paket yang sudah terbit (yang benar-benar terlihat pengunjung).
  const upcoming = published
    .flatMap((p) => upcomingDepartures(p, today).map((d) => ({ d, p })))
    .sort((a, b) => a.d.start_date.localeCompare(b.d.start_date));
  const openReviews = reviews.filter((x) => !x.done);
  const reviewPkgs = new Set(openReviews.map((x) => x.package_id)).size;

  const gaps = [...settingsGaps(settings, Boolean(waNumber(settings))), ...published.flatMap(packageGaps), ...articleGaps(articles)];
  const critical = gaps.filter((g) => g.level === "kritis").length;
  const todo = [
    !waNumber(settings) && { text: "Nomor WhatsApp resmi belum diatur — tombol WhatsApp diarahkan ke formulir.", href: "/admin/pengaturan", level: "error" },
    gaps.length > 0 && { text: `${gaps.length} data perlu dilengkapi/dikonfirmasi${critical ? ` (${critical} kritis untuk iklan)` : ""}.`, href: "/admin/kesiapan", level: critical ? "error" : "warn" },
    openReviews.length > 0 && { text: `${openReviews.length} catatan tinjauan terbuka di ${reviewPkgs} paket.`, href: "/admin/paket?status=draft", level: "warn" },
    published.some((p) => upcomingDepartures(p, today).length === 0) && { text: "Ada paket terbit tanpa jadwal keberangkatan mendatang.", href: "/admin/jadwal", level: "warn" },
    packages.some((p) => p.departures.some((d) => !d.status || !d.status_verified)) && { text: "Ada jadwal yang statusnya belum diisi/diverifikasi (status tidak ditampilkan di situs).", href: "/admin/jadwal", level: "info" },
  ].filter(Boolean) as { text: string; href: string; level: "error" | "warn" | "info" }[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan"
        description="Angka di bawah dihitung langsung dari data yang tersimpan saat ini."
        actions={
          <>
            <Link href="/admin/paket/baru" className="btn btn-primary btn-sm"><Icon name="plus" className="h-4 w-4" /> Paket baru</Link>
            <Link href="/admin/artikel/baru" className="btn btn-outline btn-sm"><Icon name="plus" className="h-4 w-4" /> Artikel baru</Link>
          </>
        }
      />

      {getDataMode() === "local" && (
        <p className="adm-alert adm-alert-warn">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" />
          <span><strong>Mode lokal:</strong> angka berasal dari folder <code>data/</code> komputer ini, termasuk data contoh awal — bukan data produksi Supabase.</span>
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan angka">
        <Stat label="Paket terbit" value={published.length} sub={`${by("draft")} draf · ${by("archived")} arsip · ${packages.length} total`} href="/admin/paket?status=published" />
        <Stat label="Jadwal mendatang" value={upcoming.length} sub={upcoming[0] ? `Terdekat: ${departureLabel(upcoming[0].d)}` : "Belum ada jadwal mendatang di paket terbit"} href="/admin/jadwal" />
        <Stat label="Permintaan baru" value={newLeads.length} sub={`${leads.length} permintaan total`} href="/admin/minat?status=baru" tone={newLeads.length ? "text-accent-600" : ""} />
        <Stat label="Catatan tinjauan terbuka" value={openReviews.length} sub={openReviews.length ? `di ${reviewPkgs} paket` : "Semua catatan sudah dicentang"} href="/admin/paket" tone={openReviews.length ? "text-amber-700" : ""} />
      </ul>

      {todo.length > 0 && (
        <section className="card p-5" aria-labelledby="todo">
          <h2 id="todo" className="text-base font-extrabold">Perlu perhatian</h2>
          <ul className="mt-3 space-y-2">
            {todo.map((t) => (
              <li key={t.text}>
                <Link href={t.href} className={`adm-alert adm-alert-${t.level === "error" ? "error" : t.level} hover:underline`}>
                  <Icon name={t.level === "info" ? "check" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5" aria-labelledby="dep">
          <div className="flex items-center justify-between gap-2">
            <h2 id="dep" className="text-base font-extrabold">Keberangkatan terdekat</h2>
            <Link href="/admin/jadwal" className="text-sm font-semibold text-brand-700 hover:underline">Kelola jadwal</Link>
          </div>
          {upcoming.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {upcoming.slice(0, 5).map(({ d, p }) => {
                const st = visibleStatus(d);
                return (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link href={`/admin/paket/${p.id}`} className="font-semibold hover:underline">{p.title}</Link>
                      <p className="text-slate-500">{departureLabel(d)}</p>
                    </div>
                    {st ? <span className="adm-badge adm-badge-info">{st.label}</span> : <span className="adm-badge adm-badge-muted" title="Status belum diisi/diverifikasi — tidak tampil di situs">Status belum diverifikasi</span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Belum ada jadwal mendatang di paket yang terbit.</p>
          )}
        </section>

        <section className="card p-5" aria-labelledby="recent">
          <div className="flex items-center justify-between gap-2">
            <h2 id="recent" className="text-base font-extrabold">Permintaan konsultasi terbaru</h2>
            <Link href="/admin/minat" className="text-sm font-semibold text-brand-700 hover:underline">Semua</Link>
          </div>
          {leads.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {leads.slice(0, 5).map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold">{l.name}</p>
                    <p className="text-slate-500">{l.package_title || (l.kind === "kontak" ? "Pesan kontak" : "Belum memilih paket")} · {new Date(l.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                  <span className={`adm-badge ${LEAD_BADGE[l.status]}`}>{LEAD_STATUSES.find((s) => s.value === l.status)?.label ?? l.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Belum ada permintaan konsultasi.</p>
          )}
        </section>
      </div>

      {packages.some((p) => p.status === "draft") && (
        <section className="card p-5" aria-labelledby="drafts">
          <h2 id="drafts" className="text-base font-extrabold">Draf menunggu tinjauan</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {packages.filter((p) => p.status === "draft").slice(0, 6).map((p) => {
              const open = openReviews.filter((x) => x.package_id === p.id).length;
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="flex min-w-0 items-start gap-2"><StatusBadge status={p.status} /><Link href={`/admin/paket/${p.id}`} className="font-semibold hover:underline">{p.title}</Link></span>
                  {open > 0 ? <span className="adm-badge adm-badge-warn">{open} catatan terbuka</span> : <span className="adm-badge adm-badge-ok">Tanpa catatan terbuka</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

import Link from "next/link";
import { repo } from "@/lib/data";
import { getDataMode } from "@/config/site";
import { waNumber } from "@/lib/whatsapp";
import { formatIDR } from "@/lib/format";
import { articleGaps, packageGaps, settingsGaps } from "@/lib/public-content";
import { departureDays, departureLabel, todayJakarta, upcomingDepartures } from "@/lib/departures";
import { LEAD_STATUSES, type Departure, type TourPackage } from "@/lib/types";
import { StatusBadge } from "@/components/admin/ui";
import { Icon } from "@/components/admin/Icon";
import { Img } from "@/components/site/Img";
import { SortSelect } from "@/components/admin/SortSelect";

const SORTS = [
  { value: "terbaru", label: "Terbaru diubah" },
  { value: "berangkat", label: "Keberangkatan terdekat" },
  { value: "harga", label: "Harga terendah" },
];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const ym = (d: string) => d.slice(0, 7);
function shiftMonth(m: string, by: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
const fmtTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

function Stat({ label, value, sub, href, icon, tone = "" }: { label: string; value: number; sub: string; href: string; icon: Parameters<typeof Icon>[0]["name"]; tone?: string }) {
  return (
    <li>
      <Link href={href} className="card flex h-full items-start gap-4 p-5 hover:ring-2 hover:ring-brand-200">
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-800"><Icon name={icon} /></span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-slate-600">{label}</span>
          <span className={`adm-stat-value ${tone}`}>{value}</span>
          <span className="text-xs text-slate-500">{sub}</span>
        </span>
      </Link>
    </li>
  );
}

function CardHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id={id} className="text-lg font-bold text-ink">{title}</h2>
      {children}
    </div>
  );
}

function Calendar({ month, deps, today }: { month: string; deps: { d: Departure; p: TourPackage }[]; today: string }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Senin = 0
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const inMonth = deps
    .filter(({ d }) => d.start_date <= `${month}-31` && d.end_date >= `${month}-01`)
    .sort((a, b) => a.d.start_date.localeCompare(b.d.start_date));
  const on = (day: string) => inMonth.filter(({ d }) => d.start_date <= day && day <= d.end_date);
  return (
    <section className="adm-card-dark p-5" aria-labelledby="kal">
      <div className="flex items-center justify-between">
        <Link href={`/admin?bulan=${shiftMonth(month, -1)}`} scroll={false} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" aria-label="Bulan sebelumnya"><Icon name="chevron-left" /></Link>
        <h2 id="kal" className="text-lg font-bold uppercase tracking-wide">{MONTHS[m - 1]} {y}</h2>
        <Link href={`/admin?bulan=${shiftMonth(month, 1)}`} scroll={false} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" aria-label="Bulan berikutnya"><Icon name="chevron-right" /></Link>
      </div>
      <p className="sr-only">Kalender keberangkatan. Daftar jadwal bulan ini ada di bawah kalender.</p>
      <div aria-hidden="true" className="mt-4 grid grid-cols-7 gap-y-1 border-t border-white/20 pt-3 text-center text-xs">
        {DAYS.map((d) => <span key={d} className="pb-1 font-semibold text-brand-100">{d}</span>)}
        {cells.map((day, i) => {
          if (!day) return <span key={`x${i}`} />;
          const hits = on(day);
          const edge = hits.some(({ d }) => d.start_date === day || d.end_date === day);
          const isToday = day === today;
          return (
            <span key={day} className={`relative flex h-9 items-center justify-center ${hits.length && !edge ? "bg-white/15" : ""}`} title={hits.map(({ p, d }) => `${p.title} (${departureLabel(d)})`).join("\n") || undefined}>
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm ${edge ? "bg-white font-bold text-brand-800" : ""} ${isToday && !edge ? "ring-1 ring-sun-300" : ""}`}>{Number(day.slice(8))}</span>
            </span>
          );
        })}
      </div>
      <div className="mt-4 border-t border-white/20 pt-3 text-sm">
        <p className="flex flex-wrap items-center gap-2 text-xs text-brand-100">
          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-white" /> Berangkat/pulang
          <span aria-hidden="true" className="ml-2 h-3 w-5 rounded bg-white/25" /> Selama perjalanan
        </p>
        {inMonth.length ? (
          <ul className="mt-2 space-y-1">
            {inMonth.slice(0, 4).map(({ d, p }) => (
              <li key={d.id}><Link href={`/admin/paket/${p.id}`} className="hover:underline"><span className="font-semibold">{departureLabel(d)}</span> · {p.title}</Link></li>
            ))}
            {inMonth.length > 4 && <li><Link href="/admin/jadwal" className="text-brand-100 underline">+{inMonth.length - 4} jadwal lain</Link></li>}
          </ul>
        ) : (
          <p className="mt-2 text-brand-100">Tidak ada keberangkatan di bulan ini.</p>
        )}
      </div>
    </section>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ urut?: string; bulan?: string; akses?: string; sandi?: string }> }) {
  const sp = await searchParams;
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
  const active = packages.filter((p) => p.status !== "archived");
  const newLeads = leads.filter((l) => l.status === "baru");
  const leadsFor = (id: string) => leads.filter((l) => l.package_id === id).length;

  // Jadwal mendatang dari paket terbit (yang benar-benar terlihat pengunjung).
  const upcomingPublic = published.flatMap((p) => upcomingDepartures(p, today));
  // Kalender & daftar: semua paket aktif (draf diberi label).
  const upcomingAll = active
    .flatMap((p) => upcomingDepartures(p, today).map((d) => ({ d, p })))
    .sort((a, b) => a.d.start_date.localeCompare(b.d.start_date));
  const allDeps = active.flatMap((p) => p.departures.map((d) => ({ d, p })));
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.bulan || "") ? sp.bulan! : upcomingAll[0] ? ym(upcomingAll[0].d.start_date) : ym(today);

  const openReviews = reviews.filter((x) => !x.done);
  const reviewPkgs = new Set(openReviews.map((x) => x.package_id)).size;

  // Kartu paket
  const sort = SORTS.some((s) => s.value === sp.urut) ? sp.urut! : "terbaru";
  const nextStart = (p: TourPackage) => upcomingDepartures(p, today)[0]?.start_date ?? "9999";
  const cards = [...active].sort((a, b) =>
    sort === "harga" ? (a.price_from ?? Infinity) - (b.price_from ?? Infinity)
    : sort === "berangkat" ? nextStart(a).localeCompare(nextStart(b))
    : (b.updated_at || "").localeCompare(a.updated_at || ""),
  ).slice(0, 4);

  // Paket paling diminati (dari formulir yang memilih paket)
  const withPkg = leads.filter((l) => l.package_id);
  const top = [...new Set(withPkg.map((l) => l.package_id!))]
    .map((id) => ({ id, n: leadsFor(id), title: packages.find((p) => p.id === id)?.title ?? withPkg.find((l) => l.package_id === id)?.package_title ?? "Paket terhapus", pkg: packages.find((p) => p.id === id) }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);

  // Permintaan per bulan, 6 bulan terakhir (zona waktu Jakarta)
  const nowMonth = ym(today);
  const series = Array.from({ length: 6 }, (_, i) => shiftMonth(nowMonth, i - 5)).map((mo) => ({
    mo,
    label: `${MONTHS_SHORT[Number(mo.slice(5)) - 1]} ${mo.slice(2, 4)}`,
    n: leads.filter((l) => ym(new Date(l.created_at).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })) === mo).length,
  }));
  const maxN = Math.max(1, ...series.map((s) => s.n));

  // Aktivitas terbaru: kejadian nyata (permintaan masuk & paket diperbarui), tanpa mengarang siapa pengubahnya.
  const activity = [
    ...leads.map((l) => ({ at: l.created_at, icon: "inbox" as const, text: <><strong>{l.name}</strong> mengirim {l.kind === "kontak" ? "pesan kontak" : "permintaan konsultasi"}{l.package_title ? <> untuk <strong>{l.package_title}</strong></> : null}</>, href: "/admin/minat" })),
    ...packages.filter((p) => p.updated_at).map((p) => ({ at: p.updated_at, icon: "edit" as const, text: <>Paket <strong>{p.title}</strong> diperbarui</>, href: `/admin/paket/${p.id}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);

  const gaps = [...settingsGaps(settings, Boolean(waNumber(settings))), ...published.flatMap(packageGaps), ...articleGaps(articles)];
  const critical = gaps.filter((g) => g.level === "kritis").length;
  const todo = [
    !waNumber(settings) && { text: "Nomor WhatsApp resmi belum diatur — tombol WhatsApp diarahkan ke formulir.", href: "/admin/pengaturan", level: "error" },
    gaps.length > 0 && { text: `${gaps.length} data perlu dilengkapi/dikonfirmasi${critical ? ` (${critical} kritis untuk iklan)` : ""}.`, href: "/admin/kesiapan", level: critical ? "error" : "warn" },
    openReviews.length > 0 && { text: `${openReviews.length} catatan tinjauan terbuka di ${reviewPkgs} paket.`, href: "/admin/paket?status=draft", level: "warn" },
    published.some((p) => upcomingDepartures(p, today).length === 0) && { text: "Ada paket terbit tanpa jadwal keberangkatan mendatang.", href: "/admin/jadwal", level: "warn" },
    packages.some((p) => p.departures.some((d) => !d.status || !d.status_verified)) && { text: "Ada jadwal yang statusnya belum diisi/diverifikasi (status tidak tampil di situs).", href: "/admin/jadwal", level: "info" },
  ].filter(Boolean) as { text: string; href: string; level: "error" | "warn" | "info" }[];

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Ringkasan</h1>
      {sp.akses === "terbatas" && (
        <p role="alert" className="adm-alert adm-alert-warn">
          Halaman itu hanya untuk peran Admin. Hubungi Admin bila perlu mengubah Pengaturan & kontak atau pengguna.
        </p>
      )}
      {sp.sandi === "dibuat" && (
        <p role="status" className="adm-alert adm-alert-ok">Kata sandi tersimpan. Selamat datang di admin Kamtu.</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">Semua angka dihitung langsung dari data yang tersimpan saat ini.</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/paket/baru" className="btn btn-primary btn-sm"><Icon name="plus" className="h-4 w-4" /> Paket baru</Link>
          <Link href="/admin/artikel/baru" className="btn btn-outline btn-sm bg-white"><Icon name="plus" className="h-4 w-4" /> Artikel baru</Link>
        </div>
      </div>

      {getDataMode() === "local" && (
        <p className="adm-alert adm-alert-warn">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" />
          <span><strong>Mode lokal:</strong> angka berasal dari folder <code>data/</code> komputer ini, termasuk data contoh awal — bukan data produksi Supabase.</span>
        </p>
      )}

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan angka">
        <Stat icon="package" label="Paket terbit" value={published.length} sub={`${by("draft")} draf · ${by("archived")} arsip · ${packages.length} total`} href="/admin/paket?status=published" />
        <Stat icon="calendar" label="Jadwal mendatang" value={upcomingPublic.length} sub="di paket yang sudah terbit" href="/admin/jadwal" />
        <Stat icon="inbox" label="Permintaan baru" value={newLeads.length} sub={`${leads.length} permintaan total`} href="/admin/minat?status=baru" tone={newLeads.length ? "text-accent-600" : ""} />
        <Stat icon="check" label="Catatan tinjauan terbuka" value={openReviews.length} sub={openReviews.length ? `di ${reviewPkgs} paket` : "Semua catatan sudah dicentang"} href="/admin/paket" tone={openReviews.length ? "text-amber-700" : ""} />
      </ul>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-6">
          <section className="card p-5 md:p-6" aria-labelledby="pkt">
            <CardHead id="pkt" title="Paket wisata">
              <SortSelect id="urut-paket" options={SORTS} value={sort} />
            </CardHead>
            {cards.length ? (
              <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {cards.map((p) => {
                  const nd = upcomingDepartures(p, today)[0];
                  const days = p.duration_days ?? (nd ? departureDays(nd) : null);
                  return (
                    <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm" data-testid="dash-package-card">
                      <div className="relative aspect-[16/10] bg-slate-100">
                        <Img src={p.cover_image} alt={p.cover_alt} sizes="(max-width: 640px) 100vw, 260px" />
                        <span className="absolute left-3 top-3"><StatusBadge status={p.status} /></span>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="font-bold leading-snug text-ink">{p.title}</h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {days ? `${days} hari` : "Durasi belum diisi"}{nd ? ` · ${departureLabel(nd)}` : " · Belum ada jadwal mendatang"}
                        </p>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                          <p className="text-lg font-extrabold text-ink">{p.price_from ? formatIDR(p.price_from) : <span className="text-sm font-semibold text-slate-500">Harga belum diisi</span>}</p>
                          <Link href={`/admin/paket/${p.id}`} className="btn btn-primary btn-sm" aria-label={`Lihat paket ${p.title}`}>Lihat</Link>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-600">Belum ada paket aktif. <Link href="/admin/paket/baru" className="font-semibold text-brand-700 underline">Buat paket pertama</Link>.</p>
            )}
            <p className="mt-4 text-right"><Link href="/admin/paket" className="text-sm font-semibold text-brand-700 hover:underline">Semua paket ({packages.length})</Link></p>
          </section>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="card p-5 md:p-6" aria-labelledby="sts">
              <CardHead id="sts" title="Status permintaan" />
              <p className="mt-3"><span className="text-4xl font-extrabold text-ink">{leads.length}</span> <span className="text-sm text-slate-500">permintaan total</span></p>
              <ul className="mt-4 space-y-3">
                {LEAD_STATUSES.map((s) => {
                  const n = leads.filter((l) => l.status === s.value).length;
                  const pct = leads.length ? Math.round((n / leads.length) * 100) : 0;
                  return (
                    <li key={s.value}>
                      <Link href={`/admin/minat?status=${s.value}`} className="block rounded-lg hover:bg-slate-50">
                        <span className="flex items-baseline justify-between text-sm"><span className="font-semibold text-slate-700">{s.label}</span><span className="tabular-nums text-slate-600">{n} · {pct}%</span></span>
                        <span className="adm-progress mt-1.5" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="card p-5 md:p-6" aria-labelledby="top">
              <CardHead id="top" title="Paket paling diminati" />
              <Link href="/admin/minat" className="mt-3 flex items-center justify-between rounded-2xl bg-brand-50 p-4 hover:bg-brand-100">
                <span><span className="block text-3xl font-extrabold text-ink">{withPkg.length}</span><span className="text-sm text-slate-600">permintaan yang memilih paket</span></span>
                <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-brand-800 text-brand-800"><Icon name="arrow-right" /><span className="sr-only">Lihat permintaan</span></span>
              </Link>
              {top.length ? (
                <ul className="mt-4 space-y-4">
                  {top.map((t) => {
                    const pct = Math.round((t.n / withPkg.length) * 100);
                    return (
                      <li key={t.id} className="flex items-center gap-3">
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100"><Img src={t.pkg?.cover_image || ""} alt="" sizes="44px" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2 text-sm"><span className="truncate font-semibold text-ink">{t.title}</span><span className="shrink-0 tabular-nums text-slate-600">{t.n} · {pct}%</span></span>
                          <span className="adm-progress mt-1.5" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-600">Belum ada permintaan yang memilih paket.</p>
              )}
            </section>
          </div>

          <section className="card p-5 md:p-6" aria-labelledby="trend">
            <CardHead id="trend" title="Permintaan per bulan">
              <span className="text-sm text-slate-500">6 bulan terakhir</span>
            </CardHead>
            <figure className="mt-6">
              <div className="relative h-48 border-b border-slate-300" aria-hidden="true">
                <span className="absolute -top-2 left-0 text-xs tabular-nums text-slate-500">{maxN}</span>
                <span className="absolute inset-x-6 top-0 border-t border-dashed border-slate-200" />
                <div className="absolute inset-x-6 bottom-0 top-0 grid grid-cols-6">
                  {series.map((s) => {
                    const h = (s.n / maxN) * 100;
                    return (
                      <div key={s.mo} className="group relative flex items-end justify-center">
                        <span className="absolute inset-x-1 inset-y-0" />
                        {s.n > 0 && <span className="w-6 rounded-t bg-brand-600" style={{ height: `${h}%` }} />}
                        <span className="pointer-events-none absolute z-10 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-white group-hover:block" style={{ bottom: `calc(${h}% + 6px)` }}>
                          {s.label}: {s.n} permintaan
                        </span>
                        {s.mo === nowMonth && s.n > 0 && (
                          <span className="absolute text-xs font-bold tabular-nums text-ink group-hover:hidden" style={{ bottom: `calc(${h}% + 4px)` }}>{s.n}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="mx-6 mt-2 grid grid-cols-6 text-center text-xs text-slate-500" aria-hidden="true">
                {series.map((s) => <span key={s.mo}>{s.label}</span>)}
              </div>
              <figcaption className="sr-only">Jumlah permintaan konsultasi per bulan, enam bulan terakhir</figcaption>
              <table className="sr-only">
                <thead><tr><th scope="col">Bulan</th><th scope="col">Permintaan</th></tr></thead>
                <tbody>{series.map((s) => <tr key={s.mo}><td>{MONTHS[Number(s.mo.slice(5)) - 1]} {s.mo.slice(0, 4)}</td><td>{s.n}</td></tr>)}</tbody>
              </table>
            </figure>
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <Calendar month={month} deps={allDeps} today={today} />

          {todo.length > 0 && (
            <section className="card p-5" aria-labelledby="todo">
              <CardHead id="todo" title="Perlu perhatian" />
              <ul className="mt-3 space-y-2">
                {todo.map((t) => (
                  <li key={t.text}>
                    <Link href={t.href} className={`adm-alert adm-alert-${t.level} hover:underline`}>
                      <Icon name={t.level === "info" ? "check" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{t.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-5" aria-labelledby="dep">
            <CardHead id="dep" title="Keberangkatan terdekat">
              <Link href="/admin/jadwal" className="text-sm font-semibold text-brand-700 hover:underline">Semua</Link>
            </CardHead>
            {upcomingAll.length ? (
              <ul className="mt-4 space-y-4">
                {upcomingAll.slice(0, 4).map(({ d, p }) => (
                  <li key={d.id} className="flex items-center gap-3">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100"><Img src={p.cover_image} alt="" sizes="56px" /></span>
                    <span className="min-w-0 flex-1">
                      <Link href={`/admin/paket/${p.id}`} className="line-clamp-2 text-sm font-semibold text-ink hover:underline">{p.title}</Link>
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><Icon name="calendar" className="h-3.5 w-3.5" />{departureLabel(d)}</span>
                        <span className="inline-flex items-center gap-1" title="Jumlah permintaan konsultasi untuk paket ini"><Icon name="users" className="h-3.5 w-3.5" />{leadsFor(p.id)} permintaan</span>
                        {p.status !== "published" && <StatusBadge status={p.status} />}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-600">Belum ada jadwal keberangkatan mendatang.</p>
            )}
          </section>

          <section className="card p-5" aria-labelledby="act">
            <CardHead id="act" title="Aktivitas terbaru" />
            {activity.length ? (
              <ul className="mt-4 space-y-4">
                {activity.map((a, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-800 text-white"><Icon name={a.icon} className="h-4 w-4" /></span>
                    <span className="min-w-0 text-sm">
                      <Link href={a.href} className="text-slate-700 hover:underline">{a.text}</Link>
                      <span className="mt-0.5 block text-xs text-slate-500">{fmtTime(a.at)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-600">Belum ada aktivitas.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

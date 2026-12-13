import Link from "next/link";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { repo } from "@/lib/data";
import { getDataMode, siteConfig } from "@/config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildDestinations } from "@/lib/seo";
import { publicPackage, articleIsPublic } from "@/lib/public-content";
import { CHANNEL_LABELS, leadChannel, type Channel } from "@/lib/channels";
import sitemap from "@/app/sitemap";

export const metadata = { title: "SEO & Marketing" };
export const dynamic = "force-dynamic";

/** Cek apakah migrasi 20261217_seo_marketing sudah dijalankan (kolom baru ada). */
async function migrationStatus(): Promise<"ok" | "belum" | "lokal" | "tidak-diketahui"> {
  if (getDataMode() !== "supabase") return "lokal";
  try {
    const c = await createSupabaseServerClient();
    const a = await c.from("packages").select("seo_image").limit(1);
    const b = await c.from("leads").select("gclid").limit(1);
    if (a.error || b.error) return /column/i.test(`${a.error?.message} ${b.error?.message}`) ? "belum" : "tidak-diketahui";
    return "ok";
  } catch {
    return "tidak-diketahui";
  }
}

/** Batas waktu (server, per request) — di luar render agar lolos aturan purity React. */
function daysAgoIso(days: number): string {
  return new Date(new Date().getTime() - days * 86400_000).toISOString();
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "warn" | "ok" }) {
  return (
    <div className={`card p-4 ${tone === "warn" ? "border-amber-300 bg-amber-50" : ""}`}>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-brand-800">{value}</p>
    </div>
  );
}

function Status({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  const cls = ok === true ? "bg-green-100 text-green-900" : ok === false ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700";
  return <li className={`rounded-lg px-3 py-2 text-sm ${cls}`}>{children}</li>;
}

export default async function SeoMarketingPage() {
  await requireAdmin();
  const r = repo();
  const [settings, allPackages, allArticles, leads, map, mig] = await Promise.all([
    r.getSettings(),
    r.listPackages({ includeUnpublished: true }),
    r.listArticles({ includeUnpublished: true }),
    r.listLeads(),
    sitemap().catch(() => null),
    migrationStatus(),
  ]);
  const live = allPackages.filter((p) => p.status === "published");
  const liveArticles = allArticles.filter(articleIsPublic);
  const destinations = buildDestinations(live.map(publicPackage), settings);

  const pkgNoTitle = live.filter((p) => !p.seo_title.trim());
  const pkgNoDesc = live.filter((p) => !p.seo_description.trim());
  const pkgDescLen = live.filter((p) => p.seo_description && (p.seo_description.length < 70 || p.seo_description.length > 160));
  const pkgNoAlt = live.filter((p) => p.cover_image && !p.cover_alt.trim());
  const artNoDesc = liveArticles.filter((a) => !(a.seo_description || a.excerpt).trim());
  const complete = live.filter((p) => p.seo_title.trim() && p.seo_description.trim() && (!p.cover_image || p.cover_alt.trim())).length;

  const siteUrlOk = siteConfig.url.startsWith("https://");
  const ga = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
  const ads = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "";
  const gsc = Boolean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION);

  // Leads per kanal (dari database — angka nyata).
  const since30 = daysAgoIso(30);
  const recent = leads.filter((l) => l.created_at >= since30);
  const byChannel = (list: typeof leads) => {
    const m = new Map<Channel, number>();
    for (const l of list) m.set(leadChannel(l), (m.get(leadChannel(l)) ?? 0) + 1);
    return m;
  };
  const chAll = byChannel(leads);
  const ch30 = byChannel(recent);
  const campaigns = new Map<string, number>();
  for (const l of leads) if (l.utm_campaign) campaigns.set(l.utm_campaign, (campaigns.get(l.utm_campaign) ?? 0) + 1);
  const topCampaigns = [...campaigns.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const deals = leads.filter((l) => l.status === "deal").length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="SEO & Marketing"
        description={<>Ringkasan kesiapan SEO dan sumber calon pelanggan. Semua angka dihitung dari database situs ini. Data Google (klik, impresi, posisi, klik WhatsApp, biaya iklan) <strong>dilihat di Search Console, GA4, dan Google Ads</strong> — tidak ditampilkan di sini karena belum ada integrasi API.</>}
      />

      <section aria-labelledby="h-seo" className="space-y-4">
        <h2 id="h-seo" className="text-xl font-extrabold text-brand-800">SEO</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="URL di sitemap" value={map ? map.length : "—"} />
          <Stat label="Paket terbit dengan SEO lengkap" value={`${complete}/${live.length}`} tone={complete < live.length ? "warn" : "ok"} />
          <Stat label="Paket tanpa judul SEO" value={pkgNoTitle.length} tone={pkgNoTitle.length ? "warn" : "ok"} />
          <Stat label="Paket tanpa meta description" value={pkgNoDesc.length} tone={pkgNoDesc.length ? "warn" : "ok"} />
          <Stat label="Artikel terbit" value={liveArticles.length} />
          <Stat label="Artikel tanpa deskripsi" value={artNoDesc.length} tone={artNoDesc.length ? "warn" : "ok"} />
          <Stat label="Halaman destinasi diindeks" value={`${destinations.filter((d) => d.indexable).length}/${destinations.length}`} tone={destinations.some((d) => !d.indexable) ? "warn" : "ok"} />
          <Stat label="Foto sampul tanpa alt" value={pkgNoAlt.length} tone={pkgNoAlt.length ? "warn" : "ok"} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="font-bold">Status teknis</h3>
            <ul className="mt-3 space-y-2">
              <Status ok={siteUrlOk}>URL situs: <code>{siteConfig.url}</code>{siteUrlOk ? "" : " — isi NEXT_PUBLIC_SITE_URL dengan https://… di Netlify lalu deploy ulang"}</Status>
              <Status ok={map !== null}>Sitemap: <a href="/sitemap.xml" target="_blank" className="underline">/sitemap.xml</a> {map ? `(${map.length} URL, otomatis dari paket & artikel terbit)` : "gagal dibuat — cek /api/status"}</Status>
              <Status ok={true}>robots.txt: <a href="/robots.txt" target="_blank" className="underline">/robots.txt</a> (admin, akun, dan API tidak di-crawl)</Status>
              <Status ok={gsc ? null : false}>{gsc ? "Tag verifikasi Search Console terpasang — selesaikan verifikasi di Search Console (status verifikasi tidak bisa dicek dari sini)." : "Search Console: tag verifikasi belum diisi (NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION) — atau verifikasi lewat DNS."}</Status>
              <Status ok={ga ? null : false}>{ga ? `GA4 terpasang (${ga}). Pastikan data masuk di GA4 → Realtime.` : "GA4 belum terhubung (NEXT_PUBLIC_GA_MEASUREMENT_ID kosong)."}</Status>
              <Status ok={ads ? null : false}>{ads ? `Tag Google Ads terpasang (${ads}).` : "Tag Google Ads belum diisi (opsional bila konversi diimpor dari GA4)."}</Status>
              <Status ok={mig === "ok" ? true : mig === "lokal" ? null : false}>
                Migrasi database SEO &amp; atribusi:{" "}
                {mig === "ok" ? "sudah dijalankan" : mig === "lokal" ? "mode lokal" : mig === "belum" ? "BELUM dijalankan — gambar SEO, canonical, kategori artikel, dan gclid belum tersimpan. Lihat docs/SEO-GOOGLE-SETUP.md" : "tidak dapat dicek"}
              </Status>
            </ul>
          </div>

          <div className="card p-5">
            <h3 className="font-bold">Perlu dilengkapi</h3>
            {pkgNoTitle.length + pkgNoDesc.length + pkgDescLen.length + pkgNoAlt.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">Semua paket terbit sudah punya judul & deskripsi SEO.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {[...new Map([...pkgNoTitle, ...pkgNoDesc, ...pkgDescLen, ...pkgNoAlt].map((p) => [p.id, p])).values()].map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span>
                      {p.title}
                      <span className="block text-xs text-amber-800">
                        {[!p.seo_title.trim() && "judul SEO", !p.seo_description.trim() && "meta description", pkgDescLen.includes(p) && `deskripsi ${p.seo_description.length} karakter`, pkgNoAlt.includes(p) && "alt foto sampul"].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <Link href={`/admin/paket/${p.id}#sec-seo`} className="btn btn-outline btn-sm">Edit</Link>
                  </li>
                ))}
              </ul>
            )}
            <h3 className="mt-6 font-bold">Halaman destinasi</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {destinations.map((d) => (
                <li key={d.slug}>
                  <a href={`/destinasi/${d.slug}`} target="_blank" className="underline">{d.name}</a> — {d.packages.length} paket ·{" "}
                  {d.indexable ? <span className="text-green-800">diindeks</span> : <span className="text-amber-800">noindex (isi teks pengantar di Pengaturan → SEO)</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="h-mkt" className="space-y-4">
        <h2 id="h-mkt" className="text-xl font-extrabold text-brand-800">Marketing — calon pelanggan</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Total leads (formulir tersimpan)" value={leads.length} />
          <Stat label="Leads 30 hari terakhir" value={recent.length} />
          <Stat label="Leads dari Google Ads (total)" value={chAll.get("google_ads") ?? 0} />
          <Stat label="Leads dari Google organik (total)" value={chAll.get("google_organic") ?? 0} />
          <Stat label="Formulir minat" value={leads.filter((l) => l.kind === "minat").length} />
          <Stat label="Pesan kontak" value={leads.filter((l) => l.kind === "kontak").length} />
          <Stat label="Status deal" value={deals} />
          <Stat label="Klik WhatsApp" value={<span className="text-base font-semibold text-slate-600">{ga ? "Lihat GA4 → Events → whatsapp_click" : "Belum terintegrasi (GA4)"}</span>} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card overflow-x-auto p-5">
            <h3 className="font-bold">Leads per kanal</h3>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left text-slate-500"><th className="py-1">Kanal</th><th>30 hari</th><th>Total</th></tr></thead>
              <tbody>
                {(Object.keys(CHANNEL_LABELS) as Channel[]).map((c) => (
                  <tr key={c} className="border-t border-slate-100"><td className="py-1">{CHANNEL_LABELS[c]}</td><td>{ch30.get(c) ?? 0}</td><td>{chAll.get(c) ?? 0}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-slate-500">Kanal dihitung dari utm_source/utm_medium, gclid, dan domain asal saat formulir dikirim. Lead sebelum pembaruan ini hanya punya utm_*.</p>
          </div>
          <div className="card overflow-x-auto p-5">
            <h3 className="font-bold">Leads per kampanye (utm_campaign)</h3>
            {topCampaigns.length ? (
              <table className="mt-3 w-full text-sm">
                <tbody>{topCampaigns.map(([c, n]) => <tr key={c} className="border-t border-slate-100"><td className="py-1"><code>{c}</code></td><td className="text-right">{n}</td></tr>)}</tbody>
              </table>
            ) : (
              <p className="mt-3 text-sm text-slate-600">Belum ada lead dari URL ber-UTM.</p>
            )}
            <p className="mt-3 text-xs text-slate-500">Performa kampanye (biaya, klik, CPC, konversi): <strong>belum terintegrasi</strong> — lihat langsung di Google Ads.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

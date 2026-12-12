import { getDataMode, isServerlessHost, siteConfig, supabasePublicKey } from "@/config/site";

export const dynamic = "force-dynamic";

/**
 * Diagnosis deployment (hanya membaca, TANPA menampilkan kunci apa pun):
 * mode data, host Supabase, jenis kunci, dan hasil baca tabel publik.
 */
export async function GET() {
  const mode = getDataMode();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = supabasePublicKey();
  const keyType = !key ? "kosong" : key.startsWith("sb_publishable_") ? "publishable" : key.startsWith("eyJ") ? "anon (lama)" : key.startsWith("sb_secret_") ? "SECRET — JANGAN DIPAKAI" : "tidak dikenal";
  let host = "";
  try { host = url ? new URL(url).host : ""; } catch { host = "URL tidak valid"; }

  const checks: Record<string, string> = {};
  const hints: string[] = [];
  if (mode === "local") {
    hints.push(isServerlessHost()
      ? "Variabel Supabase belum terbaca: isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di hosting, lalu deploy ulang."
      : "Mode lokal (data di data/local-db.json).");
  } else {
    if (keyType.startsWith("SECRET")) hints.push("Kunci yang dipakai adalah secret key. Ganti dengan publishable/anon key, lalu deploy ulang.");
    const tables = ["site_settings", "packages", "faqs", "gallery_items"] as const;
    for (const t of tables) {
      // GET biasa (bukan HEAD) agar status HTTP & pesan error Supabase ikut terbaca.
      try {
        const r = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/${t}?select=*&limit=1`, {
          headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        const body = await r.text();
        if (r.ok) {
          const rows = (() => { try { return (JSON.parse(body) as unknown[]).length; } catch { return 0; } })();
          checks[t] = rows > 0 ? "ok (ada data)" : "ok (0 baris terlihat publik)";
        } else {
          let msg = body.slice(0, 300);
          try {
            const j = JSON.parse(body) as { code?: string; message?: string; hint?: string; error?: string };
            msg = [j.code, j.message || j.error, j.hint].filter(Boolean).join(" — ");
          } catch {}
          checks[t] = `GAGAL: HTTP ${r.status}${msg ? ` — ${msg}` : ""}`;
        }
      } catch (e) {
        const err = e as Error & { cause?: { code?: string; message?: string } };
        checks[t] = `GAGAL: ${err.name === "TimeoutError" ? "timeout" : err.message}${err.cause?.code ? ` (${err.cause.code})` : ""}`;
      }
    }
    const all = Object.values(checks).join(" ");
    if (/does not exist|schema cache|Could not find the table|PGRST205|42P01/i.test(all)) hints.push("Tabel belum ada: jalankan supabase/setup-lengkap.sql di Supabase SQL Editor.");
    const permission = /42501|permission denied/i.test(all);
    if (permission) hints.push("Hak akses tabel belum diberikan (42501): jalankan supabase/migrations/20261213000000_grants.sql (atau seluruh supabase/setup-lengkap.sql versi terbaru) di Supabase SQL Editor. Tidak perlu deploy ulang.");
    if (!permission && /Invalid API key|JWT|apikey|HTTP 401|No API key|unregistered/i.test(all)) hints.push("Kunci Supabase salah/tidak cocok dengan proyek: salin ulang publishable key dari proyek yang sama, lalu deploy ulang.");
    if (!permission && /HTTP 403/i.test(all)) hints.push("Akses ditolak (403): pastikan setup-lengkap.sql dijalankan sampai selesai (bagian GRANT & kebijakan RLS) dan kunci yang dipakai adalah publishable/anon.");
    if (/HTTP 5\d\d|paused|ENOTFOUND/i.test(all)) hints.push("Proyek Supabase mungkin sedang dijeda, masih dibuat, atau URL salah: buka dashboard Supabase dan pastikan proyek aktif (Restore project bila dijeda).");
    if (/fetch failed|ECONNREFUSED|timeout/i.test(all)) hints.push("Supabase tidak dapat dihubungi: cek NEXT_PUBLIC_SUPABASE_URL (https://xxxx.supabase.co) dan pastikan proyek tidak sedang dijeda.");
    if (checks.packages === "ok (0 baris terlihat publik)") hints.push("Tidak ada paket terbit: data awal mungkin belum dimasukkan (bagian akhir setup-lengkap.sql).");
  }
  const ok = mode === "supabase" ? Object.values(checks).every((v) => v.startsWith("ok")) : !isServerlessHost();
  return Response.json(
    { ok, mode, supabase_host: host || null, key_type: keyType, site_url: siteConfig.url, checks, hints },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
}

import { getDataMode, isServerlessHost, siteConfig, supabasePublicKey } from "@/config/site";
import { secretKeyConfigured } from "@/lib/supabase/admin";
import { getAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Diagnosis deployment (hanya membaca, TANPA menampilkan kunci apa pun).
 * Publik hanya melihat {ok}. Rincian (host Supabase, jenis kunci, hasil baca tabel,
 * saran) hanya untuk admin yang login, atau sementara bila STATUS_DEBUG=1 diatur di hosting.
 */
export async function GET() {
  const mode = getDataMode();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = supabasePublicKey();
  const keyType = !key ? "kosong" : key.startsWith("sb_publishable_") ? "publishable" : key.startsWith("eyJ") ? "anon (lama)" : key.startsWith("sb_secret_") ? "SECRET — JANGAN DIPAKAI" : "tidak dikenal";
  let host = "";
  try { host = url ? new URL(url).host : ""; } catch { host = "URL tidak valid"; }

  const checks: Record<string, string> = {};
  let roleMigration = mode === "supabase" ? "tidak dapat dicek" : "tidak berlaku (mode lokal)";
  let seoMigration = mode === "supabase" ? "tidak dapat dicek" : "tidak berlaku (mode lokal)";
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
    // Migrasi poster & tinjauan (kolom facilities_pending). Dicek terpisah agar pesannya spesifik.
    if (checks.packages?.startsWith("ok")) {
      try {
        const r = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/packages?select=facilities_pending&limit=1`, {
          headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        checks.migrasi_poster_tinjauan = r.ok ? "ok" : `GAGAL: HTTP ${r.status}`;
        if (!r.ok) hints.push("Migrasi terbaru belum dijalankan: jalankan supabase/migrations/20261215000000_poster_tinjauan.sql di Supabase SQL Editor (aman diulang). Tanpa ini admin tidak bisa menyimpan paket.");
      } catch (e) {
        checks.migrasi_poster_tinjauan = `GAGAL: ${(e as Error).message}`;
      }
    }
    // Migrasi peran akun (Admin/Manager). Tidak memblokir situs: tanpa migrasi semua akun tetap admin penuh.
    try {
      const r = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/rpc/is_full_admin`, {
        method: "POST",
        headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      roleMigration = r.ok ? "ok" : "belum dijalankan";
      if (!r.ok) hints.push("Fitur peran Admin/Manager belum aktif: jalankan supabase/migrations/20261216000000_peran_akun.sql di Supabase SQL Editor (aman diulang).");
    } catch {
      roleMigration = "tidak dapat dicek";
    }
    // Migrasi SEO & atribusi (20261217). Tidak memblokir situs: tanpa migrasi kolom baru diabaikan.
    try {
      const r = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/packages?select=seo_image&limit=1`, {
        headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      seoMigration = r.ok ? "ok" : "belum dijalankan";
      if (!r.ok) hints.push("Fitur SEO & atribusi iklan belum aktif penuh: jalankan supabase/migrations/20261217000000_seo_marketing.sql di Supabase SQL Editor (aman diulang).");
    } catch {
      seoMigration = "tidak dapat dicek";
    }
    if (checks.packages === "ok (0 baris terlihat publik)") hints.push("Tidak ada paket terbit: data awal mungkin belum dimasukkan (bagian akhir setup-lengkap.sql).");
  }
  const ok = mode === "supabase" ? Object.values(checks).every((v) => v.startsWith("ok")) : !isServerlessHost();
  const tsSite = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const tsSecret = Boolean(process.env.TURNSTILE_SECRET_KEY);
  if (tsSite !== tsSecret) hints.push("Turnstile setengah terpasang: isi KEDUA variabel NEXT_PUBLIC_TURNSTILE_SITE_KEY dan TURNSTILE_SECRET_KEY, atau kosongkan keduanya, lalu deploy ulang.");
  const security = {
    turnstile: tsSite && tsSecret ? "aktif" : tsSite || tsSecret ? "setengah terpasang" : "nonaktif",
    kunci_formulir_di_server: process.env.LEAD_SUBMIT_SECRET ? "terisi" : "kosong",
    migrasi_peran_akun: roleMigration,
    migrasi_seo_marketing: seoMigration,
    undangan_pengguna: secretKeyConfigured() ? "aktif (SUPABASE_SECRET_KEY terisi di server)" : "nonaktif (hanya beri akses ke akun yang sudah ada)",
  };
  const headersOut = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const status = ok ? 200 : 503;

  const showDetails = process.env.STATUS_DEBUG === "1" || Boolean(await getAdmin().catch(() => null));
  if (!showDetails) {
    return Response.json(
      { ok, info: ok ? "Situs & database berjalan normal." : "Ada masalah. Login sebagai admin (atau atur STATUS_DEBUG=1 sementara) untuk melihat rinciannya." },
      { status, headers: headersOut },
    );
  }
  return Response.json(
    { ok, mode, supabase_host: host || null, key_type: keyType, site_url: siteConfig.url, checks, security, hints },
    { status, headers: headersOut },
  );
}

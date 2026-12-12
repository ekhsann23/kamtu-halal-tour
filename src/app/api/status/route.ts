import { createClient } from "@supabase/supabase-js";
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
    try {
      const c = createClient(url, key, { auth: { persistSession: false } });
      const tables = ["site_settings", "packages", "faqs", "gallery_items"] as const;
      for (const t of tables) {
        const r = await c.from(t).select("*", { count: "exact", head: true });
        checks[t] = r.error ? `GAGAL: ${r.error.message || r.error.code || "tidak diketahui"}` : `ok (${r.count ?? 0} baris terlihat publik)`;
      }
    } catch (e) {
      checks.koneksi = `GAGAL: ${(e as Error).message}`;
    }
    const all = Object.values(checks).join(" ");
    if (/does not exist|schema cache|Could not find the table/i.test(all)) hints.push("Tabel belum ada: jalankan supabase/setup-lengkap.sql di Supabase SQL Editor.");
    if (/Invalid API key|JWT|apikey|401|No API key/i.test(all)) hints.push("Kunci Supabase salah/tidak cocok dengan proyek: salin ulang publishable key dari proyek yang sama, lalu deploy ulang.");
    if (/fetch failed|ENOTFOUND|getaddrinfo|ECONNREFUSED|timeout/i.test(all)) hints.push("Supabase tidak dapat dihubungi: cek NEXT_PUBLIC_SUPABASE_URL (https://xxxx.supabase.co) dan pastikan proyek tidak sedang dijeda.");
    if (checks.packages?.startsWith("ok (0")) hints.push("Tidak ada paket terbit: data awal mungkin belum dimasukkan (bagian akhir setup-lengkap.sql).");
  }
  const ok = mode === "supabase" ? Object.values(checks).every((v) => v.startsWith("ok")) : !isServerlessHost();
  return Response.json(
    { ok, mode, supabase_host: host || null, key_type: keyType, site_url: siteConfig.url, checks, hints },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
}

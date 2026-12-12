// Pemeriksaan cepat setelah deploy (hanya MEMBACA, tidak mengubah data).
//   npm run check-deploy -- https://nama-situs.netlify.app
const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("Pakai: npm run check-deploy -- https://nama-situs.netlify.app");
  process.exit(2);
}
let ok = 0, fail = 0;
const check = (name, cond, info = "") => {
  if (cond) { ok++; console.log(`✔ ${name}`); } else { fail++; console.log(`✘ ${name}${info ? `\n    ${info}` : ""}`); }
};
const get = (p, opt = {}) => fetch(base + p, { redirect: "manual", ...opt });

const st = await get("/api/status");
let status = {};
try { status = await st.json(); } catch {}
check("Koneksi database (/api/status)", status.ok === true, status.checks ? `${JSON.stringify(status.checks)}\n    ${(status.hints || []).join("\n    ")}` : (status.info || `status ${st.status}`));
check("/api/status tidak membuka rincian ke publik", !status.checks && !status.supabase_host, "Rincian terlihat publik — kosongkan STATUS_DEBUG setelah selesai menyiapkan, lalu deploy ulang");

const home = await get("/");
const html = await home.text();
const hh = home.headers;
check("Header CSP (Content-Security-Policy)", /default-src 'self'/.test(hh.get("content-security-policy") || ""), "Header tidak ditemukan");
check("Header nosniff & X-Frame-Options", hh.get("x-content-type-options") === "nosniff" && !!hh.get("x-frame-options"));
if (base.startsWith("https://")) check("Header HSTS (Strict-Transport-Security)", /max-age=\d+/.test(hh.get("strict-transport-security") || ""));
check("Beranda dapat dibuka (200)", home.status === 200, `status ${home.status}`);
const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || "";
check("NEXT_PUBLIC_SITE_URL sesuai domain ini", canon.startsWith(base), `canonical = ${canon || "(tidak ada)"} — perbarui NEXT_PUBLIC_SITE_URL lalu deploy ulang`);
check("Header keamanan aktif", !!home.headers.get("x-content-type-options"), "x-content-type-options tidak ada");

for (const p of ["/paket", "/jadwal", "/tentang", "/faq", "/ketentuan", "/galeri", "/kontak", "/kebijakan-privasi", "/artikel"]) {
  const r = await get(p);
  check(`${p} (200)`, r.status === 200, `status ${r.status}`);
}
const slug = html.match(/href="\/paket\/([a-z0-9-]+)"/)?.[1];
if (slug) {
  const r = await get(`/paket/${slug}`);
  const t = await r.text();
  check(`Detail paket /paket/${slug} (200)`, r.status === 200, `status ${r.status}`);
  check("Detail paket punya judul & Open Graph", /<title>[^<]+<\/title>/.test(t) && t.includes('property="og:image"'));
} else check("Ada paket terbit di beranda", false, "Tidak ada tautan paket — cek data Supabase (seed) atau status paket");

const a = await get("/admin");
check("/admin terkunci (dialihkan ke login)", [302, 303, 307, 308].includes(a.status) && (a.headers.get("location") || "").includes("/admin/login"), `status ${a.status}`);
const csv = await get("/admin/minat/export");
check("Ekspor CSV terkunci", csv.status !== 200, `status ${csv.status}`);
const login = await get("/admin/login");
check("Halaman login admin (200, noindex)", login.status === 200 && /noindex/i.test(login.headers.get("x-robots-tag") || (await login.text())), `status ${login.status}`);
const sm = await (await get("/sitemap.xml")).text();
check("sitemap.xml memakai domain ini", sm.includes(`<loc>${base}/`), "URL di sitemap bukan domain ini — cek NEXT_PUBLIC_SITE_URL");
const wa = html.includes("https://wa.me/");
console.log(wa ? "ℹ Tombol WhatsApp aktif." : "ℹ Nomor WhatsApp belum diisi (tombol diarahkan ke formulir). Isi di Admin → Pengaturan.");

console.log(`\n${ok} lulus, ${fail} gagal.`);
process.exit(fail ? 1 : 0);

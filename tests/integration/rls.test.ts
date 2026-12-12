/**
 * Uji integrasi kebijakan RLS terhadap Postgres Supabase + PostgREST LOKAL (bukan proyek produksi).
 * Butuh: POSTGREST_URL (mis. http://localhost:54330) dan JWT_SECRET milik stack lokal tersebut,
 * serta user uji: admin 1111…, non-admin 2222… (lihat docs/UAT.md bagian "Uji RLS").
 *   POSTGREST_URL=... JWT_SECRET=... npx tsx --test tests/integration/rls.test.ts
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createHmac } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedPackages } from "../../src/data/seed";

const REST = process.env.POSTGREST_URL!;
const SECRET = process.env.JWT_SECRET!;
const ADMIN = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt(payload: object) {
  const h = b64({ alg: "HS256", typ: "JWT" });
  const p = b64({ ...payload, exp: Math.floor(Date.now() / 1000) + 3600 });
  return `${h}.${p}.${createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url")}`;
}

// Proxy kecil: supabase-js memanggil /rest/v1/*, PostgREST melayani di root.
let server: http.Server;
let base = "";
before(async () => {
  server = http.createServer((req, res) => {
    const target = new URL(REST + (req.url || "").replace(/^\/rest\/v1/, ""));
    const up = http.request(target, { method: req.method, headers: { ...req.headers, host: target.host } }, (r) => {
      res.writeHead(r.statusCode || 500, r.headers);
      r.pipe(res);
    });
    req.pipe(up);
  });
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://localhost:${(server.address() as { port: number }).port}`;
});
after(() => server.close());

const anonKey = () => jwt({ role: "anon" });
function client(token?: string): SupabaseClient {
  return createClient(base, anonKey(), {
    auth: { persistSession: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
}
const anon = () => client();
const user = () => client(jwt({ role: "authenticated", sub: USER, aud: "authenticated" }));
const admin = () => client(jwt({ role: "authenticated", sub: ADMIN, aud: "authenticated" }));

const lead = (extra: object = {}) => ({
  kind: "minat", name: "Uji RLS", whatsapp: "6281234567890", participants: 2, package_id: null, package_title: "",
  message: "", consent: true, source_url: "", utm_source: "", utm_medium: "", utm_campaign: "", ...extra,
});
const draft = { ...seedPackages[2], id: "33333333-3333-4333-8333-333333333333", slug: "uji-draf-rls", title: "Uji draf RLS", status: "draft" as const };
const draftRow: Record<string, unknown> = { ...draft };
delete draftRow.created_at;
delete draftRow.updated_at;

test("is_admin(): hanya admin bernilai true", async () => {
  assert.equal((await anon().rpc("is_admin")).data, false);
  assert.equal((await user().rpc("is_admin")).data, false);
  assert.equal((await admin().rpc("is_admin")).data, true);
});

test("admin bisa upsert paket (format repositori) dan draf tersembunyi dari publik", async () => {
  const up = await admin().from("packages").upsert(draftRow);
  assert.equal(up.error, null, up.error?.message);
  const pub = await anon().from("packages").select("slug");
  assert.ok(!pub.data!.some((p) => p.slug === "uji-draf-rls"), "draf terlihat oleh anon");
  assert.equal(pub.data!.length, 3);
  const adm = await admin().from("packages").select("slug").eq("slug", "uji-draf-rls");
  assert.equal(adm.data!.length, 1);
  const row = await admin().from("packages").select("*").eq("slug", "uji-draf-rls").single();
  assert.equal(row.data.start_date, "2027-04-22");
  assert.equal(row.data.price_from, 13900000);
  assert.equal(row.data.itinerary.length, seedPackages[2].itinerary.length);
});

test("anon & pengguna non-admin tidak bisa mengubah paket atau pengaturan", async () => {
  for (const c of [anon(), user()]) {
    const ins = await c.from("packages").insert({ ...draftRow, id: "44444444-4444-4444-8444-444444444444", slug: "tidak-boleh" });
    assert.ok(ins.error, "insert paket harus ditolak");
    const upd = await c.from("packages").update({ title: "DIRETAS" }).eq("slug", seedPackages[0].slug).select();
    assert.ok(upd.error || upd.data!.length === 0, "update paket harus tidak berpengaruh");
    const del = await c.from("packages").delete().eq("slug", seedPackages[0].slug).select();
    assert.ok(del.error || del.data!.length === 0, "hapus paket harus tidak berpengaruh");
    const set = await c.from("site_settings").upsert({ id: 1, data: { brand_name: "X" } });
    assert.ok(set.error, "ubah pengaturan harus ditolak");
  }
  const still = await anon().from("packages").select("title").eq("slug", seedPackages[0].slug).single();
  assert.equal(still.data!.title, seedPackages[0].title);
});

const submit = (l: object, secret = "") => anon().rpc("submit_lead", { p: l, p_secret: secret });

test("formulir minat: hanya lewat submit_lead; status/consent dijaga; batas kirim aktif", async () => {
  assert.ok((await anon().from("leads").insert(lead())).error, "insert langsung oleh publik harus ditolak");
  const ok = await submit(lead());
  assert.equal(ok.error, null, ok.error?.message);
  // Kolom status tidak bisa disisipkan lewat fungsi: tetap 'baru'.
  assert.equal((await submit(lead({ status: "deal", whatsapp: "6281234567891" }))).error, null);
  assert.ok((await submit(lead({ consent: false }))).error, "tanpa persetujuan harus ditolak");
  assert.ok((await submit(lead({ whatsapp: "abc" }))).error, "nomor tidak valid harus ditolak");
  // Batas: maksimal 5 kiriman per nomor per 10 menit.
  const num = "6281200009999";
  for (let i = 0; i < 5; i++) assert.equal((await submit(lead({ whatsapp: num }))).error, null);
  const sixth = await submit(lead({ whatsapp: num }));
  assert.match(sixth.error?.message || "", /RATE_LIMIT/);
  // Publik tidak boleh melihat data minat: ditolak (tanpa GRANT SELECT) atau hasil kosong (RLS).
  const pub = await anon().from("leads").select("*");
  assert.ok(pub.error || (pub.data ?? []).length === 0, "publik dapat membaca data minat");
  assert.deepEqual((await user().from("leads").select("*")).data, []);
  const adm = await admin().from("leads").select("*").eq("name", "Uji RLS");
  assert.ok(adm.data!.length >= 7);
  assert.ok(adm.data!.every((r) => r.status === "baru"));
  const upd = await admin().from("leads").update({ status: "dihubungi", admin_note: "ok" }).eq("id", adm.data![0].id).select();
  assert.equal(upd.data![0].status, "dihubungi");
  const updUser = await user().from("leads").update({ status: "batal" }).eq("id", adm.data![0].id).select();
  assert.deepEqual(updUser.data, []);
});

test("admin bisa mengubah pengaturan; publik bisa membaca", async () => {
  const cur = await anon().from("site_settings").select("data").eq("id", 1).single();
  const up = await admin().from("site_settings").upsert({ id: 1, data: { ...cur.data!.data, tagline: "Uji tagline" } });
  assert.equal(up.error, null, up.error?.message);
  const after = await anon().from("site_settings").select("data").eq("id", 1).single();
  assert.equal(after.data!.data.tagline, "Uji tagline");
  await admin().from("site_settings").upsert({ id: 1, data: cur.data!.data });
});

test("bersihkan data uji", async () => {
  await admin().from("packages").delete().eq("slug", "uji-draf-rls");
  await admin().from("leads").delete().eq("name", "Uji RLS");
});

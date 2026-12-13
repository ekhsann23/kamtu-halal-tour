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
import { posterDrafts } from "../../src/data/poster-drafts";
import { deriveDates } from "../../src/lib/departures";
import type { TourPackage } from "../../src/lib/types";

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
// Peran akun (migrasi 20261216000000_peran_akun.sql). User uji di auth.users: manager@uji.test, calon@uji.test.
const MANAGER = "44444444-4444-4444-8444-444444444444";
const CALON = "55555555-5555-4555-8555-555555555555";
const manager = () => client(jwt({ role: "authenticated", sub: MANAGER, aud: "authenticated" }));
const calon = () => client(jwt({ role: "authenticated", sub: CALON, aud: "authenticated" }));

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

// ---------- Tahap 4: draf dari poster, catatan tinjauan, unggahan Storage ----------
const posterPkg = (() => {
  const d = posterDrafts.find((x) => x.key === "brunei-jan-feb")!;
  const row: Record<string, unknown> = {
    ...deriveDates({ ...d.pkg, id: "55555555-5555-4555-8555-555555555555", created_at: "", updated_at: "" } as TourPackage),
    gallery: [{ url: "https://contoh.supabase.co/storage/v1/object/public/media/uji/poster.webp", alt: d.posterAlt, caption: "", kind: "poster", is_public: false }],
  };
  delete row.created_at;
  delete row.updated_at;
  return row;
})();

test("draf poster: admin bisa simpan (kolom facilities_pending), publik tidak melihat draf", async () => {
  const up = await admin().from("packages").upsert(posterPkg);
  assert.equal(up.error, null, up.error?.message);
  const row = await admin().from("packages").select("status, facilities_pending, gallery, departures").eq("id", posterPkg.id as string).single();
  assert.equal(row.data!.status, "draft");
  assert.ok(row.data!.facilities_pending.length > 0);
  assert.equal(row.data!.gallery[0].kind, "poster");
  assert.equal(row.data!.departures.length, 4);
  const pub = await anon().from("packages").select("id").eq("id", posterPkg.id as string);
  assert.deepEqual(pub.data ?? [], []);
  for (const c of [anon(), user()]) {
    const upd = await c.from("packages").update({ status: "published" }).eq("id", posterPkg.id as string).select();
    assert.ok(upd.error || upd.data!.length === 0, "non-admin bisa menerbitkan draf");
  }
});

test("catatan tinjauan (package_review_items): hanya admin yang bisa baca/tulis", async () => {
  const ins = await admin().from("package_review_items").insert({ package_id: posterPkg.id, text: "Konfirmasi jadwal (uji RLS)", source: "poster" }).select().single();
  assert.equal(ins.error, null, ins.error?.message);
  for (const c of [anon(), user()]) {
    const r = await c.from("package_review_items").select("*");
    assert.ok(r.error || (r.data ?? []).length === 0, "non-admin bisa membaca catatan tinjauan");
    const w = await c.from("package_review_items").insert({ package_id: posterPkg.id, text: "tidak boleh" });
    assert.ok(w.error, "non-admin bisa menambah catatan tinjauan");
    const u = await c.from("package_review_items").update({ done: true }).eq("id", ins.data!.id).select();
    assert.ok(u.error || (u.data ?? []).length === 0, "non-admin bisa mencentang catatan");
  }
  const upd = await admin().from("package_review_items").update({ done: true }).eq("id", ins.data!.id).select();
  assert.equal(upd.data![0].done, true);
  assert.ok((await admin().from("package_review_items").insert({ package_id: posterPkg.id, text: "x" })).error, "teks < 3 karakter harus ditolak");
});

// Tabel storage.objects pada stack uji adalah tiruan; kebijakan yang diuji adalah milik migrasi proyek.
const obj = (name: string, bucket = "media") => ({ bucket_id: bucket, name });
test("Storage: hanya admin yang bisa mengunggah/mengubah/menghapus objek di bucket media", async () => {
  const st = (c: SupabaseClient) => c.schema("storage").from("objects");
  assert.ok((await st(anon()).insert(obj("uji/anon.webp"))).error, "anon bisa mengunggah");
  assert.ok((await st(user()).insert(obj("uji/user.webp"))).error, "non-admin bisa mengunggah");
  // Tanpa .select(): bucket publik tidak punya kebijakan SELECT (file dibaca lewat URL publik).
  const id = "66666666-6666-4666-8666-666666666666";
  const ok = await st(admin()).insert({ id, ...obj("uji/poster.webp") });
  assert.equal(ok.error, null, ok.error?.message);
  assert.ok((await st(admin()).insert(obj("uji/lain.webp", "bucket-lain"))).error, "admin bisa mengunggah ke bucket lain");
  for (const c of [anon(), user()]) {
    const u = await st(c).update({ name: "uji/diganti.webp" }, { count: "exact" }).eq("id", id);
    assert.ok(u.error || u.count === 0, "non-admin bisa mengganti objek");
    const d = await st(c).delete({ count: "exact" }).eq("id", id);
    assert.ok(d.error || d.count === 0, "non-admin bisa menghapus objek");
  }
  const del = await st(admin()).delete({ count: "exact" }).eq("id", id);
  assert.equal(del.error, null, del.error?.message);
  assert.equal(del.count, 1, "admin tidak bisa menghapus objek");
});

// ---------- Peran akun: Admin & Manager ----------
test("peran akun: hanya admin yang bisa melihat & menambah pengguna", async () => {
  for (const c of [anon(), user()]) {
    const l = await c.rpc("admin_list_users");
    assert.ok(l.error, "daftar pengguna harus ditolak");
    const g = await c.rpc("admin_grant_role", { p_email: "manager@uji.test", p_role: "admin", p_must_change: false });
    assert.ok(g.error, "memberi peran harus ditolak");
  }
  const g = await admin().rpc("admin_grant_role", { p_email: "MANAGER@uji.test ", p_role: "manager", p_must_change: false });
  assert.equal(g.error, null, g.error?.message);
  assert.equal(g.data, MANAGER);
  const dup = await admin().rpc("admin_grant_role", { p_email: "manager@uji.test", p_role: "admin", p_must_change: false });
  assert.equal(dup.error?.code, "23505");
  const none = await admin().rpc("admin_grant_role", { p_email: "tidak-ada@uji.test", p_role: "manager", p_must_change: false });
  assert.equal(none.error, null);
  assert.equal(none.data, null, "email tanpa akun harus menghasilkan null");
  const bad = await admin().rpc("admin_grant_role", { p_email: "calon@uji.test", p_role: "owner", p_must_change: false });
  assert.equal(bad.error?.code, "22023");
  const list = await admin().rpc("admin_list_users");
  assert.equal(list.error, null, list.error?.message);
  const rows = list.data as { email: string; role: string }[];
  assert.deepEqual(rows.map((r) => [r.email, r.role]).sort(), [["admin@uji.test", "admin"], ["manager@uji.test", "manager"]]);
});

test("peran akun: manager mengelola konten, tetapi tidak pengaturan/pengguna", async () => {
  assert.equal((await manager().rpc("is_admin")).data, true);
  assert.equal((await manager().rpc("is_full_admin")).data, false);
  assert.equal((await admin().rpc("is_full_admin")).data, true);
  assert.equal((await user().rpc("is_full_admin")).data, false);
  const prof = await manager().rpc("my_admin_profile");
  assert.deepEqual(prof.data, [{ role: "manager", must_change_password: false }]);
  // konten: boleh
  const pkg = await manager().from("packages").upsert({ ...draftRow, id: "66666666-6666-4666-8666-666666666666", slug: "uji-manager" });
  assert.equal(pkg.error, null, pkg.error?.message);
  const leads = await manager().from("leads").select("id");
  assert.equal(leads.error, null, leads.error?.message);
  // pengaturan & pengguna: tidak boleh
  const cur = await anon().from("site_settings").select("data").eq("id", 1).single();
  const set = await manager().from("site_settings").upsert({ id: 1, data: { ...cur.data!.data, whatsapp_number: "620000000000" } });
  assert.ok(set.error, "manager tidak boleh mengubah pengaturan");
  const after = await anon().from("site_settings").select("data").eq("id", 1).single();
  assert.deepEqual(after.data!.data, cur.data!.data);
  assert.ok((await manager().rpc("admin_list_users")).error);
  assert.ok((await manager().rpc("admin_grant_role", { p_email: "calon@uji.test", p_role: "admin", p_must_change: false })).error);
  assert.ok((await manager().rpc("admin_set_role", { p_user: MANAGER, p_role: "admin" })).error, "manager tidak boleh menaikkan perannya");
  // tabel admin_users tidak bisa ditulis langsung, bahkan oleh admin
  const upd = await manager().from("admin_users").update({ role: "admin" }).eq("user_id", MANAGER).select();
  assert.ok(upd.error || upd.data!.length === 0, "manager tidak boleh mengubah baris admin_users");
  const ins = await admin().from("admin_users").insert({ user_id: CALON, role: "admin" });
  assert.ok(ins.error, "insert langsung ke admin_users harus ditolak");
  assert.equal((await manager().rpc("my_admin_profile")).data[0].role, "manager");
  await admin().from("packages").delete().eq("slug", "uji-manager");
});

test("peran akun: ubah peran, wajib ganti kata sandi, cabut akses; akun sendiri terlindungi", async () => {
  const self1 = await admin().rpc("admin_set_role", { p_user: ADMIN, p_role: "manager" });
  assert.equal(self1.error?.code, "22023", "admin tidak boleh menurunkan dirinya sendiri");
  const self2 = await admin().rpc("admin_remove_user", { p_user: ADMIN });
  assert.equal(self2.error?.code, "22023", "admin tidak boleh mencabut dirinya sendiri");
  assert.equal((await admin().rpc("admin_set_role", { p_user: MANAGER, p_role: "admin" })).error, null);
  assert.equal((await manager().rpc("is_full_admin")).data, true);
  assert.equal((await admin().rpc("admin_set_role", { p_user: MANAGER, p_role: "manager" })).error, null);
  assert.equal((await admin().rpc("admin_set_role", { p_user: CALON, p_role: "manager" })).error?.code, "P0002");

  const g = await admin().rpc("admin_grant_role", { p_email: "calon@uji.test", p_role: "manager", p_must_change: true });
  assert.equal(g.error, null, g.error?.message);
  assert.deepEqual((await calon().rpc("my_admin_profile")).data, [{ role: "manager", must_change_password: true }]);
  const listed = ((await admin().rpc("admin_list_users")).data as { email: string; confirmed: boolean }[]).find((r) => r.email === "calon@uji.test");
  assert.equal(listed?.confirmed, false, "undangan belum dikonfirmasi");
  assert.equal((await calon().rpc("mark_password_changed")).error, null);
  assert.deepEqual((await calon().rpc("my_admin_profile")).data, [{ role: "manager", must_change_password: false }]);
  assert.equal((await user().rpc("mark_password_changed")).error, null); // tidak berefek untuk non-admin
  assert.deepEqual((await user().rpc("my_admin_profile")).data, []);

  for (const id of [MANAGER, CALON]) assert.equal((await admin().rpc("admin_remove_user", { p_user: id })).error, null);
  assert.equal((await manager().rpc("is_admin")).data, false, "akses manager harus hilang setelah dicabut");
  assert.ok((await manager().from("leads").select("id")).data?.length === 0 || (await manager().from("leads").select("id")).error);
  assert.equal((await admin().rpc("admin_remove_user", { p_user: MANAGER })).error?.code, "P0002");
});

test("bersihkan data uji", async () => {
  await admin().from("packages").delete().eq("id", posterPkg.id as string);
  await admin().from("packages").delete().eq("slug", "uji-draf-rls");
  await admin().from("leads").delete().eq("name", "Uji RLS");
});

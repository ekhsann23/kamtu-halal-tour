import { test } from "node:test";
import assert from "node:assert/strict";
import { canAccessPath, isEmail, isRole, passwordProblem } from "../../src/lib/auth/roles";
import { createSessionToken, hashPassword, readSessionToken, verifyPassword } from "../../src/lib/auth/local-session";
import { navGroupsFor } from "../../src/components/admin/nav";

test("kebijakan kata sandi: panjang, variasi, beda dari email & kata sandi lama", () => {
  assert.match(passwordProblem("pendek")!, /minimal 10/);
  assert.match(passwordProblem("aaaaaaaaaaaa")!, /mudah ditebak/);
  assert.match(passwordProblem(" spasi-di-depan1")!, /spasi/);
  assert.match(passwordProblem("admin@kamtu.id", { email: "admin@kamtu.id" })!, /email/);
  assert.match(passwordProblem("namapanjangku", { email: "namapanjangku@kamtu.id" })!, /email/);
  assert.match(passwordProblem("sama-persis-123", { current: "sama-persis-123" })!, /berbeda/);
  assert.match(passwordProblem("x".repeat(40) + "yz".repeat(20))!, /maksimal 72/);
  assert.equal(passwordProblem("unta biru makan kurma"), null);
});

test("peran: Manager tidak bisa membuka Pengaturan & Pengguna; Admin bisa semua", () => {
  assert.ok(isRole("admin") && isRole("manager") && !isRole("owner"));
  for (const p of ["/admin", "/admin/paket", "/admin/paket/abc", "/admin/minat", "/admin/akun", "/admin/impor-poster"]) {
    assert.ok(canAccessPath("manager", p), p);
  }
  for (const p of ["/admin/pengaturan", "/admin/pengguna", "/admin/pengguna/x"]) {
    assert.ok(!canAccessPath("manager", p), p);
    assert.ok(canAccessPath("admin", p), p);
  }
});

test("menu: item khusus Admin disembunyikan untuk Manager", () => {
  const hrefs = (r: "admin" | "manager") => navGroupsFor(r).flatMap((g) => g.items.map((i) => i.href));
  assert.ok(hrefs("admin").includes("/admin/pengguna") && hrefs("admin").includes("/admin/pengaturan"));
  assert.ok(!hrefs("manager").includes("/admin/pengguna") && !hrefs("manager").includes("/admin/pengaturan"));
  assert.ok(hrefs("manager").includes("/admin/paket") && hrefs("manager").includes("/admin/minat"));
  for (const h of hrefs("manager")) assert.ok(canAccessPath("manager", h), h);
});

test("email: validasi sederhana", () => {
  assert.ok(isEmail("tim@kamtu.id"));
  assert.ok(!isEmail("tim@kamtu") && !isEmail("bukan email") && !isEmail(""));
});

test("sesi lokal: hash scrypt & token membawa versi sesi", () => {
  process.env.SESSION_SECRET = "x".repeat(40);
  const h = hashPassword("kata sandi uji 123");
  assert.match(h, /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.ok(verifyPassword("kata sandi uji 123", h));
  assert.ok(!verifyPassword("kata sandi salah", h));
  const { token } = createSessionToken("manager@kamtu.local", 3);
  assert.deepEqual(readSessionToken(token), { email: "manager@kamtu.local", v: 3 });
  const tampered = token.replace(/^[^.]+/, Buffer.from(JSON.stringify({ email: "admin@x", v: 3, exp: 9e9 })).toString("base64url"));
  assert.equal(readSessionToken(tampered), null);
});

import { telHref } from "../../src/lib/format";
test("telepon kantor: tautan tel: dari format yang diketik admin", () => {
  assert.equal(telHref("021-1234-5678"), "tel:+622112345678");
  assert.equal(telHref("0813 1729 5505"), "tel:+6281317295505");
  assert.equal(telHref("+62 813-1729-5505"), "tel:+6281317295505");
  assert.equal(telHref("62 21 555 0000"), "tel:+62215550000");
});

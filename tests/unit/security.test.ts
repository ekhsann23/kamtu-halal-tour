import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstile, clientIp } from "../../src/lib/turnstile";
import { buildCsp, securityHeaders } from "../../src/config/security-headers";

const res = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

test("Turnstile: token kosong ditolak tanpa memanggil Cloudflare", async () => {
  let called = false;
  const f = (async () => { called = true; return { ok: true, json: async () => ({ success: true }) }; }) as unknown as typeof fetch;
  assert.deepEqual(await verifyTurnstile("", null, "s", f), { ok: false, reason: "missing" });
  assert.equal(called, false);
});

test("Turnstile: sukses, ditolak, dan layanan gagal (fail-closed)", async () => {
  assert.deepEqual(await verifyTurnstile("t", "1.2.3.4", "s", res({ success: true })), { ok: true });
  assert.deepEqual(await verifyTurnstile("t", null, "s", res({ success: false })), { ok: false, reason: "invalid" });
  const boom = (async () => { throw new Error("network"); }) as unknown as typeof fetch;
  assert.deepEqual(await verifyTurnstile("t", null, "s", boom), { ok: false, reason: "unavailable" });
});

test("clientIp membaca header hosting", () => {
  assert.equal(clientIp(new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" })), "9.9.9.9");
  assert.equal(clientIp(new Headers({ "x-nf-client-connection-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" })), "8.8.8.8");
  assert.equal(clientIp(new Headers()), null);
});

test("CSP produksi: tanpa unsafe-eval, memuat Supabase & Turnstile", () => {
  const csp = buildCsp({ supabaseOrigin: "https://abc.supabase.co", dev: false });
  assert.ok(!csp.includes("unsafe-eval"));
  assert.match(csp, /img-src[^;]*https:\/\/abc\.supabase\.co/);
  assert.match(csp, /connect-src[^;]*https:\/\/abc\.supabase\.co/);
  assert.match(csp, /frame-src[^;]*challenges\.cloudflare\.com/);
  assert.match(csp, /frame-src 'self'/, "pratinjau ponsel admin (iframe) harus diizinkan");
  assert.match(csp, /frame-ancestors 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(buildCsp({ supabaseOrigin: null, dev: true }), /unsafe-eval/);
});

test("Header keamanan lengkap", () => {
  const h = Object.fromEntries(securityHeaders({ supabaseOrigin: null, dev: false }).map((x) => [x.key.toLowerCase(), x.value]));
  assert.match(h["strict-transport-security"], /max-age=31536000/);
  assert.equal(h["x-content-type-options"], "nosniff");
  assert.ok(h["content-security-policy"]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDestinations, breadcrumbLd, destinationName, destinationSlug, ldJson, organizationLd, touristTripLd, DESTINATION_MIN_INTRO } from "../../src/lib/seo";
import { leadChannel } from "../../src/lib/channels";
import { buildCsp } from "../../src/config/security-headers";
import { seedPackages, seedSettings } from "../../src/data/seed";
import { packageSchema, leadSchema } from "../../src/lib/validation";

const pkg = seedPackages[0];

test("Organization: tidak mengarang alamat/telepon bila kosong", () => {
  const ld = organizationLd({ ...seedSettings, address: "", whatsapp_number: "", email: "" });
  assert.equal("address" in ld, false);
  assert.equal("telephone" in ld, false);
  assert.equal("aggregateRating" in ld, false);
  const withAddr = organizationLd({ ...seedSettings, address: "Jl. Contoh 1", whatsapp_number: "628111" });
  assert.equal((withAddr.address as { streetAddress: string }).streetAddress, "Jl. Contoh 1");
  assert.equal(withAddr.telephone, "+628111");
});

test("TouristTrip: offer hanya dari harga nyata, ketersediaan hanya bila diverifikasi", () => {
  const future = { id: "j1", start_date: "2099-03-19", end_date: "2099-03-21", price: 9000000, price_original: null, status: "tersedia" as const, status_verified: false, seats_note: "", note: "" };
  const ld = touristTripLd({ ...pkg, departures: [future] }, seedSettings);
  const offers = ld.offers as Record<string, unknown>[];
  assert.equal(offers.length, 1);
  assert.equal(offers[0].price, "9000000");
  assert.equal(offers[0].priceCurrency, "IDR");
  assert.equal("availability" in offers[0], false);
  const verified = touristTripLd({ ...pkg, departures: [{ ...future, status_verified: true, status: "penuh" }] }, seedSettings);
  assert.equal((verified.offers as Record<string, unknown>[])[0].availability, "https://schema.org/SoldOut");
  const noPrice = touristTripLd({ ...pkg, price_from: null, departures: [{ ...future, price: null }] }, seedSettings);
  assert.equal("offers" in noPrice, false);
  assert.equal("aggregateRating" in ld, false);
});

test("JSON-LD aman disisipkan di <script>", () => {
  assert.equal(ldJson({ a: "</script><b>" }).includes("</script>"), false);
  const bc = breadcrumbLd([{ name: "Beranda", path: "/" }, { name: "X", path: "/x" }]);
  assert.equal((bc.itemListElement as unknown[]).length, 2);
});

test("Destinasi: noindex sampai teks pengantar orisinal cukup panjang", () => {
  const list = buildDestinations(seedPackages, seedSettings);
  const brunei = list.find((d) => d.slug === "brunei-darussalam");
  assert.ok(brunei);
  assert.equal(brunei.indexable, false);
  const withIntro = buildDestinations(seedPackages, {
    ...seedSettings,
    destination_pages: [{ name: "Brunei Darussalam", seo_title: "", seo_description: "", intro: "x".repeat(DESTINATION_MIN_INTRO) }],
  });
  assert.equal(withIntro.find((d) => d.slug === "brunei-darussalam")?.indexable, true);
});

test("Kanal lead: Google Ads, organik, sosial, langsung", () => {
  const base = { utm_source: "", utm_medium: "", gclid: "", referrer: "" };
  assert.equal(leadChannel({ ...base, gclid: "abc" }), "google_ads");
  assert.equal(leadChannel({ ...base, utm_source: "google", utm_medium: "cpc" }), "google_ads");
  assert.equal(leadChannel({ ...base, referrer: "www.google.co.id" }), "google_organic");
  assert.equal(leadChannel({ ...base, utm_source: "instagram", utm_medium: "social" }), "social");
  assert.equal(leadChannel({ ...base, referrer: "l.instagram.com" }), "social");
  assert.equal(leadChannel(base), "direct");
});

test("CSP: domain Google hanya ditambahkan bila GA/Ads diaktifkan", () => {
  assert.equal(buildCsp({ supabaseOrigin: null }).includes("googletagmanager"), false);
  const ga = buildCsp({ supabaseOrigin: null, ga: true });
  assert.match(ga, /script-src[^;]*googletagmanager/);
  assert.match(ga, /connect-src[^;]*google-analytics/);
  assert.equal(ga.includes("doubleclick"), false);
  assert.match(buildCsp({ supabaseOrigin: null, ads: true }), /googleadservices/);
});

test("Validasi: canonical khusus & atribusi lead", () => {
  const ok = packageSchema.safeParse({ ...pkg, canonical_url: "/paket/lain" });
  assert.equal(ok.success, true);
  const bad = packageSchema.safeParse({ ...pkg, canonical_url: "//evil.example" });
  assert.equal(bad.success, false);
  const lead = leadSchema.safeParse({
    kind: "minat", name: "Budi", whatsapp: "081234567890", participants: "2", package_id: "", message: "", departure_label: "",
    consent: true, source_url: "", utm_source: "google", utm_medium: "cpc", utm_campaign: "brunei_open_trip",
    utm_content: "search_ad", utm_term: "open trip brunei", gclid: "Cj0KCQ", landing_page: "/paket/x", referrer: "www.google.com",
  });
  assert.equal(lead.success, true);
  if (lead.success) assert.equal(lead.data.gclid, "Cj0KCQ");
});

test("Judul paket: dipersingkat bertahap agar ≤ 60 karakter", async () => {
  const { packagePageTitle, TITLE_MAX } = await import("../../src/lib/seo");
  assert.equal(packagePageTitle("Japan + Brunei", "1–7 Apr 2027"), "Japan + Brunei — 1–7 Apr 2027 | Kamtu Halal Tour");
  const long = packagePageTitle("Umrah Premium Comfort Pelataran — Garuda Indonesia", "15–22 Juni 2027");
  assert.ok(long.length <= TITLE_MAX, long);
  assert.ok(long.startsWith("Umrah Premium Comfort Pelataran — Garuda Indonesia"));
  assert.equal(packagePageTitle("Paket", "1 Jan", "Judul SEO dari admin"), "Judul SEO dari admin | Kamtu Halal Tour");
});

test("Deskripsi: dipotong di batas kata, ≤ 160 karakter", async () => {
  const { clipDescription } = await import("../../src/lib/seo");
  const d = clipDescription("kata ".repeat(60));
  assert.ok(d.length <= 160 && d.endsWith("…") && !d.includes("  "), d);
  assert.equal(clipDescription("Pendek saja."), "Pendek saja.");
});

test("Destinasi: keterangan dalam kurung digabung jadi satu halaman", () => {
  assert.equal(destinationName("Inggris (United Kingdom)"), "Inggris");
  assert.equal(destinationSlug("Inggris (United Kingdom)"), "inggris");
  assert.equal(destinationSlug("Brunei Darussalam"), "brunei-darussalam");
  const a = { ...pkg, id: "a", slug: "a", destinations: ["Inggris"] };
  const b = { ...pkg, id: "b", slug: "b", destinations: ["Inggris (United Kingdom)", "Inggris"] };
  const list = buildDestinations([a, b], seedSettings);
  const inggris = list.filter((d) => d.slug.startsWith("inggris"));
  assert.equal(inggris.length, 1);
  assert.equal(inggris[0].name, "Inggris");
  assert.equal(inggris[0].packages.length, 2);
});

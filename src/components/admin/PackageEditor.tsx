"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import type { PriceTier, PublishStatus, SiteSettings, TourPackage } from "@/lib/types";
import { savePackageAction, type FormState } from "@/app/admin/actions";
import { PackageDetail } from "@/components/site/PackageDetail";
import { daysBetweenInclusive, slugify } from "@/lib/format";
import { FormMessage, StatusBadge } from "./ui";
import { ImageField } from "./ImageField";
import { GalleryEditor } from "./GalleryEditor";
import { StringListEditor } from "./ListEditor";
import { ItineraryEditor } from "./ItineraryEditor";
import { DepartureEditor } from "./DepartureEditor";
import { deriveDates } from "@/lib/departures";
import { pendingPackageTopics, publicPackage, publicSettings } from "@/lib/public-content";
import { SerpPreview } from "./SerpPreview";
import { siteConfig } from "@/config/site";

type Draft = Omit<TourPackage, "id" | "created_at" | "updated_at"> & { id?: string; created_at?: string; updated_at?: string };

export const emptyPackage: Draft = {
  slug: "", title: "", status: "draft", is_promoted: false, sort_order: 0, trip_type: "Open Trip", edition_label: "", region: "",
  destinations: [], cities: [], summary: "", description: "", cover_image: "", cover_alt: "", gallery: [],
  start_date: null, end_date: null, duration_days: null, departure_city: "", price_from: null, price_original: null,
  price_note: "", price_tiers: [], airline: "", flight_info: "", baggage: "", hotel_info: "", transport_info: "",
  tour_leader_info: "", documents_info: "", payment_terms: "", includes: [], excludes: [], facilities_pending: [], prayer_info: "",
  halal_food_info: "", muslim_friendly_notes: "", terms: "", itinerary: [], itinerary_is_sample: false, departures: [], seo_title: "", seo_description: "", seo_image: "", canonical_url: "",
};

const num = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d === "" ? null : Number(d);
};

function Section({ title, children, id }: { title: string; children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="card space-y-4 p-5">
      <h3 id={id} className="text-lg font-extrabold text-brand-800">{title}</h3>
      {children}
    </section>
  );
}

export function PackageEditor({ initial, settings, allPackages, openReviews = 0 }: { initial: Draft; settings: SiteSettings; allPackages: { id: string; title: string }[]; openReviews?: number }) {
  const [p, setP] = useState<Draft>(initial);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [state, action, pending] = useActionState(savePackageAction, { ok: false, message: "", errors: {} } as FormState);
  const [intent, setIntent] = useState<PublishStatus>(initial.status);
  const e = state.errors;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setP((x) => ({ ...x, [k]: v }));

  const payload = useMemo(() => JSON.stringify(p), [p]);
  const previewPkg = useMemo(
    () => deriveDates({ ...p, id: p.id || "00000000-0000-4000-8000-000000000000", created_at: "", updated_at: "" } as TourPackage),
    [p],
  );

  const text = (k: keyof Draft, label: string, opts: { area?: boolean; hint?: string; placeholder?: string; rows?: number } = {}) => {
    const id = `pkg-${String(k)}`;
    const err = e[String(k)];
    const common = {
      id,
      className: "field",
      value: (p[k] as string) ?? "",
      placeholder: opts.placeholder,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `${id}-err` : opts.hint ? `${id}-hint` : undefined,
      onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, ev.target.value as never),
    };
    return (
      <div>
        <label htmlFor={id} className="field-label">{label}</label>
        {opts.area ? <textarea rows={opts.rows ?? 3} {...common} /> : <input {...common} />}
        {opts.hint && <p id={`${id}-hint`} className="field-hint">{opts.hint}</p>}
        {err && <p id={`${id}-err`} className="field-error">{err}</p>}
      </div>
    );
  };

  const autoDays = daysBetweenInclusive(previewPkg.start_date, previewPkg.end_date);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />

      <div className="sticky top-16 z-20 lg:top-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b bg-white/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <div className="flex items-center gap-2">
          <StatusBadge status={initial.status} />
          <div role="tablist" aria-label="Mode editor" className="flex rounded-full bg-slate-100 p-1">
            <button type="button" role="tab" aria-selected={tab === "edit"} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === "edit" ? "bg-white shadow" : ""}`} onClick={() => setTab("edit")}>Edit</button>
            <button type="button" role="tab" aria-selected={tab === "preview"} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === "preview" ? "bg-white shadow" : ""}`} onClick={() => setTab("preview")}>Pratinjau</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" name="intent" value="draft" className="btn btn-outline btn-sm" disabled={pending} onClick={() => setIntent("draft")}>
            {pending && intent === "draft" ? "Menyimpan…" : "Simpan sebagai draf"}
          </button>
          <button type="submit" name="intent" value="published" className="btn btn-primary btn-sm" disabled={pending} onClick={() => setIntent("published")}>
            {pending && intent === "published" ? "Menyimpan…" : initial.status === "published" ? "Simpan & tetap terbit" : "Simpan & terbitkan"}
          </button>
        </div>
      </div>

      {openReviews > 0 && initial.status !== "published" && (
        <label className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <input type="checkbox" name="confirm_reviewed" value="1" className="mt-0.5 h-5 w-5 accent-brand-700" />
          <span>
            <strong>Saya sudah meninjau data paket ini.</strong> Masih ada {openReviews} catatan tinjauan yang belum dicentang. Centang ini hanya bila
            harga, jadwal, dan fasilitas sudah dikonfirmasi, lalu tekan &quot;Simpan &amp; terbitkan&quot;.
          </span>
        </label>
      )}
      <FormMessage state={state} />
      {state.ok && initial.slug && (
        <p className="text-sm">
          <Link href={`/paket/${p.slug}`} target="_blank" className="font-semibold text-brand-700 underline">Buka halaman publik</Link>
        </p>
      )}

      {tab === "preview" ? (
        <div className="adm-public overflow-hidden rounded-2xl border-4 border-dashed border-sun-400">
          <p className="bg-sun-300 px-4 py-2 text-sm font-bold">Pratinjau — belum tersimpan (sama dengan yang dilihat publik; gambar yang disembunyikan tidak tampil). Untuk tampilan ponsel, simpan dulu lalu buka &quot;Pratinjau desktop &amp; ponsel&quot;.</p>
          <PackageDetail pkg={publicPackage(previewPkg)} pendingTopics={pendingPackageTopics(previewPkg)} settings={publicSettings(settings)} allPackages={allPackages} preview />
        </div>
      ) : (
        <div className="space-y-6">
          <Section title="Informasi dasar" id="sec-dasar">
            <div>
              <label htmlFor="pkg-title" className="field-label">Nama paket</label>
              <input
                id="pkg-title"
                className="field"
                value={p.title}
                aria-invalid={e.title ? true : undefined}
                onChange={(ev) => {
                  const title = ev.target.value;
                  setP((x) => ({ ...x, title, slug: slugTouched ? x.slug : slugify(title) }));
                }}
              />
              {e.title && <p className="field-error">{e.title}</p>}
            </div>
            <div>
              <label htmlFor="pkg-slug" className="field-label">Slug URL</label>
              <input id="pkg-slug" className="field" value={p.slug} aria-invalid={e.slug ? true : undefined} aria-describedby="pkg-slug-hint" onChange={(ev) => { setSlugTouched(true); set("slug", slugify(ev.target.value) || ev.target.value.toLowerCase()); }} />
              <p id="pkg-slug-hint" className="field-hint">Alamat halaman: /paket/{p.slug || "…"}. Hindari mengubah slug paket yang sudah dipakai di iklan.</p>
              {e.slug && <p className="field-error">{e.slug}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {text("trip_type", "Jenis perjalanan", { placeholder: "Open Trip" })}
              {text("edition_label", "Label edisi", { placeholder: "Edisi Lebaran + Open House" })}
              {text("region", "Wilayah", { placeholder: "Asia, Eropa, Turki" })}
            </div>
            {text("summary", "Ringkasan singkat", { area: true, rows: 2, hint: "1–2 kalimat, tampil di kartu dan bagian atas halaman." })}
            {text("description", "Deskripsi lengkap (opsional)", { area: true, rows: 5 })}
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={p.is_promoted} onChange={(ev) => set("is_promoted", ev.target.checked)} />
                Tandai sebagai promo (tampil di beranda)
              </label>
              <div className="flex items-center gap-2">
                <label htmlFor="pkg-sort" className="font-semibold">Urutan</label>
                <input id="pkg-sort" type="number" min={0} className="field w-24" value={p.sort_order} onChange={(ev) => set("sort_order", Number(ev.target.value) || 0)} />
              </div>
            </div>
          </Section>

          <Section title="Destinasi & foto" id="sec-dest">
            <div className="grid gap-6 md:grid-cols-2">
              <StringListEditor idPrefix="dest" label="Negara tujuan" items={p.destinations} onChange={(v) => set("destinations", v)} placeholder="mis. Brunei Darussalam" />
              <StringListEditor idPrefix="city" label="Kota yang dikunjungi" items={p.cities} onChange={(v) => set("cities", v)} placeholder="mis. Bandar Seri Begawan" />
            </div>
            <ImageField id="pkg-cover" label="Foto sampul" value={p.cover_image} onChange={(v) => set("cover_image", v)} error={e.cover_image} />
            {text("cover_alt", "Teks alternatif foto sampul", { hint: "Jelaskan isi foto untuk pembaca layar, mis. 'Masjid berkubah emas di tepi sungai'." })}
            <GalleryEditor
              items={p.gallery}
              onChange={(v) => set("gallery", v)}
              coverUrl={p.cover_image}
              onSetCover={(img) => setP((x) => ({ ...x, cover_image: img.url, cover_alt: x.cover_alt || img.alt }))}
              errors={e}
            />
          </Section>

          <Section title="Jadwal & harga" id="sec-harga">
            <DepartureEditor items={p.departures} onChange={(v) => set("departures", v)} errors={e} />
            <div className="max-w-xs">
              <label htmlFor="pkg-days" className="field-label">Durasi (hari)</label>
              <input id="pkg-days" type="number" min={1} max={90} className="field" value={p.duration_days ?? ""} placeholder={autoDays ? String(autoDays) : ""} aria-describedby="pkg-days-hint" onChange={(ev) => set("duration_days", ev.target.value ? Number(ev.target.value) : null)} />
              <p id="pkg-days-hint" className="field-hint">Kosongkan untuk dihitung dari jadwal terdekat{autoDays ? ` (${autoDays} hari)` : ""}.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pkg-price" className="field-label">Harga mulai dari (Rp) — dipakai bila jadwal tidak punya harga sendiri</label>
                <input id="pkg-price" inputMode="numeric" className="field" value={p.price_from ?? ""} placeholder="6150000" onChange={(ev) => set("price_from", num(ev.target.value))} aria-invalid={e.price_from ? true : undefined} />
                {e.price_from && <p className="field-error">{e.price_from}</p>}
              </div>
              <div>
                <label htmlFor="pkg-price-orig" className="field-label">Harga normal / coret (Rp, opsional)</label>
                <input id="pkg-price-orig" inputMode="numeric" className="field" value={p.price_original ?? ""} onChange={(ev) => set("price_original", num(ev.target.value))} />
              </div>
            </div>
            {text("price_note", "Catatan harga", { placeholder: "mis. Harga per orang, kamar quad" })}
            <fieldset>
              <legend className="field-label">Harga per tipe kamar (opsional)</legend>
              <ul className="space-y-2">
                {p.price_tiers.map((t, i) => {
                  const upd = (patch: Partial<PriceTier>) => set("price_tiers", p.price_tiers.map((x, k) => (k === i ? { ...x, ...patch } : x)));
                  return (
                    <li key={i} className="flex flex-wrap gap-2 sm:flex-nowrap">
                      <label className="sr-only" htmlFor={`tier-l-${i}`}>Tipe kamar {i + 1}</label>
                      <input id={`tier-l-${i}`} className="field" placeholder="Tipe (mis. Quad)" value={t.label} onChange={(ev) => upd({ label: ev.target.value })} />
                      <label className="sr-only" htmlFor={`tier-p-${i}`}>Harga tipe {i + 1}</label>
                      <input id={`tier-p-${i}`} className="field" inputMode="numeric" placeholder="Harga" value={t.price ?? ""} onChange={(ev) => upd({ price: num(ev.target.value) })} />
                      <label className="sr-only" htmlFor={`tier-n-${i}`}>Catatan tipe {i + 1}</label>
                      <input id={`tier-n-${i}`} className="field" placeholder="Catatan" value={t.note} onChange={(ev) => upd({ note: ev.target.value })} />
                      <button type="button" className="btn btn-sm text-accent-600 hover:bg-red-50" onClick={() => set("price_tiers", p.price_tiers.filter((_, k) => k !== i))} aria-label={`Hapus tipe ${i + 1}`}>✕</button>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => set("price_tiers", [...p.price_tiers, { label: "", price: null, note: "" }])}>+ Tambah tipe kamar</button>
            </fieldset>
          </Section>

          <Section title="Fasilitas" id="sec-fas">
            <div className="grid gap-6 md:grid-cols-2">
              <StringListEditor idPrefix="inc" label="Termasuk" items={p.includes} onChange={(v) => set("includes", v)} />
              <StringListEditor idPrefix="exc" label="Tidak termasuk" items={p.excludes} onChange={(v) => set("excludes", v)} />
            </div>
            <StringListEditor idPrefix="pend" label="Belum dikonfirmasi" items={p.facilities_pending} onChange={(v) => set("facilities_pending", v)} placeholder="mis. Makan siang & malam di Makkah" />
            <p className="field-hint">Masukkan ke &quot;Termasuk&quot; hanya fasilitas yang sudah pasti. Yang masih ragu, taruh di &quot;Belum dikonfirmasi&quot; — tampil ke publik sebagai &quot;tanyakan ke tim kami&quot;.</p>
          </Section>

          <Section title="Itinerary" id="sec-itin">
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={p.itinerary_is_sample} onChange={(ev) => set("itinerary_is_sample", ev.target.checked)} />
              Itinerary masih contoh / belum final — disembunyikan dari publik (pengunjung diminta meminta itinerary via WhatsApp). Hapus centang setelah itinerary final.
            </label>
            <ItineraryEditor days={p.itinerary} onChange={(v) => set("itinerary", v)} errors={e} />
          </Section>

          <Section title="Informasi perjalanan" id="sec-info">
            <div className="grid gap-4 md:grid-cols-2">
              {text("airline", "Maskapai")}
              {text("baggage", "Bagasi")}
              {text("departure_city", "Kota keberangkatan")}
              {text("transport_info", "Transportasi")}
            </div>
            {text("flight_info", "Detail penerbangan", { area: true })}
            {text("hotel_info", "Hotel", { area: true })}
            {text("tour_leader_info", "Tour leader", { area: true, rows: 2 })}
            {text("documents_info", "Dokumen yang diperlukan", { area: true })}
            {text("payment_terms", "Ketentuan pembayaran", { area: true })}
            {text("terms", "Syarat & ketentuan lain", { area: true, rows: 4 })}
          </Section>

          <Section title="Ramah Muslim" id="sec-muslim">
            <p className="text-sm text-slate-600">Isi hanya berdasarkan informasi yang benar untuk paket ini. Bagian kosong tidak ditampilkan.</p>
            {text("prayer_info", "Waktu salat", { area: true, placeholder: "mis. Jadwal disesuaikan dengan waktu salat; tour leader menginformasikan lokasi masjid/musala." })}
            {text("halal_food_info", "Makanan halal", { area: true })}
            {text("muslim_friendly_notes", "Fasilitas ramah Muslim lain", { area: true })}
          </Section>

          <Section title="SEO & berbagi tautan" id="sec-seo">
            <p className="text-sm text-slate-600">
              Tulis untuk calon peserta, bukan untuk mesin: sebut destinasi, jenis perjalanan, dan bulan/tahun secara wajar
              (mis. &quot;Open Trip Brunei Lebaran Maret 2027 | Paket Wisata Halal&quot;). Jangan menumpuk kata kunci. Slug URL diatur di bagian Info dasar.
            </p>
            {text("seo_title", "Judul SEO (maks. 70 karakter)", { hint: `${p.seo_title.length}/70 — kosongkan untuk memakai nama paket. " | Kamtu Halal Tour" ditambahkan otomatis.` })}
            {text("seo_description", "Deskripsi SEO / meta description (maks. 200 karakter)", { area: true, rows: 2, hint: `${p.seo_description.length}/200 — ideal 70–160 karakter.` })}
            <ImageField id="pkg-seo-image" label="Gambar SEO / berbagi tautan (opsional)" value={p.seo_image} onChange={(v) => set("seo_image", v)} error={e.seo_image} />
            <p className="field-hint -mt-2">Ukuran ideal 1200×630 px (JPG/WebP). Kosongkan untuk memakai gambar otomatis berisi nama & harga paket.</p>
            {text("canonical_url", "Canonical khusus (opsional — biasanya dikosongkan)", { placeholder: `/paket/${p.slug || "slug-paket"}`, hint: "Isi HANYA bila halaman ini duplikat dari paket lain dan Anda ingin Google memakai URL paket itu. Kosong = URL paket ini sendiri." })}
            <SerpPreview
              title={`${p.seo_title || p.title || "Nama paket"} | Kamtu Halal Tour`}
              description={p.seo_description || p.summary}
              url={`${siteConfig.url}/paket/${p.slug || "slug-paket"}`}
            />
            {p.status !== "published" && <p className="text-sm text-amber-800">Paket ini belum terbit: tidak tampil di situs, tidak masuk sitemap, dan tidak bisa diindeks Google.</p>}
          </Section>
        </div>
      )}
    </form>
  );
}

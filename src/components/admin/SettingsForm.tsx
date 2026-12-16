"use client";

import { useActionState, useMemo, useState } from "react";
import type { DestinationPage, SiteSettings, Step } from "@/lib/types";
import { SerpPreview } from "./SerpPreview";
import { siteConfig } from "@/config/site";
import { saveSettingsAction, type FormState } from "@/app/admin/actions";
import { FormMessage, SaveResultDialog } from "./ui";
import { ImageField } from "./ImageField";
import { StringListEditor } from "./ListEditor";

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [s, setS] = useState(initial);
  const [state, action, pending] = useActionState(saveSettingsAction, { ok: false, message: "", errors: {} } as FormState);
  const payload = useMemo(() => JSON.stringify(s), [s]);
  const e = state.errors;
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((x) => ({ ...x, [k]: v }));

  const f = (k: keyof SiteSettings, label: string, o: { area?: boolean; hint?: string; placeholder?: string; type?: string; rows?: number } = {}) => {
    const id = `set-${k}`;
    const props = {
      id,
      className: "field",
      value: s[k] as string,
      placeholder: o.placeholder,
      "aria-invalid": e[k] ? true : undefined,
      "aria-describedby": o.hint ? `${id}-hint` : undefined,
      onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, ev.target.value as never),
    };
    return (
      <div>
        <label htmlFor={id} className="field-label">{label}</label>
        {o.area ? <textarea rows={o.rows ?? 3} {...props} /> : <input type={o.type || "text"} {...props} />}
        {o.hint && <p id={`${id}-hint`} className="field-hint">{o.hint}</p>}
        {e[k] && <p className="field-error">{e[k]}</p>}
      </div>
    );
  };

  const steps = (k: "booking_steps" | "travel_process", legend: string, prefix: string) => {
    const list = s[k] as Step[];
    const upd = (v: Step[]) => set(k, v);
    const move = (i: number, d: number) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return;
      const n = [...list];
      [n[i], n[j]] = [n[j], n[i]];
      upd(n);
    };
    return (
      <fieldset>
        <legend className="field-label">{legend}</legend>
        <ol className="space-y-3">
          {list.map((st, i) => (
            <li key={i} className="rounded-xl border p-3">
              <label htmlFor={`${prefix}-t-${i}`} className="field-label">Langkah {i + 1} — judul</label>
              <input id={`${prefix}-t-${i}`} className="field" value={st.title} onChange={(ev) => upd(list.map((x, j) => (j === i ? { ...x, title: ev.target.value } : x)))} />
              <label htmlFor={`${prefix}-d-${i}`} className="field-label mt-2">Langkah {i + 1} — keterangan</label>
              <textarea id={`${prefix}-d-${i}`} rows={2} className="field" value={st.description} onChange={(ev) => upd(list.map((x, j) => (j === i ? { ...x, description: ev.target.value } : x)))} />
              <div className="mt-2 flex gap-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Naikkan langkah ${i + 1}`}>↑</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Turunkan langkah ${i + 1}`}>↓</button>
                <button type="button" className="btn btn-sm text-accent-600 hover:bg-red-50" onClick={() => upd(list.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            </li>
          ))}
        </ol>
        {list.length < 8 && <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => upd([...list, { title: "", description: "" }])}>+ Tambah langkah</button>}
      </fieldset>
    );
  };

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />
      <SaveResultDialog state={state} />
      {!state.ok && <FormMessage state={state} />}
      <section className="card space-y-4 p-5" aria-labelledby="s-kontak">
        <h2 id="s-kontak" className="text-lg font-extrabold text-brand-800">Kontak & WhatsApp</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {f("whatsapp_number", "Nomor WhatsApp (format internasional)", { placeholder: "6281234567890", hint: "Tanpa + dan tanpa spasi. Nomor 08xx otomatis diubah ke 628xx. Kosongkan bila belum siap — tombol akan mengarah ke formulir." })}
          {f("whatsapp_display", "Nomor yang ditampilkan", { placeholder: "0812-3456-7890" })}
        </div>
        {f("phone_number", "Telepon kantor (opsional)", { placeholder: "021-1234-5678", hint: "Isi hanya bila nomor ini bisa menerima panggilan telepon biasa. Akan tampil sebagai tombol “Telepon” di footer dan halaman Kontak." })}
        {f("whatsapp_greeting", "Pesan pembuka WhatsApp (umum)", { area: true, rows: 2 })}
        <div className="grid gap-4 md:grid-cols-2">
          {f("instagram_url", "Instagram (URL)", { placeholder: "https://www.instagram.com/…" })}
          {f("facebook_url", "Facebook (URL)", { placeholder: "https://www.facebook.com/…" })}
          {f("tiktok_url", "TikTok (URL)")}
          {f("youtube_url", "YouTube (URL)")}
          {f("email", "Email", { type: "email" })}
          {f("operating_hours", "Jam operasional", { placeholder: "Senin–Sabtu, 09.00–17.00 WIB" })}
        </div>
        {f("address", "Alamat kantor", { area: true, rows: 2 })}
        {f("maps_url", "Tautan Google Maps (opsional)")}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-brand">
        <h2 id="s-brand" className="text-lg font-extrabold text-brand-800">Brand</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {f("brand_name", "Nama brand")}
          {f("site_title", "Judul situs (SEO beranda)")}
        </div>
        {f("tagline", "Tagline")}
        <ImageField id="set-logo" label="Logo (kosongkan untuk logo teks)" value={s.logo_url} onChange={(v) => set("logo_url", v)} error={e.logo_url} />
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-seo">
        <h2 id="s-seo" className="text-lg font-extrabold text-brand-800">SEO beranda & halaman destinasi</h2>
        {f("seo_home_description", "Meta description beranda (maks. 170 karakter)", {
          area: true,
          rows: 2,
          hint: `${s.seo_home_description.length}/170 — kosongkan untuk memakai keterangan hero. Sebut "Kamtu Halal Tour" dan jenis layanan secara wajar.`,
        })}
        <SerpPreview title={s.site_title} description={s.seo_home_description || s.hero_subtitle} url={siteConfig.url} />
        <fieldset>
          <legend className="field-label">Konten halaman destinasi (/destinasi/…)</legend>
          <p className="field-hint">
            Halaman destinasi dibuat otomatis dari kolom &quot;Destinasi&quot; paket yang terbit. Halaman baru <strong>diindeks Google</strong> bila
            teks pengantarnya diisi (min. 300 karakter) dengan informasi orisinal yang benar — tanpa teks, halaman tetap tampil untuk pengunjung tetapi
            diberi tanda <em>noindex</em> agar tidak dianggap konten tipis/duplikat.
          </p>
          <ol className="mt-3 space-y-3">
            {s.destination_pages.map((d, i) => {
              const upd = (patch: Partial<DestinationPage>) => set("destination_pages", s.destination_pages.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <li key={i} className="space-y-2 rounded-xl border p-3">
                  <label htmlFor={`dp-n-${i}`} className="field-label">Nama destinasi (sama persis dengan isian Destinasi di paket)</label>
                  <input id={`dp-n-${i}`} className="field" value={d.name} placeholder="Brunei Darussalam" onChange={(ev) => upd({ name: ev.target.value })} />
                  <label htmlFor={`dp-t-${i}`} className="field-label">Judul SEO (opsional, maks. 70)</label>
                  <input id={`dp-t-${i}`} className="field" maxLength={70} value={d.seo_title} placeholder={`Open Trip ${d.name || "…"} — Paket Wisata Halal ${d.name || "…"}`} onChange={(ev) => upd({ seo_title: ev.target.value })} />
                  <label htmlFor={`dp-d-${i}`} className="field-label">Meta description (opsional, maks. 170)</label>
                  <textarea id={`dp-d-${i}`} rows={2} maxLength={170} className="field" value={d.seo_description} onChange={(ev) => upd({ seo_description: ev.target.value })} />
                  <label htmlFor={`dp-i-${i}`} className="field-label">Teks pengantar destinasi</label>
                  <textarea id={`dp-i-${i}`} rows={6} className="field" value={d.intro} onChange={(ev) => upd({ intro: ev.target.value })} />
                  <p className={`field-hint ${d.intro.trim().length < 300 ? "text-amber-800" : ""}`}>
                    {d.intro.trim().length} karakter {d.intro.trim().length < 300 ? "— belum diindeks (min. 300)" : "— siap diindeks"}. Format: ## subjudul, - poin.
                  </p>
                  <button type="button" className="btn btn-sm text-accent-600 hover:bg-red-50" onClick={() => set("destination_pages", s.destination_pages.filter((_, j) => j !== i))}>Hapus</button>
                </li>
              );
            })}
          </ol>
          {s.destination_pages.length < 30 && (
            <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => set("destination_pages", [...s.destination_pages, { name: "", seo_title: "", seo_description: "", intro: "" }])}>
              + Tambah halaman destinasi
            </button>
          )}
        </fieldset>
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-home">
        <h2 id="s-home" className="text-lg font-extrabold text-brand-800">Beranda</h2>
        {f("hero_title", "Judul utama")}
        {f("hero_subtitle", "Keterangan singkat", { area: true, rows: 2 })}
        <ImageField id="set-hero" label="Gambar latar hero" value={s.hero_image} onChange={(v) => set("hero_image", v)} error={e.hero_image} />
        <StringListEditor idPrefix="badge" label="Destinasi unggulan (chip)" items={s.hero_badges} onChange={(v) => set("hero_badges", v)} />
        <fieldset>
          <legend className="field-label">Keunggulan layanan (hanya klaim yang bisa dibuktikan)</legend>
          <ul className="space-y-3">
            {s.highlights.map((h, i) => (
              <li key={i} className="rounded-xl border p-3">
                <label htmlFor={`hl-t-${i}`} className="field-label">Judul {i + 1}</label>
                <input id={`hl-t-${i}`} className="field" value={h.title} onChange={(ev) => set("highlights", s.highlights.map((x, k) => (k === i ? { ...x, title: ev.target.value } : x)))} />
                <label htmlFor={`hl-d-${i}`} className="field-label mt-2">Keterangan {i + 1}</label>
                <textarea id={`hl-d-${i}`} rows={2} className="field" value={h.description} onChange={(ev) => set("highlights", s.highlights.map((x, k) => (k === i ? { ...x, description: ev.target.value } : x)))} />
                <button type="button" className="btn btn-sm mt-2 text-accent-600 hover:bg-red-50" onClick={() => set("highlights", s.highlights.filter((_, k) => k !== i))}>Hapus</button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => set("highlights", [...s.highlights, { title: "", description: "" }])}>+ Tambah keunggulan</button>
        </fieldset>
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-promo">
        <h2 id="s-promo" className="text-lg font-extrabold text-brand-800">Konten promosi</h2>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={s.promo_enabled} onChange={(ev) => set("promo_enabled", ev.target.checked)} className="h-5 w-5 accent-brand-700" />
          Tampilkan bar promo di bagian atas situs
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          {f("promo_text", "Teks bar promo", { placeholder: "mis. Open trip Lebaran 2027 sudah dibuka" })}
          {f("promo_link", "Tautan bar promo (opsional)", { placeholder: "/jadwal atau /paket/…", hint: "Diawali / untuk halaman situs ini, atau https://." })}
        </div>
        {f("cta_title", "Judul ajakan di bawah beranda")}
        {f("cta_text", "Teks ajakan di bawah beranda", { area: true, rows: 2 })}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-company">
        <h2 id="s-company" className="text-lg font-extrabold text-brand-800">Profil perusahaan & layanan</h2>
        <p className="text-sm text-slate-600">Isi hanya informasi yang benar dan dapat dibuktikan. Nama badan usaha dan izin hanya tampil bila diisi.</p>
        {f("company_profile", "Profil singkat (halaman Tentang)", { area: true, rows: 5, hint: "Format: ## subjudul, - poin." })}
        <div className="grid gap-4 md:grid-cols-2">
          {f("company_legal_name", "Nama badan usaha (opsional)", { placeholder: "PT …" })}
          {f("company_license", "Nomor izin usaha (opsional)", { hint: "Kosongkan bila belum ada dokumen resmi." })}
        </div>
        {f("halal_service_info", "Informasi layanan wisata halal", { area: true, rows: 3 })}
        {f("assistance_info", "Informasi fasilitas & pendampingan", { area: true, rows: 3 })}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-steps">
        <h2 id="s-steps" className="text-lg font-extrabold text-brand-800">Cara pemesanan & proses perjalanan</h2>
        {steps("booking_steps", "Tahapan cara pemesanan (beranda)", "bk")}
        {steps("travel_process", "Proses perjalanan (halaman Tentang)", "tp")}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-policy">
        <h2 id="s-policy" className="text-lg font-extrabold text-brand-800">Pembayaran & pembatalan</h2>
        {f("payment_policy", "Kebijakan pembayaran", { area: true, rows: 5, hint: "Tampil di halaman /ketentuan. Format: ## subjudul, - poin." })}
        {f("cancellation_policy", "Kebijakan pembatalan & pengembalian dana", { area: true, rows: 5 })}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="s-legal">
        <h2 id="s-legal" className="text-lg font-extrabold text-brand-800">Teks hukum & catatan</h2>
        {f("price_disclaimer", "Catatan perubahan harga/jadwal", { area: true, rows: 2, hint: "Kosongkan bila tidak sesuai kebijakan Kamtu." })}
        {f("consent_text", "Teks persetujuan penggunaan data (formulir)", { area: true, rows: 2 })}
        {f("privacy_policy", "Kebijakan privasi (kosongkan untuk memakai templat bawaan)", { area: true, rows: 10, hint: "Format sama dengan artikel: ## subjudul, - poin." })}
      </section>

      <div className="sticky bottom-0 -mx-4 border-t bg-white/95 px-4 py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Menyimpan…" : "Simpan pengaturan"}</button>
      </div>
    </form>
  );
}

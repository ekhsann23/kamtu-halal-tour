"use client";

import { useActionState, useMemo, useState } from "react";
import type { SiteSettings } from "@/lib/types";
import { saveSettingsAction, type FormState } from "@/app/admin/actions";
import { FormMessage } from "./ui";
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

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />
      <FormMessage state={state} />
      <section className="card space-y-4 p-5" aria-labelledby="s-kontak">
        <h2 id="s-kontak" className="text-lg font-extrabold text-brand-800">Kontak & WhatsApp</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {f("whatsapp_number", "Nomor WhatsApp (format internasional)", { placeholder: "6281234567890", hint: "Tanpa + dan tanpa spasi. Nomor 08xx otomatis diubah ke 628xx. Kosongkan bila belum siap — tombol akan mengarah ke formulir." })}
          {f("whatsapp_display", "Nomor yang ditampilkan", { placeholder: "0812-3456-7890" })}
        </div>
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

      <section className="card space-y-4 p-5" aria-labelledby="s-legal">
        <h2 id="s-legal" className="text-lg font-extrabold text-brand-800">Teks hukum & catatan</h2>
        {f("price_disclaimer", "Catatan perubahan harga/jadwal", { area: true, rows: 2, hint: "Kosongkan bila tidak sesuai kebijakan Kamtu." })}
        {f("consent_text", "Teks persetujuan penggunaan data (formulir)", { area: true, rows: 2 })}
        {f("privacy_policy", "Kebijakan privasi (kosongkan untuk memakai templat bawaan)", { area: true, rows: 10, hint: "Format sama dengan artikel: ## subjudul, - poin." })}
      </section>

      <div className="sticky bottom-0 -mx-4 border-t bg-white/95 px-4 py-3 md:-mx-8 md:px-8">
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Menyimpan…" : "Simpan pengaturan"}</button>
      </div>
    </form>
  );
}

"use client";

import type { ImageRef } from "@/lib/types";
import { ImageField } from "./ImageField";

const blank: ImageRef = { url: "", alt: "", caption: "", kind: "foto", is_public: true };

/**
 * Galeri paket: foto & poster promosi. Admin mengatur jenis, teks alternatif, caption,
 * urutan, apakah tampil ke publik, dan bisa menjadikan gambar sebagai sampul.
 */
export function GalleryEditor({
  items,
  onChange,
  coverUrl,
  onSetCover,
  errors,
}: {
  items: ImageRef[];
  onChange: (v: ImageRef[]) => void;
  coverUrl: string;
  onSetCover: (img: ImageRef) => void;
  errors: Record<string, string>;
}) {
  const upd = (i: number, patch: Partial<ImageRef>) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <fieldset>
      <legend className="field-label">Foto & poster paket</legend>
      <p className="field-hint mb-3">
        Urutan di sini = urutan tampil. Poster ditampilkan di bagian &quot;Poster promosi&quot; (bisa diperbesar), foto di &quot;Galeri&quot;.
        Matikan &quot;Tampil ke publik&quot; untuk poster yang memuat klaim yang belum diverifikasi (mis. jumlah ulasan, nomor izin).
      </p>
      <ol className="space-y-4">
        {items.map((g, i) => {
          const n = i + 1;
          return (
            <li key={i} className="rounded-xl border p-3" data-testid="gallery-item">
              <ImageField id={`gal-${i}`} label={`Gambar ${n}`} value={g.url} onChange={(url) => upd(i, { url })} error={errors[`gallery.${i}.url`]} />
              <div className="mt-3 grid gap-3 md:grid-cols-[140px_1fr]">
                <div>
                  <label htmlFor={`gal-kind-${i}`} className="field-label">Jenis gambar {n}</label>
                  <select id={`gal-kind-${i}`} className="field" value={g.kind} onChange={(ev) => upd(i, { kind: ev.target.value as ImageRef["kind"] })}>
                    <option value="foto">Foto</option>
                    <option value="poster">Poster promosi</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`gal-alt-${i}`} className="field-label">Teks alternatif gambar {n}</label>
                  <input
                    id={`gal-alt-${i}`}
                    className="field"
                    placeholder={g.kind === "poster" ? "mis. Poster promosi paket Brunei, Januari 2027" : "mis. Masjid berkubah emas di tepi sungai"}
                    value={g.alt}
                    aria-invalid={errors[`gallery.${i}.alt`] ? true : undefined}
                    onChange={(ev) => upd(i, { alt: ev.target.value })}
                  />
                  {errors[`gallery.${i}.alt`] && <p className="field-error">{errors[`gallery.${i}.alt`]}</p>}
                </div>
              </div>
              <div className="mt-3">
                <label htmlFor={`gal-cap-${i}`} className="field-label">Caption gambar {n} (opsional)</label>
                <input id={`gal-cap-${i}`} className="field" value={g.caption} onChange={(ev) => upd(i, { caption: ev.target.value })} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="mr-2 flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={g.is_public} onChange={(ev) => upd(i, { is_public: ev.target.checked })} />
                  Tampil ke publik
                </label>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Naikkan gambar ${n}`}>↑</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Turunkan gambar ${n}`}>↓</button>
                <button type="button" className="btn btn-outline btn-sm" disabled={!g.url || g.url === coverUrl} onClick={() => onSetCover(g)}>
                  {g.url && g.url === coverUrl ? "Sampul saat ini" : "Jadikan sampul"}
                </button>
                <button type="button" className="btn btn-sm text-accent-600 hover:bg-red-50" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={`Hapus gambar ${n}`}>Hapus</button>
              </div>
              {!g.is_public && <p className="mt-2 text-sm text-amber-800">Disembunyikan dari publik — hanya terlihat di admin.</p>}
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...items, { ...blank }])}>+ Tambah foto</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...items, { ...blank, kind: "poster" }])}>+ Tambah poster</button>
      </div>
    </fieldset>
  );
}

"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Departure, GalleryItem } from "@/lib/types";
import { DEPARTURE_STATUSES } from "@/lib/types";
import { saveDepartureAction, saveGalleryAction, type FormState } from "@/app/admin/actions";
import { FormMessage, SubmitButton } from "./ui";
import { submitKeep } from "./SimpleForms";
import { ImageField } from "./ImageField";

const init: FormState = { ok: false, message: "", errors: {} };

/** Form tambah/ubah satu jadwal keberangkatan (dipakai di /admin/jadwal). */
export function DepartureForm({
  dep,
  packageId,
  packages,
  label,
}: {
  dep?: Departure;
  packageId?: string;
  packages?: { id: string; title: string }[];
  label?: string;
}) {
  const [state, action, pending] = useActionState(saveDepartureAction, init);
  const ref = useRef<HTMLFormElement>(null);
  const p = dep ? `${packageId}-${dep.id}` : "new";
  const [status, setStatus] = useState<string>(dep?.status ?? "");
  // Setelah "Tambah" berhasil: kosongkan form (pola state-dari-render, tanpa setState di effect).
  const [seen, setSeen] = useState(state.savedAt);
  if (state.savedAt !== seen) {
    setSeen(state.savedAt);
    if (state.ok && !dep) setStatus("");
  }
  useEffect(() => {
    if (state.ok && !dep) ref.current?.reset();
  }, [state, dep]);
  const inv = (k: string) => (state.errors[k] ? { "aria-invalid": true as const } : {});
  return (
    <form ref={ref} onSubmit={submitKeep(action)} noValidate className="space-y-3" aria-label={label}>
      {dep && <input type="hidden" name="id" value={dep.id} />}
      {packageId ? (
        <input type="hidden" name="package_id" value={packageId} />
      ) : (
        <div>
          <label htmlFor={`pk-${p}`} className="field-label">Paket</label>
          <select id={`pk-${p}`} name="package_id" className="field" required defaultValue="" {...inv("package_id")}>
            <option value="" disabled>Pilih paket…</option>
            {packages?.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor={`sd-${p}`} className="field-label">Tanggal berangkat</label>
          <input id={`sd-${p}`} name="start_date" type="date" className="field" required defaultValue={dep?.start_date} {...inv("start_date")} />
        </div>
        <div>
          <label htmlFor={`ed-${p}`} className="field-label">Tanggal pulang</label>
          <input id={`ed-${p}`} name="end_date" type="date" className="field" required defaultValue={dep?.end_date} {...inv("end_date")} />
        </div>
        <div>
          <label htmlFor={`pr-${p}`} className="field-label">Harga (Rp, opsional)</label>
          <input id={`pr-${p}`} name="price" type="number" min={0} step={1000} inputMode="numeric" className="field" defaultValue={dep?.price ?? ""} {...inv("price")} />
        </div>
        <div>
          <label htmlFor={`po-${p}`} className="field-label">Harga coret (opsional)</label>
          <input id={`po-${p}`} name="price_original" type="number" min={0} step={1000} inputMode="numeric" className="field" defaultValue={dep?.price_original ?? ""} {...inv("price_original")} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor={`st-${p}`} className="field-label">Status</label>
          <select id={`st-${p}`} name="status" className="field" value={status} onChange={(e) => setStatus(e.target.value)} {...inv("status")}>
            <option value="">— Belum diisi (tidak ditampilkan) —</option>
            {DEPARTURE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
          <input type="checkbox" name="status_verified" defaultChecked={dep?.status_verified} disabled={!status} className="h-5 w-5 accent-brand-700" />
          Status sudah diverifikasi (tampil di situs)
        </label>
        <div>
          <label htmlFor={`sn-${p}`} className="field-label">Info kursi (opsional)</label>
          <input id={`sn-${p}`} name="seats_note" className="field" maxLength={120} defaultValue={dep?.seats_note} placeholder="mis. sisa 5 kursi" />
        </div>
        <div>
          <label htmlFor={`nt-${p}`} className="field-label">Catatan (opsional)</label>
          <input id={`nt-${p}`} name="note" className="field" maxLength={200} defaultValue={dep?.note} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-primary btn-sm" disabled={pending}>{dep ? "Simpan jadwal" : "Tambah jadwal"}</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function GalleryForm({ item }: { item?: GalleryItem }) {
  const [state, action, pending] = useActionState(saveGalleryAction, init);
  const ref = useRef<HTMLFormElement>(null);
  const p = item?.id ?? "new";
  const [url, setUrl] = useState(item?.url ?? "");
  const [seen, setSeen] = useState(state.savedAt);
  if (state.savedAt !== seen) {
    setSeen(state.savedAt);
    if (state.ok && !item) setUrl("");
  }
  useEffect(() => {
    if (state.ok && !item) ref.current?.reset();
  }, [state, item]);
  return (
    <form ref={ref} onSubmit={submitKeep(action)} noValidate className="space-y-3">
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="url" value={url} />
      <ImageField id={`url-${p}`} label="Foto" value={url} onChange={setUrl} error={state.errors.url} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`alt-${p}`} className="field-label">Teks alternatif (deskripsi foto)</label>
          <input id={`alt-${p}`} name="alt" className="field" required defaultValue={item?.alt} aria-invalid={state.errors.alt ? true : undefined} />
        </div>
        <div>
          <label htmlFor={`cap-${p}`} className="field-label">Keterangan (opsional)</label>
          <input id={`cap-${p}`} name="caption" className="field" defaultValue={item?.caption} />
        </div>
        <div>
          <label htmlFor={`dst-${p}`} className="field-label">Destinasi (opsional)</label>
          <input id={`dst-${p}`} name="destination" className="field" defaultValue={item?.destination} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor={`so-${p}`} className="text-sm font-semibold">Urutan</label>
          <input id={`so-${p}`} name="sort_order" type="number" min={0} className="field w-20" defaultValue={item?.sort_order ?? 0} />
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="is_published" defaultChecked={item?.is_published ?? true} className="h-5 w-5 accent-brand-700" /> Tampilkan
        </label>
        <SubmitButton className="btn btn-primary btn-sm" disabled={pending}>{item ? "Simpan" : "Tambah foto"}</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

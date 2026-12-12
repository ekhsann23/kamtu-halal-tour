"use client";

import type { Departure } from "@/lib/types";
import { DEPARTURE_STATUSES } from "@/lib/types";
import { daysBetweenInclusive } from "@/lib/format";

const rid = () => Math.random().toString(36).slice(2, 10);
const num = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d === "" ? null : Number(d);
};

export const emptyDeparture = (): Departure => ({
  id: rid(), start_date: "", end_date: "", price: null, price_original: null, status: null, status_verified: false, seats_note: "", note: "",
});

export function DepartureEditor({ items, onChange, errors }: { items: Departure[]; onChange: (d: Departure[]) => void; errors: Record<string, string> }) {
  const upd = (i: number, patch: Partial<Departure>) => onChange(items.map((d, k) => (k === i ? { ...d, ...patch } : d)));
  return (
    <fieldset className="space-y-3">
      <legend className="field-label">Jadwal keberangkatan</legend>
      <p className="field-hint">
        Tanggal pada kartu paket otomatis memakai jadwal terdekat. Status ketersediaan hanya tampil di situs bila diisi <strong>dan</strong> dicentang “sudah diverifikasi”.
      </p>
      {items.length === 0 && <p className="text-sm text-slate-600">Belum ada jadwal.</p>}
      <ol className="space-y-3">
        {items.map((d, i) => {
          const e = (k: string) => errors[`departures.${i}.${k}`];
          const days = daysBetweenInclusive(d.start_date || null, d.end_date || null);
          return (
            <li key={d.id} className="rounded-xl border border-slate-300 bg-slate-50 p-4" data-testid="departure-item">
              <div className="flex items-center justify-between">
                <p className="font-bold text-brand-800">Jadwal {i + 1}{days ? ` · ${days} hari` : ""}</p>
                <button
                  type="button"
                  className="btn btn-sm text-accent-600 hover:bg-red-50"
                  onClick={() => window.confirm(`Hapus jadwal ${i + 1}?`) && onChange(items.filter((_, k) => k !== i))}
                >
                  Hapus jadwal
                </button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor={`dep-${d.id}-start`} className="field-label">Berangkat {i + 1}</label>
                  <input id={`dep-${d.id}-start`} type="date" className="field" value={d.start_date} aria-invalid={e("start_date") ? true : undefined}
                    onChange={(ev) => upd(i, { start_date: ev.target.value, end_date: d.end_date || ev.target.value })} />
                  {e("start_date") && <p className="field-error">{e("start_date")}</p>}
                </div>
                <div>
                  <label htmlFor={`dep-${d.id}-end`} className="field-label">Pulang {i + 1}</label>
                  <input id={`dep-${d.id}-end`} type="date" className="field" value={d.end_date} aria-invalid={e("end_date") ? true : undefined} onChange={(ev) => upd(i, { end_date: ev.target.value })} />
                  {e("end_date") && <p className="field-error">{e("end_date")}</p>}
                </div>
                <div>
                  <label htmlFor={`dep-${d.id}-price`} className="field-label">Harga jadwal {i + 1} (Rp, opsional)</label>
                  <input id={`dep-${d.id}-price`} inputMode="numeric" className="field" value={d.price ?? ""} placeholder="ikut harga paket" onChange={(ev) => upd(i, { price: num(ev.target.value) })} />
                </div>
                <div>
                  <label htmlFor={`dep-${d.id}-orig`} className="field-label">Harga coret {i + 1} (opsional)</label>
                  <input id={`dep-${d.id}-orig`} inputMode="numeric" className="field" value={d.price_original ?? ""} onChange={(ev) => upd(i, { price_original: num(ev.target.value) })} />
                </div>
                <div>
                  <label htmlFor={`dep-${d.id}-status`} className="field-label">Status {i + 1}</label>
                  <select id={`dep-${d.id}-status`} className="field" value={d.status ?? ""}
                    onChange={(ev) => upd(i, { status: (ev.target.value || null) as Departure["status"], status_verified: ev.target.value ? d.status_verified : false })}>
                    <option value="">— Belum diisi (tidak ditampilkan) —</option>
                    {DEPARTURE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 pb-2 text-sm font-semibold">
                    <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={d.status_verified} disabled={!d.status} onChange={(ev) => upd(i, { status_verified: ev.target.checked })} />
                    Status {i + 1} sudah diverifikasi
                  </label>
                </div>
                <div>
                  <label htmlFor={`dep-${d.id}-seats`} className="field-label">Info kursi {i + 1} (opsional)</label>
                  <input id={`dep-${d.id}-seats`} className="field" value={d.seats_note} placeholder="mis. Sisa 6 kursi" onChange={(ev) => upd(i, { seats_note: ev.target.value })} />
                </div>
                <div>
                  <label htmlFor={`dep-${d.id}-note`} className="field-label">Catatan {i + 1} (opsional)</label>
                  <input id={`dep-${d.id}-note`} className="field" value={d.note} onChange={(ev) => upd(i, { note: ev.target.value })} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...items, emptyDeparture()])}>+ Tambah jadwal</button>
    </fieldset>
  );
}

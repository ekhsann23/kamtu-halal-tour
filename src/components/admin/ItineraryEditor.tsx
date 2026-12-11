"use client";

import type { ItineraryDay } from "@/lib/types";

const rid = () => Math.random().toString(36).slice(2, 10);

function swap<T>(arr: T[], i: number, j: number): T[] {
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function ItineraryEditor({ days, onChange, errors }: { days: ItineraryDay[]; onChange: (d: ItineraryDay[]) => void; errors: Record<string, string> }) {
  const setDay = (i: number, patch: Partial<ItineraryDay>) => onChange(days.map((d, k) => (k === i ? { ...d, ...patch } : d)));

  return (
    <div className="space-y-4">
      {days.length === 0 && <p className="text-sm text-slate-600">Belum ada hari. Tambahkan hari pertama.</p>}
      <ol className="space-y-4">
        {days.map((day, i) => (
          <li key={day.id} className="rounded-xl border border-slate-300 bg-slate-50 p-4" data-testid="itin-day">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold text-brand-800">Hari {i + 1}</h4>
              <div className="flex gap-1">
                <button type="button" className="btn btn-outline btn-sm px-2" onClick={() => onChange(swap(days, i, i - 1))} disabled={i === 0} aria-label={`Pindahkan hari ${i + 1} ke atas`}>↑</button>
                <button type="button" className="btn btn-outline btn-sm px-2" onClick={() => onChange(swap(days, i, i + 1))} disabled={i === days.length - 1} aria-label={`Pindahkan hari ${i + 1} ke bawah`}>↓</button>
                <button
                  type="button"
                  className="btn btn-sm text-accent-600 hover:bg-red-50"
                  onClick={() => {
                    if (window.confirm(`Hapus Hari ${i + 1} beserta seluruh aktivitasnya?`)) onChange(days.filter((_, k) => k !== i));
                  }}
                >
                  Hapus hari
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor={`day-${day.id}-title`} className="field-label">Judul hari {i + 1}</label>
                <input id={`day-${day.id}-title`} className="field" value={day.title} onChange={(e) => setDay(i, { title: e.target.value })} aria-invalid={errors[`itinerary.${i}.title`] ? true : undefined} />
                {errors[`itinerary.${i}.title`] && <p className="field-error">{errors[`itinerary.${i}.title`]}</p>}
              </div>
              <div>
                <label htmlFor={`day-${day.id}-date`} className="field-label">Label tanggal (opsional)</label>
                <input id={`day-${day.id}-date`} className="field" value={day.date_label} placeholder="mis. Jumat, 19 Mar" onChange={(e) => setDay(i, { date_label: e.target.value })} />
              </div>
            </div>
            <fieldset className="mt-4">
              <legend className="field-label">Aktivitas hari {i + 1}</legend>
              <ul className="space-y-2">
                {day.activities.map((a, j) => (
                  <li key={a.id} className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <label htmlFor={`act-${a.id}-time`} className="sr-only">Jam aktivitas {j + 1}</label>
                    <input id={`act-${a.id}-time`} className="field w-24 shrink-0" placeholder="Jam" value={a.time} onChange={(e) => setDay(i, { activities: day.activities.map((x, k) => (k === j ? { ...x, time: e.target.value } : x)) })} />
                    <label htmlFor={`act-${a.id}-text`} className="sr-only">Aktivitas {j + 1}</label>
                    <input id={`act-${a.id}-text`} className="field min-w-0 flex-1" placeholder="Aktivitas" value={a.text} onChange={(e) => setDay(i, { activities: day.activities.map((x, k) => (k === j ? { ...x, text: e.target.value } : x)) })} aria-invalid={errors[`itinerary.${i}.activities.${j}.text`] ? true : undefined} />
                    <button type="button" className="btn btn-outline btn-sm px-2" onClick={() => setDay(i, { activities: swap(day.activities, j, j - 1) })} disabled={j === 0} aria-label={`Naikkan aktivitas ${j + 1}`}>↑</button>
                    <button type="button" className="btn btn-outline btn-sm px-2" onClick={() => setDay(i, { activities: swap(day.activities, j, j + 1) })} disabled={j === day.activities.length - 1} aria-label={`Turunkan aktivitas ${j + 1}`}>↓</button>
                    <button type="button" className="btn btn-sm px-2 text-accent-600 hover:bg-red-50" onClick={() => setDay(i, { activities: day.activities.filter((_, k) => k !== j) })} aria-label={`Hapus aktivitas ${j + 1}`}>✕</button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => setDay(i, { activities: [...day.activities, { id: rid(), time: "", text: "" }] })}>
                + Tambah aktivitas
              </button>
            </fieldset>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => onChange([...days, { id: rid(), title: "", date_label: "", activities: [{ id: rid(), time: "", text: "" }] }])}>
        + Tambah hari
      </button>
    </div>
  );
}

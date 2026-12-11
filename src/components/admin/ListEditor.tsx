"use client";

/** Editor daftar teks sederhana (tambah, ubah, hapus, urutkan). */
export function StringListEditor({
  label,
  items,
  onChange,
  placeholder,
  idPrefix,
}: {
  label: string;
  items: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  idPrefix: string;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <label htmlFor={`${idPrefix}-${i}`} className="sr-only">{label} {i + 1}</label>
            <input id={`${idPrefix}-${i}`} className="field" value={it} placeholder={placeholder} onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))} />
            <button type="button" className="btn btn-outline btn-sm px-2" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Naikkan ${label} ${i + 1}`}>↑</button>
            <button type="button" className="btn btn-outline btn-sm px-2" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Turunkan ${label} ${i + 1}`}>↓</button>
            <button type="button" className="btn btn-sm px-2 text-accent-600 hover:bg-red-50" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={`Hapus ${label} ${i + 1}`}>✕</button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-outline btn-sm mt-2" onClick={() => onChange([...items, ""])}>+ Tambah</button>
    </fieldset>
  );
}

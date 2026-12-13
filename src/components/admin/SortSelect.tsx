"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Dropdown urutan yang langsung memperbarui URL (?urut=…); tetap bisa dipakai lewat keyboard. */
export function SortSelect({ id, options, value, param = "urut" }: { id: string; options: { value: string; label: string }[]; value: string; param?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-slate-500">Urutkan</label>
      <select
        id={id}
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(sp.toString());
          next.set(param, e.target.value);
          router.replace(`${path}?${next.toString()}`, { scroll: false });
        }}
        className="h-9 rounded-lg border-0 bg-brand-50 pl-3 pr-8 text-sm font-semibold text-brand-800 focus:outline-3 focus:outline-brand-200"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

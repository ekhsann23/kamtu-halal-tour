"use client";

import { useId, useState } from "react";

/** Di ponsel filter disembunyikan di balik tombol agar daftar paket langsung terlihat; di layar lebar selalu tampil. */
export function MobileFilters({ children, defaultOpen, label = "Filter lainnya" }: { children: React.ReactNode; defaultOpen: boolean; label?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <>
      <button type="button" className="btn btn-outline btn-sm md:hidden" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {open ? "Tutup filter" : label}
      </button>
      <div id={id} className={`${open ? "grid" : "hidden"} gap-4 md:contents`}>
        {children}
      </div>
    </>
  );
}

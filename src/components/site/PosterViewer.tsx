"use client";

import { useRef, useState } from "react";
import type { ImageRef } from "@/lib/types";
import { Img } from "./Img";

/**
 * Poster promosi: thumbnail → tampilan besar (dialog native: fokus terkunci, Esc menutup).
 * Informasi paket tetap tersedia sebagai teks di halaman; poster hanya pelengkap.
 */
export function PosterViewer({ posters, title }: { posters: ImageRef[]; title: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<ImageRef | null>(null);
  const open = (p: ImageRef) => {
    setActive(p);
    ref.current?.showModal();
  };
  return (
    <>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {posters.map((p, i) => (
          <li key={p.url + i}>
            <figure>
              <button
                type="button"
                onClick={() => open(p)}
                className="group relative block aspect-[4/5] w-full overflow-hidden rounded-xl border bg-slate-100 focus-visible:outline-4"
                aria-label={`Perbesar poster ${i + 1}: ${p.alt}`}
                data-testid="poster-thumb"
              >
                <Img src={p.url} alt={p.alt} sizes="(max-width: 640px) 50vw, 30vw" className="object-cover transition group-hover:scale-[1.02]" />
                <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/60 px-3 py-1 text-center text-xs font-bold text-white">Perbesar</span>
              </button>
              {p.caption && <figcaption className="mt-1 text-sm text-slate-600">{p.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      <dialog
        ref={ref}
        aria-label={`Poster ${title}`}
        className="m-auto max-h-[95dvh] w-[min(96vw,720px)] overflow-y-auto rounded-2xl bg-white p-0 backdrop:bg-black/70"
        onClose={() => setActive(null)}
        data-testid="poster-dialog"
      >
        {active && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b p-3">
              <a href={active.url} target="_blank" rel="noopener noreferrer" download className="btn btn-outline btn-sm">Buka / unduh gambar</a>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => ref.current?.close()} autoFocus>Tutup</button>
            </div>
            {/* Tinggi tetap (bukan flex-1): elemen fill butuh induk bertinggi pasti. */}
            <div className="relative h-[75dvh] shrink-0 bg-slate-900">
              <Img src={active.url} alt={active.alt} sizes="(max-width: 768px) 96vw, 720px" className="object-contain" />
            </div>
            {active.caption && <p className="p-3 text-sm text-slate-700">{active.caption}</p>}
          </div>
        )}
      </dialog>
    </>
  );
}

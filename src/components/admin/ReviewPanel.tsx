import type { ReviewItem } from "@/lib/types";
import { addReviewAction, deleteReviewAction, toggleReviewAction } from "@/app/admin/actions";

/** Daftar tinjauan sebelum terbit — khusus admin, tidak pernah tampil di situs publik. */
export function ReviewPanel({ packageId, items, back = "edit" }: { packageId: string; items: ReviewItem[]; back?: "edit" | "pratinjau" }) {
  const open = items.filter((i) => !i.done).length;
  return (
    <section id="tinjauan" aria-labelledby="h-tinjauan" className="card scroll-mt-24 p-5" data-testid="review-panel">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="h-tinjauan" className="text-lg font-extrabold text-brand-800">Daftar tinjauan sebelum terbit</h2>
        <p className={`text-sm font-bold ${open ? "text-amber-700" : "text-leaf-600"}`}>{open ? `${open} belum selesai` : "Semua sudah ditinjau"}</p>
      </div>
      <p className="mt-1 text-sm text-slate-600">Catatan ini hanya terlihat oleh admin. Centang setelah data dikonfirmasi dan diperbarui di formulir paket.</p>
      {items.length > 0 ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {items.map((it) => (
            <li key={it.id} className="flex items-start gap-3 py-2" data-testid="review-item">
              <form action={toggleReviewAction}>
                <input type="hidden" name="id" value={it.id} />
                <input type="hidden" name="package_id" value={packageId} />
                <input type="hidden" name="back" value={back} />
                <button
                  type="submit"
                  className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded border-2 text-sm font-bold ${it.done ? "border-leaf-600 bg-leaf-600 text-white" : "border-slate-400 bg-white"}`}
                  aria-label={`${it.done ? "Batalkan centang" : "Tandai selesai"}: ${it.text}`}
                  aria-pressed={it.done}
                >
                  {it.done ? "✓" : ""}
                </button>
              </form>
              <p className={`min-w-0 flex-1 text-sm ${it.done ? "text-slate-400 line-through" : "text-slate-800"}`}>
                {it.text}
                {it.source === "poster" && <span className="ml-2 rounded bg-sky-100 px-1.5 py-0.5 text-xs font-semibold text-sky-900 no-underline">dari poster</span>}
              </p>
              <form action={deleteReviewAction}>
                <input type="hidden" name="id" value={it.id} />
                <input type="hidden" name="package_id" value={packageId} />
                <input type="hidden" name="back" value={back} />
                <button type="submit" className="text-xs text-accent-600 underline" aria-label={`Hapus catatan: ${it.text}`}>Hapus</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-600">Belum ada catatan.</p>
      )}
      <form action={addReviewAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="package_id" value={packageId} />
        <input type="hidden" name="back" value={back} />
        <label htmlFor={`rv-new-${back}`} className="sr-only">Catatan tinjauan baru</label>
        <input id={`rv-new-${back}`} name="text" className="field" placeholder="Tambah catatan, mis. Konfirmasi nama hotel ke vendor" minLength={3} maxLength={500} required />
        <button type="submit" className="btn btn-outline btn-sm">Tambah</button>
      </form>
    </section>
  );
}

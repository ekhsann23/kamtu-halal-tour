"use client";

import { useId, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { PublishStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: PublishStatus }) {
  const map = {
    published: ["Terbit", "bg-green-100 text-green-800"],
    draft: ["Draf", "bg-slate-200 text-slate-800"],
    archived: ["Arsip", "bg-amber-100 text-amber-900"],
  } as const;
  const [label, cls] = map[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{label}</span>;
}

export function SubmitButton({ children, className = "btn btn-primary", pendingText = "Menyimpan…", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || rest.disabled} {...rest}>
      {pending ? pendingText : children}
    </button>
  );
}

/**
 * Tombol hapus dengan dialog konfirmasi (elemen <dialog> native: fokus & Esc otomatis).
 */
export function ConfirmDelete({
  action,
  id,
  label = "Hapus",
  title,
  description = "Tindakan ini tidak dapat dibatalkan.",
  className = "btn btn-sm border border-accent-500 text-accent-600 hover:bg-red-50",
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  label?: string;
  title: string;
  description?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} aria-labelledby={titleId} className="m-auto w-[min(92vw,420px)] rounded-2xl p-0 backdrop:bg-black/40">
        <form action={action} className="p-6">
          <input type="hidden" name="id" value={id} />
          <h2 id={titleId} className="text-lg font-extrabold">{title}</h2>
          <p className="mt-2 text-slate-600">{description}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => ref.current?.close()} autoFocus>
              Batal
            </button>
            <SubmitButton className="btn btn-danger btn-sm" pendingText="Menghapus…">Ya, hapus</SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function FormMessage({ state }: { state: { ok: boolean; message: string; errors: Record<string, string>; savedAt?: number } }) {
  if (!state.message) return null;
  const errs = Object.entries(state.errors);
  return (
    <div
      role={state.ok ? "status" : "alert"}
      className={`rounded-xl border p-4 text-sm ${state.ok ? "border-leaf-500 bg-green-50 text-green-900" : "border-accent-500 bg-red-50 text-accent-600"}`}
    >
      <p className="font-bold">{state.message}</p>
      {errs.length > 0 && (
        <ul className="mt-2 list-disc pl-5">
          {errs.map(([k, v]) => (
            <li key={k}><code className="text-xs">{k}</code>: {v}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = `f-${name}`;
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
      {error && <p id={`${id}-err`} className="field-error">{error}</p>}
    </div>
  );
}

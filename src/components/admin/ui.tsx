"use client";

import { useEffect, useId, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { PublishStatus } from "@/lib/types";
import { Icon } from "./Icon";

export function StatusBadge({ status }: { status: PublishStatus }) {
  const map = {
    published: ["Terbit", "adm-badge-ok"],
    draft: ["Draf", "adm-badge-muted"],
    archived: ["Arsip", "adm-badge-warn"],
  } as const;
  const [label, cls] = map[status];
  return <span className={`adm-badge ${cls}`}>{label}</span>;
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
  confirmLabel = "Ya, hapus",
  pendingText = "Menghapus…",
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  label?: string;
  title: string;
  description?: string;
  className?: string;
  confirmLabel?: string;
  pendingText?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} aria-labelledby={titleId} className="adm-dialog">
        <form action={action} className="p-6">
          <input type="hidden" name="id" value={id} />
          <h2 id={titleId} className="text-lg font-extrabold text-ink">{title}</h2>
          <p className="mt-2 text-slate-600">{description}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => ref.current?.close()} autoFocus>
              Batal
            </button>
            <SubmitButton className="btn btn-danger btn-sm" pendingText={pendingText}>{confirmLabel}</SubmitButton>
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
      className={`adm-alert ${state.ok ? "adm-alert-ok" : "adm-alert-error"}`}
    >
      <Icon name={state.ok ? "ok" : "alert"} className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
      <p className="font-bold">{state.message}</p>
      {errs.length > 0 && (
        <ul className="mt-2 list-disc pl-5">
          {errs.map(([k, v]) => (
            <li key={k}><code className="text-xs">{k}</code>: {v}</li>
          ))}
        </ul>
      )}
      </div>
    </div>
  );
}

/**
 * Pop-up hasil simpan (elemen <dialog> native) yang muncul tepat setelah server selesai menyimpan,
 * supaya terlihat walau tombol Simpan ada di bagian bawah formulir panjang.
 * Berhasil: menutup sendiri setelah beberapa detik. Gagal: tetap terbuka sampai ditutup.
 */
export function SaveResultDialog({
  state,
  autoCloseMs = 4000,
}: {
  state: { ok: boolean; message: string; errors: Record<string, string> };
  autoCloseMs?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d || !state.message) return;
    if (!d.open) d.showModal();
    if (!state.ok) return;
    const t = window.setTimeout(() => d.close(), autoCloseMs);
    return () => window.clearTimeout(t);
  }, [state, autoCloseMs]);
  const errs = Object.keys(state.errors).length;
  return (
    <dialog ref={ref} aria-labelledby={titleId} className="adm-dialog">
      <div role={state.ok ? "status" : undefined} className="flex flex-col items-center p-6 text-center">
        <span className={`grid h-12 w-12 place-items-center rounded-full ${state.ok ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
          <Icon name={state.ok ? "ok" : "alert"} className="h-6 w-6" />
        </span>
        <h2 id={titleId} className="mt-3 text-lg font-extrabold text-ink">{state.message}</h2>
        {!state.ok && (
          <p className="mt-2 text-slate-600">
            {errs > 0 ? "Periksa isian bertanda merah di formulir, lalu simpan lagi." : "Perubahan belum tersimpan. Coba simpan lagi."}
          </p>
        )}
        <button type="button" className="btn btn-primary btn-sm mt-5 min-w-24" onClick={() => ref.current?.close()} autoFocus>
          OK
        </button>
      </div>
    </dialog>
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

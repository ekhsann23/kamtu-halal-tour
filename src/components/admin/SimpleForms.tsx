"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { Faq, Testimonial } from "@/lib/types";
import { saveFaqAction, saveTestimonialAction, type FormState } from "@/app/admin/actions";
import { FormMessage, SubmitButton } from "./ui";

const init: FormState = { ok: false, message: "", errors: {} };

/** Kirim tanpa reset otomatis React, agar isian tidak hilang bila validasi gagal. */
export function submitKeep(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(fd));
  };
}

export function FaqForm({ faq }: { faq?: Faq }) {
  const [state, action, pending] = useActionState(saveFaqAction, init);
  const ref = useRef<HTMLFormElement>(null);
  const p = faq?.id ?? "new";
  useEffect(() => {
    if (state.ok && !faq) ref.current?.reset();
  }, [state, faq]);
  return (
    <form ref={ref} onSubmit={submitKeep(action)} className="space-y-3">
      {faq && <input type="hidden" name="id" value={faq.id} />}
      <div>
        <label htmlFor={`q-${p}`} className="field-label">Pertanyaan</label>
        <input id={`q-${p}`} name="question" className="field" defaultValue={faq?.question} required aria-invalid={state.errors.question ? true : undefined} />
      </div>
      <div>
        <label htmlFor={`a-${p}`} className="field-label">Jawaban</label>
        <textarea id={`a-${p}`} name="answer" rows={3} className="field" defaultValue={faq?.answer} required aria-invalid={state.errors.answer ? true : undefined} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor={`o-${p}`} className="text-sm font-semibold">Urutan</label>
          <input id={`o-${p}`} name="sort_order" type="number" min={0} className="field w-20" defaultValue={faq?.sort_order ?? 0} />
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="is_published" defaultChecked={faq?.is_published ?? true} className="h-5 w-5 accent-brand-700" /> Tampilkan
        </label>
        <SubmitButton className="btn btn-primary btn-sm" disabled={pending}>{faq ? "Simpan" : "Tambah FAQ"}</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function TestimonialForm({ t }: { t?: Testimonial }) {
  const [state, action, pending] = useActionState(saveTestimonialAction, init);
  const ref = useRef<HTMLFormElement>(null);
  const p = t?.id ?? "new";
  useEffect(() => {
    if (state.ok && !t) ref.current?.reset();
  }, [state, t]);
  return (
    <form ref={ref} onSubmit={submitKeep(action)} className="space-y-3">
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`n-${p}`} className="field-label">Nama</label>
          <input id={`n-${p}`} name="name" className="field" defaultValue={t?.name} required />
        </div>
        <div>
          <label htmlFor={`or-${p}`} className="field-label">Asal (opsional)</label>
          <input id={`or-${p}`} name="origin" className="field" defaultValue={t?.origin} />
        </div>
        <div>
          <label htmlFor={`tr-${p}`} className="field-label">Trip (opsional)</label>
          <input id={`tr-${p}`} name="trip" className="field" defaultValue={t?.trip} />
        </div>
      </div>
      <div>
        <label htmlFor={`c-${p}`} className="field-label">Isi testimoni</label>
        <textarea id={`c-${p}`} name="content" rows={3} className="field" defaultValue={t?.content} required />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor={`so-${p}`} className="text-sm font-semibold">Urutan</label>
          <input id={`so-${p}`} name="sort_order" type="number" min={0} className="field w-20" defaultValue={t?.sort_order ?? 0} />
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="is_published" defaultChecked={t?.is_published ?? false} className="h-5 w-5 accent-brand-700" /> Tampilkan di situs
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="confirm_real" className="h-5 w-5 accent-brand-700" defaultChecked={t?.is_published} /> Testimoni ini nyata dan pelanggan mengizinkan dipublikasikan
        </label>
        <SubmitButton className="btn btn-primary btn-sm" disabled={pending}>{t ? "Simpan" : "Tambah testimoni"}</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

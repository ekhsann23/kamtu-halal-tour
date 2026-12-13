import type { Faq } from "@/lib/types";
import { Marked } from "./Marked";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="space-y-3">
      {faqs.map((f) => (
        <details key={f.id} className="card group p-0">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-brand-900">
            {f.question}
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-500/60 text-xl leading-none text-gold-700 transition group-open:rotate-45 group-open:bg-brand-700 group-open:text-white">+</span>
          </summary>
          <div className="whitespace-pre-line px-5 pb-5 leading-relaxed text-slate-600"><Marked text={f.answer} /></div>
        </details>
      ))}
    </div>
  );
}

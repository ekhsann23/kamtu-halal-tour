import type { Faq } from "@/lib/types";
import { Marked } from "./Marked";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="space-y-3">
      {faqs.map((f) => (
        <details key={f.id} className="card-soft group p-0">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-bold">
            {f.question}
            <span aria-hidden="true" className="text-2xl text-brand-600 transition group-open:rotate-45">+</span>
          </summary>
          <div className="whitespace-pre-line px-5 pb-5 text-slate-700"><Marked text={f.answer} /></div>
        </details>
      ))}
    </div>
  );
}

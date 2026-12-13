import type { Step } from "@/lib/types";
import { Marked } from "./Marked";

export function Steps({ steps, tone = "accent" }: { steps: Step[]; tone?: "accent" | "brand" }) {
  return (
    <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="card relative p-6">
          <span className={`flex h-11 w-11 items-center justify-center rounded-full border font-serif text-lg font-semibold ${tone === "accent" ? "border-gold-500 text-gold-700" : "border-brand-700 bg-brand-700 text-white"}`} style={{ fontVariantNumeric: "lining-nums" }}>{String(i + 1).padStart(2, "0")}</span>
          <h3 className="mt-4 text-xl text-brand-900">{s.title}</h3>
          <p className="mt-1.5 leading-relaxed text-slate-600"><Marked text={s.description} /></p>
        </li>
      ))}
    </ol>
  );
}

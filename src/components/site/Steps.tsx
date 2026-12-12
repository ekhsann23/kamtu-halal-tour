import type { Step } from "@/lib/types";
import { Marked } from "./Marked";

export function Steps({ steps, tone = "accent" }: { steps: Step[]; tone?: "accent" | "brand" }) {
  return (
    <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="relative rounded-2xl border border-slate-200 bg-white p-5">
          <span className={`flex h-10 w-10 items-center justify-center rounded-full text-lg font-extrabold text-white ${tone === "accent" ? "bg-accent-500" : "bg-brand-700"}`}>{i + 1}</span>
          <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
          <p className="mt-1 text-slate-700"><Marked text={s.description} /></p>
        </li>
      ))}
    </ol>
  );
}

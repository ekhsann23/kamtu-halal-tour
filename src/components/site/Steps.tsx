import type { Step } from "@/lib/types";
import { Marked } from "./Marked";

export function Steps({ steps, tone = "accent" }: { steps: Step[]; tone?: "accent" | "brand" }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="card-soft relative flex gap-4 p-4 sm:block sm:p-6">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-md ${tone === "accent" ? "bg-accent-500" : "bg-brand-700"}`}>{i + 1}</span>
          <div>
            <h3 className="text-base font-bold sm:mt-4 sm:text-lg">{s.title}</h3>
            <p className="mt-1 text-sm text-slate-600 sm:text-base"><Marked text={s.description} /></p>
          </div>
        </li>
      ))}
    </ol>
  );
}

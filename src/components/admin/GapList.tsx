import Link from "next/link";
import type { Gap } from "@/lib/public-content";

const TONE: Record<Gap["level"], string> = {
  kritis: "bg-red-100 text-red-900 border-red-300",
  penting: "bg-amber-100 text-amber-900 border-amber-300",
  opsional: "bg-slate-100 text-slate-700 border-slate-300",
};

export function GapList({ gaps, showArea = true }: { gaps: Gap[]; showArea?: boolean }) {
  return (
    <ul className="divide-y divide-slate-100" data-testid="gap-list">
      {gaps.map((g, i) => (
        <li key={i} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-2 text-sm">
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${TONE[g.level]}`}>{g.level}</span>
          <span className="min-w-0 flex-1">
            <Link href={g.href} className="font-semibold text-brand-700 underline">{showArea ? `${g.area} — ` : ""}{g.item}</Link>
            <span className="block text-slate-600">{g.hint}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

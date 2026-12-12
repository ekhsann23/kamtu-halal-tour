import type { Departure } from "@/lib/types";
import { visibleStatus } from "@/lib/departures";

/** Lencana status jadwal. Tidak merender apa pun bila status belum diisi/diverifikasi admin. */
export function DepartureStatus({ dep, className = "" }: { dep: Departure | null | undefined; className?: string }) {
  const s = visibleStatus(dep);
  if (!s) return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${s.tone} ${className}`} data-testid="departure-status">
      <span aria-hidden="true">●</span> {s.label}
      {dep?.seats_note ? <span className="font-semibold"> · {dep.seats_note}</span> : null}
    </span>
  );
}

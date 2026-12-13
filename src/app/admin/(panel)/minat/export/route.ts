import { CHANNEL_LABELS, leadChannel } from "@/lib/channels";
import { getAdmin } from "@/lib/auth";
import { repo } from "@/lib/data";
import { LEAD_STATUSES } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Cegah formula injection saat dibuka di Excel/Sheets. */
function cell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const status = new URL(req.url).searchParams.get("status");
  let leads = await repo().listLeads();
  if (status && LEAD_STATUSES.some((s) => s.value === status)) leads = leads.filter((l) => l.status === status);
  const cols = ["created_at", "kind", "name", "whatsapp", "participants", "package_title", "departure_label", "message", "status", "admin_note", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "landing_page", "referrer", "source_url"] as const;
  const header = ["Waktu", "Jenis", "Nama", "WhatsApp", "Peserta", "Paket", "Jadwal", "Pertanyaan", "Status", "Catatan", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "Halaman pertama", "Domain asal", "URL sumber", "Kanal"];
  const rows = leads.map((l) => [...cols.map((c) => cell(l[c])), cell(CHANNEL_LABELS[leadChannel(l)])].join(","));
  const csv = "﻿" + [header.map(cell).join(","), ...rows].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="data-minat-kamtu-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

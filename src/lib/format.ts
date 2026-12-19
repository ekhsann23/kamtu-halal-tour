const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** Tautan tel: dari nomor Indonesia yang diketik admin: "0812-3456" -> "tel:+62812…". */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return "tel:" + digits;
  if (digits.startsWith("62")) return "tel:+" + digits;
  if (digits.startsWith("0")) return "tel:+62" + digits.slice(1);
  return "tel:" + digits;
}

export function formatIDR(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "";
  return "Rp" + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value);
}

/** Format ringkas gaya poster: 6150000 -> "6,15 jt" */
export function formatJuta(value: number | null | undefined): string {
  if (value == null) return "";
  if (value >= 1_000_000) {
    const j = value / 1_000_000;
    return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(j) + " jt";
  }
  return formatIDR(value);
}

function parse(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return { y, m, day };
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return "";
  const { y, m, day } = parse(d);
  return `${day} ${MONTHS[m - 1]} ${y}`;
}

export function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return "Tanggal menyusul";
  if (!end || end === start) return formatDate(start);
  const a = parse(start);
  const b = parse(end);
  if (a.y === b.y && a.m === b.m) return `${a.day}–${b.day} ${MONTHS[a.m - 1]} ${a.y}`;
  if (a.y === b.y) return `${a.day} ${MONTHS[a.m - 1]} – ${b.day} ${MONTHS[b.m - 1]} ${a.y}`;
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

function toUTC(d: string): number {
  const { y, m, day } = parse(d);
  return Date.UTC(y, m - 1, day);
}

export function daysBetweenInclusive(start: string | null, end: string | null): number | null {
  if (!start || !end) return null;
  return Math.round((toUTC(end) - toUTC(start)) / 86_400_000) + 1;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function newId(): string {
  return globalThis.crypto.randomUUID();
}

/**
 * Nama destinasi tanpa keterangan dalam kurung, agar satu negara = satu halaman/opsi filter:
 * "Inggris (United Kingdom)" dan "Inggris" sama-sama menjadi "Inggris".
 */
export function destinationName(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim() || name.trim();
}

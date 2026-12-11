/**
 * Membuat supabase/seed.sql dari src/data/seed.ts.
 * Jalankan: npm run db:seed-sql
 */
import { writeFileSync } from "node:fs";
import { seedArticles, seedFaqs, seedPackages, seedSettings, seedTestimonials } from "../src/data/seed";

const q = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v) && v.every((x) => typeof x === "string"))
    return v.length ? `array[${v.map(q).join(", ")}]::text[]` : "'{}'::text[]";
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

function insert(table: string, rows: object[], jsonCols: string[] = []) {
  return rows
    .map((r) => {
      const entries = Object.entries(r).filter(([k]) => k !== "created_at" && k !== "updated_at");
      const cols = entries.map(([k]) => k).join(", ");
      const vals = entries
        .map(([k, v]) => (jsonCols.includes(k) ? `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb` : q(v)))
        .join(", ");
      return `insert into public.${table} (${cols}) values (${vals}) on conflict (id) do nothing;`;
    })
    .join("\n");
}

const sql = [
  "-- Dibuat otomatis oleh scripts/generate-seed-sql.ts. Data CONTOH/awal dari poster — tinjau sebelum dipakai.",
  `insert into public.site_settings (id, data) values (1, ${q(seedSettings)}) on conflict (id) do nothing;`,
  insert("packages", seedPackages, ["gallery", "price_tiers", "itinerary"]),
  insert("articles", seedArticles),
  insert("faqs", seedFaqs),
  insert("testimonials", seedTestimonials),
  "",
].join("\n\n");

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
console.log("supabase/seed.sql ditulis.");

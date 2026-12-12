// Menggabungkan semua migrasi + data awal menjadi satu file untuk ditempel di Supabase SQL Editor.
//   npm run db:setup-sql   →  supabase/setup-lengkap.sql
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = "supabase/migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const parts = [
  "-- =====================================================================",
  "-- SETUP LENGKAP DATABASE KAMTU HALAL TOUR (dibuat otomatis — jangan diedit)",
  "-- Jalankan SEKALI di Supabase → SQL Editor → New query → tempel → Run.",
  "-- Aman dijalankan ulang (idempoten). Sumber: supabase/migrations/*.sql + supabase/seed.sql",
  "-- Dibuat ulang dengan: npm run db:setup-sql",
  "-- =====================================================================",
  "",
];
for (const f of files) parts.push(`-- ---------- ${dir}/${f} ----------`, readFileSync(`${dir}/${f}`, "utf8").trim(), "");
parts.push("-- ---------- supabase/seed.sql (data awal) ----------", readFileSync("supabase/seed.sql", "utf8").trim(), "");
writeFileSync("supabase/setup-lengkap.sql", parts.join("\n"));
console.log(`supabase/setup-lengkap.sql dibuat dari ${files.length} migrasi + seed.`);

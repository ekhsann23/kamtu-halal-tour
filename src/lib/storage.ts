import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { getDataMode, siteConfig } from "@/config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LOCAL_DATA_DIR } from "@/lib/data/local";
import { newId } from "@/lib/format";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

/** Mengunggah gambar (JPG/PNG/WebP, maks. MAX_UPLOAD_MB). Mengembalikan URL publik. */
export async function uploadImage(file: File): Promise<string> {
  if (!file || file.size === 0) throw new Error("Pilih file gambar terlebih dahulu.");
  if (file.size > siteConfig.maxUploadBytes)
    throw new Error(`Ukuran gambar maksimal ${Math.round(siteConfig.maxUploadBytes / 1024 / 1024)} MB.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !siteConfig.allowedImageTypes.includes(type)) throw new Error("Format harus JPG, PNG, atau WebP.");
  const name = `${new Date().toISOString().slice(0, 7)}/${newId()}.${EXT[type]}`;

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage.from("media").upload(name, buf, { contentType: type, upsert: false });
    if (error) throw new Error("Gagal mengunggah: " + error.message);
    return supabase.storage.from("media").getPublicUrl(name).data.publicUrl;
  }

  if (process.env.VERCEL || process.env.CF_PAGES) throw new Error("Unggah lokal tidak didukung di hosting serverless.");
  const flat = name.replace("/", "-");
  const dir = path.join(LOCAL_DATA_DIR, "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, flat), buf);
  return `/media/${flat}`;
}

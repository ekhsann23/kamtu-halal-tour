import "server-only";
import { cache } from "react";
import { repo } from ".";
import { seedSettings } from "@/data/seed";

/**
 * Dibagi dalam satu request agar layout & halaman tidak membaca ulang.
 * Bila database tidak dapat dibaca (mis. variabel Supabase salah, tabel belum dibuat,
 * atau proyek dijeda), header/footer tetap tampil dengan pengaturan bawaan dan
 * halaman yang membutuhkan data menampilkan pesan gangguan — bukan layar error kosong.
 * Penyebabnya dapat dilihat di /api/status dan di log fungsi hosting.
 */
export const getSettings = cache(async () => {
  try {
    return await repo().getSettings();
  } catch (e) {
    console.error("[kamtu] Gagal memuat pengaturan situs — memakai pengaturan bawaan. Cek /api/status.", e);
    return seedSettings;
  }
});
export const getPublishedPackages = cache(() => repo().listPackages());

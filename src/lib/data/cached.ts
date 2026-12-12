import "server-only";
import { cache } from "react";
import { repo } from ".";
import { seedSettings } from "@/data/seed";
import { articleIsPublic, faqIsPublic, pendingPackageTopics, publicPackage, publicSettings } from "@/lib/public-content";

/**
 * Dibagi dalam satu request agar layout & halaman tidak membaca ulang.
 * Bila database tidak dapat dibaca (mis. variabel Supabase salah, tabel belum dibuat,
 * atau proyek dijeda), header/footer tetap tampil dengan pengaturan bawaan dan
 * halaman yang membutuhkan data menampilkan pesan gangguan — bukan layar error kosong.
 * Penyebabnya dapat dilihat di /api/status dan di log fungsi hosting.
 */
/** Pengaturan untuk HALAMAN PUBLIK (teks bertanda konfirmasi disembunyikan). Admin memakai repo() langsung. */
export const getSettings = cache(async () => {
  try {
    return publicSettings(await repo().getSettings());
  } catch (e) {
    console.error("[kamtu] Gagal memuat pengaturan situs — memakai pengaturan bawaan. Cek /api/status.", e);
    return publicSettings(seedSettings);
  }
});
export const getPublishedPackages = cache(async () => (await repo().listPackages()).map(publicPackage));
export const getPublicPackageView = cache(async (slug: string) => {
  const p = await repo().getPackageBySlug(slug);
  return p ? { pkg: publicPackage(p), pendingTopics: pendingPackageTopics(p) } : null;
});
export const getPublicPackage = cache(async (slug: string) => (await getPublicPackageView(slug))?.pkg ?? null);
export const getPublicArticles = cache(async () => (await repo().listArticles()).filter(articleIsPublic));
export const getPublicArticle = cache(async (slug: string) => {
  const a = await repo().getArticleBySlug(slug);
  return a && articleIsPublic(a) ? a : null;
});
export const getPublicFaqs = cache(async () => (await repo().listFaqs()).filter(faqIsPublic));

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { clientIp } from "@/lib/turnstile";
import { repo } from "@/lib/data";
import { requireAdmin, requireFullAdmin, signIn, signOut } from "@/lib/auth";
import { uploadImage } from "@/lib/storage";
import {
  articleSchema,
  departureSchema,
  faqSchema,
  gallerySchema,
  packageSchema,
  reviewItemSchema,
  settingsSchema,
  testimonialSchema,
  zodErrors,
  type FieldErrors,
} from "@/lib/validation";
import type { Article, Departure, LeadStatus, PublishStatus, TourPackage } from "@/lib/types";
import { deriveDates } from "@/lib/departures";
import { LEAD_STATUSES } from "@/lib/types";
import { newId, slugify } from "@/lib/format";
import { importPosterDrafts } from "@/lib/poster-import";
import { posterDrafts } from "@/data/poster-drafts";

export interface FormState {
  ok: boolean;
  message: string;
  errors: FieldErrors;
  id?: string;
  savedAt?: number;
}

function refresh() {
  revalidatePath("/", "layout");
}

function str(fd: FormData, k: string) {
  return String(fd.get(k) ?? "");
}

const STATUSES: PublishStatus[] = ["draft", "published", "archived"];

/** Jumlah catatan tinjauan yang belum selesai untuk paket ini. */
async function openReviews(packageId: string): Promise<number> {
  return (await repo().listReviewItems(packageId)).filter((r) => !r.done).length;
}
const REVIEW_GUARD = (n: number) =>
  `Masih ada ${n} catatan tinjauan yang belum dicentang. Selesaikan dulu, atau centang "Saya sudah meninjau data paket ini" untuk tetap menerbitkan.`;

// ---------- Auth ----------
export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").trim();
  const password = str(fd, "password");
  if (!email || !password) return { ok: false, message: "Isi email dan kata sandi.", errors: {} };
  const res = await signIn(email, password, clientIp(await headers()));
  if (!res.ok) return { ok: false, message: res.error, errors: {} };
  redirect("/admin");
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}

// ---------- Upload ----------
export async function uploadImageAction(fd: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  try {
    const file = fd.get("file");
    if (!(file instanceof File)) return { error: "File tidak ditemukan." };
    return { url: await uploadImage(file) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengunggah gambar." };
  }
}

// ---------- Paket ----------
export async function savePackageAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  let input: unknown;
  try {
    input = JSON.parse(str(fd, "payload"));
  } catch {
    return { ok: false, message: "Data formulir rusak. Muat ulang halaman.", errors: {} };
  }
  const intent = str(fd, "intent");
  if (input && typeof input === "object" && (intent === "draft" || intent === "published")) {
    (input as Record<string, unknown>).status = intent;
  }
  const parsed = packageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  }
  const r = repo();
  const data = parsed.data;
  const id = data.id || newId();
  if (await r.slugExists("packages", data.slug, id)) {
    return { ok: false, message: "Slug sudah dipakai paket lain.", errors: { slug: "Slug sudah dipakai paket lain" } };
  }
  const existing = data.id ? await r.getPackageById(data.id) : null;
  // Penerbitan selalu manual: bila masih ada catatan tinjauan terbuka, minta konfirmasi eksplisit.
  if (data.status === "published" && existing?.status !== "published" && data.id) {
    const n = await openReviews(data.id);
    if (n > 0 && fd.get("confirm_reviewed") !== "1") {
      return { ok: false, message: REVIEW_GUARD(n), errors: { confirm_reviewed: "Konfirmasi diperlukan" } };
    }
  }
  const now = new Date().toISOString();
  // Tanggal ringkas paket (kartu, filter, SEO) selalu mengikuti jadwal terdekat.
  const pkg: TourPackage = deriveDates({
    ...data,
    id,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  });
  try {
    await r.savePackage(pkg);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Gagal menyimpan.", errors: {} };
  }
  refresh();
  if (!data.id) redirect(`/admin/paket/${id}?baru=1`);
  return {
    ok: true,
    message: pkg.status === "published" ? "Tersimpan dan sudah tampil di situs." : "Tersimpan sebagai " + (pkg.status === "draft" ? "draf" : "arsip") + ".",
    errors: {},
    id,
    savedAt: Date.now(),
  };
}

export async function setPackageStatusAction(fd: FormData) {
  await requireAdmin();
  const r = repo();
  const p = await r.getPackageById(str(fd, "id"));
  const status = str(fd, "status") as PublishStatus;
  if (!p || !STATUSES.includes(status)) return;
  if (status === "published" && p.status !== "published" && (await openReviews(p.id)) > 0 && fd.get("confirm_reviewed") !== "1") {
    redirect(`/admin/paket/${p.id}/pratinjau?perlu_konfirmasi=1`);
  }
  await r.savePackage({ ...p, status, updated_at: new Date().toISOString() });
  refresh();
}

export async function togglePromoAction(fd: FormData) {
  await requireAdmin();
  const r = repo();
  const p = await r.getPackageById(str(fd, "id"));
  if (!p) return;
  await r.savePackage({ ...p, is_promoted: !p.is_promoted, updated_at: new Date().toISOString() });
  refresh();
}

export async function duplicatePackageAction(fd: FormData) {
  await requireAdmin();
  const r = repo();
  const p = await r.getPackageById(str(fd, "id"));
  if (!p) return;
  let slug = `${p.slug}-salinan`.slice(0, 95);
  let n = 2;
  while (await r.slugExists("packages", slug)) slug = `${p.slug.slice(0, 90)}-salinan-${n++}`;
  const id = newId();
  const now = new Date().toISOString();
  await r.savePackage({ ...p, id, slug, title: `${p.title} (salinan)`.slice(0, 160), status: "draft", is_promoted: false, created_at: now, updated_at: now });
  refresh();
  redirect(`/admin/paket/${id}`);
}

export async function deletePackageAction(fd: FormData) {
  await requireAdmin();
  await repo().deletePackage(str(fd, "id"));
  refresh();
  redirect("/admin/paket?dihapus=1");
}

// ---------- Jadwal keberangkatan (menu Jadwal) ----------
function readDeparture(fd: FormData, id: string) {
  const n = (k: string) => {
    const d = str(fd, k).replace(/\D/g, "");
    return d === "" ? null : Number(d);
  };
  const status = str(fd, "status");
  return departureSchema.safeParse({
    id,
    start_date: str(fd, "start_date"),
    end_date: str(fd, "end_date"),
    price: n("price"),
    price_original: n("price_original"),
    status: status === "" ? null : status,
    status_verified: fd.get("status_verified") === "on",
    seats_note: str(fd, "seats_note"),
    note: str(fd, "note"),
  });
}

async function writeDepartures(pkgId: string, fn: (list: Departure[]) => Departure[]): Promise<FormState> {
  const r = repo();
  const p = await r.getPackageById(pkgId);
  if (!p) return { ok: false, message: "Paket tidak ditemukan.", errors: {} };
  await r.savePackage(deriveDates({ ...p, departures: fn(p.departures), updated_at: new Date().toISOString() }));
  refresh();
  return { ok: true, message: "Jadwal tersimpan.", errors: {}, savedAt: Date.now() };
}

export async function saveDepartureAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const pkgId = str(fd, "package_id");
  if (!pkgId) return { ok: false, message: "Pilih paket.", errors: { package_id: "Pilih paket" } };
  const depId = str(fd, "id") || Math.random().toString(36).slice(2, 10);
  const parsed = readDeparture(fd, depId);
  if (!parsed.success) return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  if (parsed.data.status_verified && !parsed.data.status) {
    return { ok: false, message: "Pilih status sebelum menandai terverifikasi.", errors: { status: "Pilih status" } };
  }
  return writeDepartures(pkgId, (list) =>
    list.some((d) => d.id === depId) ? list.map((d) => (d.id === depId ? parsed.data : d)) : [...list, parsed.data],
  );
}

export async function deleteDepartureAction(fd: FormData) {
  await requireAdmin();
  const [pkgId, depId] = str(fd, "id").split("::");
  await writeDepartures(pkgId, (list) => list.filter((d) => d.id !== depId));
}

// ---------- Galeri ----------
export async function saveGalleryAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = gallerySchema.safeParse({
    id: str(fd, "id") || undefined,
    url: str(fd, "url"),
    alt: str(fd, "alt"),
    caption: str(fd, "caption"),
    destination: str(fd, "destination"),
    sort_order: str(fd, "sort_order") || "0",
    is_published: fd.get("is_published") === "on",
  });
  if (!parsed.success) return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  await repo().saveGalleryItem({ ...parsed.data, id: parsed.data.id || newId() });
  refresh();
  return { ok: true, message: "Foto galeri tersimpan.", errors: {}, savedAt: Date.now() };
}

export async function deleteGalleryAction(fd: FormData) {
  await requireAdmin();
  await repo().deleteGalleryItem(str(fd, "id"));
  refresh();
}

// ---------- Artikel ----------
export async function saveArticleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = articleSchema.safeParse({
    id: str(fd, "id") || undefined,
    slug: str(fd, "slug") || slugify(str(fd, "title")),
    title: str(fd, "title"),
    excerpt: str(fd, "excerpt"),
    content: str(fd, "content"),
    cover_image: str(fd, "cover_image"),
    cover_alt: str(fd, "cover_alt"),
    status: str(fd, "status") || "draft",
    seo_title: str(fd, "seo_title"),
    seo_description: str(fd, "seo_description"),
    category: str(fd, "category"),
    author_name: str(fd, "author_name"),
  });
  if (!parsed.success) return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  const r = repo();
  const d = parsed.data;
  const id = d.id || newId();
  if (await r.slugExists("articles", d.slug, id)) return { ok: false, message: "Slug sudah dipakai.", errors: { slug: "Slug sudah dipakai artikel lain" } };
  const existing = d.id ? await r.getArticleById(d.id) : null;
  const now = new Date().toISOString();
  const a: Article = {
    ...d,
    id,
    published_at: d.status === "published" ? existing?.published_at || now : existing?.published_at ?? null,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
  await r.saveArticle(a);
  refresh();
  if (!d.id) redirect(`/admin/artikel/${id}?baru=1`);
  return { ok: true, message: a.status === "published" ? "Tersimpan dan sudah tampil di situs." : "Tersimpan.", errors: {}, id, savedAt: Date.now() };
}

export async function deleteArticleAction(fd: FormData) {
  await requireAdmin();
  await repo().deleteArticle(str(fd, "id"));
  refresh();
  redirect("/admin/artikel?dihapus=1");
}

// ---------- FAQ ----------
export async function saveFaqAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = faqSchema.safeParse({
    id: str(fd, "id") || undefined,
    question: str(fd, "question"),
    answer: str(fd, "answer"),
    sort_order: str(fd, "sort_order") || "0",
    is_published: fd.get("is_published") === "on",
  });
  if (!parsed.success) return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  await repo().saveFaq({ ...parsed.data, id: parsed.data.id || newId() });
  refresh();
  return { ok: true, message: "FAQ tersimpan.", errors: {}, savedAt: Date.now() };
}

export async function deleteFaqAction(fd: FormData) {
  await requireAdmin();
  await repo().deleteFaq(str(fd, "id"));
  refresh();
}

// ---------- Testimoni ----------
export async function saveTestimonialAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = testimonialSchema.safeParse({
    id: str(fd, "id") || undefined,
    name: str(fd, "name"),
    origin: str(fd, "origin"),
    trip: str(fd, "trip"),
    content: str(fd, "content"),
    sort_order: str(fd, "sort_order") || "0",
    is_published: fd.get("is_published") === "on",
  });
  if (!parsed.success) return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  if (parsed.data.is_published && fd.get("confirm_real") !== "on") {
    return { ok: false, message: "Centang konfirmasi bahwa testimoni ini nyata dan sudah mendapat izin.", errors: { confirm_real: "Wajib dicentang untuk menerbitkan" } };
  }
  await repo().saveTestimonial({ ...parsed.data, id: parsed.data.id || newId() });
  refresh();
  return { ok: true, message: "Testimoni tersimpan.", errors: {}, savedAt: Date.now() };
}

export async function deleteTestimonialAction(fd: FormData) {
  await requireAdmin();
  await repo().deleteTestimonial(str(fd, "id"));
  refresh();
}

// ---------- Data minat ----------
export async function updateLeadAction(fd: FormData) {
  await requireAdmin();
  const status = str(fd, "status") as LeadStatus;
  if (!LEAD_STATUSES.some((s) => s.value === status)) return;
  await repo().updateLead(str(fd, "id"), { status, admin_note: str(fd, "admin_note").slice(0, 1000) });
  revalidatePath("/admin/minat");
}

export async function deleteLeadAction(fd: FormData) {
  await requireAdmin();
  await repo().deleteLead(str(fd, "id"));
  revalidatePath("/admin/minat");
}

// ---------- Pengaturan ----------
export async function saveSettingsAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireFullAdmin(); // nomor WhatsApp, kontak & brand: hanya Admin (bukan Manager)
  let input: unknown;
  try {
    input = JSON.parse(str(fd, "payload"));
  } catch {
    return { ok: false, message: "Data formulir rusak.", errors: {} };
  }
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Ada isian yang perlu diperbaiki.", errors: zodErrors(parsed.error) };
  await repo().updateSettings(parsed.data);
  refresh();
  return { ok: true, message: "Pengaturan tersimpan.", errors: {}, savedAt: Date.now() };
}

// ---------- Impor draf dari poster ----------
export async function importPostersAction(fd: FormData) {
  await requireAdmin();
  const key = str(fd, "key");
  const keys = key === "semua" ? posterDrafts.map((d) => d.key) : posterDrafts.some((d) => d.key === key) ? [key] : [];
  if (!keys.length) redirect("/admin/impor-poster");
  const results = await importPosterDrafts(keys, { repo: repo(), upload: uploadImage });
  refresh();
  const q = new URLSearchParams();
  for (const r of results) q.append("h", `${r.key}:${r.outcome}${r.message ? ":" + r.message.slice(0, 200) : ""}`);
  redirect(`/admin/impor-poster?${q.toString()}`);
}

// ---------- Catatan tinjauan (khusus admin) ----------
function reviewBack(packageId: string, back: string) {
  revalidatePath(`/admin/paket/${packageId}`);
  revalidatePath("/admin/kesiapan");
  if (back === "pratinjau") redirect(`/admin/paket/${packageId}/pratinjau#tinjauan`);
  redirect(`/admin/paket/${packageId}#tinjauan`);
}

export async function addReviewAction(fd: FormData) {
  await requireAdmin();
  const parsed = reviewItemSchema.safeParse({ package_id: str(fd, "package_id"), text: str(fd, "text"), done: false, source: "admin" });
  if (!parsed.success) redirect(`/admin/paket/${str(fd, "package_id")}?catatan_gagal=1#tinjauan`);
  const pkg = await repo().getPackageById(parsed.data.package_id);
  if (!pkg) redirect("/admin/paket");
  await repo().saveReviewItem({ id: newId(), package_id: pkg.id, text: parsed.data.text, done: false, source: "admin", created_at: new Date().toISOString() });
  reviewBack(pkg.id, str(fd, "back"));
}

export async function toggleReviewAction(fd: FormData) {
  await requireAdmin();
  const r = repo();
  const items = await r.listReviewItems(str(fd, "package_id"));
  const item = items.find((x) => x.id === str(fd, "id"));
  if (item) await r.saveReviewItem({ ...item, done: !item.done });
  reviewBack(str(fd, "package_id"), str(fd, "back"));
}

export async function deleteReviewAction(fd: FormData) {
  await requireAdmin();
  const r = repo();
  const items = await r.listReviewItems(str(fd, "package_id"));
  if (items.some((x) => x.id === str(fd, "id"))) await r.deleteReviewItem(str(fd, "id"));
  reviewBack(str(fd, "package_id"), str(fd, "back"));
}

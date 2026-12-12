import "server-only";
import type { Repository } from "./repository";
import { sortPackages } from "./repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Article, Faq, GalleryItem, Lead, ReviewItem, SiteSettings, Testimonial, TourPackage } from "@/lib/types";
import { normalizePackage } from "@/lib/departures";
import { seedSettings } from "@/data/seed";

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error("Database: " + res.error.message);
  return res.data;
}

const db = createSupabaseServerClient;

function strip<T extends object>(row: T, keys: string[]): Partial<T> {
  const copy = { ...row } as Record<string, unknown>;
  for (const k of keys) delete copy[k];
  return copy as Partial<T>;
}

export const supabaseRepository: Repository = {
  async getSettings() {
    const c = await db();
    const res = await c.from("site_settings").select("data").eq("id", 1).maybeSingle();
    const row = check(res) as { data: SiteSettings } | null;
    return { ...seedSettings, ...(row?.data ?? {}) };
  },
  async updateSettings(s) {
    const c = await db();
    check(await c.from("site_settings").upsert({ id: 1, data: s }));
  },

  async listPackages(opts) {
    const c = await db();
    let q = c.from("packages").select("*");
    if (!opts?.includeUnpublished) q = q.eq("status", "published");
    return sortPackages((check(await q) as TourPackage[]).map(normalizePackage));
  },
  async getPackageBySlug(slug, opts) {
    const c = await db();
    let q = c.from("packages").select("*").eq("slug", slug);
    if (!opts?.includeUnpublished) q = q.eq("status", "published");
    const row = check(await q.maybeSingle()) as TourPackage | null;
    return row ? normalizePackage(row) : null;
  },
  async getPackageById(id) {
    const c = await db();
    const row = check(await c.from("packages").select("*").eq("id", id).maybeSingle()) as TourPackage | null;
    return row ? normalizePackage(row) : null;
  },
  async savePackage(p) {
    const c = await db();
    check(await c.from("packages").upsert(strip(p, ["created_at", "updated_at"])));
  },
  async deletePackage(id) {
    const c = await db();
    check(await c.from("packages").delete().eq("id", id));
  },

  async listArticles(opts) {
    const c = await db();
    let q = c.from("articles").select("*").order("published_at", { ascending: false, nullsFirst: false });
    if (!opts?.includeUnpublished) q = q.eq("status", "published");
    return check(await q) as Article[];
  },
  async getArticleBySlug(slug, opts) {
    const c = await db();
    let q = c.from("articles").select("*").eq("slug", slug);
    if (!opts?.includeUnpublished) q = q.eq("status", "published");
    return (check(await q.maybeSingle()) as Article | null) ?? null;
  },
  async getArticleById(id) {
    const c = await db();
    return (check(await c.from("articles").select("*").eq("id", id).maybeSingle()) as Article | null) ?? null;
  },
  async saveArticle(a) {
    const c = await db();
    check(await c.from("articles").upsert(strip(a, ["created_at", "updated_at"])));
  },
  async deleteArticle(id) {
    const c = await db();
    check(await c.from("articles").delete().eq("id", id));
  },

  async listFaqs(opts) {
    const c = await db();
    let q = c.from("faqs").select("*").order("sort_order");
    if (!opts?.includeUnpublished) q = q.eq("is_published", true);
    return check(await q) as Faq[];
  },
  async saveFaq(f) {
    const c = await db();
    check(await c.from("faqs").upsert(f));
  },
  async deleteFaq(id) {
    const c = await db();
    check(await c.from("faqs").delete().eq("id", id));
  },

  async listTestimonials(opts) {
    const c = await db();
    let q = c.from("testimonials").select("*").order("sort_order");
    if (!opts?.includeUnpublished) q = q.eq("is_published", true);
    return check(await q) as Testimonial[];
  },
  async saveTestimonial(t) {
    const c = await db();
    check(await c.from("testimonials").upsert(t));
  },
  async deleteTestimonial(id) {
    const c = await db();
    check(await c.from("testimonials").delete().eq("id", id));
  },

  async listGallery(opts) {
    const c = await db();
    let q = c.from("gallery_items").select("*").order("sort_order");
    if (!opts?.includeUnpublished) q = q.eq("is_published", true);
    return check(await q) as GalleryItem[];
  },
  async saveGalleryItem(g) {
    const c = await db();
    check(await c.from("gallery_items").upsert(g));
  },
  async deleteGalleryItem(id) {
    const c = await db();
    check(await c.from("gallery_items").delete().eq("id", id));
  },

  async createLead(l) {
    const c = await db();
    // Lewat fungsi database submit_lead (batas kirim + kunci formulir opsional);
    // INSERT langsung ke tabel leads ditutup untuk publik.
    check(await c.rpc("submit_lead", { p: l, p_secret: process.env.LEAD_SUBMIT_SECRET || "" }));
  },
  async listLeads() {
    const c = await db();
    return check(await c.from("leads").select("*").order("created_at", { ascending: false }).limit(5000)) as Lead[];
  },
  async updateLead(id, patch) {
    const c = await db();
    check(await c.from("leads").update(patch).eq("id", id));
  },
  async deleteLead(id) {
    const c = await db();
    check(await c.from("leads").delete().eq("id", id));
  },

  async listReviewItems(packageId) {
    const c = await db();
    let q = c.from("package_review_items").select("*").order("created_at").order("id");
    if (packageId) q = q.eq("package_id", packageId);
    return check(await q) as ReviewItem[];
  },
  async saveReviewItem(r) {
    const c = await db();
    check(await c.from("package_review_items").upsert(strip(r, ["created_at"])));
  },
  async deleteReviewItem(id) {
    const c = await db();
    check(await c.from("package_review_items").delete().eq("id", id));
  },

  async slugExists(table, slug, exceptId) {
    const c = await db();
    let q = c.from(table).select("id").eq("slug", slug);
    if (exceptId) q = q.neq("id", exceptId);
    const rows = check(await q) as { id: string }[];
    return rows.length > 0;
  },
};

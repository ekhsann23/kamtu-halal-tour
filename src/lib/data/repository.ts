import type { Article, Faq, GalleryItem, Lead, LeadStatus, NewLead, ReviewItem, SiteSettings, Testimonial, TourPackage } from "@/lib/types";

export interface Repository {
  getSettings(): Promise<SiteSettings>;
  updateSettings(s: SiteSettings): Promise<void>;

  listPackages(opts?: { includeUnpublished?: boolean }): Promise<TourPackage[]>;
  getPackageBySlug(slug: string, opts?: { includeUnpublished?: boolean }): Promise<TourPackage | null>;
  getPackageById(id: string): Promise<TourPackage | null>;
  savePackage(p: TourPackage): Promise<void>; // upsert by id
  deletePackage(id: string): Promise<void>;

  listArticles(opts?: { includeUnpublished?: boolean }): Promise<Article[]>;
  getArticleBySlug(slug: string, opts?: { includeUnpublished?: boolean }): Promise<Article | null>;
  getArticleById(id: string): Promise<Article | null>;
  saveArticle(a: Article): Promise<void>;
  deleteArticle(id: string): Promise<void>;

  listFaqs(opts?: { includeUnpublished?: boolean }): Promise<Faq[]>;
  saveFaq(f: Faq): Promise<void>;
  deleteFaq(id: string): Promise<void>;

  listTestimonials(opts?: { includeUnpublished?: boolean }): Promise<Testimonial[]>;
  saveTestimonial(t: Testimonial): Promise<void>;
  deleteTestimonial(id: string): Promise<void>;

  listGallery(opts?: { includeUnpublished?: boolean }): Promise<GalleryItem[]>;
  saveGalleryItem(g: GalleryItem): Promise<void>;
  deleteGalleryItem(id: string): Promise<void>;

  createLead(l: NewLead): Promise<void>;
  listLeads(): Promise<Lead[]>;
  updateLead(id: string, patch: { status: LeadStatus; admin_note: string }): Promise<void>;
  deleteLead(id: string): Promise<void>;

  /** Catatan tinjauan admin (khusus admin, tidak pernah publik). */
  listReviewItems(packageId?: string): Promise<ReviewItem[]>;
  saveReviewItem(r: ReviewItem): Promise<void>;
  deleteReviewItem(id: string): Promise<void>;

  slugExists(table: "packages" | "articles", slug: string, exceptId?: string): Promise<boolean>;
}

export function sortPackages(list: TourPackage[]): TourPackage[] {
  return [...list].sort(
    (a, b) =>
      Number(b.is_promoted) - Number(a.is_promoted) ||
      (a.start_date || "9999").localeCompare(b.start_date || "9999") ||
      a.sort_order - b.sort_order,
  );
}

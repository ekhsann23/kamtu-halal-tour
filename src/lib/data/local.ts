import "server-only";
import { isServerlessHost } from "@/config/site";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Repository } from "./repository";
import { sortPackages } from "./repository";
import type { Article, Faq, GalleryItem, Lead, ReviewItem, SiteSettings, Testimonial, TourPackage } from "@/lib/types";
import { seedArticles, seedFaqs, seedGallery, seedPackages, seedSettings, seedTestimonials } from "@/data/seed";
import { normalizePackage } from "@/lib/departures";
import { newId } from "@/lib/format";

/**
 * Penyimpanan lokal berbasis file JSON — HANYA untuk pengembangan/demo di komputer sendiri.
 * Di hosting serverless (Vercel/Cloudflare) file sistem tidak permanen, jadi gunakan Supabase.
 */
interface Db {
  settings: SiteSettings;
  packages: TourPackage[];
  articles: Article[];
  faqs: Faq[];
  testimonials: Testimonial[];
  gallery: GalleryItem[];
  leads: Lead[];
  reviews: ReviewItem[];
  /** Akun admin/manager tambahan untuk mode lokal (hash scrypt, bukan kata sandi asli). */
  accounts?: LocalAccount[];
}

export interface LocalAccount {
  id: string;
  email: string;
  role: "admin" | "manager";
  password_hash: string;
  must_change_password: boolean;
  session_version: number;
  created_at: string;
}

export const LOCAL_DATA_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
const DB_FILE = path.join(LOCAL_DATA_DIR, "local-db.json");

let queue: Promise<unknown> = Promise.resolve();

async function read(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const db = JSON.parse(raw) as Db;
    db.settings = { ...seedSettings, ...db.settings };
    db.packages = db.packages.map(normalizePackage);
    db.gallery ??= seedGallery;
    db.reviews ??= [];
    db.articles = db.articles.map((a) => ({ ...a, category: a.category ?? "", author_name: a.author_name ?? "" }));
    db.leads = db.leads.map((l) => ({
      ...l,
      departure_label: l.departure_label ?? "",
      utm_content: l.utm_content ?? "",
      utm_term: l.utm_term ?? "",
      gclid: l.gclid ?? "",
      landing_page: l.landing_page ?? "",
      referrer: l.referrer ?? "",
    }));
    return db;
  } catch (e: unknown) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return {
      settings: seedSettings,
      packages: seedPackages,
      articles: seedArticles,
      faqs: seedFaqs,
      testimonials: seedTestimonials,
      gallery: seedGallery,
      leads: [],
      reviews: [],
    };
  }
}

function assertWritable() {
  if (isServerlessHost()) {
    throw new Error(
      "Mode penyimpanan lokal tidak dapat menyimpan data di hosting serverless. Atur variabel Supabase terlebih dahulu.",
    );
  }
}

/** Serialisasi penulisan agar tidak saling menimpa. */
function mutate(fn: (db: Db) => void): Promise<void> {
  const run = queue.then(async () => {
    assertWritable();
    const db = await read();
    fn(db);
    await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
    const tmp = DB_FILE + "." + process.pid + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmp, DB_FILE);
  });
  queue = run.catch(() => undefined);
  return run;
}

function upsert<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item;
  else list.push(item);
}

/** Akun lokal (mode pengembangan). Dipakai oleh lib/auth. */
export async function readLocalAccounts(): Promise<LocalAccount[]> {
  return (await read()).accounts ?? [];
}
export function mutateLocalAccounts(fn: (accounts: LocalAccount[]) => void): Promise<void> {
  return mutate((db) => {
    db.accounts ??= [];
    fn(db.accounts);
  });
}

export const localRepository: Repository = {
  async getSettings() {
    return (await read()).settings;
  },
  async updateSettings(s) {
    await mutate((db) => {
      db.settings = s;
    });
  },

  async listPackages(opts) {
    const all = (await read()).packages;
    return sortPackages(opts?.includeUnpublished ? all : all.filter((p) => p.status === "published"));
  },
  async getPackageBySlug(slug, opts) {
    const p = (await read()).packages.find((x) => x.slug === slug);
    if (!p) return null;
    return opts?.includeUnpublished || p.status === "published" ? p : null;
  },
  async getPackageById(id) {
    return (await read()).packages.find((x) => x.id === id) ?? null;
  },
  async savePackage(p) {
    await mutate((db) => upsert(db.packages, p));
  },
  async deletePackage(id) {
    await mutate((db) => {
      db.packages = db.packages.filter((x) => x.id !== id);
      db.reviews = db.reviews.filter((r) => r.package_id !== id); // seperti ON DELETE CASCADE
    });
  },

  async listArticles(opts) {
    const all = (await read()).articles;
    return (opts?.includeUnpublished ? all : all.filter((a) => a.status === "published")).sort((a, b) =>
      (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at),
    );
  },
  async getArticleBySlug(slug, opts) {
    const a = (await read()).articles.find((x) => x.slug === slug);
    if (!a) return null;
    return opts?.includeUnpublished || a.status === "published" ? a : null;
  },
  async getArticleById(id) {
    return (await read()).articles.find((x) => x.id === id) ?? null;
  },
  async saveArticle(a) {
    await mutate((db) => upsert(db.articles, a));
  },
  async deleteArticle(id) {
    await mutate((db) => {
      db.articles = db.articles.filter((x) => x.id !== id);
    });
  },

  async listFaqs(opts) {
    const all = (await read()).faqs;
    return (opts?.includeUnpublished ? all : all.filter((f) => f.is_published)).sort((a, b) => a.sort_order - b.sort_order);
  },
  async saveFaq(f) {
    await mutate((db) => upsert(db.faqs, f));
  },
  async deleteFaq(id) {
    await mutate((db) => {
      db.faqs = db.faqs.filter((x) => x.id !== id);
    });
  },

  async listTestimonials(opts) {
    const all = (await read()).testimonials;
    return (opts?.includeUnpublished ? all : all.filter((f) => f.is_published)).sort((a, b) => a.sort_order - b.sort_order);
  },
  async saveTestimonial(t) {
    await mutate((db) => upsert(db.testimonials, t));
  },
  async deleteTestimonial(id) {
    await mutate((db) => {
      db.testimonials = db.testimonials.filter((x) => x.id !== id);
    });
  },

  async listGallery(opts) {
    const all = (await read()).gallery;
    return (opts?.includeUnpublished ? all : all.filter((g) => g.is_published)).sort((a, b) => a.sort_order - b.sort_order);
  },
  async saveGalleryItem(g) {
    await mutate((db) => upsert(db.gallery, g));
  },
  async deleteGalleryItem(id) {
    await mutate((db) => {
      db.gallery = db.gallery.filter((x) => x.id !== id);
    });
  },

  async createLead(l) {
    await mutate((db) => {
      db.leads.push({ ...l, id: newId(), created_at: new Date().toISOString(), status: "baru", admin_note: "" });
    });
  },
  async listLeads() {
    return [...(await read()).leads].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async updateLead(id, patch) {
    await mutate((db) => {
      const l = db.leads.find((x) => x.id === id);
      if (l) Object.assign(l, patch);
    });
  },
  async deleteLead(id) {
    await mutate((db) => {
      db.leads = db.leads.filter((x) => x.id !== id);
    });
  },

  async listReviewItems(packageId) {
    const all = (await read()).reviews;
    return (packageId ? all.filter((r) => r.package_id === packageId) : all).sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  async saveReviewItem(r) {
    await mutate((db) => upsert(db.reviews, r));
  },
  async deleteReviewItem(id) {
    await mutate((db) => {
      db.reviews = db.reviews.filter((x) => x.id !== id);
    });
  },
  async slugExists(table, slug, exceptId) {
    const db = await read();
    const list: { id: string; slug: string }[] = table === "packages" ? db.packages : db.articles;
    return list.some((x) => x.slug === slug && x.id !== exceptId);
  },
};

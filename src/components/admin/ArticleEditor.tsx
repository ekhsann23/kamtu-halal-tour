"use client";

import { useActionState, useState } from "react";
import { ARTICLE_CATEGORIES, type Article } from "@/lib/types";
import { SerpPreview } from "./SerpPreview";
import { siteConfig } from "@/config/site";
import { saveArticleAction, type FormState } from "@/app/admin/actions";
import { ArticleView } from "@/components/site/ArticleView";
import { slugify } from "@/lib/format";
import { FormMessage, StatusBadge } from "./ui";
import { ImageField } from "./ImageField";

type Draft = Partial<Article> & Pick<Article, "title" | "slug" | "excerpt" | "content" | "cover_image" | "cover_alt" | "status" | "seo_title" | "seo_description" | "category" | "author_name">;

export const emptyArticle: Draft = { title: "", slug: "", excerpt: "", content: "", cover_image: "", cover_alt: "", status: "draft", seo_title: "", seo_description: "", category: "", author_name: "" };

export function ArticleEditor({ initial }: { initial: Draft }) {
  const [a, setA] = useState<Draft>(initial);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [state, action, pending] = useActionState(saveArticleAction, { ok: false, message: "", errors: {} } as FormState);
  const e = state.errors;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setA((x) => ({ ...x, [k]: v }));

  return (
    <form action={action} className="space-y-6">
      {a.id && <input type="hidden" name="id" value={a.id} />}
      {(["title", "slug", "excerpt", "content", "cover_image", "cover_alt", "seo_title", "seo_description", "category", "author_name"] as const).map((k) => (
        <input key={k} type="hidden" name={k} value={a[k] ?? ""} />
      ))}
      <div className="sticky top-16 z-20 lg:top-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b bg-white/95 px-4 py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <div className="flex items-center gap-2">
          <StatusBadge status={initial.status} />
          <div role="tablist" aria-label="Mode editor" className="flex rounded-full bg-slate-100 p-1">
            <button type="button" role="tab" aria-selected={tab === "edit"} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === "edit" ? "bg-white shadow" : ""}`} onClick={() => setTab("edit")}>Edit</button>
            <button type="button" role="tab" aria-selected={tab === "preview"} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === "preview" ? "bg-white shadow" : ""}`} onClick={() => setTab("preview")}>Pratinjau</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" name="status" value="draft" className="btn btn-outline btn-sm" disabled={pending}>Simpan draf</button>
          <button type="submit" name="status" value="published" className="btn btn-primary btn-sm" disabled={pending}>{pending ? "Menyimpan…" : "Simpan & terbitkan"}</button>
          {initial.status !== "archived" && initial.id && <button type="submit" name="status" value="archived" className="btn btn-outline btn-sm" disabled={pending}>Arsipkan</button>}
        </div>
      </div>
      <FormMessage state={state} />
      {tab === "preview" ? (
        <div className="overflow-hidden rounded-2xl border-4 border-dashed border-sun-400 bg-white">
          <p className="bg-sun-300 px-4 py-2 text-sm font-bold">Pratinjau — belum tersimpan.</p>
          <ArticleView article={{ ...(a as Article), published_at: a.published_at ?? null }} />
        </div>
      ) : (
        <div className="card space-y-4 p-5">
          <div>
            <label htmlFor="art-title" className="field-label">Judul</label>
            <input id="art-title" className="field" value={a.title} aria-invalid={e.title ? true : undefined} onChange={(ev) => { const title = ev.target.value; setA((x) => ({ ...x, title, slug: slugTouched ? x.slug : slugify(title) })); }} />
            {e.title && <p className="field-error">{e.title}</p>}
          </div>
          <div>
            <label htmlFor="art-slug" className="field-label">Slug URL</label>
            <input id="art-slug" className="field" value={a.slug} aria-invalid={e.slug ? true : undefined} onChange={(ev) => { setSlugTouched(true); set("slug", slugify(ev.target.value)); }} />
            <p className="field-hint">/artikel/{a.slug || "…"}</p>
            {e.slug && <p className="field-error">{e.slug}</p>}
          </div>
          <div>
            <label htmlFor="art-excerpt" className="field-label">Ringkasan</label>
            <textarea id="art-excerpt" rows={2} className="field" value={a.excerpt} onChange={(ev) => set("excerpt", ev.target.value)} />
          </div>
          <ImageField id="art-cover" label="Gambar sampul" value={a.cover_image} onChange={(v) => set("cover_image", v)} error={e.cover_image} />
          <div>
            <label htmlFor="art-alt" className="field-label">Teks alternatif gambar</label>
            <input id="art-alt" className="field" value={a.cover_alt} onChange={(ev) => set("cover_alt", ev.target.value)} />
          </div>
          <div>
            <label htmlFor="art-content" className="field-label">Isi artikel</label>
            <textarea id="art-content" rows={14} className="field font-mono text-sm" value={a.content} aria-describedby="art-content-hint" onChange={(ev) => set("content", ev.target.value)} />
            <p id="art-content-hint" className="field-hint">Format: baris diawali <code>## </code> untuk subjudul, <code>- </code> untuk poin. Hindari klaim faktual tanpa sumber.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="art-seo-t" className="field-label">Judul SEO</label>
              <input id="art-seo-t" className="field" value={a.seo_title} maxLength={70} onChange={(ev) => set("seo_title", ev.target.value)} />
            </div>
            <div>
              <label htmlFor="art-seo-d" className="field-label">Deskripsi SEO</label>
              <input id="art-seo-d" className="field" value={a.seo_description} maxLength={200} onChange={(ev) => set("seo_description", ev.target.value)} />
            </div>
          </div>
          <SerpPreview title={`${a.seo_title || a.title || "Judul artikel"} | Kamtu Halal Tour`} description={a.seo_description || a.excerpt} url={`${siteConfig.url}/artikel/${a.slug || "slug-artikel"}`} />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="art-cat" className="field-label">Kategori</label>
              <select id="art-cat" className="field" value={a.category ?? ""} aria-invalid={e.category ? true : undefined} onChange={(ev) => set("category", ev.target.value)}>
                <option value="">— Pilih kategori —</option>
                {ARTICLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {e.category && <p className="field-error">{e.category}</p>}
            </div>
            <div>
              <label htmlFor="art-author" className="field-label">Penulis / penanggung jawab konten (opsional)</label>
              <input id="art-author" className="field" value={a.author_name ?? ""} maxLength={120} onChange={(ev) => set("author_name", ev.target.value)} placeholder="mis. Tim Kamtu Halal Tour" />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

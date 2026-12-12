import { repo } from "@/lib/data";
import { GalleryForm } from "@/components/admin/ScheduleForms";
import { ConfirmDelete } from "@/components/admin/ui";
import { deleteGalleryAction } from "../../actions";

export default async function AdminGallery() {
  const items = await repo().listGallery({ includeUnpublished: true });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800">Galeri destinasi</h1>
        <p className="mt-1 text-sm text-slate-600">Gunakan hanya foto milik sendiri atau berlisensi bebas. Maks. 2 MB (JPG, PNG, WebP).</p>
      </div>
      <section className="card p-5" aria-labelledby="new-gal">
        <h2 id="new-gal" className="mb-3 font-extrabold">Tambah foto</h2>
        <GalleryForm />
      </section>
      {items.length === 0 ? <p className="text-slate-600">Belum ada foto galeri.</p> : (
        <ul className="space-y-4">
          {items.map((g) => (
            <li key={g.id} className="card p-5" data-testid="admin-gallery-item">
              <GalleryForm item={g} />
              <div className="mt-3 border-t pt-3"><ConfirmDelete action={deleteGalleryAction} id={g.id} title="Hapus foto ini dari galeri?" /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

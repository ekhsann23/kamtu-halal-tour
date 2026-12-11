import { repo } from "@/lib/data";
import { FaqForm } from "@/components/admin/SimpleForms";
import { ConfirmDelete } from "@/components/admin/ui";
import { deleteFaqAction } from "../../actions";

export default async function AdminFaq() {
  const faqs = await repo().listFaqs({ includeUnpublished: true });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-800">FAQ</h1>
      <section className="card p-5" aria-labelledby="new-faq">
        <h2 id="new-faq" className="mb-3 font-extrabold">Tambah pertanyaan</h2>
        <FaqForm />
      </section>
      {faqs.length === 0 ? <p className="text-slate-600">Belum ada FAQ.</p> : (
        <ul className="space-y-4">
          {faqs.map((f) => (
            <li key={f.id} className="card p-5">
              <FaqForm faq={f} />
              <div className="mt-3 border-t pt-3"><ConfirmDelete action={deleteFaqAction} id={f.id} title="Hapus FAQ ini?" /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

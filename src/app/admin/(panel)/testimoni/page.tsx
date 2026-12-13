import { PageHeader } from "@/components/admin/PageHeader";
import { repo } from "@/lib/data";
import { TestimonialForm } from "@/components/admin/SimpleForms";
import { ConfirmDelete } from "@/components/admin/ui";
import { deleteTestimonialAction } from "../../actions";

export default async function AdminTestimonials() {
  const list = await repo().listTestimonials({ includeUnpublished: true });
  return (
    <div className="space-y-6">
      <PageHeader title="Testimoni" />
      <p className="adm-alert adm-alert-warn">
        Hanya masukkan testimoni nyata dari pelanggan yang sudah memberi izin. Bagian testimoni di beranda otomatis tersembunyi bila belum ada testimoni yang ditampilkan.
      </p>
      <section className="card p-5" aria-labelledby="new-t">
        <h2 id="new-t" className="mb-3 font-extrabold">Tambah testimoni</h2>
        <TestimonialForm />
      </section>
      {list.length === 0 ? <p className="text-slate-600">Belum ada testimoni.</p> : (
        <ul className="space-y-4">
          {list.map((t) => (
            <li key={t.id} className="card p-5">
              <TestimonialForm t={t} />
              <div className="mt-3 border-t pt-3"><ConfirmDelete action={deleteTestimonialAction} id={t.id} title="Hapus testimoni ini?" /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

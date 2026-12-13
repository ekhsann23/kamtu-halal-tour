/**
 * Perkiraan tampilan di hasil pencarian Google. Google bisa menulis ulang judul/deskripsi,
 * jadi ini hanya panduan panjang & isi — bukan jaminan tampilan.
 */
export function SerpPreview({ title, description, url }: { title: string; description: string; url: string }) {
  const t = title.length > 60 ? title.slice(0, 59) + "…" : title;
  const d = description.length > 160 ? description.slice(0, 159) + "…" : description;
  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4" aria-label="Pratinjau hasil pencarian Google">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pratinjau hasil pencarian (perkiraan)</p>
      <p className="mt-2 truncate text-sm text-slate-700">{host.split("/").join(" › ")}</p>
      <p className="mt-1 text-lg leading-snug text-[#1a0dab]">{t || "(judul kosong)"}</p>
      <p className="mt-1 text-sm text-slate-700">{d || "(deskripsi kosong — Google akan mengambil cuplikan dari isi halaman)"}</p>
      <ul className="mt-3 space-y-1 text-xs">
        <li className={title.length > 60 ? "text-accent-600" : "text-slate-500"}>Judul: {title.length} karakter (disarankan ≤ 60)</li>
        <li className={description.length > 160 || (description.length > 0 && description.length < 70) ? "text-accent-600" : "text-slate-500"}>
          Deskripsi: {description.length} karakter (disarankan 70–160)
        </li>
      </ul>
    </div>
  );
}

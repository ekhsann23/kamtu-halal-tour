import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container-page py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="page-title">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-slate-600">Paket atau halaman yang Anda cari mungkin sudah tidak tersedia.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/paket" className="btn btn-primary">Lihat paket</Link>
        <Link href="/" className="btn btn-outline">Beranda</Link>
      </div>
    </main>
  );
}

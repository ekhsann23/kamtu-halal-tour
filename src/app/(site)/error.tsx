"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page py-20 text-center" role="alert">
      <h1 className="text-2xl font-extrabold text-brand-800">Maaf, terjadi gangguan</h1>
      <p className="mt-2 text-slate-600">Halaman belum dapat dimuat. Silakan coba lagi beberapa saat.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-6">Coba lagi</button>
    </div>
  );
}

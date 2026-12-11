import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { getDataMode } from "@/config/site";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-50 p-4">
      <div className="card w-full max-w-sm p-6">
        <h1 className="text-2xl font-extrabold text-brand-800">Masuk admin</h1>
        <p className="mt-1 text-sm text-slate-600">Kamtu Halal Tour — pengelolaan konten</p>
        {getDataMode() === "local" && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            Mode lokal (tanpa Supabase). Data disimpan di folder <code>data/</code> komputer ini.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}

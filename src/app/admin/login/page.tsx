import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { getDataMode } from "@/config/site";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="adm flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-50 to-slate-100 p-4">
      <div className="card w-full max-w-sm p-6 shadow-lg sm:p-8">
        <Image src="/brand/kamtu-logo.png" alt="" width={140} height={53} className="mb-5 h-11 w-auto" priority />
        <h1 className="adm-h1">Masuk admin</h1>
        <p className="mt-1 text-sm text-slate-600">Kamtu Halal Tour — pengelolaan konten</p>
        {getDataMode() === "local" && (
          <p className="adm-alert adm-alert-warn mt-4 text-xs">
            Mode lokal (tanpa Supabase). Data disimpan di folder <code>data/</code> komputer ini.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}

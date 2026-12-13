import type { Metadata } from "next";
import { getSettings } from "@/lib/data/cached";
import { SimpleContent } from "@/components/site/SimpleContent";
import { CONFIRM } from "@/lib/types";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Bagaimana Kamtu Halal Tour mengumpulkan dan menggunakan data kontak Anda.",
  alternates: { canonical: "/kebijakan-privasi" },
};

function defaultPolicy(brand: string, contact: string) {
  return [
    `Kebijakan ini menjelaskan bagaimana ${brand} mengelola data yang Anda kirimkan melalui situs ini. ${CONFIRM} — tinjau bersama penasihat hukum sebelum dipakai.`,
    "## Data yang kami kumpulkan",
    "- Nama, nomor WhatsApp, jumlah peserta, paket pilihan, dan pertanyaan yang Anda isi di formulir.",
    "- Alamat halaman dan parameter kampanye iklan (UTM) saat formulir dikirim, untuk mengetahui sumber kunjungan.",
    "## Tujuan penggunaan",
    "- Menghubungi Anda terkait paket yang Anda minati atau pertanyaan yang Anda kirim.",
    "- Kami tidak menjual data Anda kepada pihak lain.",
    "## Penyimpanan",
    `- Data disimpan pada layanan basis data pihak ketiga yang dipakai situs ini dan hanya dapat diakses oleh admin ${brand}.`,
    `- Lama penyimpanan data ${CONFIRM}.`,
    "## Hak Anda",
    `- Anda dapat meminta untuk melihat, memperbaiki, atau menghapus data Anda dengan menghubungi kami${contact ? ` melalui ${contact}` : ""}.`,
    "- Pengelolaan data mengacu pada peraturan perlindungan data pribadi yang berlaku di Indonesia.",
  ].join("\n");
}

export default async function PrivacyPage() {
  const s = await getSettings();
  const contact = s.whatsapp_display || s.email || "";
  return (
    <div className="container-page max-w-3xl py-12 md:py-16">
      <p className="eyebrow">Privasi</p>
      <h1 className="page-title">Kebijakan privasi</h1>
      <div className="mt-6 text-slate-800">
        <SimpleContent text={s.privacy_policy || defaultPolicy(s.brand_name, contact)} />
      </div>
    </div>
  );
}

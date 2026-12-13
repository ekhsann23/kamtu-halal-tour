import { requireFullAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/PageHeader";
import { repo } from "@/lib/data";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function SettingsPage() {
  await requireFullAdmin(); // Manager tidak bisa mengubah nomor WhatsApp, kontak, atau brand
  const s = await repo().getSettings();
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan & kontak" description="Nama brand, nomor WhatsApp resmi, kontak, media sosial, dan konten beranda." />
      <SettingsForm initial={s} />
    </div>
  );
}

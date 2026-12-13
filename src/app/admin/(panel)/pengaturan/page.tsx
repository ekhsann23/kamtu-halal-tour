import { PageHeader } from "@/components/admin/PageHeader";
import { repo } from "@/lib/data";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function SettingsPage() {
  const s = await repo().getSettings();
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan & kontak" description="Nama brand, nomor WhatsApp resmi, kontak, media sosial, dan konten beranda." />
      <SettingsForm initial={s} />
    </div>
  );
}

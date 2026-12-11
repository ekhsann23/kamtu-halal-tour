import { repo } from "@/lib/data";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function SettingsPage() {
  const s = await repo().getSettings();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-brand-800">Pengaturan & kontak</h1>
      <SettingsForm initial={s} />
    </div>
  );
}

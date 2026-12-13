/**
 * Menu admin — hanya fitur yang sudah berfungsi. Itinerary dikelola di dalam editor Paket
 * (bagian "Itinerary"), jadi tidak punya menu terpisah.
 */
/** Cookie preferensi tampilan (menu diciutkan/lebar). Bukan data sensitif. */
export const NAV_COOKIE = "kamtu_admin_nav";

export type IconName =
  | "home" | "check" | "package" | "calendar" | "upload" | "image"
  | "file" | "help" | "quote" | "inbox" | "settings" | "users" | "user" | "chart";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Hanya untuk peran Admin (disembunyikan dari Manager; server juga menolak aksesnya). */
  adminOnly?: boolean;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Ringkasan",
    items: [
      { href: "/admin", label: "Ringkasan", icon: "home" },
      { href: "/admin/kesiapan", label: "Kesiapan konten", icon: "check" },
    ],
  },
  {
    label: "Paket & perjalanan",
    items: [
      { href: "/admin/paket", label: "Paket & itinerary", icon: "package" },
      { href: "/admin/jadwal", label: "Jadwal", icon: "calendar" },
      { href: "/admin/impor-poster", label: "Impor poster", icon: "upload" },
      { href: "/admin/galeri", label: "Galeri", icon: "image" },
    ],
  },
  {
    label: "Konten situs",
    items: [
      { href: "/admin/artikel", label: "Artikel", icon: "file" },
      { href: "/admin/faq", label: "FAQ", icon: "help" },
      { href: "/admin/testimoni", label: "Testimoni", icon: "quote" },
    ],
  },
  {
    label: "Pelanggan",
    items: [
      { href: "/admin/minat", label: "Permintaan konsultasi", icon: "inbox" },
      { href: "/admin/seo", label: "SEO & Marketing", icon: "chart" },
    ],
  },
  {
    label: "Sistem",
    items: [
      { href: "/admin/pengaturan", label: "Pengaturan & kontak", icon: "settings", adminOnly: true },
      { href: "/admin/pengguna", label: "Pengguna", icon: "users", adminOnly: true },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** Halaman yang tidak tampil di menu samping, tetapi tetap punya judul di header. */
const EXTRA_ITEMS: NavItem[] = [{ href: "/admin/akun", label: "Akun saya", icon: "user" }];

export function navGroupsFor(role: "admin" | "manager") {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => role === "admin" || !i.adminOnly) })).filter(
    (g) => g.items.length > 0,
  );
}

export function isActive(href: string, path: string) {
  return href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/");
}

export function currentItem(path: string): NavItem | undefined {
  return [...NAV_ITEMS, ...EXTRA_ITEMS].find((i) => isActive(i.href, path));
}

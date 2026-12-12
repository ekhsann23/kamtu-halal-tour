"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dasbor" },
  { href: "/admin/kesiapan", label: "Kesiapan konten" },
  { href: "/admin/impor-poster", label: "Impor poster" },
  { href: "/admin/paket", label: "Paket" },
  { href: "/admin/jadwal", label: "Jadwal" },
  { href: "/admin/minat", label: "Data minat" },
  { href: "/admin/artikel", label: "Artikel" },
  { href: "/admin/faq", label: "FAQ" },
  { href: "/admin/testimoni", label: "Testimoni" },
  { href: "/admin/galeri", label: "Galeri" },
  { href: "/admin/pengaturan", label: "Pengaturan & kontak" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu admin" className="overflow-x-auto">
      <ul className="flex gap-1 px-2 pb-2 md:flex-col md:px-3">
        {ITEMS.map((i) => {
          const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
          return (
            <li key={i.href} className="shrink-0">
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-white text-brand-900" : "text-brand-50 hover:bg-white/10"}`}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

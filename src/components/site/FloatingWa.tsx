"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "./icons";

/**
 * Tombol WhatsApp mengambang. Di halaman detail paket (ponsel) disembunyikan karena
 * sudah ada tombol tetap di bawah layar dengan pesan khusus paket.
 * Posisinya dinaikkan agar tidak tertutup lencana "Powered by Netlify" yang disisipkan
 * hosting di pojok kanan bawah.
 */
export function FloatingWa({ href }: { href: string | null }) {
  const path = usePathname();
  if (!href) return null;
  const onDetail = /^\/paket\/[^/]+$/.test(path);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat WhatsApp (membuka tab baru)"
      data-testid="floating-wa"
      data-track="tombol_mengambang"
      className={`fixed bottom-20 right-4 z-40 md:bottom-24 md:right-5 h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-xl ring-4 ring-white transition hover:scale-105 hover:bg-wa-dark ${onDetail ? "hidden md:flex" : "flex"}`}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "./icons";

/**
 * Ajakan tetap untuk konversi.
 * - Ponsel: bar di bawah layar berisi "Lihat Paket" + "Konsultasi WhatsApp" (mudah dijangkau ibu jari).
 * - Desktop: tombol WhatsApp bulat mengambang di kanan bawah.
 * Satu tautan WhatsApp yang sama dipakai di kedua ukuran (data-testid="floating-wa").
 *
 * Di halaman detail paket bar ini disembunyikan di ponsel karena halaman itu sudah punya
 * tombol tetap dengan pesan khusus paket. Posisi desktop dinaikkan agar tidak tertutup
 * lencana "Powered by Netlify" di pojok kanan bawah.
 */
export function FloatingWa({ href }: { href: string | null }) {
  const path = usePathname();
  const onDetail = /^\/paket\/[^/]+$/.test(path);
  // Di /paket tombol kedua mengarah ke jadwal agar tidak menautkan ke halaman yang sedang dibuka.
  const secondary = path === "/paket" ? { href: "/jadwal", label: "Lihat Jadwal" } : { href: "/paket", label: "Lihat Paket" };

  if (onDetail) {
    // Detail paket: hanya tombol bulat di desktop (ponsel memakai tombol tetap milik halaman detail).
    if (!href) return null;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Konsultasi via WhatsApp (membuka tab baru)"
        data-testid="floating-wa"
        data-track="tombol_mengambang"
        className="fixed bottom-24 right-5 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-xl ring-4 ring-white transition hover:scale-105 hover:bg-wa-dark md:flex"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    );
  }

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-2.5 border-t border-[#ece4d3] bg-white/95 px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-12px_30px_-18px_rgb(7_61_46/0.4)] backdrop-blur md:inset-x-auto md:bottom-24 md:right-5 md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none grid ${
        href ? "md:block" : "md:hidden"
      }`}
      data-testid="cta-bar"
    >
      <Link
        href={secondary.href}
        className="flex min-h-12 items-center justify-center rounded-full border border-brand-700 bg-white px-3 text-sm font-semibold text-brand-700 md:hidden"
      >
        {secondary.label}
      </Link>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Konsultasi via WhatsApp (membuka tab baru)"
          data-testid="floating-wa"
          data-track="tombol_mengambang"
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-wa px-3 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgb(11_93_69/0.9)] transition hover:bg-wa-dark md:h-14 md:w-14 md:gap-0 md:px-0 md:shadow-xl md:ring-4 md:ring-white md:hover:scale-105"
        >
          <WhatsAppIcon className="h-5 w-5 md:h-7 md:w-7" />
          <span className="md:sr-only">Konsultasi WhatsApp</span>
        </a>
      ) : (
        <Link
          href="/kontak"
          className="flex min-h-12 items-center justify-center rounded-full bg-brand-700 px-3 text-sm font-semibold text-white"
        >
          Hubungi Kami
        </Link>
      )}
    </div>
  );
}

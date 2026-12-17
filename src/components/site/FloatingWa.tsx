"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "./icons";

/**
 * Ajakan tetap untuk konversi.
 * - Ponsel (< 768px): bar di bawah layar "Lihat Paket" + "Hubungi Kami" (WhatsApp), tetap
 *   terlihat saat menggulir, memperhatikan safe area iPhone/Android (lihat .mobile-cta di globals.css).
 * - Tablet & laptop kecil (768–1303px): tanpa bar & tanpa tombol bulat; tombol "Konsultasi WhatsApp"
 *   sudah ada di header yang menempel (tombol bulat akan menutupi tepi kolom konten).
 * - Layar lebar (>= 1304px): tombol WhatsApp bulat di kanan bawah, di margin luar kolom konten (72rem).
 * Satu tautan WhatsApp yang sama dipakai di kedua ukuran (data-testid="floating-wa").
 *
 * Di halaman detail paket bar ini disembunyikan di ponsel karena halaman itu punya bar sendiri
 * ("Lihat Jadwal" + "Hubungi Kami" dengan pesan khusus paket). Posisi desktop dinaikkan agar
 * tidak tertutup lencana "Powered by Netlify" di pojok kanan bawah.
 */
export function FloatingWa({ href }: { href: string | null }) {
  const path = usePathname();
  const onDetail = /^\/paket\/[^/]+$/.test(path);
  // Tombol kiri tidak menautkan ke halaman yang sedang dibuka: di /paket diganti "Lihat Jadwal".
  const secondary = path === "/paket" ? { href: "/jadwal", label: "Lihat Jadwal" } : { href: "/paket", label: "Lihat Paket" };

  if (onDetail) {
    // Detail paket: hanya tombol bulat di desktop (ponsel memakai tombol tetap milik halaman detail).
    if (!href) return null;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Konsultasi WhatsApp (membuka tab baru)"
        data-testid="floating-wa"
        data-track="tombol_mengambang"
        className="fixed bottom-24 right-5 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-xl ring-4 ring-white transition hover:scale-105 hover:bg-wa-dark min-[1304px]:flex"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    );
  }

  return (
    <>
      {/* Ponsel */}
      <div className="mobile-cta grid grid-cols-2 gap-2.5 md:hidden" data-testid="cta-bar">
        <Link
          href={secondary.href}
          className="flex min-h-12 items-center justify-center rounded-full border border-brand-700 bg-white px-3 text-[0.95rem] font-semibold text-brand-700"
        >
          {secondary.label}
        </Link>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Hubungi Kami via WhatsApp (membuka tab baru)"
            data-testid="floating-wa"
            data-track="tombol_mengambang"
            className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-wa px-3 text-[0.95rem] font-semibold text-white shadow-[0_10px_24px_-14px_rgb(11_93_69/0.9)] transition hover:bg-wa-dark"
          >
            <WhatsAppIcon className="h-5 w-5" />
            <span>Hubungi Kami</span>
          </a>
        ) : (
          <Link
            href="/kontak"
            className="flex min-h-12 items-center justify-center rounded-full bg-brand-700 px-3 text-[0.95rem] font-semibold text-white"
          >
            Hubungi Kami
          </Link>
        )}
      </div>
      {/* Desktop */}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Konsultasi WhatsApp (membuka tab baru)"
          data-track="tombol_mengambang"
          className="fixed bottom-24 right-5 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-xl ring-4 ring-white transition hover:scale-105 hover:bg-wa-dark min-[1304px]:flex"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </a>
      )}
    </>
  );
}

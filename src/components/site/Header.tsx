"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MenuIcon, XIcon } from "./icons";
import { WaButton } from "./WaButton";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/paket", label: "Paket Tour" },
  { href: "/jadwal", label: "Jadwal" },
  { href: "/destinasi", label: "Destinasi" },
  { href: "/tentang", label: "Tentang" },
  { href: "/artikel", label: "Panduan" },
  { href: "/kontak", label: "Kontak" },
];

export function Header({
  brand,
  logoUrl,
  waHref,
  waDisplay = "",
  showArticles = true,
}: {
  brand: string;
  logoUrl: string;
  waHref: string | null;
  /** Nomor yang ditampilkan di header layar lebar (dari Admin → Pengaturan). */
  waDisplay?: string;
  /** false bila belum ada artikel publik: menu "Panduan" disembunyikan agar tidak berujung halaman kosong. */
  showArticles?: boolean;
}) {
  const nav = showArticles ? NAV : NAV.filter((n) => n.href !== "/artikel");
  const [open, setOpen] = useState(false);
  // Bayangan halus setelah halaman digulir, agar header terpisah dari konten.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const pathname = usePathname();
  // Tutup menu saat berpindah halaman (pola "state dari prop sebelumnya").
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Setiap pindah halaman lewat tautan, mulai dari paling atas (termasuk bar promo).
  // Tombol Kembali/Maju browser tetap memulihkan posisi gulir sebelumnya.
  const fromHistory = useRef(false);
  const firstRender = useRef(true);
  useEffect(() => {
    const onPop = () => { fromHistory.current = true; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (fromHistory.current) { fromHistory.current = false; return; }
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  /** Tautan ke halaman yang sedang dibuka (mis. logo di beranda): gulir ke atas & tutup menu. */
  const samePage = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (href !== pathname || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? "instant" : "smooth" });
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur transition-shadow duration-300 ${
        scrolled ? "border-transparent shadow-[0_10px_30px_-18px_rgb(7_61_46/0.45)]" : "border-[#ece4d3]"
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-[76px]">
        <Link href="/" onClick={samePage("/")} className="flex shrink-0 items-center gap-2" aria-label={`${brand} — beranda`}>
          {logoUrl ? (
            <Image src={logoUrl} alt={brand} width={150} height={57} priority className="h-10 w-auto lg:h-12" />
          ) : (
            <span className="font-serif text-2xl font-semibold text-brand-900">{brand}</span>
          )}
        </Link>
        <nav aria-label="Navigasi utama" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-1">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={samePage(n.href)}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={`relative block whitespace-nowrap px-2.5 py-2 text-[15px] font-medium xl:px-3 transition-colors after:absolute after:inset-x-2.5 after:-bottom-0.5 xl:after:inset-x-3 after:h-0.5 after:rounded-full after:bg-gold-500 after:transition-transform after:duration-300 ${
                    isActive(n.href)
                      ? "font-semibold text-brand-900 after:scale-x-100"
                      : "text-slate-700 after:scale-x-0 hover:text-brand-800 hover:after:scale-x-100"
                  }`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          {/* Kelas .btn menimpa "hidden", jadi tampil/sembunyi diatur di pembungkus.
              Di ponsel ajakan WhatsApp ada di bar bawah layar (FloatingWa). */}
          <div className="hidden sm:flex">
            <WaButton href={waHref} label="Konsultasi WhatsApp" className="btn btn-wa btn-sm whitespace-nowrap" />
          </div>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-brand-900 lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <XIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu-mobile" aria-label="Navigasi seluler" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#ece4d3] bg-ivory lg:hidden">
          <ul className="container-page flex flex-col py-3">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={samePage(n.href)}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={`flex items-center justify-between rounded-xl px-3 py-3 text-lg ${
                    isActive(n.href) ? "bg-white font-semibold text-brand-900" : "font-medium text-slate-800 hover:bg-white"
                  }`}
                >
                  {n.label}
                  {isActive(n.href) && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold-500" />}
                </Link>
              </li>
            ))}
            <li className="px-3 pb-2 pt-4">
              <WaButton href={waHref} label="Konsultasi WhatsApp" className="btn btn-wa w-full" />
              {waDisplay && waHref && <p className="mt-2 text-center text-sm text-slate-600">atau hubungi {waDisplay}</p>}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

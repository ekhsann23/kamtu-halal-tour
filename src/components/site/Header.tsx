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
  { href: "/tentang", label: "Tentang" },
  { href: "/artikel", label: "Panduan" },
  { href: "/kontak", label: "Kontak" },
];

export function Header({ brand, logoUrl, waHref }: { brand: string; logoUrl: string; waHref: string | null }) {
  const [open, setOpen] = useState(false);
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
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link href="/" onClick={samePage("/")} className="flex items-center gap-2" aria-label={`${brand} — beranda`}>
          {logoUrl ? (
            <Image src={logoUrl} alt={brand} width={150} height={57} priority className="h-11 w-auto" />
          ) : (
            <span className="text-xl font-extrabold text-brand-700">{brand}</span>
          )}
        </Link>
        <nav aria-label="Navigasi utama" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={samePage(n.href)}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={`rounded-full px-3 py-2 font-semibold lg:px-4 hover:bg-brand-50 ${
                    isActive(n.href) ? "text-brand-700 underline decoration-sun-400 decoration-4 underline-offset-8" : "text-slate-700"
                  }`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <WaButton href={waHref} label="Konsultasi Paket" className="btn btn-wa btn-sm hidden sm:inline-flex" />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 lg:hidden"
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
        <nav id="menu-mobile" aria-label="Navigasi seluler" className="border-t border-slate-200 bg-white lg:hidden">
          <ul className="container-page flex flex-col py-2">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={samePage(n.href)}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className="block rounded-lg px-3 py-3 font-semibold text-slate-800 hover:bg-brand-50"
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li className="px-3 py-3">
              <WaButton href={waHref} label="Konsultasi Paket" className="btn btn-wa w-full" />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import { NAV_COOKIE, NAV_GROUPS, currentItem, isActive } from "./nav";

function NavList({ path, collapsed, onNavigate }: { path: string; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Menu admin" className="flex-1 overflow-y-auto px-3 py-2">
      {NAV_GROUPS.map((g) => (
        <div key={g.label} className="mb-3">
          <p className={collapsed ? "sr-only" : "adm-nav-group"}>{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map((i) => {
              const active = isActive(i.href, path);
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? i.label : undefined}
                    onClick={onNavigate}
                    className={`adm-nav-link ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <Icon name={i.icon} className="h-5 w-5 shrink-0" />
                    <span className={collapsed ? "sr-only" : "truncate"}>{i.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand({ collapsed, logoUrl, brand }: { collapsed: boolean; logoUrl: string; brand: string }) {
  return (
    <Link href="/admin" className="flex min-h-10 items-center gap-2 rounded-lg" aria-label={`${brand} — Admin, ke Ringkasan`}>
      {collapsed ? (
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-brand-700 text-lg font-extrabold text-white">K</span>
      ) : (
        <>
          {logoUrl ? (
            <Image src={logoUrl} alt="" width={112} height={42} className="h-9 w-auto" />
          ) : (
            <span className="text-lg font-extrabold text-brand-800">{brand}</span>
          )}
          <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">Admin</span>
        </>
      )}
    </Link>
  );
}

function AccountMenu({ email, logout }: { email: string; logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-10 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-brand-700 text-sm font-bold uppercase text-white">{email.slice(0, 1) || "A"}</span>
        <span className="hidden sm:inline">Akun</span>
        <span className="sr-only sm:hidden">Akun</span>
      </button>
      {open && (
        <div id={panelId} className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="border-b border-slate-100 px-3 pb-2 pt-1">
            <p className="text-xs text-slate-500">Masuk sebagai</p>
            <p className="truncate text-sm font-semibold text-slate-800" title={email}>{email}</p>
          </div>
          <Link href="/" target="_blank" rel="noopener" className="adm-menu-item mt-1" onClick={() => setOpen(false)}>
            <Icon name="external" className="h-4 w-4" /> Lihat situs <span className="sr-only">(tab baru)</span>
          </Link>
          <form action={logout}>
            <button type="submit" className="adm-menu-item w-full text-accent-600">
              <Icon name="logout" className="h-4 w-4" /> Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminShell({
  children,
  email,
  brand,
  logoUrl,
  localMode,
  initialCollapsed,
  logout,
}: {
  children: React.ReactNode;
  email: string;
  brand: string;
  logoUrl: string;
  localMode: boolean;
  initialCollapsed: boolean;
  logout: () => Promise<void>;
}) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const drawer = useRef<HTMLDialogElement>(null);
  const section = currentItem(path);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${NAV_COOKIE}=${next ? "ciut" : "lebar"}; path=/admin; max-age=31536000; samesite=lax`;
  };
  // Tutup drawer ponsel setiap kali halaman berganti.
  useEffect(() => { drawer.current?.close(); }, [path]);

  return (
    <div className="adm min-h-dvh bg-slate-50 lg:flex">
      <a href="#adm-main" className="sr-only-focusable fixed left-2 top-2 z-50 rounded-lg bg-white px-4 py-2 font-semibold text-brand-800 shadow">Lewati ke konten</a>

      {/* Sidebar desktop/tablet lebar (≥1024px) */}
      <aside
        id="adm-sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex ${collapsed ? "w-[4.5rem]" : "w-64"}`}
      >
        <div className={`flex h-16 items-center border-b border-slate-100 ${collapsed ? "justify-center px-2" : "px-4"}`}>
          <Brand collapsed={collapsed} logoUrl={logoUrl} brand={brand} />
        </div>
        <NavList path={path} collapsed={collapsed} />
        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="adm-sidebar"
            className={`adm-nav-link w-full ${collapsed ? "justify-center px-0" : ""}`}
          >
            <Icon name={collapsed ? "chevrons-right" : "chevrons-left"} className="h-5 w-5 shrink-0" />
            <span className={collapsed ? "sr-only" : ""}>{collapsed ? "Lebarkan menu" : "Ciutkan menu"}</span>
          </button>
        </div>
      </aside>

      {/* Drawer ponsel/tablet (dialog native: fokus terkunci, Esc menutup) */}
      <dialog
        ref={drawer}
        aria-label="Menu admin"
        className="m-0 h-dvh max-h-dvh w-[min(85vw,20rem)] max-w-none bg-white p-0 backdrop:bg-slate-900/50 lg:hidden"
        onClick={(e) => { if (e.target === drawer.current) drawer.current?.close(); }}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
            <Brand collapsed={false} logoUrl={logoUrl} brand={brand} />
            <button type="button" onClick={() => drawer.current?.close()} className="grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">
              <Icon name="close" />
              <span className="sr-only">Tutup menu</span>
            </button>
          </div>
          <NavList path={path} collapsed={false} onNavigate={() => drawer.current?.close()} />
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-6">
          <button
            type="button"
            onClick={() => drawer.current?.showModal()}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            aria-haspopup="dialog"
          >
            <Icon name="menu" />
            <span className="sr-only">Buka menu admin</span>
          </button>
          <p className="min-w-0 truncate text-sm text-slate-500">
            <span className="hidden sm:inline">Admin</span>
            {section && <><span aria-hidden="true" className="hidden sm:inline"> / </span><span className="font-semibold text-slate-800">{section.label}</span></>}
          </p>
          <div className="ml-auto flex items-center gap-2">
            {localMode && (
              <span className="adm-badge adm-badge-warn hidden sm:inline-flex" title="Data disimpan di folder data/ komputer ini, bukan Supabase">Mode lokal</span>
            )}
            <Link href="/" target="_blank" rel="noopener" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 md:inline-flex">
              <Icon name="external" className="h-4 w-4" /> Lihat situs <span className="sr-only">(tab baru)</span>
            </Link>
            <AccountMenu email={email} logout={logout} />
          </div>
        </header>
        <main id="adm-main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 focus:outline-none md:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

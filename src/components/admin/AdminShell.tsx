"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import { NAV_COOKIE, currentItem, isActive, navGroupsFor } from "./nav";

type Role = "admin" | "manager";

function NavList({ path, collapsed, role, onNavigate }: { path: string; collapsed: boolean; role: Role; onNavigate?: () => void }) {
  return (
    <nav aria-label="Menu admin" className="flex-1 overflow-y-auto px-4 py-2">
      {navGroupsFor(role).map((g) => (
        <div key={g.label} className="mb-2">
          <p className={collapsed ? "sr-only" : "adm-nav-group"}>{g.label}</p>
          <ul className="space-y-1">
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
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-brand-800 text-lg font-extrabold text-white">K</span>
      ) : (
        <>
          {logoUrl ? (
            <Image src={logoUrl} alt="" width={120} height={45} className="h-10 w-auto" />
          ) : (
            <span className="text-lg font-extrabold text-brand-800">{brand}</span>
          )}
          <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">Admin</span>
        </>
      )}
    </Link>
  );
}

/** Bagian bawah menu: ajakan cek situs publik + tombol keluar. */
function SidebarFooter({ collapsed, logout }: { collapsed: boolean; logout: () => Promise<void> }) {
  return (
    <div className="space-y-2 px-4 pb-4">
      {!collapsed && (
        <div className="relative overflow-hidden rounded-2xl bg-brand-100 p-4">
          <div aria-hidden="true" className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-brand-200" />
          <p className="relative text-sm font-extrabold text-brand-900">Cek tampilan pengunjung</p>
          <p className="relative mt-1 text-xs text-brand-900/80">Buka situs publik untuk melihat paket yang sudah terbit.</p>
          <Link href="/" target="_blank" rel="noopener" className="relative mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-800 px-3 text-xs font-bold text-white hover:bg-brand-900">
            Lihat situs <Icon name="external" className="h-3.5 w-3.5" /><span className="sr-only">(tab baru)</span>
          </Link>
        </div>
      )}
      <form action={logout}>
        <button type="submit" title={collapsed ? "Keluar" : undefined} className={`adm-nav-link w-full text-slate-600 ${collapsed ? "justify-center px-0" : ""}`}>
          <Icon name="logout" className="h-5 w-5 shrink-0" />
          <span className={collapsed ? "sr-only" : ""}>Keluar</span>
        </button>
      </form>
    </div>
  );
}

export interface AdminNotification {
  id: string;
  name: string;
  what: string;
  at: string;
}

/** Lonceng: menu berisi permintaan konsultasi berstatus "Baru" terbaru. */
function NotificationMenu({ items, total }: { items: AdminNotification[]; total: number }) {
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
        aria-label={total ? `Notifikasi: ${total} permintaan konsultasi baru` : "Notifikasi: tidak ada permintaan baru"}
        onClick={() => setOpen((v) => !v)}
        className={`relative grid h-11 w-11 place-items-center rounded-full text-slate-700 hover:bg-slate-100 ${open ? "bg-slate-100" : ""}`}
      >
        <Icon name="bell" />
        {total > 0 && (
          <span aria-hidden="true" className="absolute right-1.5 top-1.5 grid min-w-5 place-items-center rounded-full bg-accent-600 px-1 text-[10px] font-bold leading-5 text-white ring-2 ring-white">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>
      {open && (
        <div id={panelId} data-testid="notif-menu" className="fixed inset-x-3 top-16 z-40 mt-2 rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:w-80">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-ink">Permintaan baru</p>
            <span className="adm-badge adm-badge-danger">{total}</span>
          </div>
          {items.length ? (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <Link href="/admin/minat?status=baru" onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-slate-50">
                    <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-800 text-white"><Icon name="inbox" className="h-4 w-4" /></span>
                    <span className="min-w-0 text-sm">
                      <span className="block font-semibold text-ink">{n.name}</span>
                      <span className="block truncate text-slate-600">{n.what}</span>
                      <span className="block text-xs text-slate-500">{new Date(n.at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-slate-600">Tidak ada permintaan baru. Semua sudah ditindaklanjuti.</p>
          )}
          <div className="border-t border-slate-100 p-2">
            <Link href="/admin/minat" onClick={() => setOpen(false)} className="adm-menu-item justify-center text-brand-700">Lihat semua permintaan</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ email, role, logout }: { email: string; role: Role; logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const name = email.split("@")[0] || "Admin";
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
        aria-label="Akun"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 items-center gap-3 rounded-full py-1 pl-1 pr-1 text-left hover:bg-slate-50 sm:pl-3"
      >
        <span className="hidden text-right leading-tight sm:block">
          <span className="block max-w-40 truncate text-sm font-bold text-ink">{name}</span>
          <span className="block text-xs text-slate-500">{role === "admin" ? "Admin" : "Manager"}</span>
        </span>
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-brand-800 text-sm font-bold uppercase text-white ring-2 ring-brand-100">{name.slice(0, 1)}</span>
      </button>
      {open && (
        <div id={panelId} data-testid="account-menu" className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="border-b border-slate-100 px-3 pb-2 pt-1">
            <p className="text-xs text-slate-500">Masuk sebagai</p>
            <p className="truncate text-sm font-semibold text-slate-800" title={email}>{email}</p>
          </div>
          <Link href="/" target="_blank" rel="noopener" className="adm-menu-item mt-1" onClick={() => setOpen(false)}>
            <Icon name="external" className="h-4 w-4" /> Lihat situs <span className="sr-only">(tab baru)</span>
          </Link>
          <Link href="/admin/akun" className="adm-menu-item" onClick={() => setOpen(false)}>
            <Icon name="user" className="h-4 w-4" /> Akun & kata sandi
          </Link>
          {role === "admin" && (
            <Link href="/admin/pengaturan" className="adm-menu-item" onClick={() => setOpen(false)}>
              <Icon name="settings" className="h-4 w-4" /> Pengaturan & kontak
            </Link>
          )}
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
  role,
  brand,
  logoUrl,
  localMode,
  initialCollapsed,
  newLeads,
  notifications,
  logout,
}: {
  children: React.ReactNode;
  email: string;
  role: Role;
  brand: string;
  logoUrl: string;
  localMode: boolean;
  initialCollapsed: boolean;
  newLeads: number;
  notifications: AdminNotification[];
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
    <div className="adm min-h-dvh lg:flex">
      <a href="#adm-main" className="sr-only-focusable fixed left-2 top-2 z-50 rounded-lg bg-white px-4 py-2 font-semibold text-brand-800 shadow">Lewati ke konten</a>

      {/* Menu samping desktop (≥1024px) */}
      <aside
        id="adm-sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-white transition-[width] duration-200 lg:flex ${collapsed ? "w-[5rem]" : "w-72"}`}
      >
        <div className={`flex h-20 items-center ${collapsed ? "justify-center px-2" : "px-6"}`}>
          <Brand collapsed={collapsed} logoUrl={logoUrl} brand={brand} />
        </div>
        <NavList path={path} collapsed={collapsed} role={role} />
        <SidebarFooter collapsed={collapsed} logout={logout} />
        <div className="border-t border-slate-100 px-4 py-2">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="adm-sidebar"
            className={`adm-nav-link w-full text-slate-500 ${collapsed ? "justify-center px-0" : ""}`}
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
        className="m-0 h-dvh max-h-dvh w-[min(86vw,20rem)] max-w-none bg-white p-0 backdrop:bg-slate-900/50 lg:hidden"
        onClick={(e) => { if (e.target === drawer.current) drawer.current?.close(); }}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between px-4">
            <Brand collapsed={false} logoUrl={logoUrl} brand={brand} />
            <button type="button" onClick={() => drawer.current?.close()} className="grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">
              <Icon name="close" />
              <span className="sr-only">Tutup menu</span>
            </button>
          </div>
          <NavList path={path} collapsed={false} role={role} onNavigate={() => drawer.current?.close()} />
          <SidebarFooter collapsed={false} logout={logout} />
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col bg-[var(--adm-canvas)]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-white px-4 shadow-[0_1px_0_#e2e8f0] md:px-6 lg:h-20 lg:px-8">
          <button
            type="button"
            onClick={() => drawer.current?.showModal()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            aria-haspopup="dialog"
          >
            <Icon name="menu" />
            <span className="sr-only">Buka menu admin</span>
          </button>
          <p className="min-w-0 truncate text-lg font-extrabold text-ink lg:text-2xl">{section?.label ?? "Admin"}</p>
          {localMode && (
            <span className="adm-badge adm-badge-warn hidden md:inline-flex" title="Data disimpan di folder data/ komputer ini, bukan Supabase">Mode lokal</span>
          )}
          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <form role="search" action="/admin/paket" className="relative hidden md:block">
              <label htmlFor="adm-cari" className="sr-only">Cari paket</label>
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-500" />
              <input id="adm-cari" name="q" type="search" placeholder="Cari paket…" className="h-11 w-56 rounded-xl border border-transparent bg-brand-50 pl-10 pr-3 text-sm text-ink placeholder:text-slate-500 focus:border-brand-600 focus:bg-white focus:outline-3 focus:outline-brand-200 xl:w-72" />
            </form>
            <NotificationMenu items={notifications} total={newLeads} />
            <AccountMenu email={email} role={role} logout={logout} />
          </div>
        </header>
        <main id="adm-main" tabIndex={-1} className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 focus:outline-none md:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

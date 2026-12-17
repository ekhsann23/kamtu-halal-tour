"use client";

import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ADS_ID, CONSENT_KEY, GA_ID, captureAttribution, track } from "@/lib/analytics";

/**
 * GA4 (+ Google Ads opsional) dengan Google Consent Mode v2.
 * - Default: semua penyimpanan (analytics/ads) DITOLAK sampai pengunjung memilih "Terima".
 * - Tidak memuat apa pun bila NEXT_PUBLIC_GA_MEASUREMENT_ID kosong.
 * - Page view: otomatis oleh GA4 (Enhanced measurement → "page changes based on browser history events"),
 *   jadi tidak dikirim manual di sini agar tidak terhitung dua kali.
 * - Klik WhatsApp / telepon / tombol konsultasi dilacak lewat satu pendengar klik global.
 */
export function Analytics() {
  const path = usePathname();

  // Atribusi sumber kunjungan dicatat walau GA tidak aktif (dipakai formulir → Supabase).
  useEffect(() => {
    captureAttribution();
  }, [path]);

  useEffect(() => {
    if (!GA_ID) return;
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const m = window.location.pathname.match(/^\/paket\/([^/]+)$/);
      const base = { page_path: window.location.pathname, package_slug: m?.[1], link_location: a.dataset.track || undefined };
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) track("whatsapp_click", base);
      else if (href.startsWith("tel:")) track("phone_click", base);
      else if (href === "#konsultasi" || href === "#daftar" || href === "/kontak") track("consult_click", base);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  if (!GA_ID) return null;

  const init = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
try { if (localStorage.getItem(${JSON.stringify(CONSENT_KEY)}) === 'granted') gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied', analytics_storage: 'granted' }); } catch (e) {}
gtag('js', new Date());
gtag('config', ${JSON.stringify(GA_ID)});
${ADS_ID ? `gtag('config', ${JSON.stringify(ADS_ID)});` : ""}`;

  return (
    <>
      <Script id="gtag-init" strategy="afterInteractive">{init}</Script>
      <Script id="gtag-src" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`} strategy="afterInteractive" />
      <ConsentBanner />
    </>
  );
}

function ConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      // Ditunda agar tidak menggeser tata letak awal (CLS) dan tidak memperlambat LCP.
      const t = setTimeout(() => setShow(!localStorage.getItem(CONSENT_KEY)), 1200);
      return () => clearTimeout(t);
    } catch {
      /* localStorage diblokir: jangan tampilkan */
    }
  }, []);
  if (!show) return null;

  const choose = (v: "granted" | "denied") => {
    try {
      localStorage.setItem(CONSENT_KEY, v);
    } catch {
      /* abaikan */
    }
    if (v === "granted") {
      window.gtag?.("consent", "update", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "denied", analytics_storage: "granted" });
    }
    setShow(false);
  };

  return (
    <div role="region" aria-label="Persetujuan cookie" className="fixed inset-x-0 bottom-[var(--cta-bar-h)] z-50 border-t border-slate-200 bg-white px-4 py-3 shadow-2xl md:inset-x-auto md:bottom-5 md:left-5 md:max-w-md md:rounded-2xl md:border md:p-4">
      {/* Ponsel: ringkas, dan diletakkan tepat di atas bar CTA bawah agar tombol tetap terlihat. */}
      <div className="flex items-center gap-3 md:block">
        <p className="min-w-0 flex-1 text-xs leading-snug text-slate-700 md:text-sm">
          <span className="md:hidden">Kami memakai cookie Google Analytics untuk mengukur penggunaan situs &amp; iklan. Data kontak tidak dikirim ke Google. </span>
          <span className="hidden md:inline">Kami memakai cookie Google Analytics untuk memahami penggunaan situs dan mengukur iklan. Data kontak Anda tidak dikirim ke Google. </span>
          <Link href="/kebijakan-privasi" className="font-semibold text-brand-700 underline">Kebijakan privasi</Link>
        </p>
        <div className="flex shrink-0 flex-col gap-1.5 md:mt-3 md:flex-row md:gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => choose("granted")}>Terima</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => choose("denied")}>Tolak</button>
        </div>
      </div>
    </div>
  );
}

/** Mengirim satu event saat komponen tampil (dipakai halaman server untuk view_package, search_package, dll.). */
export function TrackOnView({ name, params }: { name: "view_package" | "search_package" | "filter_package"; params: Record<string, string | number | undefined> }) {
  const key = JSON.stringify(params);
  useEffect(() => {
    track(name, JSON.parse(key));
  }, [name, key]);
  return null;
}

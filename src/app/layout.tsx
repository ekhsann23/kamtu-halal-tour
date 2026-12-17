import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";

// Font di-host sendiri oleh next/font (tanpa permintaan ke Google dari browser).
// Inter = teks, Playfair Display = judul situs publik (lihat globals.css).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Judul hanya memakai satu ketebalan (600): satu file statis kecil yang di-preload.
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", weight: "600" });
// Versi miring hanya untuk kata beraksen di judul hero: tidak di-preload agar tidak menghambat LCP.
const playfairItalic = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair-italic",
  display: "swap",
  weight: "500",
  style: "italic",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "Kamtu Halal Tour | Open Trip Halal Brunei, Asia, Eropa & Turki",
    template: "%s | Kamtu Halal Tour",
  },
  description:
    "Open trip halal ke Brunei, Asia, Eropa, dan Turki bersama Kamtu Halal Tour. Lihat jadwal, harga, dan itinerary, lalu konsultasi via WhatsApp.",
  applicationName: "Kamtu Halal Tour",
  openGraph: { type: "website", locale: siteConfig.locale, siteName: "Kamtu Halal Tour" },
  twitter: { card: "summary_large_image" },
  // Verifikasi Google Search Console (metode tag HTML). Diisi lewat environment, tidak ditanam di kode.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export const viewport: Viewport = {
  themeColor: "#073d2e",
  width: "device-width",
  initialScale: 1,
  // Mengaktifkan env(safe-area-inset-*) agar CTA bawah tidak tertutup garis home iPhone.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${playfair.variable} ${playfairItalic.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}

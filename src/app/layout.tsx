import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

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
  themeColor: "#0b4f94",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}

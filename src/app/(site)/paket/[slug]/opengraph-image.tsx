import { ImageResponse } from "next/og";
import { getPublicPackage } from "@/lib/data/cached";
import { formatDateRange, formatJuta } from "@/lib/format";

export const alt = "Paket tour Kamtu Halal Tour";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pkg = await getPublicPackage(slug);
  const title = pkg?.title ?? "Kamtu Halal Tour";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg, #0b4f94 0%, #1f7fd6 60%, #8fcaff 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, fontWeight: 800 }}>Kamtu Halal Tour</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {pkg?.edition_label ? (
            <div style={{ display: "flex", alignSelf: "flex-start", background: "#f6c63b", color: "#0f1b2d", padding: "8px 20px", borderRadius: 999, fontSize: 28, fontWeight: 700 }}>
              {pkg.edition_label}
            </div>
          ) : null}
          <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.1, marginTop: 20 }}>{title}</div>
          {pkg ? (
            <div style={{ display: "flex", fontSize: 34, marginTop: 20 }}>{formatDateRange(pkg.start_date, pkg.end_date)}</div>
          ) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 28 }}>#LiburanNyaman #SholatTerjaga</div>
          {pkg?.price_from ? (
            <div style={{ display: "flex", background: "white", color: "#b71d25", padding: "12px 28px", borderRadius: 20, fontSize: 48, fontWeight: 800 }}>
              IDR {formatJuta(pkg.price_from)}
            </div>
          ) : null}
        </div>
      </div>
    ),
    size,
  );
}

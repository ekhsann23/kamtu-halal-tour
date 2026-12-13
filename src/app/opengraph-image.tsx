import { ImageResponse } from "next/og";

export const alt = "Kamtu Halal Tour — Open Trip Brunei, Asia, Eropa, Turki";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #062f24 0%, #0b5d45 65%, #137055 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 80, fontWeight: 800 }}>Kamtu Halal Tour</div>
        <div style={{ display: "flex", fontSize: 40, marginTop: 20 }}>Open Trip Brunei, Asia, Eropa, Turki</div>
        <div style={{ display: "flex", fontSize: 32, marginTop: 40, color: "#e2c27a" }}>#LiburanNyaman #SholatTerjaga</div>
      </div>
    ),
    size,
  );
}

import { ImageResponse } from "next/og";

export const alt = "MSKM Money Changer: live exchange rates in Malaysia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0b1b4d 0%, #132b6b 60%, #1d3d8f 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 26,
              background: "linear-gradient(135deg, #ffd54a, #e9a400)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 48,
              fontWeight: 800,
              color: "#0b1b4d",
            }}
          >
            RM
          </div>
          <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: 2 }}>MSKM</div>
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, marginTop: 48, lineHeight: 1.15 }}>
          Live exchange rates in Malaysia
        </div>
        <div style={{ fontSize: 30, marginTop: 20, color: "#ffd54a" }}>
          Money Changer · Pengurup Wang · Buy &amp; sell rates updated daily
        </div>
      </div>
    ),
    size,
  );
}

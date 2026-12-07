import { ImageResponse } from "next/og";

export const alt = "Utkarsh Sharma — CSE Undergrad";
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
          padding: "0 90px",
          background: "radial-gradient(ellipse at 70% 0%, #16372A 0%, #0B0F0D 65%)",
          color: "#F3F5F1",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, color: "#DDA83F", marginBottom: 24 }}>~/utkarsh</div>
        <div style={{ display: "flex", fontSize: 96, fontWeight: 700, letterSpacing: -2 }}>Utkarsh Sharma</div>
        <div style={{ display: "flex", fontSize: 36, color: "#9AA69E", marginTop: 20 }}>
          Backend systems · AI tooling · DSA-sharp software
        </div>
        <div style={{ display: "flex", marginTop: 48, height: 6, width: 220, background: "#4C9174", borderRadius: 3 }} />
      </div>
    ),
    size
  );
}

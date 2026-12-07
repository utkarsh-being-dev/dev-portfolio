"use client";
// PLACEHOLDER — replace with the real Originkit component:
//   npx originkit@latest add flotsam-cistern --overwrite
// (needs `originkit login` or ORIGINKIT_API_KEY). Same default export + props,
// so nothing else in the project changes. This stand-in is CSS-only so the
// build never breaks before the real component is installed.
import type { CSSProperties } from "react";

export interface FlotsamCisternProps {
  digits?: string;
  background?: string;
  waterLevel?: number;
  waterColor?: string;
  digitSize?: number;
  life?: Partial<{ fish: number; crabs: number; kelp: number }>;
  entrance?: Partial<{ animate: boolean; delay: number; stagger: number }>;
  interaction?: Partial<{ shake: number; stir: boolean; grab: boolean; scroll: boolean }>;
  placement?: Partial<{ x: number; y: number; angle: number; tilt: number }>;
  speed?: number;
  advanced?: Record<string, number>;
  style?: CSSProperties;
}

export default function FlotsamCistern({
  digits = "404",
  background = "#000",
  waterLevel = 38,
  waterColor = "#345D62",
  style,
}: FlotsamCisternProps) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background, ...style }} role="img" aria-label={digits}>
      <div
        style={{
          position: "absolute", left: 0, right: 0, bottom: 0, height: `${waterLevel}%`,
          background: `linear-gradient(${waterColor}, #112327)`, borderTop: "1.5px solid rgba(210,230,230,.85)",
        }}
      />
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", paddingBottom: `${waterLevel - 6}%` }}>
        <span style={{ fontWeight: 700, fontSize: "min(26vh, 22vw)", color: "#f7f6f3", letterSpacing: "0.02em" }}>{digits}</span>
      </div>
    </div>
  );
}

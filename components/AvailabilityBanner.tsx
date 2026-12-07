"use client";

import AppearText from "./effects/AppearText";

export default function AvailabilityBanner() {
  return (
    <div className="h-28 border-b border-rule bg-panel/60 sm:h-36" aria-hidden="true">
      <AppearText
        text="OPEN TO WORK —"
        textColor="#DDA83F"
        backgroundColor="transparent"
        font={{
          fontFamily: "var(--font-mono)",
          fontWeight: 600,
          fontSize: 28,
          lineHeight: "1.4em",
          letterSpacing: "0.02em",
          textAlign: "left",
        }}
        rowCount={3}
        repeatCount={5}
        rowGap={10}
        wordGap={20}
        expandDurationSec={1.1}
        holdDurationSec={1.2}
        horizontalShiftPx={60}
        zoomScalePct={112}
      />
    </div>
  );
}

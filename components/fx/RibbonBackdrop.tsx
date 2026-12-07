"use client";

import dynamic from "next/dynamic";
import { useLite } from "@/lib/useLite";
import LazyMount from "../effects/LazyMount";

const RibbonGlow = dynamic(() => import("../originkit/ui/ribbon-glow"), { ssr: false });

/**
 * One viewport-sized Ribbon Glow shared by every section after the hero, so
 * there is a single WebGL context instead of one per section. Phones,
 * reduced-motion and Data Saver users get a still gradient.
 */
export default function RibbonBackdrop() {
  const lite = useLite();
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <div className="sticky top-0 h-screen overflow-hidden">
        {lite === false ? (
          <LazyMount className="h-full w-full" rootMargin="0px">
            <RibbonGlow
              background="#0B0F0D"
              color1="#4C9174"
              color2="#DDA83F"
              speed={30}
              hover={60}
              style={{ minWidth: 0, minHeight: 0 }}
            />
          </LazyMount>
        ) : (
          <div className="h-full w-full bg-[radial-gradient(ellipse_at_80%_20%,rgba(76,145,116,0.22),transparent_60%)]" />
        )}
        {/* scrim keeps body text readable over the bright ribbons */}
        <div className="absolute inset-0 bg-bg/70" />
      </div>
    </div>
  );
}

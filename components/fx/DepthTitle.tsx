"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/** Giant outlined word that drifts in depth behind a section as you scroll. */
export default function DepthTitle({ word }: { word: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["12%", "-22%"]);
  const rotateY = useTransform(scrollYProgress, [0, 1], [28, -28]);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-6 overflow-hidden" style={{ perspective: 900 }}>
      <motion.p
        style={reduce ? undefined : { x, rotateY }}
        className="select-none whitespace-nowrap font-display text-[22vw] font-bold leading-none text-transparent opacity-60"
      >
        <span style={{ WebkitTextStroke: "1px #242B25" }}>{word}</span>
      </motion.p>
    </div>
  );
}

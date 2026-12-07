"use client";

import { useRef, type ReactNode } from "react";
import DepthTitle from "./DepthTitle";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

/**
 * Scroll-linked 3D section transition. The section tips up out of the floor
 * as it enters (rotateX + depth), sits flat while you read it, then falls
 * back into the distance as it leaves. Pure CSS 3D, so it costs no WebGL.
 */
export default function Section3D({
  children,
  id,
  className = "",
  depth = 120,
  word,
}: {
  children: ReactNode;
  id?: string;
  className?: string;
  depth?: number;
  word?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  const rotateX = useTransform(p, [0, 0.22, 0.78, 1], [14, 0, 0, -10]);
  const z = useTransform(p, [0, 0.22, 0.78, 1], [-depth, 0, 0, -depth * 1.4]);
  const scale = useTransform(p, [0, 0.22, 0.78, 1], [0.94, 1, 1, 0.95]);
  const opacity = useTransform(p, [0, 0.14, 0.86, 1], [0.15, 1, 1, 0.25]);

  if (reduce) return <div id={id} className={className}>{children}</div>;

  return (
    <div id={id} ref={ref} className={className} style={{ perspective: 1400, perspectiveOrigin: "50% 40%" }}>
      <motion.div
        style={{ rotateX, z, scale, opacity, transformOrigin: "50% 100%", willChange: "transform, opacity", position: "relative" }}
      >
        {word ? <DepthTitle word={word} /> : null}
        {children}
      </motion.div>
    </div>
  );
}

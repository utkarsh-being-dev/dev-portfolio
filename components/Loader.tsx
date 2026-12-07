"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useTransform } from "framer-motion";
import { profile } from "@/lib/data";

const STEPS = ["mounting /app", "warming up webgl", "filling the tank", "surfacing"];
const SEEN_KEY = "portfolio:boot-seen";

// one wave tile, tiled sideways and slid by the progress value
const WAVE = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='14' viewBox='0 0 120 14'><path d='M0 7 Q15 0 30 7 T60 7 T90 7 T120 7 V14 H0Z' fill='#63B591'/></svg>`
);

export default function Loader() {
  const [show, setShow] = useState(true);
  const p = useMotionValue(0);
  const x = useMotionValue(0);
  const [label, setLabel] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    if (seen) {
      setShow(false);
      return;
    }
    document.documentElement.style.overflow = "hidden";
    const total = reduce ? 0.5 : 2.4;
    const ctl = animate(p, 100, { duration: total, ease: [0.45, 0.05, 0.25, 1] });
    const wave = animate(x, -240, { duration: 2.2, ease: "linear", repeat: Infinity });
    const unsub = p.on("change", (v) => setLabel(Math.min(STEPS.length - 1, Math.floor(v / 26))));
    const done = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      setShow(false);
    }, (total + 0.7) * 1000);
    return () => {
      ctl.stop();
      wave.stop();
      unsub();
      window.clearTimeout(done);
      document.documentElement.style.overflow = "";
    };
  }, [p, x]);

  // restore scroll the moment the curtain starts leaving
  useEffect(() => {
    if (!show) document.documentElement.style.overflow = "";
  }, [show]);

  const y = useTransform(p, [0, 100], [1.05, -0.12]); // em from top of the text box
  const bgImg = useMotionTemplate`url("data:image/svg+xml,${WAVE}"), linear-gradient(to bottom, transparent calc(${y}em + 13px), #4C9174 calc(${y}em + 13px))`;
  const bgPos = useMotionTemplate`${x}px ${useTransform(y, (v) => v)}em, 0 0`;
  const count = useTransform(p, (v) => Math.round(v).toString().padStart(3, "0"));
  const bar = useTransform(p, (v) => `${v}%`);

  return (
    <AnimatePresence>
      {show && (
        <motion.div key="loader" className="fixed inset-0 z-[100]" aria-hidden="true" exit={{ transition: { duration: 0.9 } }}>
          {/* two curtains that split open, rim line along the seam */}
          <motion.div
            className="absolute inset-x-0 top-0 h-1/2 bg-bg"
            exit={{ y: "-100%", transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1] } }}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 h-1/2 bg-bg"
            exit={{ y: "100%", transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1] } }}
          />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(76,145,116,0.14),transparent_62%)]" />

          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center px-6"
            exit={{ opacity: 0, scale: 1.06, transition: { duration: 0.35 } }}
          >
            <p className="mb-6 font-mono text-xs text-ink-dim">
              <span className="text-pine-bright">➜</span> <span className="text-amber">~</span> boot --portfolio
            </p>

            <div className="relative font-display font-bold leading-none tracking-tight" style={{ fontSize: "clamp(3rem, 13vw, 9rem)", lineHeight: 1 }}>
              <span className="block text-transparent" style={{ WebkitTextStroke: "1px #3a443c" }}>
                {profile.handle.toUpperCase()}
              </span>
              <motion.span
                className="absolute inset-0 block text-transparent"
                style={{
                  backgroundImage: bgImg,
                  backgroundPosition: bgPos,
                  backgroundSize: "120px 14px, 100% 100%",
                  backgroundRepeat: "repeat-x, no-repeat",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                }}
              >
                {profile.handle.toUpperCase()}
              </motion.span>
            </div>

            <div className="mt-10 w-full max-w-xs">
              <div className="h-px w-full bg-rule">
                <motion.div className="h-px bg-amber" style={{ width: bar }} />
              </div>
              <div className="mt-3 flex justify-between font-mono text-xs text-ink-dim">
                <span>{STEPS[label]}…</span>
                <span className="text-amber"><motion.span>{count}</motion.span>%</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

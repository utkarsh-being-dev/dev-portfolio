"use client";
// Coverflow Carousel — Originkit, adapted: unused Framer code removed; added
// onIndexChange, onActivate, jumpTo and touch swipe.
import { useCallback, useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";

type Image = { srcUrl: string; alt?: string };
type Sizing = { activeWidth: number; activeHeight: number; restWidth: number; restHeight: number; gap: number; radius: number };
type Props = Sizing & {
  images: Image[];
  arrowSize: number;
  arrowPosition: number;
  arrowColor: string;
  arrowBackground: string;
  onIndexChange?: (i: number) => void;
  onActivate?: () => void;
  jumpTo?: { index: number }; // pass a new object to move there
};

// signed, wrapped distance from the centre
function relOf(i: number, pos: number, n: number) {
  let r = (((i - pos) % n) + n) % n;
  if (r > n / 2) r -= n;
  return r;
}

function Card({ item, index, pos, count, s, onSelect }: { item: Image; index: number; pos: MotionValue<number>; count: number; s: Sizing; onSelect: (i: number) => void }) {
  const R = Math.max(1, Math.min(6, Math.floor(count / 2) - 1));
  const abs = (p: number) => Math.abs(relOf(index, p, count));
  const blend = (p: number) => Math.min(abs(p), 1);
  const x = useTransform(pos, (p) => {
    const r = relOf(index, p, count);
    const a = Math.abs(r);
    const first = s.activeWidth / 2 + s.gap + s.restWidth / 2;
    return Math.sign(r) * (a <= 1 ? a * first : first + (a - 1) * (s.restWidth + s.gap));
  });
  const opacity = useTransform(pos, (p) => Math.max(0, Math.min(1, 1 - (abs(p) - R))));
  const zIndex = useTransform(pos, (p) => Math.round(1000 - abs(p) * 100));
  const width = useTransform(pos, (p) => s.activeWidth + (s.restWidth - s.activeWidth) * blend(p));
  const height = useTransform(pos, (p) => s.activeHeight + (s.restHeight - s.activeHeight) * blend(p));

  return (
    <motion.div onClick={() => onSelect(index)} style={{ position: "absolute", left: "50%", top: "50%", x, zIndex, opacity, cursor: "pointer" }}>
      <motion.div style={{ x: "-50%", y: "-50%", width, height, overflow: "hidden", borderRadius: s.radius * 6, background: "#131813", boxShadow: "0 14px 40px rgba(0,0,0,0.45)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.srcUrl} alt={item.alt || ""} draggable={false} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", pointerEvents: "none" }} />
      </motion.div>
    </motion.div>
  );
}

export default function CoverflowCarousel(props: Props) {
  const { images, arrowSize, arrowPosition, arrowColor, arrowBackground, onIndexChange, onActivate, jumpTo } = props;
  const count = images.length;
  const pos = useMotionValue(0);
  const target = useRef(0);
  const raf = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  const swipeX = useRef<number | null>(null);
  const swiped = useRef(false);
  const reduced = useReducedMotion();

  // one rAF driver, which stops itself once settled
  const tick = useCallback(
    (t: number) => {
      const dt = Math.min((t - (last.current ?? t)) / 1000, 1 / 30);
      last.current = t;
      const diff = target.current - pos.get();
      const step = dt / 0.3;
      if (reduced || Math.abs(diff) <= step) {
        pos.set(target.current);
        raf.current = null;
        last.current = null;
        return;
      }
      pos.set(pos.get() + Math.sign(diff) * step);
      raf.current = requestAnimationFrame(tick);
    },
    [pos, reduced]
  );

  const moveBy = useCallback(
    (d: number) => {
      target.current += d;
      onIndexChange?.(((target.current % count) + count) % count);
      if (raf.current == null) raf.current = requestAnimationFrame(tick);
    },
    [count, onIndexChange, tick]
  );
  const goTo = useCallback((i: number) => moveBy(relOf(i, target.current, count)), [count, moveBy]);

  useEffect(() => {
    if (jumpTo) goTo(jumpTo.index);
  }, [jumpTo, goTo]);

  useEffect(
    () => () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
      raf.current = null;
    },
    []
  );

  const select = (i: number) => {
    if (swiped.current) return;
    if (relOf(i, target.current, count) === 0) onActivate?.();
    else goTo(i);
  };

  const inset = `calc((50% - ${arrowSize}px) * ${(100 - arrowPosition) / 100})`;

  return (
    <div
      tabIndex={0}
      role="group"
      aria-roledescription="carousel"
      aria-label="Certificates"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); moveBy(-1); }
        if (e.key === "ArrowRight") { e.preventDefault(); moveBy(1); }
      }}
      onPointerDown={(e) => { swipeX.current = e.clientX; swiped.current = false; }}
      onPointerUp={(e) => {
        if (swipeX.current == null) return;
        const dx = e.clientX - swipeX.current;
        swipeX.current = null;
        if (Math.abs(dx) > 40) { swiped.current = true; moveBy(dx < 0 ? 1 : -1); }
      }}
      onPointerCancel={() => { swipeX.current = null; }}
      style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", userSelect: "none", touchAction: "pan-y" }}
    >
      <div style={{ position: "absolute", inset: 0, isolation: "isolate", zIndex: 0 }}>
        {images.map((img, i) => (
          <Card key={img.srcUrl} item={img} index={i} pos={pos} count={count} s={props} onSelect={select} />
        ))}
      </div>
      {([-1, 1] as const).map((d) => (
        <button
          key={d}
          type="button"
          aria-label={d < 0 ? "Previous certificate" : "Next certificate"}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => moveBy(d)}
          style={{ position: "absolute", top: "50%", transform: "translateY(-50%)", [d < 0 ? "left" : "right"]: inset, width: arrowSize, height: arrowSize, borderRadius: "50%", border: "1px solid #242B25", background: arrowBackground, color: arrowColor, zIndex: 2, cursor: "pointer", fontSize: 22, lineHeight: 1 }}
        >
          {d < 0 ? "‹" : "›"}
        </button>
      ))}
    </div>
  );
}

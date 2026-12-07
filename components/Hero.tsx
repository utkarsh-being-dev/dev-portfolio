"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { profile, terminalLines } from "@/lib/data";
import dynamic from "next/dynamic";
import { useLite } from "@/lib/useLite";
// three.js is split out of the main bundle so the headline paints before the WebGL scene boots
const Vortex = dynamic(() => import("./effects/Vortex"), { ssr: false });
import MagneticButton from "./effects/MagneticButton";
import TextReveal from "./effects/TextReveal";

function useTypedLines(lines: typeof terminalLines) {
  const [renderedCount, setRenderedCount] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [phase, setPhase] = useState<"prompt" | "output" | "done">("prompt");

  useEffect(() => {
    if (renderedCount >= lines.length) return;
    const current = lines[renderedCount];
    const target = phase === "prompt" ? current.prompt : current.output;

    if (charIndex < target.length) {
      const t = setTimeout(() => setCharIndex((c) => c + 1), phase === "prompt" ? 55 : 18);
      return () => clearTimeout(t);
    }

    if (phase === "prompt") {
      const t = setTimeout(() => {
        setPhase("output");
        setCharIndex(0);
      }, 220);
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => {
      setRenderedCount((c) => c + 1);
      setCharIndex(0);
      setPhase("prompt");
    }, 400);
    return () => clearTimeout(t);
  }, [charIndex, phase, renderedCount, lines]);

  return { renderedCount, charIndex, phase };
}

export default function Hero() {
  const { renderedCount, charIndex, phase } = useTypedLines(terminalLines);
  const lite = useLite();

  return (
    <section
      id="top"
      className="relative flex min-h-screen flex-col justify-center overflow-hidden border-b border-rule bg-bg"
      style={{ backgroundColor: "#0B0F0D" }}
    >
      {/* Static fallback so the hero still reads as intentional even if
          WebGL genuinely can't initialize (blocked driver, etc.) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 30%, rgba(76,145,116,0.12), transparent 60%)",
        }}
      />
      <div className="absolute inset-0 pointer-events-none">
        {lite === false && (
        <Vortex
          background="transparent"
          topRadius={260}
          waistRadius={34}
          waistPosition={48}
          bottomRadius={720}
          twist={2.4}
          zoom={64}
          speed={5}
          direction="left"
          lineOptions={{ count: 56, color: "#63B591", glow: 6 }}
          dots
          dotOptions={{ count: 1100, size: 16, color: "#DDA83F", glow: 6, flicker: 6 }}
          comets
          cometOptions={{ count: 3, speed: 4, color: "#F2C265", glow: 6, tail: 14, delay: 6, collide: 3 }}
          repel={false}
        />
        )}
      </div>

      <div className="relative mx-auto w-full max-w-5xl px-6 py-20">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="font-display text-5xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-7xl"
        >
          {profile.name}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-4 max-w-xl"
        >
          <TextReveal
            text={profile.tagline}
            delay={0.5}
            className="text-lg text-ink-dim"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-10 max-w-xl rounded-lg border border-rule bg-panel/95 shadow-lg"
        >
          <div className="flex items-center gap-1.5 border-b border-rule px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rule" />
            <span className="h-2.5 w-2.5 rounded-full bg-rule" />
            <span className="h-2.5 w-2.5 rounded-full bg-rule" />
            <span className="ml-2 font-mono text-xs text-ink-dim">zsh</span>
          </div>
          <div className="h-36 overflow-hidden px-4 py-4 font-mono text-sm leading-relaxed">
            {terminalLines.slice(0, renderedCount).map((line, i) => (
              <div key={i} className="mb-2">
                <div>
                  <span className="text-pine-bright">➜</span>{" "}
                  <span className="text-amber">~</span>{" "}
                  <span className="text-ink">{line.prompt}</span>
                </div>
                <div className="text-ink-dim">{line.output}</div>
              </div>
            ))}
            {renderedCount < terminalLines.length && (
              <div>
                <span className="text-pine-bright">➜</span>{" "}
                <span className="text-amber">~</span>{" "}
                {phase === "prompt" ? (
                  <span className="text-ink">
                    {terminalLines[renderedCount].prompt.slice(0, charIndex)}
                    <span className="cursor-blink">▌</span>
                  </span>
                ) : (
                  <span className="text-ink">{terminalLines[renderedCount].prompt}</span>
                )}
                {phase === "output" && (
                  <div className="text-ink-dim">
                    {terminalLines[renderedCount].output.slice(0, charIndex)}
                    <span className="cursor-blink">▌</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="mt-10 flex flex-wrap items-center gap-4"
        >
          <MagneticButton
            href="#projects"
            className="inline-block rounded-md bg-pine px-5 py-2.5 font-mono text-sm text-white transition-colors hover:bg-pine-bright"
          >
            View projects
          </MagneticButton>
          <MagneticButton
            href="#contact"
            className="inline-block rounded-md border border-rule px-5 py-2.5 font-mono text-sm text-ink transition-colors hover:border-amber hover:text-amber"
          >
            Get in touch
          </MagneticButton>
        </motion.div>
      </div>
    </section>
  );
}

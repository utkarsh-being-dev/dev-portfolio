"use client";

import { motion } from "framer-motion";
import { projects } from "@/lib/data";
import TiltCard from "./effects/TiltCard";

export default function Projects() {
  return (
    <section id="projects" className="border-b border-rule">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="section-label mb-2"
        >
          // projects
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="mb-10 font-display text-3xl font-semibold text-ink"
        >
          Things I've built
        </motion.h2>

        <div className="relative border-l border-rule pl-8">
          {projects.map((p, i) => (
            <motion.article
              key={p.slug}
              initial={{ opacity: 0, x: -12, rotateX: 22, transformPerspective: 900 }}
              whileInView={{ opacity: 1, x: 0, rotateX: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="relative mb-12 last:mb-0"
            >
              <span className="absolute -left-[2.31rem] top-1.5 h-3 w-3 rounded-full border-2 border-pine bg-bg" />
              <TiltCard
                data-cursor-hover
                className="rounded-lg border border-transparent p-4 -m-4 transition-colors hover:border-rule hover:bg-panel hover:shadow-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-display text-xl font-semibold text-ink">{p.name}</h3>
                  <span className="font-mono text-xs text-ink-dim">{p.date}</span>
                </div>
                <p className="mt-1 text-sm text-ink-dim">{p.role}</p>
                <ul className="mt-3 space-y-1.5">
                  {p.bullets.map((b, bi) => (
                    <li key={bi} className="flex gap-2 text-sm text-ink">
                      <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-amber" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  {p.stack.map((s) => (
                    <span
                      key={s}
                      className="rounded border border-rule bg-panel px-2 py-1 font-mono text-xs text-ink-dim"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </TiltCard>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

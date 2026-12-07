"use client";

import { motion } from "framer-motion";
import { skills } from "@/lib/data";

export default function Skills() {
  return (
    <section id="skills" className="border-b border-rule">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="section-label mb-2"
        >
          // skills
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="mb-10 font-display text-3xl font-semibold text-ink"
        >
          package.json
        </motion.h2>

        <div className="rounded-lg border border-rule bg-panel">
          {skills.map((group, gi) => (
            <div
              key={group.group}
              className={`px-6 py-6 ${gi !== skills.length - 1 ? "border-b border-rule" : ""}`}
            >
              <motion.p
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4 }}
                className="mb-3 font-mono text-xs text-amber"
              >
                &quot;{group.group.toLowerCase().replace(/\s+/g, "-")}&quot;: [
              </motion.p>
              <div className="flex flex-wrap gap-2 pl-4">
                {group.items.map((item, ii) => (
                  <motion.span
                    key={item}
                    initial={{ opacity: 0, y: 6 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.3, delay: ii * 0.02 }}
                    className="rounded border border-rule bg-bg px-3 py-1.5 font-mono text-sm text-ink transition-colors hover:border-pine hover:text-pine"
                  >
                    {item}
                  </motion.span>
                ))}
              </div>
              <p className="mt-3 font-mono text-xs text-amber">]</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

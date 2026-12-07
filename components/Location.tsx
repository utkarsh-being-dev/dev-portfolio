"use client";

import { motion } from "framer-motion";
import { profile } from "@/lib/data";
import dynamic from "next/dynamic";
// three + d3-geo only download when the globe is about to scroll into view
const Globe = dynamic(() => import("./effects/Globe"), { ssr: false });
import LazyMount from "./effects/LazyMount";

// Chandigarh, India
const CHANDIGARH = { lat: 30.7333, lng: 76.7794 };

export default function Location() {
  return (
    <section id="location" className="border-b border-rule">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="section-label mb-2"
        >
          // location
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="mb-10 font-display text-3xl font-semibold text-ink"
        >
          Where I'm based
        </motion.h2>

        <div className="grid gap-10 sm:grid-cols-[1fr_1.3fr] sm:items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-pine-bright" />
              <span className="font-mono text-sm text-ink-dim">status: available</span>
            </div>
            <p className="mt-4 font-display text-2xl font-medium text-ink">
              {profile.location}
            </p>
            <p className="mt-2 text-ink-dim">
              Open to remote roles and collaborations across time zones — happy to work
              async or shift hours to overlap with your team.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
            className="relative aspect-square w-full max-w-md justify-self-center overflow-hidden rounded-full border border-rule bg-panel sm:justify-self-end"
          >
            <LazyMount className="h-full w-full">
              <Globe
                speed={1.2}
                smoothing={7}
                dots={{ color: "#63B591", size: 4, density: 5, allDots: false }}
                fill="dots"
                scale={9}
                stopOnHover={false}
                markerConfig={{
                  markers: [CHANDIGARH],
                  color: "#DDA83F",
                  size: 55,
                }}
                direction="left"
                initialLatitude={22}
                initialLongitude={-76.7794}
                oceanColor="#0B0F0D"
                outlineColor="rgba(99, 181, 145, 0.35)"
                showOutline
                graticuleColor="rgba(36, 43, 37, 0.9)"
                showGrid
                outlineWidth={1}
                dragSpeed={5}
                detail={4}
              />
            </LazyMount>
          </motion.div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
          <span className="font-mono text-xs text-ink-dim">
            © {new Date().getFullYear()} {profile.name}
          </span>
          <span className="font-mono text-xs text-ink-dim">drag the globe →</span>
        </div>
      </div>
    </section>
  );
}

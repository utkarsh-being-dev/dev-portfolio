"use client";

import { motion } from "framer-motion";
import { profile, certifications, achievements } from "@/lib/data";
import TextReveal from "./effects/TextReveal";
import AsciiImage from "./effects/AsciiReveal";


export default function About() {
  return (
    <section id="me" className="relative overflow-hidden border-b border-rule">
      <div className="relative mx-auto max-w-5xl px-6 py-20">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="section-label mb-6"
        >
          // about
        </motion.p>

        <div className="grid gap-10 sm:grid-cols-[1fr_1.6fr] sm:items-start">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="relative mx-auto aspect-[4/5] max-h-[380px] w-full max-w-xs overflow-hidden rounded-lg border border-rule bg-black sm:mx-0 sm:max-h-none sm:max-w-none"
          >
            <AsciiImage
              image={profile.photoUrl || undefined}
              fit="cover"
              columns={90}
              ramp=" .:-=+*#%@"
              inkColor="#DDA83F"
              colorMode="mono"
              reveal
              revealOptions={{ size: 70, softness: 18 }}
            />
            {!profile.photoUrl && process.env.NODE_ENV !== "production" && (
              <p className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] text-white/40">
                placeholder — set profile.photoUrl
              </p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <TextReveal
              text={profile.summary}
              className="text-xl leading-relaxed text-ink sm:text-2xl"
            />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-16 grid gap-10 border-t border-rule pt-10 sm:grid-cols-3"
        >
          <div>
            <p className="font-mono text-xs uppercase tracking-wide text-ink-dim">Education</p>
            <p className="mt-2 font-display text-lg font-medium text-ink">{profile.education.school}</p>
            <p className="text-sm text-ink-dim">{profile.education.degree}</p>
            <p className="font-mono text-xs text-ink-dim">{profile.education.date}</p>
          </div>

          <div>
            <p className="font-mono text-xs uppercase tracking-wide text-ink-dim">Certifications</p>
            <ul className="mt-2 space-y-3">
              {certifications.map((c) => (
                <li key={c.name}>
                  <p className="text-sm font-medium text-ink">{c.name}</p>
                  <p className="font-mono text-xs text-ink-dim">
                    {c.issuer}
                    {c.date ? ` — ${c.date}` : ""}
                  </p>
                </li>
              ))}
            </ul>
            <a href="#certificates" className="mt-3 inline-block text-sm text-pine underline underline-offset-4 hover:text-pine-bright">
              See the certificates
            </a>
          </div>

          <div>
            <p className="font-mono text-xs uppercase tracking-wide text-ink-dim">Achievements</p>
            <ul className="mt-2 space-y-2">
              {achievements.map((a) => (
                <li key={a.name} className="text-sm text-ink-dim">
                  <span className="font-medium text-ink">{a.name}</span> — {a.detail}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

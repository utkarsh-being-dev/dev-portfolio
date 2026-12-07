"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { profile } from "@/lib/data";

type Status = "idle" | "sending" | "sent" | "error";

export default function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = {
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      message: (form.elements.namedItem("message") as HTMLTextAreaElement).value,
      website: (form.elements.namedItem("website") as HTMLInputElement).value, // honeypot
    };

    setStatus("sending");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      setStatus("sent");
      form.reset();
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <section id="contact" className="relative overflow-hidden border-b border-rule">
      <div className="relative mx-auto max-w-5xl px-6 py-20">
        <div className="rounded-2xl border border-rule bg-panel/95 p-6 shadow-sm sm:p-10">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="section-label mb-2"
        >
          // contact
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="mb-10 font-display text-3xl font-semibold text-ink"
        >
          Let's talk
        </motion.h2>

        <div className="grid gap-12 sm:grid-cols-[1fr_1.2fr]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            <p className="text-ink-dim">
              Open to Research Software Engineer roles, internships, and interesting collaborations.
              Fastest way to reach me:
            </p>
            <a
              href={`mailto:${profile.email}`}
              className="block font-mono text-sm text-pine hover:text-pine-bright"
            >
              {profile.email}
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="block font-mono text-sm text-pine hover:text-pine-bright"
            >
              linkedin.com/in/sharmautkarsh07
            </a>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: 0.1 }}
            onSubmit={handleSubmit}
            className="space-y-4 rounded-lg border border-rule bg-panel p-6"
          >
            <div>
              <label htmlFor="name" className="mb-1.5 block font-mono text-xs text-ink-dim">
                name
              </label>
              <input
                id="name"
                name="name"
                required
                className="w-full rounded-md border border-rule bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-pine"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block font-mono text-xs text-ink-dim">
                email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="w-full rounded-md border border-rule bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-pine"
              />
            </div>
            <div>
              <label htmlFor="message" className="mb-1.5 block font-mono text-xs text-ink-dim">
                message
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={4}
                className="w-full rounded-md border border-rule bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-pine"
              />
            </div>
            {/* honeypot: hidden from people and screen readers, bots fill it in */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute left-[-9999px] h-0 w-0 opacity-0"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="w-full rounded-md bg-pine px-5 py-2.5 font-mono text-sm text-white transition-colors hover:bg-pine-bright disabled:opacity-60"
            >
              {status === "sending" ? "sending..." : "send message"}
            </button>
            {status === "sent" && (
              <p className="font-mono text-xs text-pine-bright">
                ✓ message sent — I'll get back to you soon.
              </p>
            )}
            {status === "error" && (
              <p className="font-mono text-xs text-red-400">✗ {errorMsg}</p>
            )}
          </motion.form>
        </div>
        </div>
      </div>
    </section>
  );
}

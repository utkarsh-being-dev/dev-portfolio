"use client";

import { profile } from "@/lib/data";

const links = [
  { href: "#me", label: "me" },
  { href: "#projects", label: "projects" },
  { href: "#certificates", label: "certs" },
  { href: "#skills", label: "skills" },
  { href: "#contact", label: "contact" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-bg/95">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-4">
        <a href="#top" className="font-mono text-sm text-ink-dim hover:text-pine transition-colors">
          <span className="text-amber">~/</span>
          {profile.handle}
        </a>
        <nav className="flex items-center gap-3 font-mono text-xs sm:gap-6 sm:text-sm">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-ink-dim hover:text-pine transition-colors"
            >
              /{l.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

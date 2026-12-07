"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useLite } from "@/lib/useLite";
import type { ReactNode } from "react";

// WebGL + the solver only load on the error pages
const FlotsamCistern = dynamic(() => import("@/components/effects/FlotsamCistern"), { ssr: false });

export default function SunkPage({
  digits,
  title,
  body,
  action,
}: {
  digits: string;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const lite = useLite();
  return (
    <main className="relative h-screen min-h-[520px] w-full overflow-hidden bg-bg">
      <div className="absolute inset-0">
        {lite === false ? (
          <FlotsamCistern digits={digits} background="#0B0F0D" waterColor="#4C9174" waterLevel={38} />
        ) : (
          <div className="absolute inset-x-0 bottom-0 h-[38%] border-t border-pine-bright/70 bg-gradient-to-b from-pine to-[#0f1f18]" />
        )}
      </div>
      <div className="pointer-events-none relative z-10 mx-auto flex max-w-5xl flex-col px-6 pt-24">
        <p className="section-label mb-3">// error {digits}</p>
        <h1 className="font-display text-4xl font-semibold text-ink sm:text-6xl">{title}</h1>
        <p className="mt-3 max-w-md text-ink-dim">{body}</p>
        <div className="pointer-events-auto mt-8 flex flex-wrap gap-4">
          <Link href="/" className="rounded-md bg-pine px-5 py-2.5 font-mono text-sm text-white transition-colors hover:bg-pine-bright">
            ← surface (home)
          </Link>
          {action}
        </div>
      </div>
    </main>
  );
}

"use client";

import SunkPage from "@/components/fx/SunkPage";

export default function GlobalRouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <SunkPage
      digits="500"
      title="Something leaked."
      body="The server hit a snag. Try again, or head back to the surface."
      action={
        <button onClick={reset} className="rounded-md border border-rule px-5 py-2.5 font-mono text-sm text-ink transition-colors hover:border-amber hover:text-amber">
          retry
        </button>
      }
    />
  );
}

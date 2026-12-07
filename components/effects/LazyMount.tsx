"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Mounts children only once the wrapper scrolls near the viewport, then
 * keeps them mounted permanently (no unmount/remount thrash on scroll).
 * Used to defer heavy WebGL components (Globe, Chromatic Waves) so they
 * don't all initialize simultaneously on page load — that was a big chunk
 * of the site's initial jank, since three separate WebGL contexts were all
 * competing for the GPU/main thread at once before the user had even
 * scrolled past the hero.
 */
export default function LazyMount({
  children,
  rootMargin = "400px",
  className = "",
}: {
  children: ReactNode;
  rootMargin?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    if (shouldMount) return;
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMount, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {shouldMount ? children : null}
    </div>
  );
}

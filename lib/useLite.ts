"use client";

import { useEffect, useState } from "react";

/**
 * `true` on devices where the full-screen WebGL backgrounds cost more than
 * they're worth: reduced-motion users, Data Saver, and phones / small touch
 * screens. `null` until the first client check, so nothing heavy mounts
 * before we know (and server/client markup stays identical).
 */
export function useLite(): boolean | null {
  const [lite, setLite] = useState<boolean | null>(null);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 900;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    setLite(reduce || coarse || saveData);
  }, []);
  return lite;
}

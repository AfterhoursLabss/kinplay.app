"use client";
import { useEffect, useState } from "react";

/** Milliseconds left until `at` (this phone's clock), updated four times a second. Null when there is no timer. */
export function useCountdown(at: number | null): number | null {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (at === null) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 250);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [at]);
  return at === null || !now ? null : Math.max(0, at - now);
}

"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { initAnalytics, track } from "@/lib/analytics";
import { SITE } from "@/lib/site";

/**
 * Mounted once in the root layout. Warms up Analytics when the browser is idle and sends a
 * `page_view` on the first load and on every client-side navigation.
 */
export default function AnalyticsProvider() {
  const pathname = usePathname();
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => initAnalytics());
  }, []);

  useEffect(() => {
    // Wait a beat so Next has applied the new page's <title> before we read it.
    const id = window.setTimeout(() => {
      if (lastSent.current === pathname) return; // e.g. React Strict Mode's second effect run
      lastSent.current = pathname;
      track("page_view", {
        page_path: pathname,
        page_title: document.title || SITE.title,
        page_location: window.location.href,
      });
    }, 80);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
}

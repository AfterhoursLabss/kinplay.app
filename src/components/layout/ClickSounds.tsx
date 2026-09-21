"use client";
import { useEffect } from "react";
import { gameSoundJustPlayed, sfx } from "@/lib/feedback";

const CLICKABLE = 'button, a[href], [role="button"], [role="switch"], [role="tab"], summary, select';

/**
 * Plays a soft click for every button, link, chip and toggle on the site, so ordinary
 * interactions feel as responsive as the games. Games that play their own sound
 * (via `sfx`) are left alone, and anything inside `data-sfx="off"` is skipped.
 * The mute button in the header silences it.
 */
export default function ClickSounds() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // Use the recorded event path: a button that swaps its icon on click (menu, sound toggle)
      // has already detached the clicked <svg> by the time this listener runs.
      const el = e.composedPath().find((n): n is Element => n instanceof Element && n.matches(CLICKABLE));
      if (!el || el.matches(":disabled, [aria-disabled='true']") || el.closest('[data-sfx="off"]')) return;
      // React handlers run before this document listener, so a game sound will already have played.
      if (gameSoundJustPlayed()) return;
      if (el.matches('[role="switch"], [aria-pressed]')) sfx.select();
      else sfx.click();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}

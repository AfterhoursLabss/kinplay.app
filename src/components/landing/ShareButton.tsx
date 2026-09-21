"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { track } from "@/lib/analytics";

/**
 * Shares a link to a game page. Uses the native share sheet where available (phones)
 * and falls back to copying the link. The page it points to carries that game's own
 * title, description and cover image for link previews.
 */
/** `className` must position the button (e.g. `absolute right-6 top-6`); the "Link copied" label is placed relative to it. */
export default function ShareButton({ gameId, title, path, className = "" }: { gameId: string; title: string; path: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title: `${title} on Kinplay`, text: `Play ${title} with me on Kinplay`, url });
        track("share", { method: "native", content_type: "game", item_id: gameId });
        return;
      }
      await navigator.clipboard.writeText(url);
      track("share", { method: "copy", content_type: "game", item_id: gameId });
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share sheet dismissed or clipboard unavailable: nothing to do */
    }
  }

  return (
    <span className={className}>
      {copied && (
        <span className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-cream">
          Link copied
        </span>
      )}
      <button
        type="button" onClick={share} aria-label={`Share ${title}`}
        className="btn-3d grid size-10 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
      >
        {copied ? <Check size={18} strokeWidth={2.5} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />}
      </button>
      <span role="status" className="sr-only">{copied ? `Link to ${title} copied` : ""}</span>
    </span>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { publicUrl, share } from "@/lib/native";

/**
 * Shares a link to a game's page on the public website: the share sheet on phones, otherwise the
 * link is copied. Hidden in builds that don't know the website's address (NEXT_PUBLIC_SITE_URL).
 * `className` must position the button (e.g. `absolute right-6 top-6`); the "Link copied" label is placed relative to it.
 */
export default function ShareButton({ gameId, title, path, className = "" }: { gameId: string; title: string; path: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const url = publicUrl(path);
  if (!url) return null;

  async function onShare() {
    const method = await share({ title: `${title} on Kinplay`, text: `Play ${title} with me on Kinplay`, url });
    if (method === "none") return;
    track("share", { method, content_type: "game", item_id: gameId });
    if (method !== "copy") return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <span className={className}>
      {copied && (
        <span className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-cream">
          Link copied
        </span>
      )}
      <button
        type="button" onClick={onShare} aria-label={`Share ${title}`}
        className="btn-3d grid size-10 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
      >
        {copied ? <Check size={18} strokeWidth={2.5} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />}
      </button>
      <span role="status" className="sr-only">{copied ? `Link to ${title} copied` : ""}</span>
    </span>
  );
}

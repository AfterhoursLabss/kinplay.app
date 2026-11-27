"use client";
import { Globe } from "lucide-react";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";

/** The secondary button under a game's Start button that switches to online play. */
export default function OnlineButton({ onClick, label = "Play online with friends" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className={button("ghost", "lg", "w-full")} onClick={() => { sfx.select(); onClick(); }}>
      <Globe size={20} aria-hidden="true" /> {label}
    </button>
  );
}

"use client";
import { Globe, WifiOff } from "lucide-react";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";
import { useOnline } from "@/lib/useOnline";

/** The secondary button under a game's Start button that switches to online play. Turned off while there is no internet. */
export default function OnlineButton({ onClick, label = "Play online with friends" }: { onClick: () => void; label?: string }) {
  const online = useOnline();
  const Icon = online ? Globe : WifiOff;
  return (
    <button type="button" className={button("ghost", "lg", "w-full")} disabled={!online} onClick={() => { sfx.select(); onClick(); }}>
      <Icon size={20} aria-hidden="true" /> {online ? label : "Online play needs internet"}
    </button>
  );
}

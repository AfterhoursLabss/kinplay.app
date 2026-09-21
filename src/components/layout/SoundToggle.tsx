"use client";
import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { track } from "@/lib/analytics";
import { getMuted, setMuted, subscribeMuted } from "@/lib/feedback";

export default function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, getMuted, () => false);
  return (
    <button
      type="button" onClick={() => { setMuted(!muted); track("sound_toggle", { muted: !muted }); }} aria-pressed={muted} aria-label={muted ? "Sound off. Turn on" : "Sound on. Mute"}
      className="btn-3d grid size-10 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
    >
      {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
    </button>
  );
}

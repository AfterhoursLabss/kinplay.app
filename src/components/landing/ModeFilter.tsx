"use client";
import { Bot, Globe, LayoutGrid, Smartphone, User, type LucideIcon } from "lucide-react";
import { playModes, type PlayMode } from "@/data/games";

export type ModeChoice = "all" | PlayMode;

const ICONS: Record<ModeChoice, LucideIcon> = { all: LayoutGrid, online: Globe, local: Smartphone, computer: Bot, solo: User };

/** "How do you want to play?" chips: all games, online, one phone, vs computer, solo. */
export default function ModeFilter({ active, counts, onChange }: {
  active: ModeChoice; counts: Record<ModeChoice, number>; onChange: (m: ModeChoice) => void;
}) {
  const options: { id: ModeChoice; label: string; help: string }[] = [{ id: "all", label: "Any way", help: "Every game" }, ...playModes];
  return (
    <div role="group" aria-label="How do you want to play?" className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-3 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 [scrollbar-width:none]">
      {options.map((o) => {
        const on = o.id === active;
        const Icon = ICONS[o.id];
        return (
          <button
            key={o.id} type="button" aria-pressed={on} title={o.help} onClick={() => onChange(o.id)}
            className={`btn-3d flex min-h-12 shrink-0 items-center gap-2 rounded-2xl border-2 px-4 text-[15px] font-bold [--depth:4px] ${
              on ? "border-ink bg-ink text-cream [--edge:var(--muted)]" : "border-line bg-card [--edge:var(--line)]"
            }`}
          >
            <Icon size={18} aria-hidden="true" />
            {o.label}
            <span className={`rounded-full px-1.5 text-xs tabular-nums ${on ? "bg-cream/20" : "bg-lav-soft text-lav-text"}`}>{counts[o.id]}</span>
          </button>
        );
      })}
    </div>
  );
}

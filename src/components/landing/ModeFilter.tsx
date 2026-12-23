"use client";
import { Bot, Globe, LayoutGrid, Smartphone, User, type LucideIcon } from "lucide-react";
import { playModes, type PlayMode } from "@/data/games";

export type ModeChoice = "all" | PlayMode;

const ICONS: Record<ModeChoice, LucideIcon> = { all: LayoutGrid, online: Globe, local: Smartphone, computer: Bot, solo: User };

/** Phone labels: all five have to fit side by side without scrolling. */
const SHORT: Record<ModeChoice, string> = { all: "All", online: "Online", local: "1 phone", computer: "Vs bot", solo: "Solo" };

/** "How do you want to play?" chips: all games, online, one phone, vs computer, solo. */
export default function ModeFilter({ active, counts, onChange }: {
  active: ModeChoice; counts: Record<ModeChoice, number>; onChange: (m: ModeChoice) => void;
}) {
  const options: { id: ModeChoice; label: string; help: string }[] = [{ id: "all", label: "Any way", help: "Every game" }, ...playModes];
  return (
    <div role="group" aria-label="How do you want to play?" className="grid grid-cols-5 gap-1.5 pb-1 sm:flex sm:flex-wrap sm:justify-center sm:gap-2.5">
      {options.map((o) => {
        const on = o.id === active;
        const Icon = ICONS[o.id];
        return (
          <button
            key={o.id} type="button" aria-label={o.label} aria-pressed={on} title={o.help} onClick={() => onChange(o.id)}
            className={`btn-3d flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 text-xs font-bold [--depth:3px] sm:min-h-12 sm:flex-row sm:gap-2 sm:px-4 sm:text-[15px] sm:[--depth:4px] ${
              on ? "border-ink bg-ink text-cream [--edge:var(--muted)]" : "border-line bg-card [--edge:var(--line)]"
            }`}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="sm:hidden">{SHORT[o.id]}</span>
            <span className="hidden sm:inline">{o.label}</span>
            <span className={`hidden rounded-full px-1.5 text-xs sm:inline tabular-nums ${on ? "bg-cream/20" : "bg-lav-soft text-lav-text"}`}>{counts[o.id]}</span>
          </button>
        );
      })}
    </div>
  );
}

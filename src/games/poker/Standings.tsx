"use client";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import { fmt } from "./text";

/** Final chip counts, most first. */
export default function Standings({ rows }: { rows: { seat: number; name: string; stack: number; note?: string }[] }) {
  return (
    <ol className="grid gap-2 text-left">
      {rows.map((r) => (
        <li key={r.seat} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${r.stack > 0 ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
          <PlayerAvatar index={r.seat} size={34} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{r.name}</span>
            {r.note && <span className="block text-sm text-muted">{r.note}</span>}
          </span>
          <span className="font-display text-xl font-extrabold tabular-nums">{fmt(r.stack)}</span>
        </li>
      ))}
    </ol>
  );
}

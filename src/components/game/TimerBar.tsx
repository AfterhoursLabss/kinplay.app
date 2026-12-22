import { Timer } from "lucide-react";

/** A bar that empties as time runs out, with the seconds left. It turns pink for the last 5. */
export default function TimerBar({ left, total, note }: { left: number; total: number; note?: string }) {
  const secs = Math.ceil(left / 1000);
  return (
    <div className="grid gap-1" role="timer" aria-label={`${secs} seconds left`}>
      <div className="h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className={`h-full rounded-full transition-[width] duration-300 ease-linear ${secs <= 5 ? "bg-pink" : "bg-mint"}`} style={{ width: `${Math.min(100, (left / total) * 100)}%` }} />
      </div>
      <p className="flex items-center justify-center gap-1 text-xs font-bold text-muted"><Timer size={12} aria-hidden="true" /> {secs}s{note}</p>
    </div>
  );
}

import type { ReactNode } from "react";

/**
 * A circular timer border that clears away as time runs out. `progress` is 1 when full
 * and 0 when time is up. The ring turns yellow and then pink as time gets short.
 * `tickMs` is how often the parent updates `progress`; the ring animates smoothly between updates.
 */
export default function TimerRing({ progress, size = 200, stroke = 12, tickMs = 100, label, children }: {
  progress: number; size?: number; stroke?: number; tickMs?: number; label: string; children?: ReactNode;
}) {
  const p = Math.max(0, Math.min(1, progress));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = p > 0.5 ? "stroke-lav-strong" : p > 0.25 ? "stroke-sun" : "stroke-pink";
  return (
    <div
      className={`relative mx-auto ${p > 0 && p <= 0.25 ? "motion-safe:animate-pulse" : ""}`}
      style={{ width: size, height: size }} role="timer" aria-label={label}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} opacity={p > 0 ? 1 : 0}
          className={`${tone} motion-reduce:transition-none`}
          style={{ transition: `stroke-dashoffset ${tickMs}ms linear, stroke 300ms` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

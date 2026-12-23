import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** Native select with the chevron inset from the edge (the browser default hugs the border). */
export default function Select({ label, hideLabel = false, value, onChange, children }: {
  label: string; /** Keep the label for screen readers only. */ hideLabel?: boolean; value: string | number; onChange: (v: string) => void; children: ReactNode;
}) {
  return (
    <label className="grid gap-2">
      <span className={hideLabel ? "sr-only" : "font-display text-lg font-bold"}>{label}</span>
      <span className="relative block">
        <select
          value={value} onChange={(e) => onChange(e.target.value)}
          className="btn-3d min-h-12 w-full appearance-none rounded-2xl border-2 border-line bg-card py-2 pl-4 pr-12 text-base font-semibold text-ink outline-none [--depth:3px] [--edge:var(--line)] focus-visible:border-lav-strong"
        >
          {children}
        </select>
        <ChevronDown size={20} strokeWidth={2.5} aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
      </span>
    </label>
  );
}

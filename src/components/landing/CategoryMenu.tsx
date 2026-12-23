"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Filter } from "@/components/landing/CategoryFilter";

const name = (c: Filter) => (c === "All" ? "All types" : c);

/** The category filter on phones: one button that opens a list in the filter chips' style. Wider screens show the chips themselves. */
export default function CategoryMenu({ categories, active, onChange }: {
  categories: Filter[]; active: Filter; onChange: (c: Filter) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") { setOpen(false); return; }
    const items = [...(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (at + 1) % items.length, ArrowUp: (at - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items[to].focus();
  }

  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={`Type of game: ${name(active)}`}
        onClick={() => setOpen((o) => !o)}
        className={`btn-3d flex min-h-11 w-full items-center justify-between gap-2 rounded-full border-2 pl-4 pr-3 text-sm font-bold [--depth:3px] ${
          active === "All" ? "border-line bg-card [--edge:var(--line)]" : "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]"
        }`}
      >
        <span className="truncate">{name(active)}</span>
        <ChevronDown size={18} strokeWidth={2.5} className={`shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={id} role="menu" aria-label="Type of game" onKeyDown={onKeyDown}
          className="absolute right-0 top-full z-30 mt-2 grid w-44 gap-1 rounded-3xl border-2 border-line bg-card p-2 shadow-[0_12px_32px_rgba(41,38,56,0.18)]"
        >
          {categories.map((c) => {
            const on = c === active;
            return (
              <button
                key={c} type="button" role="menuitemradio" aria-checked={on} tabIndex={-1} onClick={() => { onChange(c); close(); }}
                className={`flex min-h-11 items-center justify-between rounded-full px-4 text-sm font-bold ${on ? "bg-lav-strong text-white" : "hover:bg-lav-soft active:bg-lav-soft"}`}
              >
                {name(c)}
                {on && <Check size={16} strokeWidth={3} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

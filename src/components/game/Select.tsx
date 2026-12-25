"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface Option<T> { value: T; label: string }

/**
 * A dropdown drawn by the app, so it looks the same on every device. (A native <select> opens the
 * phone's or browser's own picker.) The list opens under the button, or above it when there is more room there.
 */
export default function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly Option<T>[]; onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value)?.label ?? String(value);

  useEffect(() => {
    if (!open) return;
    const on = wrap.current?.querySelector<HTMLElement>('[aria-selected="true"]') ?? wrap.current?.querySelector<HTMLElement>('[role="option"]');
    const list = on?.parentElement;
    if (on && list) { list.scrollTop = on.offsetTop - (list.clientHeight - on.offsetHeight) / 2; on.focus({ preventScroll: true }); }
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function toggle() {
    const r = trigger.current!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    setUp(below < 300 && r.top > below);
    setOpen((o) => !o);
  }
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); toggle(); }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") { setOpen(false); return; }
    const items = [...(wrap.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: Math.min(at + 1, items.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items[to].focus();
  }

  return (
    <div className="grid min-w-0 content-start gap-2">
      <span id={`${id}-label`} className="font-display text-lg font-bold">{label}</span>
      <div ref={wrap} className="relative" onKeyDown={onKeyDown}>
        <button
          ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined} aria-labelledby={`${id}-label ${id}-value`}
          onClick={toggle}
          className={`btn-3d flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border-2 bg-card py-2 pl-4 pr-4 text-left text-base font-semibold text-ink [--depth:3px] [--edge:var(--line)] ${open ? "border-lav-strong" : "border-line"}`}
        >
          <span id={`${id}-value`} className="min-w-0 truncate">{current}</span>
          <ChevronDown size={20} strokeWidth={2.5} aria-hidden="true" className={`shrink-0 text-muted transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div
            id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`}
            className={`absolute inset-x-0 z-30 grid max-h-64 gap-1 overflow-y-auto overscroll-contain rounded-3xl border-2 border-line bg-card p-2 shadow-[0_12px_32px_rgba(41,38,56,0.18)] ${up ? "bottom-full mb-2" : "top-full mt-3"}`}
          >
            {options.map((o) => {
              const on = o.value === value;
              return (
                <button
                  key={o.value} type="button" role="option" aria-selected={on} tabIndex={-1} onClick={() => { onChange(o.value); close(); }}
                  className={`flex min-h-11 items-center justify-between gap-2 rounded-2xl px-3 py-1.5 text-left font-semibold ${on ? "bg-lav-strong text-white" : "text-ink hover:bg-lav-soft active:bg-lav-soft"}`}
                >
                  {o.label}
                  {on && <Check size={18} strokeWidth={3} className="shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

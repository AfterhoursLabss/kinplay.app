"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleHelp, Info, LayoutGrid, Menu, X } from "lucide-react";
import Logo from "@/components/layout/Logo";
import SoundToggle from "@/components/layout/SoundToggle";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { button } from "@/lib/ui";
import { track } from "@/lib/analytics";

const links = [
  { id: "games", href: "#games", label: "Games", Icon: LayoutGrid },
  { id: "how_it_works", href: "#how", label: "How it works", Icon: CircleHelp },
  { id: "about", href: "#about", label: "About", Icon: Info },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-3 z-50 px-3 sm:px-6">
      <div ref={wrap} className="relative mx-auto max-w-6xl">
        <nav
          aria-label="Main"
          className="flex h-14 items-center justify-between gap-3 rounded-full border border-line bg-card/90 pl-4 pr-2 shadow-[0_2px_12px_rgba(41,38,56,0.05)] backdrop-blur-sm sm:pl-6 sm:pr-2.5"
        >
          <a href="#top" aria-label="Kinplay home" className="shrink-0 rounded-full"><Logo /></a>
          <ul className="hidden items-center gap-8 text-[15px] font-medium text-ink md:flex">
            {links.map((l) => (
              <li key={l.href}><a href={l.href} onClick={() => track("nav_click", { item: l.id, location: "navbar" })} className="transition-colors hover:text-lav-text">{l.label}</a></li>
            ))}
          </ul>
          <div className="flex shrink-0 items-center gap-2">
            <SoundToggle />
            <ThemeToggle />
            <span className="hidden sm:block"><a href="#games" onClick={() => track("cta_click", { cta_id: "play_now", location: "navbar" })} className={`${button("primary", "sm")} whitespace-nowrap`}>Play Now</a></span>
            <button
              type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
              className="btn-3d grid size-10 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)] md:hidden"
            >
              {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute inset-x-0 top-full mt-2 origin-top rounded-3xl border border-line bg-card p-2 shadow-[0_12px_32px_rgba(41,38,56,0.14)] md:hidden"
            >
              <ul className="grid gap-1">
                {links.map(({ id, href, label, Icon }) => (
                  <li key={href}>
                    <a
                      href={href} onClick={() => { setOpen(false); track("nav_click", { item: id, location: "navbar_menu" }); }}
                      className="flex min-h-13 items-center gap-3 rounded-2xl px-3 font-display text-lg font-bold hover:bg-lav-soft active:bg-lav-soft"
                    >
                      <span className="grid size-9 place-items-center rounded-xl bg-lav-soft text-lav-text"><Icon size={18} aria-hidden="true" /></span>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <a href="#games" onClick={() => { setOpen(false); track("cta_click", { cta_id: "play_now", location: "navbar_menu" }); }} className={`${button("primary", "lg")} mt-2 w-full`}>Play Now</a>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

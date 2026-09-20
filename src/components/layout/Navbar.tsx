"use client";
import { useState } from "react";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";

const links = [
  { href: "#games", label: "Games" },
  { href: "#how", label: "How it works" },
  { href: "#about", label: "About" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-3 z-50 px-3 sm:px-6">
      <nav aria-label="Main" className="mx-auto max-w-6xl rounded-full border border-line bg-card/90 px-4 py-2.5 shadow-[0_2px_12px_rgba(41,38,56,0.05)] backdrop-blur-sm sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <a href="#top" aria-label="Kinplay home" className="rounded-full"><Logo /></a>
          <ul className="hidden items-center gap-8 text-[15px] font-medium text-ink md:flex">
            {links.map((l) => (
              <li key={l.href}><a href={l.href} className="transition-colors hover:text-lav-text">{l.label}</a></li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a href="#games" className="inline-flex min-h-10 items-center rounded-full bg-lav-strong px-5 text-[15px] font-semibold text-white transition motion-safe:hover:-translate-y-0.5 hover:bg-[#5e4fd6]">
              Play Now
            </a>
            <button
              type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label="Menu"
              onClick={() => setOpen((o) => !o)}
              className="grid size-10 place-items-center rounded-full border border-line md:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {open ? <path d="M4 4l10 10M14 4L4 14" /> : <path d="M3 5h12M3 9h12M3 13h12" />}
              </svg>
            </button>
          </div>
        </div>
        {open && (
          <ul id="mobile-menu" className="mt-3 flex flex-col gap-1 border-t border-line pt-3 md:hidden">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)} className="block rounded-2xl px-3 py-3 text-base font-medium hover:bg-lav-soft">{l.label}</a>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </header>
  );
}

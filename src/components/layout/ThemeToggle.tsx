"use client";
import { Moon, Sun } from "lucide-react";

/** Icon visibility is driven by CSS off <html data-theme>, so there's no hydration flash. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  };
  return (
    <button
      type="button" onClick={toggle} aria-label="Toggle dark theme"
      className={`grid size-10 place-items-center rounded-full border border-line bg-card transition hover:border-lav ${className}`}
    >
      <Moon size={18} className="dark:hidden" aria-hidden="true" />
      <Sun size={18} className="hidden dark:block" aria-hidden="true" />
    </button>
  );
}

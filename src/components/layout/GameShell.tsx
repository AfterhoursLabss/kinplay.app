import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";

/** Page chrome shared by every playable game: back link, logo, theme toggle, title. */
export default function GameShell({ title, blurb, children }: { title: string; blurb: string; children: ReactNode }) {
  return (
    <>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5 sm:px-6">
        <Link href="/#games" className="inline-flex min-h-11 items-center gap-2 rounded-full pr-3 text-[15px] font-semibold hover:text-lav-text">
          <ChevronLeft size={18} aria-hidden="true" /> All games
        </Link>
        <Link href="/" aria-label="Kinplay home" className="hidden rounded-full sm:block"><Logo /></Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-16 sm:px-6">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-2 text-lg text-muted">{blurb}</p>
        <div className="mt-8">{children}</div>
      </main>
    </>
  );
}

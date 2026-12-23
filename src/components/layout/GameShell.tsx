import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import SoundToggle from "./SoundToggle";
import ThemeToggle from "./ThemeToggle";
import { MotionRoot } from "@/components/motion/Reveal";
import GameAnalytics from "@/components/analytics/GameAnalytics";
import ScrollTopOnPhase from "./ScrollTopOnPhase";

/**
 * Page chrome for every playable game: a compact header pinned to the top
 * (back, icon + title, sound, theme) and the game centred in the space below.
 * `icon` is a Lucide icon, or a game's own mark with the same props (e.g. Ludo's board).
 * The header spans the page (up to 72rem) on desktop. The content column is 32rem on phones and
 * grows to 42rem from `md`. Pass `wide` for board games that should use more of a desktop screen
 * (48rem), `wide="xl"` for board games with a side panel on laptops (48rem, 64rem from `lg`), and `stretch`
 * for games that should fill the whole area (e.g. split-screen).
 */
/** The props GameShell passes to its header icon. */
export interface HeaderIconProps { size?: number; strokeWidth?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }

export default function GameShell({ gameId, title, icon: Icon, children, stretch = false, wide = false }: { gameId: string; title: string; icon?: LucideIcon | ComponentType<HeaderIconProps>; children: ReactNode; stretch?: boolean; wide?: boolean | "xl" }) {
  return (
    <MotionRoot>
      <GameAnalytics gameId={gameId} title={title} />
      <ScrollTopOnPhase />
      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-cream/90 pt-[var(--safe-top)] backdrop-blur-sm">
          <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-6">
            <Link
              href="/#games" aria-label="Back to all games"
              className="btn-3d grid size-10 place-items-center justify-self-start rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
            >
              <ChevronLeft size={20} strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <h1 className="flex min-w-0 items-center justify-center gap-2 px-2 font-display text-lg font-extrabold">
              {Icon && <Icon size={22} strokeWidth={2} className="shrink-0 text-lav-text" aria-hidden="true" />}
              <span className="truncate">{title}</span>
            </h1>
            <div className="flex justify-end gap-2">
              <SoundToggle />
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className={`mx-auto flex w-full flex-1 flex-col ${wide === "xl" ? "max-w-3xl lg:max-w-5xl" : wide ? "max-w-3xl" : "max-w-lg md:max-w-2xl"} px-4 sm:px-6 py-5 pb-[max(1.25rem,var(--safe-bottom))]`}>
          <div className={stretch ? "flex flex-1 flex-col" : "my-auto w-full"}>{children}</div>
        </main>
      </div>
    </MotionRoot>
  );
}

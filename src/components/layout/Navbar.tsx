import Link from "next/link";
import Logo from "@/components/layout/Logo";
import SoundToggle from "@/components/layout/SoundToggle";
import ThemeToggle from "@/components/layout/ThemeToggle";

/** The home screen's floating bar: logo, sound and theme. Sits below the phone's status bar. */
export default function Navbar() {
  return (
    <header className="sticky top-[calc(0.75rem+var(--safe-top))] z-50 px-3 sm:px-6">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-line bg-card/90 pl-4 pr-2 shadow-[0_2px_12px_rgba(41,38,56,0.05)] backdrop-blur-sm sm:pl-6 sm:pr-2.5"
      >
        <Link href="/" aria-label="Kinplay home" className="shrink-0 rounded-full"><Logo /></Link>
        <div className="flex shrink-0 items-center gap-2">
          <SoundToggle />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}

import Link from "next/link";
import Logo from "@/components/layout/Logo";
import { collections } from "@/data/collections";
import { liveGames } from "@/lib/catalogue";

const links = [
  { href: "/#games", label: "Games" },
  { href: "/#about", label: "About" },
  { href: "mailto:dev.vishalaakash@gmail.com", label: "Contact" },
];

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-muted">Play together. Laugh together.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] font-medium">
              {links.map((l) => <li key={l.label}><a href={l.href} className="hover:text-lav-text">{l.label}</a></li>)}
            </ul>
          </nav>
          <p className="text-sm text-muted">© {new Date().getFullYear()} Kinplay</p>
        </div>
        <div className="mt-8 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
          <nav aria-label="Play a game">
            <h2 className="font-display text-base font-bold">Play a game</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[15px] text-muted">
              {liveGames.map((g) => <li key={g.id}><Link href={g.href} className="hover:text-lav-text">{g.title}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Game lists">
            <h2 className="font-display text-base font-bold">Game lists</h2>
            <ul className="mt-3 grid gap-2 text-[15px] text-muted">
              {collections.map((c) => <li key={c.slug}><Link href={`/games/${c.slug}`} className="hover:text-lav-text">{c.heading}</Link></li>)}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { Brain, Dices, PartyPopper, Swords, User, Users, type LucideIcon } from "lucide-react";
import { collections } from "@/data/collections";
import { liveGames } from "@/lib/catalogue";

const icons: Record<string, LucideIcon> = {
  "party-games": PartyPopper, "family-games": Users, "two-player-games": Swords,
  "board-games": Dices, "brain-games": Brain, "single-player-games": User,
};
const tones = ["bg-lav-soft", "bg-pink-soft", "bg-mint-soft", "bg-sun-soft", "bg-peach-soft"];

interface Chip { href: string; label: string; Icon?: LucideIcon; tone: string }

/** One scrolling row. The track holds the chips twice so it can loop; the copy is hidden from assistive tech and the tab order. */
function Row({ chips, reverse = false, duration }: { chips: Chip[]; reverse?: boolean; duration: number }) {
  const render = (copy: boolean) => chips.map((c) => (
    <li key={c.href + (copy ? "-b" : "")} className={copy ? "kp-marquee__copy" : ""} aria-hidden={copy || undefined}>
      <Link
        href={c.href} tabIndex={copy ? -1 : undefined}
        className={`inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full border-2 border-transparent px-5 font-display text-lg font-bold text-ink transition hover:-translate-y-0.5 hover:border-lav-strong ${c.tone}`}
      >
        {c.Icon && <c.Icon size={20} strokeWidth={2.25} aria-hidden="true" />}
        {c.label}
      </Link>
    </li>
  ));
  return (
    <div className="kp-marquee" style={{ ["--dur" as string]: `${duration}s` }}>
      <ul className={`kp-marquee__track ${reverse ? "kp-marquee__track--rev" : ""}`}>{render(false)}{render(true)}</ul>
    </div>
  );
}

/** "Looking for something specific?": two drifting rows of links, topics on top and games below. Pauses on hover. */
export default function TopicMarquee() {
  const topics: Chip[] = collections.map((c, i) => ({ href: `/games/${c.slug}`, label: c.heading, Icon: icons[c.slug], tone: tones[i % tones.length] }));
  const gameChips: Chip[] = liveGames.map((g, i) => ({ href: g.href, label: g.title, tone: tones[(i + 2) % tones.length] }));
  return (
    <div className="mt-14 px-5">
      <h3 className="text-center font-display text-2xl font-extrabold sm:text-3xl">Looking for something specific?</h3>
      <p className="mt-2 text-center text-muted">Browse game lists by how you want to play, or jump straight into a game.</p>
      <nav aria-label="Game lists and games" className="mt-6 grid gap-3">
        <Row chips={topics} duration={34} />
        <Row chips={gameChips} reverse duration={40} />
      </nav>
    </div>
  );
}

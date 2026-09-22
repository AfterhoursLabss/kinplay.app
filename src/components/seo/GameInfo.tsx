"use client";
import Link from "next/link";
import { games } from "@/data/games";
import { collections } from "@/data/collections";
import { gameSeo } from "@/data/seo";
import { useShowGameInfo } from "@/lib/gamePhase";
import FaqList from "./FaqList";

/**
 * Text under a game: what it is, how to play, FAQ and links to related games. It stays in the
 * rendered HTML at all times (so search engines always read it for "<game name>" queries; keep it
 * accurate, see data/seo.ts), but is only shown to visitors while the game's setup screen is up —
 * it has no place once someone is mid-game, and `GameShell`'s scroll reset relies on it being
 * out of the way as soon as the game starts.
 */
export default function GameInfo({ id }: { id: string }) {
  const show = useShowGameInfo();
  const game = games.find((g) => g.id === id);
  const seo = gameSeo[id];
  if (!game || !seo) return null;
  const related = seo.related.map((r) => games.find((g) => g.id === r)).filter((g) => g?.status === "live");
  const topics = collections.filter((c) => c.games.includes(id)).slice(0, 3);

  return (
    <section aria-labelledby="info-h" className={`border-t border-line ${show ? "" : "hidden"}`} aria-hidden={!show}>
      <div className="mx-auto grid max-w-3xl gap-10 px-4 py-12">
        <div>
          <h2 id="info-h" className="font-display text-3xl font-extrabold tracking-tight">About {game.title}</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-muted">{seo.intro}</p>
          <p className="mt-3 text-sm font-semibold text-muted">{game.players} · {game.category} · Free · No sign-up</p>
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold">How to play {game.title}</h2>
          <ol className="mt-4 grid gap-3">
            {seo.howTo.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lav-soft font-display font-extrabold text-lav-text" aria-hidden="true">{i + 1}</span>
                <span className="pt-0.5 text-[17px]">{step}</span>
              </li>
            ))}
          </ol>
          {seo.tips && (
            <>
              <h3 className="mt-6 font-display text-lg font-bold">Tips</h3>
              <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-muted">{seo.tips.map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          )}
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold">{game.title} questions</h2>
          <FaqList faq={seo.faq} />
        </div>

        {related.length > 0 && (
          <nav aria-labelledby="more-h">
            <h2 id="more-h" className="font-display text-2xl font-extrabold">More games to play</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {related.map((g) => g && (
                <li key={g.id}>
                  <Link href={g.href} className="block h-full rounded-2xl border border-line bg-card p-4 transition hover:border-lav-strong">
                    <span className="font-display text-lg font-bold">{g.title}</span>
                    <span className="mt-1 block text-sm text-muted">{g.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-[15px] font-semibold">
              <Link href="/#games" className="text-lav-text hover:underline">All Kinplay games</Link>
              {topics.map((c) => <Link key={c.slug} href={`/games/${c.slug}`} className="text-lav-text hover:underline">{c.heading}</Link>)}
            </p>
          </nav>
        )}
      </div>
    </section>
  );
}

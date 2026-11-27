"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Lightbulb } from "lucide-react";
import GameArt from "@/components/art/GameArt";
import { games } from "@/data/games";
import { BOOK, type BookPage } from "./handbook";
import Doodle from "./Doodle";
import { STAGES } from "./engine";

export interface Stats { played: number; odd: number; even: number; fastest: number | null }

const hand = "font-[family-name:var(--font-kalam)]";

/** The two page numbers on the spread that contains `page` (null = the inside of the cover). */
export const spreadOf = (page: number): [number | null, number] => (page <= 1 ? [null, 1] : page % 2 === 0 ? [page, page + 1] : [page - 1, page]);

/** One page of the handbook, drawn from its data. `counted` circles the page number. */
function PageView({ page, counted, side, stats }: { page: BookPage | null; counted: boolean; side: "left" | "right"; stats?: Stats }) {
  if (!page) {
    return (
      <div className={`grid size-full place-items-center p-[6%] text-center ${hand}`}>
        <p className="text-[clamp(10px,2.4cqw,15px)] text-muted">This book belongs to the last bench.</p>
      </div>
    );
  }
  const body = <p className="mt-[3%] text-[clamp(10px,2.3cqw,15px)] leading-snug">{page.body}</p>;
  const digit = page.number % 10;
  const ruled = "bg-[linear-gradient(transparent_calc(100%-1px),color-mix(in_srgb,var(--color-lav)_22%,transparent)_1px)] bg-[length:100%_1.35em]";
  return (
    <div className={`relative flex size-full flex-col p-[7%] pb-[11%] ${hand}`}>
      <p className={`text-[clamp(8px,1.7cqw,11px)] uppercase tracking-widest text-muted ${side === "left" ? "text-left" : "text-right"}`}>{page.chapter}</p>
      <div className={`mt-[4%] min-h-0 flex-1 overflow-hidden ${page.template === "text" ? ruled : ""}`}>
        {page.template === "title" ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className="text-[clamp(14px,3.6cqw,24px)] font-bold leading-tight">{page.title}</p>
              <Doodle digit={7} stage={6} instant className="mx-auto mt-[6%] w-[30%]" />
              <p className="mt-[4%] text-[clamp(9px,2cqw,13px)] text-muted">{page.body}</p>
            </div>
          </div>
        ) : page.template === "character" ? (
          <div className="flex h-full flex-col items-center text-center">
            <Doodle digit={page.data?.digit ?? 0} stage={6} instant className="w-[38%]" />
            <p className="text-[clamp(11px,2.7cqw,18px)] font-bold">{page.title}</p>
            {body}
          </div>
        ) : page.template === "tip" ? (
          <div>
            <p className="flex items-center gap-1 text-[clamp(11px,2.7cqw,18px)] font-bold"><Lightbulb className="size-[1.1em] text-lav-text" aria-hidden="true" />{page.title}</p>
            <div className="mt-[4%] rounded-md border border-dashed border-line p-[5%]">{body}</div>
          </div>
        ) : page.template === "platform-game" ? (
          <div>
            {(() => { const g = games.find((x) => x.id === page.data?.gameId); return g ? <GameArt art={g.art} accent={g.accent} className="aspect-[8/5] w-full rounded-md" /> : null; })()}
            <p className="mt-[4%] text-[clamp(11px,2.7cqw,18px)] font-bold">{page.title}</p>
            {body}
          </div>
        ) : page.template === "stats" ? (
          <div>
            <p className="text-[clamp(11px,2.7cqw,18px)] font-bold">{page.title}</p>
            <ul className="mt-[4%] space-y-[3%] text-[clamp(10px,2.3cqw,15px)]">
              <li>Games played: <b>{stats?.played ?? 0}</b></li>
              <li>Odd wins: <b>{stats?.odd ?? 0}</b>, Even wins: <b>{stats?.even ?? 0}</b></li>
              <li>Fastest win: <b>{stats?.fastest ? `${stats.fastest} flips` : "not yet"}</b></li>
            </ul>
          </div>
        ) : page.template === "diagram" ? (
          <div>
            <p className="text-[clamp(11px,2.7cqw,18px)] font-bold">{page.title}</p>
            {page.data?.diagram === "stages" ? (
              <div className="mt-[3%] grid grid-cols-3 gap-[2%]">
                {[1, 2, 3, 4, 5, 6].map((st) => (
                  <div key={st} className="text-center">
                    <Doodle digit={3} stage={st as 1} instant className="mx-auto w-[70%]" />
                    <p className="text-[clamp(8px,1.8cqw,12px)]">{st}. {STAGES[st]}</p>
                  </div>
                ))}
              </div>
            ) : page.data?.diagram === "digits" ? (
              <div className="mt-[4%] grid grid-cols-2 gap-[4%] text-center text-[clamp(10px,2.4cqw,16px)]">
                <div className="rounded-md border border-line p-[6%] text-lav-text"><b>Odd</b><br />1 3 5 7 9</div>
                <div className="rounded-md border border-line p-[6%] text-suit-red"><b>Even</b><br />0 2 4 6 8</div>
              </div>
            ) : (
              <div className="mt-[5%] flex h-[1.6em] overflow-hidden rounded-full border border-line text-center text-[clamp(10px,2.3cqw,15px)] font-bold">
                <span className="flex-1 bg-lav-soft">Odd 50%</span><span className="flex-1 bg-pink-soft">Even 50%</span>
              </div>
            )}
            {body}
          </div>
        ) : page.template === "doodle" ? (
          <div className="relative h-full">
            <svg viewBox="0 0 100 50" className="w-full text-muted" aria-hidden="true">
              <path d="M8 40 l6 -14 l6 14 l-14 -9 h16 z M70 14 q10 -10 20 0 q-10 10 -20 0 M40 30 c5 -12 15 -12 20 0 s15 12 20 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <p className="text-[clamp(11px,2.7cqw,18px)] font-bold">{page.title}</p>
            {body}
            {page.data?.margin && <p className="absolute bottom-0 right-0 -rotate-6 text-[clamp(9px,2cqw,13px)] text-suit-red">{page.data.margin}</p>}
          </div>
        ) : (
          <div>
            <p className="text-[clamp(11px,2.7cqw,18px)] font-bold">{page.title}</p>
            {body}
          </div>
        )}
      </div>
      {/* Page number, circled in pencil when it's the one that counts. */}
      <div className={`absolute bottom-[3%] ${side === "left" ? "left-[7%]" : "right-[7%]"} text-[clamp(11px,2.6cqw,17px)] font-bold tabular-nums`}>
        <span className="relative inline-block px-[0.5em]">
          {String(page.number).slice(0, -1)}
          <motion.span
            className="inline-block"
            animate={counted ? { scale: [1, 1.5, 1], color: ["var(--color-ink)", "var(--color-lav-strong)", "var(--color-lav-strong)"] } : { scale: 1 }}
            transition={{ duration: 0.6, delay: 0.5, repeat: counted ? 2 : 0 }}
          >{digit}</motion.span>
          {counted && (
            <svg className="pointer-events-none absolute -inset-x-[0.5em] -inset-y-[0.45em] h-[calc(100%+0.9em)] w-[calc(100%+1em)] overflow-visible" viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">
              <motion.path
                d="M30 2 C48 1 58 8 57 15 C56 24 42 28 28 28 C12 28 2 22 3 14 C4 6 16 2 34 3 C40 3 44 4 46 5"
                fill="none" stroke="var(--color-lav-strong)" strokeWidth="2.4" strokeLinecap="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: "easeInOut" }}
              />
            </svg>
          )}
        </span>
      </div>
    </div>
  );
}

/** A leaf turning during the riffle: plain paper with faint lines of "text" on both sides. */
function Leaf({ i, count, forward, dur }: { i: number; count: number; forward: boolean; dur: number }) {
  // Early leaves whip past; the last few slow down as the thumb settles on the page.
  const t = i / Math.max(1, count - 1);
  const delay = dur * (t * t * 0.75);
  const lines = "bg-[repeating-linear-gradient(transparent_0_9px,color-mix(in_srgb,var(--color-muted)_22%,transparent)_9px_10px)] bg-[length:70%_100%] bg-center bg-no-repeat";
  return (
    <motion.div
      className={`absolute inset-y-0 w-1/2 [transform-style:preserve-3d] ${forward ? "left-1/2 origin-left" : "left-0 origin-right"}`}
      initial={{ rotateY: 0 }} animate={{ rotateY: forward ? -180 : 180 }}
      transition={{ duration: dur * (0.18 + t * 0.32), delay, ease: [0.3, 0.1, 0.4, 1] }}
      aria-hidden="true"
    >
      <div className={`absolute inset-0 rounded-sm bg-card shadow-[0_0_8px_rgba(41,38,56,0.12)] [backface-visibility:hidden] ${lines}`} />
      <div className={`absolute inset-0 rounded-sm bg-card [backface-visibility:hidden] [transform:rotateY(180deg)] ${lines}`} />
    </motion.div>
  );
}

/**
 * The handbook lying open on the desk, tilted towards you. Each new `flipKey` riffles pages
 * towards `page` and settles on its spread; then the counted page number gets a pencil circle
 * and `onSettled` fires. Reduced motion swaps the riffle for a quick fade.
 */
export default function Book({ page, flipKey, fast = false, stats, onSettled, onFlipRequest, disabled = true }: {
  page: number | null; flipKey: number; fast?: boolean; stats?: Stats; onSettled?: () => void; onFlipRequest?: () => void; disabled?: boolean;
}) {
  const reduced = useReducedMotion();
  // The spread on display, and the flip it belongs to. A newer `flipKey` means a flip is under way.
  const [view, setView] = useState<{ page: number; key: number }>({ page: page ?? 1, key: flipKey });
  const shown = view.page;
  const flipping = flipKey !== view.key && page !== null;
  const forward = page !== null && page >= shown;
  const settledRef = useRef(onSettled);
  useEffect(() => { settledRef.current = onSettled; });
  const dur = fast ? 0.55 : 1.25;
  const leaves = fast ? 5 : 11;

  // When a flip starts: let the riffle (or fade) play, then show the target spread.
  useEffect(() => {
    if (!flipping || page === null) return;
    const id = setTimeout(() => setView({ page, key: flipKey }), reduced ? 180 : dur * 1000 + 80);
    return () => clearTimeout(id);
  }, [flipping, flipKey, page, reduced, dur]);

  // Once the new spread is showing, give the pencil circle a moment, then report back.
  const firstKey = useRef(flipKey);
  useEffect(() => {
    if (view.key === firstKey.current) return;
    const id = setTimeout(() => settledRef.current?.(), reduced ? 250 : fast ? 450 : 900);
    return () => clearTimeout(id);
  }, [view.key, reduced, fast]);

  const [left, right] = spreadOf(shown);
  const pageOf = (n: number | null) => (n === null ? null : BOOK[n - 1] ?? null);
  const counted = !flipping && page !== null && page === shown && flipKey > 0;

  return (
    <div className="mx-auto w-full max-w-xl px-[2.5%] [perspective:1600px]">
      <div
        className="@container relative [transform-style:preserve-3d] [transform:rotateX(24deg)]"
        onClick={() => { if (!disabled) onFlipRequest?.(); }}
        role={onFlipRequest ? "button" : undefined}
        aria-label={onFlipRequest ? "Flip the book" : undefined}
        aria-disabled={disabled}
        tabIndex={-1}
      >
        {/* Hardcover peeking out around the pages, with cloth spine. */}
        <div className="absolute -inset-[2.2%] rounded-[10px] bg-lav-strong shadow-[0_26px_40px_-18px_rgba(41,38,56,0.55)]" aria-hidden="true">
          <div className="absolute inset-y-0 left-1/2 w-[5%] -translate-x-1/2 bg-[color-mix(in_srgb,var(--color-lav-strong)_70%,var(--color-night))]" />
        </div>
        {/* Page-block thickness under the pages. */}
        <div className="absolute -bottom-[1.6%] inset-x-[0.6%] h-[3%] rounded-b-md bg-[repeating-linear-gradient(90deg,var(--color-card)_0_2px,var(--color-line)_2px_3px)]" aria-hidden="true" />
        {/* Ribbon bookmark. */}
        <div className="absolute -bottom-[9%] left-[52%] h-[16%] w-[2.4%] bg-pink [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]" aria-hidden="true" />

        <div className={`relative grid aspect-[3/2] grid-cols-2 overflow-visible ${disabled ? "" : "cursor-pointer"}`}>
          <motion.div key={`l${left}`} initial={reduced ? { opacity: 0 } : false} animate={{ opacity: 1 }} className="relative overflow-hidden rounded-l-md bg-card shadow-[inset_-18px_0_22px_-14px_rgba(41,38,56,0.28)]">
            <PageView page={pageOf(left)} counted={counted && page === left} side="left" stats={stats} />
          </motion.div>
          <motion.div key={`r${right}`} initial={reduced ? { opacity: 0 } : false} animate={{ opacity: 1 }} className="relative overflow-hidden rounded-r-md bg-card shadow-[inset_18px_0_22px_-14px_rgba(41,38,56,0.28)]">
            <PageView page={pageOf(right)} counted={counted && page === right} side="right" stats={stats} />
          </motion.div>
          {flipping && !reduced && Array.from({ length: leaves }, (_, i) => <Leaf key={`${flipKey}-${i}`} i={i} count={leaves} forward={forward} dur={dur} />)}
        </div>
      </div>
    </div>
  );
}

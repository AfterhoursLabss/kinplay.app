"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Bot, Check, RotateCcw, RotateCw, Trophy, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard, { type ResultAction } from "@/components/game/ResultCard";
import { PAINT } from "@/lib/colours";
import { sfx } from "@/lib/feedback";
import { button, panel } from "@/lib/ui";
import { SUITS, SUIT_NAMES, cardName, isWild, sortHand, type Card, type Suit } from "./cards";
import { canCall, inPlay, playable, ranking, type TableState } from "./engine";
import { eventText, ordinal } from "./text";
import { CardBack, UnoCard } from "./UnoCard";

export interface Player { name: string; bot: boolean; avatar: number; me: boolean; away?: boolean }

function Face({ player, size = 32 }: { player: Player; size?: number }) {
  return player.bot
    ? <span className="grid shrink-0 place-items-center rounded-full bg-lav-soft text-lav-text" style={{ width: size, height: size }}><Bot size={size * 0.56} aria-hidden="true" /></span>
    : <PlayerAvatar index={player.avatar} size={size} className="shrink-0" />;
}

/** Shows the randomly picked first player before the first turn. */
export function WhoStarts({ player }: { player: Player }) {
  return (
    <Enter key="first" className={`${panel} mx-auto grid w-full max-w-md justify-items-center gap-3 text-center`}>
      <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
        <Face player={player} size={96} />
      </motion.div>
      <p className="font-display text-3xl font-extrabold" role="status">{player.me ? "You start!" : `${player.name} starts!`}</p>
      <p className="text-muted">{player.me ? "Get ready to play the first card." : "They play the first card."}</p>
    </Enter>
  );
}

/** Another player: name, how many cards they hold, and what is going on with them. */
function Seat({ t, seat, player, style }: { t: TableState; seat: number; player: Player; style?: CSSProperties }) {
  const place = t.finished.indexOf(seat) + 1;
  const left = t.removed.includes(seat);
  const active = !t.over && t.turn === seat;
  const n = t.counts[seat];
  const status = left ? "Left" : place ? ordinal(place) : t.called[seat] ? "UNO!" : active ? "Turn" : null;
  return (
    <li
      aria-current={active ? "true" : undefined} style={style}
      className={`flex min-h-12 min-w-0 items-center gap-1.5 rounded-2xl border-2 px-1.5 py-1.5 transition-colors md:absolute md:left-[var(--x)] md:top-[var(--y)] md:w-36 md:-translate-x-1/2 md:-translate-y-1/2 ${
        active ? "border-lav-strong bg-lav-soft" : place ? "border-sun bg-sun-soft" : "border-line bg-card"} ${left ? "opacity-50" : ""}`}
    >
      <Face player={player} size={28} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-xs font-bold leading-tight md:text-sm">
          <span className="truncate">{player.name}</span>
          {player.away && !left && <WifiOff size={12} className="shrink-0 text-muted" aria-label="Offline" />}
        </span>
        {status && <span className={`block truncate text-xs ${t.called[seat] && !place ? "font-extrabold text-lav-text" : "text-muted"}`}>{status}</span>}
        {/* Phones have no room for the words; the badge shows the number. */}
        {!left && !place && <span className={status ? "sr-only" : "block truncate text-xs text-muted max-md:sr-only"}>{n} card{n === 1 ? "" : "s"}</span>}
      </span>
      {!left && !place && (
        <motion.span key={n} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="grid h-7 min-w-5 shrink-0 place-items-center rounded-md bg-lav-strong px-1 text-xs font-extrabold tabular-nums text-white" aria-hidden="true">{n}</motion.span>
      )}
    </li>
  );
}

export type TableAction = { t: "play"; card: Card; suit: Suit | null } | { t: "draw" } | { t: "keep" } | { t: "uno" } | { t: "catch"; seat: number };

/**
 * The game screen. Phones: other players on top, piles in the middle, own cards at the bottom.
 * Tablets and laptops: a round table with the players around it.
 */
export function Table({ t, hand, drawn, me, players, onAction, timer }: {
  t: TableState; hand: Card[]; drawn: Card | null; me: number; players: Player[]; onAction: (a: TableAction) => void; timer?: ReactNode;
}) {
  const names = players.map((p) => (p.me ? "You" : p.name));
  const playing = me >= 0 && inPlay(t, me);
  const myTurn = playing && !t.over && t.turn === me;

  // One tap per state: online, a tap waits for the host, and clears by itself if it got lost.
  const [sent, setSent] = useState<number | null>(null);
  useEffect(() => {
    if (sent === null) return;
    const id = window.setTimeout(() => setSent(null), 2500);
    return () => window.clearTimeout(id);
  }, [sent]);
  const free = sent !== t.n;
  const act = (a: TableAction) => { setSent(t.n); onAction(a); };

  // After drawing, wait until the drawn card has arrived too (it travels separately online).
  const options = myTurn && t.drew === (drawn !== null) ? playable(t, hand, drawn) : [];
  const canDraw = myTurn && !t.drew;
  const [wild, setWild] = useState<{ card: Card; turns: number } | null>(null);
  const choosing = wild && wild.turns === t.turns && options.includes(wild.card) ? wild.card : null;

  const seen = useRef(t.n);
  useEffect(() => {
    if (seen.current === t.n) return;
    seen.current = t.n;
    const e = t.last;
    if (!e) return;
    if (e.kind === "uno") sfx.bell();
    else if (e.kind === "caught" || (e.kind === "draw" && e.penalty)) { if (e.seat === me) sfx.boom(); else sfx.wrong(); }
    else if (e.kind === "play" && e.place) sfx.correct();
    else if (t.turn === me && !t.over && !t.drew) sfx.go();
    else sfx.flip();
  }, [t, me]);

  const others = players.flatMap((_, k) => {
    const seat = (Math.max(0, me) + k + (me < 0 ? 0 : 1)) % players.length;
    return seat === me || t.sat[seat] ? [] : [seat];
  });
  const spot = (k: number): CSSProperties => {
    // Clockwise from the viewer, who sits at the bottom.
    const a = ((k + 1) / (others.length + 1)) * 2 * Math.PI;
    return { ["--x" as string]: `${50 - Math.sin(a) * 41}%`, ["--y" as string]: `${50 + Math.cos(a) * 42}%` };
  };

  const late = t.catchable !== null && t.catchable !== me && me >= 0 && !t.sat[me] && !t.removed.includes(me) ? t.catchable : null;
  const who = names[t.turn];
  const prompt = t.over ? "" : !myTurn ? `${who} ${t.stack ? `must stack or draw ${t.stack}` : "is choosing a card"}…`
    : choosing !== null ? "Pick the next colour."
    : t.drew ? "You can play the card you drew, or keep it."
    : t.stack ? (options.length ? `Stack a card, or draw ${t.stack}.` : `Nothing to stack. Draw ${t.stack}.`)
    : options.length ? "Your turn. Play a card, or draw one." : "Nothing to play. Draw a card.";
  const Turning = t.dir === 1 ? RotateCw : RotateCcw;
  const paint = PAINT[t.suit];
  const sorted = sortHand(hand);

  function tapCard(card: Card) {
    if (!free || !options.includes(card)) return;
    sfx.tap();
    if (isWild(card)) setWild(choosing === card ? null : { card, turns: t.turns });
    else act({ t: "play", card, suit: null });
  }

  return (
    <div className="grid gap-3">
      {/* The table takes the height that is left, so the hand shows without scrolling. Online also has the room bar and the timer. */}
      <section aria-label="Table" className={`relative grid gap-3 md:block ${timer === undefined ? "md:h-[clamp(18rem,calc(100dvh-24rem),32rem)]" : "md:h-[clamp(18rem,calc(100dvh-30rem),32rem)]"}`}>
        <div className="absolute inset-x-[9%] inset-y-[8%] hidden rounded-[50%] border-4 border-mint bg-mint-soft md:block" aria-hidden="true" />
        <ul className={`grid gap-1.5 md:contents ${others.length === 1 ? "grid-cols-1" : others.length === 2 || others.length === 4 ? "grid-cols-2" : "grid-cols-3"}`} aria-label="Other players">
          {others.map((seat, k) => <Seat key={seat} t={t} seat={seat} player={players[seat]} style={spot(k)} />)}
        </ul>

        <div className="flex items-center justify-center gap-4 rounded-[2rem] border-2 border-mint bg-mint-soft p-3 md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:border-0 md:bg-transparent">
          <button
            type="button" disabled={!canDraw || !free} onClick={() => { sfx.flip(); act({ t: "draw" }); }} aria-label={t.stack ? `Draw ${t.stack} cards` : "Draw a card"}
            className={`grid justify-items-center gap-1 rounded-2xl text-xs font-bold ${canDraw && !options.length ? "motion-safe:animate-pulse" : ""}`}
          >
            <CardBack width={64} />
            <span className="text-ink">{t.pile} left</span>
          </button>
          <div className="grid justify-items-center gap-1 text-xs font-bold">
            <motion.div key={`${t.top}-${t.counts.join()}`} initial={t.last?.kind === "play" ? { y: t.last.seat === me ? 70 : -70, rotate: -14, opacity: 0.3 } : false} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
              <UnoCard card={t.top} width={80} />
            </motion.div>
            <span>Top card</span>
          </div>
          <div className="grid w-20 justify-items-center gap-1.5 text-center text-xs font-bold">
            <span className="grid size-10 place-items-center rounded-full border-2 text-night" style={{ background: paint.base, borderColor: paint.edge }} role="img" aria-label={`Turns go ${t.dir === 1 ? "clockwise" : "anticlockwise"}`}>
              <Turning size={20} strokeWidth={2.75} aria-hidden="true" />
            </span>
            <span><span className="sr-only">Colour to match: </span>{SUIT_NAMES[t.suit]}</span>
            {t.stack > 0 && (
              <motion.span key={t.stack} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="rounded-full bg-pink px-3 py-1 font-display text-lg font-extrabold leading-none text-night" aria-label={`Stack: ${t.stack} cards`}>+{t.stack}</motion.span>
            )}
          </div>
        </div>
      </section>

      <div className="grid min-h-12 content-center text-center font-semibold leading-snug" aria-live="polite">
        {t.last && <p className="text-sm text-muted">{eventText(t.last, names)}</p>}
        <p>{prompt}</p>
      </div>
      {timer}

      {choosing !== null ? (
        <div className="mx-auto grid w-full max-w-lg grid-cols-4 gap-2" role="group" aria-label="Pick the next colour">
          {SUITS.map((s) => (
            <button
              key={s} type="button" disabled={!free} onClick={() => { sfx.select(); act({ t: "play", card: choosing, suit: s }); setWild(null); }}
              className="btn-3d min-h-14 rounded-2xl border-2 border-night font-bold text-night" style={{ background: PAINT[s].base, ["--edge" as string]: PAINT[s].edge }}
            >
              {SUIT_NAMES[s]}
            </button>
          ))}
        </div>
      ) : (
        <div className="mx-auto grid w-full max-w-lg grid-cols-3 gap-2">
          {t.drew && myTurn
            ? <button type="button" className={button("ghost", "lg", "!px-2")} disabled={!free} onClick={() => { sfx.tap(); act({ t: "keep" }); }}>Keep it</button>
            : <button type="button" className={button(canDraw && !options.length ? "primary" : "ghost", "lg", "!px-2")} disabled={!canDraw || !free} onClick={() => { sfx.flip(); act({ t: "draw" }); }}>Draw{t.stack ? ` ${t.stack}` : ""}</button>}
          <button type="button" className={button("mint", "lg", "!px-2 font-display font-extrabold")} disabled={!playing || !canCall(t, me) || !free} onClick={() => act({ t: "uno" })}>
            {playing && t.called[me] && <Check size={18} strokeWidth={3} aria-hidden="true" />}UNO
          </button>
          <button type="button" className={button("pink", "lg", "!px-2")} disabled={late === null || !free} onClick={() => { if (late !== null) { sfx.pew(); act({ t: "catch", seat: late }); } }}>
            <span className="truncate">Catch{late !== null ? ` ${names[late]}` : ""}</span>
          </button>
        </div>
      )}

      {playing ? (
        // Scrolls sideways when the cards don't fit; long hands overlap a little to stay short.
        <section aria-label={`Your cards, ${hand.length}`} className="-mx-4 overflow-x-auto px-4 pb-2 pt-4 sm:-mx-6 sm:px-6">
          <ul className="mx-auto flex w-max">
            {sorted.map((card, i) => {
              const can = options.includes(card);
              return (
                <li key={card} className={i === 0 ? "" : hand.length > 8 ? "-ml-6" : hand.length > 4 ? "-ml-6 sm:ml-1.5" : "ml-1.5"}>
                  <motion.button
                    type="button" layout="position" initial={{ y: -30, opacity: 0 }} animate={{ y: can ? -10 : 0, opacity: 1 }} transition={{ duration: 0.2 }}
                    aria-disabled={!can} aria-pressed={choosing === card ? true : undefined} aria-label={`${cardName(card)}${can ? "" : ", can't be played now"}`} data-card={card} onClick={() => tapCard(card)}
                    className={`block rounded-xl ${can ? "" : "!cursor-default"} ${choosing === card ? "ring-4 ring-lav-text" : ""} ${myTurn && !can ? "brightness-[0.6]" : ""}`}
                  >
                    <UnoCard card={card} width={72} label={false} />
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <p role="status" className="rounded-2xl bg-sun-soft px-4 py-3 text-center font-semibold">
          {me < 0 || t.sat[me] ? "You're watching this game. You can join in when it ends."
            : t.removed.includes(me) ? "You were away for 5 turns, so you're out of this game. You can join in when it ends."
            : `You finished ${ordinal(t.finished.indexOf(me) + 1)}! The others are playing on.`}
        </p>
      )}
    </div>
  );
}

/** The full ranking, with the loser marked, in place of the table. */
export function Result({ t, players, actions, children }: { t: TableState; players: Player[]; actions: ResultAction[]; children?: ReactNode }) {
  const order = ranking(t);
  const mine = order.findIndex((s) => players[s].me) + 1;
  const last = mine === order.length;
  useEffect(() => { if (last) sfx.boom(); else sfx.win(); }, [last]);
  return (
    <ResultCard
      icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
      title={mine === 1 ? "You win!" : `${players[order[0]].name} wins!`}
      subtitle={mine > 1 ? (last ? "You came last this time." : `You finished ${ordinal(mine)}.`) : `First of ${order.length} players.`}
      actions={actions}
    >
      <ol className="grid gap-2 text-left">
        {order.map((seat, i) => (
          <li key={seat} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-1.5 ${i === 0 ? "border-sun bg-sun-soft" : i === order.length - 1 ? "border-pink bg-pink-soft" : "border-line bg-card"}`}>
            <span className="w-10 font-display font-extrabold">{ordinal(i + 1)}</span>
            <Face player={players[seat]} />
            <span className="min-w-0 flex-1 truncate font-bold">{players[seat].me ? "You" : players[seat].name}</span>
            <span className="text-sm text-muted">{t.removed.includes(seat) ? "Left" : i === order.length - 1 ? "Loser" : ""}</span>
          </li>
        ))}
      </ol>
      {children}
    </ResultCard>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import PlayerSetup, { cleanNames } from "@/components/PlayerSetup";
import { btnGhost, btnPrimary, panel } from "@/components/ui";

interface Tile { id: number; glyph: string; label: string; bg: string; matched: boolean }

const faces = [
  { glyph: "★", label: "star", bg: "#FFD98E" }, { glyph: "♥", label: "heart", bg: "#FFB7C5" },
  { glyph: "●", label: "circle", bg: "#A8D8C8" }, { glyph: "▲", label: "triangle", bg: "#FFCBA4" },
  { glyph: "■", label: "square", bg: "#C9C1FB" }, { glyph: "◆", label: "diamond", bg: "#A8D8C8" },
  { glyph: "☾", label: "moon", bg: "#FFD98E" }, { glyph: "♣", label: "club", bg: "#FFB7C5" },
  { glyph: "☀", label: "sun", bg: "#FFCBA4" }, { glyph: "✿", label: "flower", bg: "#C9C1FB" },
];
const sizes = [{ name: "Easy", pairs: 6, cols: 3 }, { name: "Medium", pairs: 8, cols: 4 }, { name: "Hard", pairs: 10, cols: 4 }];

const randInt = (n: number) => Math.floor(Math.random() * n);
function deal(pairs: number): Tile[] {
  const list = faces.slice(0, pairs).flatMap((f) => [f, f]);
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.map((f, id) => ({ id, glyph: f.glyph, label: f.label, bg: f.bg, matched: false }));
}

export default function TileTumble() {
  const [names, setNames] = useState(["Player 1"]);
  const [size, setSize] = useState(1);
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [moves, setMoves] = useState(0);
  const [up, setUp] = useState<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    clearTimeout(timer.current);
    const list = cleanNames(names);
    setPlayers(list); setScores(list.map(() => 0)); setTurn(0); setMoves(0); setUp([]);
    setTiles(deal(sizes[size].pairs));
  }

  function flip(i: number) {
    if (!tiles || up.length >= 2 || up.includes(i) || tiles[i].matched) return;
    const now = [...up, i];
    setUp(now);
    if (now.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = now;
    if (tiles[a].glyph === tiles[b].glyph) {
      timer.current = setTimeout(() => {
        setTiles((t) => t && t.map((x, k) => (k === a || k === b ? { ...x, matched: true } : x)));
        setScores((s) => s.map((v, k) => (k === turn ? v + 1 : v)));
        setUp([]);
      }, 450);
    } else {
      timer.current = setTimeout(() => { setUp([]); setTurn((t) => (t + 1) % players.length); }, 900);
    }
  }

  if (!tiles) {
    return (
      <div className={`${panel} grid gap-7`}>
        <PlayerSetup names={names} onChange={setNames} min={1} max={4} />
        <fieldset>
          <legend className="font-display text-lg font-bold">Board size</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {sizes.map((s, i) => (
              <button
                key={s.name} type="button" aria-pressed={size === i} onClick={() => setSize(i)}
                className={`min-h-11 rounded-full border-2 px-5 font-semibold ${size === i ? "border-lav-strong bg-lav-strong text-white" : "border-line bg-card hover:border-lav"}`}
              >{s.name} · {s.pairs} pairs</button>
            ))}
          </div>
        </fieldset>
        <button type="button" className={btnPrimary} onClick={start}>Shuffle &amp; play</button>
        <p className="text-muted">Flip two tiles. A match scores a point and you go again. A miss passes the turn. Play solo to beat your own move count.</p>
      </div>
    );
  }

  const done = tiles.every((t) => t.matched);
  const solo = players.length === 1;
  const top = Math.max(...scores);
  const winners = players.filter((_, i) => scores[i] === top);

  return (
    <div className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <span className="rounded-full bg-lav-soft px-3 py-1.5">{done ? "All matched!" : solo ? "Your turn" : `${players[turn]}’s turn`}</span>
        <span className="text-muted">{moves} {moves === 1 ? "move" : "moves"}</span>
      </div>
      {!solo && (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {players.map((n, i) => (
            <li key={i} className={`rounded-full px-3 py-1 ${i === turn && !done ? "bg-sun-soft font-bold" : "bg-cream"}`}>{n}: {scores[i]}</li>
          ))}
        </ul>
      )}
      <div className={`mx-auto mt-5 grid max-w-md gap-2.5 ${sizes[size].cols === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
        {tiles.map((t, i) => {
          const shown = t.matched || up.includes(i);
          return (
            <button
              key={t.id} type="button" onClick={() => flip(i)}
              aria-label={shown ? `${t.label}${t.matched ? ", matched" : ""}` : `Tile ${i + 1}, face down`}
              aria-disabled={t.matched}
              className="aspect-square [perspective:600px]"
            >
              <span className={`relative block size-full transition-transform duration-300 [transform-style:preserve-3d] motion-reduce:transition-none ${shown ? "[transform:rotateY(180deg)]" : ""}`}>
                <span className="absolute inset-0 grid place-items-center rounded-2xl bg-lav-strong font-display text-3xl font-extrabold text-white [backface-visibility:hidden]" aria-hidden="true">?</span>
                <span
                  className={`absolute inset-0 grid place-items-center rounded-2xl text-4xl text-night [backface-visibility:hidden] [transform:rotateY(180deg)] ${t.matched ? "opacity-50" : ""}`}
                  style={{ background: t.bg }} aria-hidden="true"
                >{t.glyph}</span>
              </span>
            </button>
          );
        })}
      </div>
      {done && (
        <div className="mt-6 text-center" aria-live="polite">
          <p className="font-display text-3xl font-extrabold">
            {solo ? `Cleared in ${moves} moves` : winners.length > 1 ? `Tie: ${winners.join(" & ")}` : `${winners[0]} wins!`}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" className={btnPrimary} onClick={start}>Play again</button>
            <button type="button" className={btnGhost} onClick={() => setTiles(null)}>Change setup</button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Circle, CircleHelp, Clover, Diamond, Flame, Flower2, Heart, Moon, RotateCcw, Square, Star, Sun, Trophy, Triangle, type LucideIcon } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ResultCard from "@/components/game/ResultCard";
import ProgressBar from "@/components/game/ProgressBar";
import Segmented from "@/components/game/Segmented";
import { sfx } from "@/lib/feedback";
import { track } from "@/lib/analytics";
import { shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { useGamePhase } from "@/lib/gamePhase";

interface Tile { id: number; label: string; Icon: LucideIcon; bg: string; matched: boolean }

const faces: { Icon: LucideIcon; label: string; bg: string }[] = [
  { Icon: Star, label: "star", bg: "#FFD98E" }, { Icon: Heart, label: "heart", bg: "#FFB7C5" },
  { Icon: Circle, label: "circle", bg: "#A8D8C8" }, { Icon: Triangle, label: "triangle", bg: "#FFCBA4" },
  { Icon: Square, label: "square", bg: "#C9C1FB" }, { Icon: Diamond, label: "diamond", bg: "#A8D8C8" },
  { Icon: Moon, label: "moon", bg: "#FFD98E" }, { Icon: Clover, label: "clover", bg: "#FFB7C5" },
  { Icon: Sun, label: "sun", bg: "#FFCBA4" }, { Icon: Flower2, label: "flower", bg: "#C9C1FB" },
];
const sizes = [
  { name: "Easy", pairs: 6, cols: "grid-cols-3" },
  { name: "Medium", pairs: 8, cols: "grid-cols-4" },
  { name: "Hard", pairs: 10, cols: "grid-cols-4" },
] as const;

function deal(pairs: number): Tile[] {
  const list = shuffle(faces.slice(0, pairs).flatMap((f) => [f, f]));
  return list.map((f, id) => ({ id, label: f.label, Icon: f.Icon, bg: f.bg, matched: false }));
}

export default function TileTumble() {
  const [names, setNames] = useState(["Player 1"]);
  const [size, setSize] = useState<(typeof sizes)[number]["name"]>("Medium");
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [up, setUp] = useState<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useGamePhase(!tiles);

  useEffect(() => () => clearTimeout(timer.current), []);

  const cfg = sizes.find((s) => s.name === size) ?? sizes[1];

  function start(replay = false) {
    clearTimeout(timer.current);
    sfx.select();
    const list = cleanNames(names);
    track("game_start", { game_id: "tile-tumble", replay, players: list.length, board: size, pairs: cfg.pairs });
    setPlayers(list); setScores(list.map(() => 0)); setTurn(0); setMoves(0); setCombo(0); setUp([]);
    setTiles(deal(cfg.pairs));
  }

  function flip(i: number) {
    if (!tiles || up.length >= 2 || up.includes(i) || tiles[i].matched) return;
    sfx.flip();
    const now = [...up, i];
    setUp(now);
    if (now.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = now;
    if (tiles[a].label === tiles[b].label) {
      timer.current = setTimeout(() => {
        const nextTiles = tiles.map((x, k) => (k === a || k === b ? { ...x, matched: true } : x));
        setTiles(nextTiles);
        setScores((s) => s.map((v, k) => (k === turn ? v + 1 : v)));
        setCombo((c) => c + 1);
        setUp([]);
        if (nextTiles.every((t) => t.matched)) {
          sfx.win();
          track("game_end", { game_id: "tile-tumble", players: players.length, board: size, pairs: cfg.pairs, moves: moves + 1 });
        } else sfx.correct();
      }, 420);
    } else {
      timer.current = setTimeout(() => {
        sfx.wrong();
        setUp([]); setCombo(0); setTurn((t) => (t + 1) % players.length);
      }, 900);
    }
  }

  if (!tiles) {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Flip. Remember. Match.</p>
          <p className="mt-1 text-muted">Play solo or take turns with up to four.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={1} max={4} />
          <Segmented label="Board size" options={sizes.map((s) => s.name)} value={size} onChange={setSize} />
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Shuffle and play</button>
      </Enter>
    );
  }

  const found = tiles.filter((t) => t.matched).length / 2;
  const done = found === cfg.pairs;
  const solo = players.length === 1;
  const top = Math.max(...scores);
  const winners = players.filter((_, i) => scores[i] === top);
  const starCount = moves <= cfg.pairs + 2 ? 3 : moves <= Math.round(cfg.pairs * 1.6) ? 2 : 1;

  // When every pair is found, the result card takes the place of the board.
  if (done) {
    const order = players.map((name, i) => ({ name, i, score: scores[i] })).sort((a, b) => b.score - a.score);
    return (
      <ResultCard
        icon={solo ? (
          <div className="flex justify-center gap-1" role="img" aria-label={`${starCount} of 3 stars`}>
            {[0, 1, 2].map((n) => (
              <motion.span key={n} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 320, damping: 14, delay: 0.2 + n * 0.15 }}>
                <Star size={52} strokeWidth={1.75} className={n < starCount ? "text-sun" : "text-line"} fill={n < starCount ? "currentColor" : "none"} aria-hidden="true" />
              </motion.span>
            ))}
          </div>
        ) : <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={solo ? `Cleared in ${moves} moves` : winners.length > 1 ? `Tie: ${winners.join(" & ")}` : `${winners[0]} wins!`}
        subtitle={solo ? `All ${cfg.pairs} pairs found.` : `${moves} moves to find all ${cfg.pairs} pairs.`}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Change setup", onClick: () => { sfx.tap(); setTiles(null); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
        ]}
      >
        {!solo && (
          <ol className="grid gap-2 text-left">
            {order.map((p) => (
              <li key={p.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${p.score === top ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
                <PlayerAvatar index={p.i} size={34} />
                <span className="flex-1 font-bold">{p.name}</span>
                <span className="font-display text-xl font-extrabold tabular-nums">{p.score} {p.score === 1 ? "pair" : "pairs"}</span>
              </li>
            ))}
          </ol>
        )}
      </ResultCard>
    );
  }

  return (
    <Enter key="board" className="grid gap-5">
      <ProgressBar value={found / cfg.pairs} label={`${found} of ${cfg.pairs} pairs found`} />
      <div className="flex items-center gap-3">
        <PlayerAvatar index={turn} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold leading-tight">{solo ? "Your turn" : `${players[turn]}’s turn`}</p>
          <p className="text-sm text-muted">{found} of {cfg.pairs} pairs · {moves} {moves === 1 ? "move" : "moves"}</p>
        </div>
        {combo > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-peach-soft px-3 py-1.5 font-bold" aria-label={`Combo ${combo}`}>
            <Flame size={18} className="text-peach" fill="currentColor" aria-hidden="true" /> {combo}
          </span>
        )}
      </div>
      {!solo && (
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Scores">
          {players.map((n, i) => (
            <li key={i} className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 ${i === turn ? "bg-sun-soft font-bold ring-2 ring-sun" : "border border-line bg-card"}`}>
              <PlayerAvatar index={i} size={24} /> {n}: {scores[i]}
            </li>
          ))}
        </ul>
      )}
      <div className={`mx-auto grid w-full max-w-sm gap-2.5 ${cfg.cols}`}>
        {tiles.map((t, i) => {
          const shown = t.matched || up.includes(i);
          return (
            <motion.button
              key={t.id} type="button" onClick={() => flip(i)}
              animate={t.matched ? { scale: [1, 1.12, 1] } : {}} transition={{ duration: 0.3 }}
              aria-label={shown ? `${t.label}${t.matched ? ", matched" : ""}` : `Tile ${i + 1}, face down`}
              aria-disabled={t.matched}
              className={`btn-3d aspect-square rounded-2xl [--depth:4px] [perspective:600px] ${shown ? "[--edge:rgba(41,38,56,0.28)]" : "[--edge:var(--lav-edge)]"} ${t.matched ? "opacity-60" : ""}`}
            >
              <span className={`relative block size-full transition-transform duration-300 [transform-style:preserve-3d] motion-reduce:transition-none ${shown ? "[transform:rotateY(180deg)]" : ""}`}>
                <span className="absolute inset-0 grid place-items-center rounded-2xl bg-lav-strong text-white [backface-visibility:hidden]" aria-hidden="true">
                  <CircleHelp size={30} strokeWidth={2} />
                </span>
                <span
                  data-face={t.label} style={{ background: t.bg }} aria-hidden="true"
                  className="absolute inset-0 grid place-items-center rounded-2xl text-night [backface-visibility:hidden] [transform:rotateY(180deg)]"
                >
                  <t.Icon size={34} strokeWidth={2} fill="currentColor" fillOpacity={0.15} />
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </Enter>
  );
}

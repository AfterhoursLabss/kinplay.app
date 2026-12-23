"use client";
import { motion } from "framer-motion";
import { SIZE, type Colour, type Game, type Piece } from "./engine";

const FILL: Record<Colour, string> = { 1: "bg-lav", 2: "bg-pink", 3: "bg-mint", 4: "bg-sun", 5: "bg-peach" };
const block = (c: number) => `rounded-[18%] ${FILL[c as Colour]} shadow-[inset_0_-3px_0_rgba(41,38,56,0.16),inset_0_2px_0_rgba(255,255,255,0.35)]`;
const place = (r: number, c: number) => ({ left: `${(c * 100) / SIZE}%`, top: `${(r * 100) / SIZE}%`, width: `${100 / SIZE}%`, height: `${100 / SIZE}%` });

/** A piece on its own. `cell` is the size of one square, in any CSS unit. */
export function PieceView({ piece, cell }: { piece: Piece; cell: string }) {
  return (
    <span aria-hidden="true" className="relative block" style={{ width: `calc(${cell} * ${piece.cols})`, height: `calc(${cell} * ${piece.rows})` }}>
      {piece.cells.map(([r, c]) => (
        <span key={`${r}-${c}`} className="absolute p-[1.5px]" style={{ left: `calc(${cell} * ${c})`, top: `calc(${cell} * ${r})`, width: cell, height: cell }}>
          <span className={`block size-full ${block(piece.colour)}`} />
        </span>
      ))}
    </span>
  );
}

/** The board, with where the piece would land and the last line cleared fading out. */
export function Board({ game, ghost }: { game: Game; ghost: { piece: Piece; row: number; col: number; ok: boolean } | null }) {
  const filled = game.board.filter(Boolean).length;
  return (
    <div role="img" aria-label={`Board, ${filled} of 64 squares filled`} className="relative size-full">
      {game.board.map((v, i) => (
        <span key={i} className="absolute p-[1.5px]" style={place(Math.floor(i / SIZE), i % SIZE)}>
          <span className={`block size-full ${v ? block(v) : "rounded-[18%] bg-card/70"}`} />
        </span>
      ))}
      {ghost?.piece.cells.map(([r, c]) => (
        <span key={`g${r}-${c}`} className="absolute p-[1.5px]" style={place(ghost.row + r, ghost.col + c)}>
          <span className={`block size-full rounded-[18%] border-[3px] ${ghost.ok ? `border-lav-strong opacity-80 ${FILL[ghost.piece.colour]}` : "border-dashed border-suit-red"}`} />
        </span>
      ))}
      {game.last?.cleared.map((i) => (
        <motion.span
          key={`${game.moves}-${i}`} className="pointer-events-none absolute p-[1.5px]" style={place(Math.floor(i / SIZE), i % SIZE)}
          initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 0.3 }} transition={{ duration: 0.4, delay: ((Math.floor(i / SIZE) + (i % SIZE)) % 8) * 0.02 }}
        >
          <span className="block size-full rounded-[18%] bg-sun" />
        </motion.span>
      ))}
      {!!game.last?.lines && (
        <motion.p
          key={`p${game.moves}`} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-display text-4xl font-extrabold text-lav-text"
          initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -40 }} transition={{ duration: 0.9, ease: "easeOut" }}
        >
          +{game.last.points}
        </motion.p>
      )}
    </div>
  );
}

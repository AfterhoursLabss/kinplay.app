"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { PAINT, type Colour } from "@/lib/colours";
import { across, down, isAcross, lineStart, type GameState } from "./engine";

/** Space around the dots, in squares. */
const PAD = 0.3;
const LINE = 0.13;

/** The next line in a direction: arrow keys zigzag between horizontal and vertical lines, so every line can be reached. */
function step(n: number, line: number, dx: number, dy: number): number {
  const { row, col } = lineStart(n, line);
  if (isAcross(n, line)) {
    // Horizontal: the vertical lines around it hang from its two ends, above and below.
    const c = dx > 0 ? col + 1 : col;
    const r = dy < 0 || (dy === 0 && row === n - 1) ? row - 1 : row;
    return r < 0 || r > n - 2 ? line : down(n, r, c);
  }
  const c = dx < 0 || (dx === 0 && col === n - 1) ? col - 1 : col;
  return c < 0 || c > n - 2 ? line : across(n, dy > 0 ? row + 1 : row, c);
}

/**
 * The board. Each line's tap area is a diamond reaching to the middle of the squares beside it, so
 * the areas are as large as they can be without overlapping. `pending` is a tap still on its way to the host.
 */
export default function DotBoard({ game, colours, labels, names, colour, canDraw, pending = null, onDraw }: {
  game: Pick<GameState, "size" | "lines" | "boxes" | "last">; colours: Colour[]; labels: string[]; names: string[];
  /** Shown when hovering or focusing a free line, and on a pending one. */
  colour: Colour; canDraw: boolean; pending?: { line: number; seat: number } | null; onDraw: (line: number) => void;
}) {
  const { size: n, lines, boxes, last } = game;
  const m = n - 1;
  const [focus, setFocus] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const span = m + PAD * 2;

  function key(e: KeyboardEvent, line: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (canDraw && lines[line] === null) onDraw(line);
      return;
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const to = step(n, line, dir[0], dir[1]);
    setFocus(to);
    svg.current?.querySelector<SVGElement>(`[data-line="${to}"]`)?.focus();
  }

  return (
    <svg
      ref={svg} viewBox={`${-PAD} ${-PAD} ${span} ${span}`} role="group" aria-label={`Board of ${n} by ${n} dots. Use the arrow keys to move between lines.`}
      className="block w-full touch-manipulation select-none rounded-3xl border-2 border-line bg-card"
    >
      {boxes.map((seat, b) => {
        if (seat === null) return null;
        const x = b % m, y = Math.floor(b / m);
        return (
          <motion.g key={b} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 20 }}>
            <rect x={x} y={y} width={1} height={1} fill={PAINT[colours[seat]].soft} />
            <text
              x={x + 0.5} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={[0.52, 0.44, 0.34][Math.min(2, labels[seat].length - 1)]}
              className="pointer-events-none fill-night font-display font-extrabold" role="img" aria-label={`Row ${y + 1}, square ${x + 1}: ${names[seat]}`}
            >
              {labels[seat]}
            </text>
          </motion.g>
        );
      })}

      {lines.map((owner, line) => {
        const { row, col } = lineStart(n, line);
        const h = isAcross(n, line);
        const at = { x1: col, y1: row, x2: h ? col + 1 : col, y2: h ? row : row + 1 };
        const cx = (at.x1 + at.x2) / 2, cy = (at.y1 + at.y2) / 2;
        const waiting = owner === null && pending?.line === line;
        const seat = owner ?? (waiting ? pending.seat : null);
        const open = owner === null && !waiting && canDraw;
        const where = `${h ? "Horizontal" : "Vertical"} line, row ${row + 1}, column ${col + 1}`;
        return (
          <g
            key={line} data-line={line} role="button" tabIndex={line === focus ? 0 : -1} aria-disabled={!open}
            aria-label={seat === null ? where : `${where}, drawn by ${names[seat]}`}
            onClick={() => { if (open) onDraw(line); }} onKeyDown={(e) => key(e, line)} onFocus={() => setFocus(line)}
            className={`group outline-none ${open ? "cursor-pointer" : "!cursor-default"}`}
          >
            <polygon points={`${cx - 0.5},${cy} ${cx},${cy - 0.5} ${cx + 0.5},${cy} ${cx},${cy + 0.5}`} fill="transparent" />
            {seat === null ? (
              <>
                <line {...at} className="stroke-line" strokeWidth={0.045} strokeDasharray="0.07 0.09" strokeLinecap="round" />
                <line
                  {...at} stroke={PAINT[colour].base} strokeWidth={LINE} strokeLinecap="round"
                  className={`opacity-0 transition-opacity ${open ? "group-active:opacity-90 [@media(hover:hover)]:group-hover:opacity-60" : ""}`}
                />
              </>
            ) : (
              <>
                <line {...at} stroke={PAINT[colours[seat]].edge} strokeWidth={LINE + 0.05} strokeLinecap="round" />
                <motion.line {...at} stroke={PAINT[colours[seat]].base} strokeWidth={LINE} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.2 }} />
                {/* The newest line has a light core, so everyone can see what was just drawn. */}
                {line === last && <line {...at} className="stroke-white" strokeWidth={0.045} strokeLinecap="round" />}
              </>
            )}
            <line {...at} className="stroke-lav-text opacity-0 group-focus-visible:opacity-100" strokeWidth={0.06} strokeDasharray="0.02 0.12" strokeLinecap="round" />
          </g>
        );
      })}

      {Array.from({ length: n * n }, (_, i) => <circle key={i} cx={i % n} cy={Math.floor(i / n)} r={0.1} className="pointer-events-none fill-ink" />)}
    </svg>
  );
}

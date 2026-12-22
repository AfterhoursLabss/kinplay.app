"use client";
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { PAINT, type Colour } from "@/lib/colours";
import { neighbours } from "./engine";
import type { Shown } from "./useExplosions";

/** Where orbs sit in a cell, by how many there are. */
const SPOTS: [number, number][][] = [[], [[0, 0]], [[-0.15, 0], [0.15, 0]], [[-0.15, 0.11], [0.15, 0.11], [0, -0.15]], [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]];
const R = 0.19;

function Orb({ x, y, colour }: { x: number; y: number; colour: Colour }) {
  return (
    <>
      <circle cx={x} cy={y} r={R} fill={PAINT[colour].base} stroke={PAINT[colour].edge} strokeWidth={0.05} />
      <circle cx={x - 0.06} cy={y - 0.07} r={0.045} className="fill-white" opacity={0.8} />
    </>
  );
}

/**
 * The board. Grid lines take the colour of the player whose turn it is; each cell shows its owner's
 * initials next to the orbs. A cell one orb from exploding gently pulses. `pending` is a tap still
 * on its way to the host.
 */
export default function OrbBoard({ rows, cols, shown, colours, labels, names, canPlace, pending = null, onPlace }: {
  rows: number; cols: number; shown: Shown; colours: Colour[]; labels: string[]; names: string[];
  canPlace: (cell: number) => boolean; pending?: { cell: number; seat: number } | null; onPlace: (cell: number) => void;
}) {
  const near = neighbours({ rows, cols });
  const { owner, orbs, burst } = shown;
  const turn = colours[shown.seat];
  const [focus, setFocus] = useState(0);
  const svg = useRef<SVGSVGElement>(null);

  function key(e: KeyboardEvent, cell: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (canPlace(cell)) onPlace(cell);
      return;
    }
    const r = Math.floor(cell / cols), c = cell % cols;
    const to = { ArrowLeft: c > 0 ? cell - 1 : cell, ArrowRight: c < cols - 1 ? cell + 1 : cell, ArrowUp: r > 0 ? cell - cols : cell, ArrowDown: r < rows - 1 ? cell + cols : cell }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setFocus(to);
    svg.current?.querySelector<SVGElement>(`[data-cell="${to}"]`)?.focus();
  }

  return (
    <svg
      ref={svg} viewBox={`-0.06 -0.06 ${cols + 0.12} ${rows + 0.12}`} role="group" aria-label={`Board, ${rows} rows by ${cols} columns. Use the arrow keys to move between cells.`}
      className="block w-full touch-manipulation select-none"
    >
      <rect x={0} y={0} width={cols} height={rows} rx={0.22} className="fill-card" />
      {owner.map((seat, cell) => {
        const x = cell % cols, y = Math.floor(cell / cols), mass = near[cell].length;
        const bursting = burst?.cells.includes(cell) ?? false;
        const n = orbs[cell] - (bursting ? mass : 0);
        const open = canPlace(cell);
        const waiting = pending?.cell === cell;
        const spots = SPOTS[Math.min(4, Math.max(0, n))];
        return (
          <g
            key={cell} data-cell={cell} role="button" tabIndex={cell === focus ? 0 : -1} aria-disabled={!open}
            aria-label={`Row ${y + 1}, column ${x + 1}: ${seat === -1 || !n ? "empty" : `${n} of ${mass}, ${names[seat]}`}`}
            onClick={() => { if (open) onPlace(cell); }} onKeyDown={(e) => key(e, cell)} onFocus={() => setFocus(cell)}
            className={`cr-cell group outline-none ${open ? "cursor-pointer" : "!cursor-default"}`}
          >
            <rect x={x} y={y} width={1} height={1} fill={seat === -1 || !n ? "transparent" : PAINT[colours[seat]].base} fillOpacity={0.16} />
            <rect
              x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.14} fill={PAINT[turn].base}
              className={`opacity-0 transition-opacity ${open ? "group-active:opacity-40 [@media(hover:hover)]:group-hover:opacity-25" : ""}`}
            />
            {seat !== -1 && n > 0 && (
              <>
                {/* The position sits outside the animated groups: a CSS transform would replace it. */}
                <g transform={`translate(${x + 0.53} ${y + 0.54})`}>
                  <g key={`${n}-${seat}`} className="cr-pop">
                    <g className={n === mass - 1 && !burst ? "cr-loaded" : undefined}>{spots.map(([dx, dy], i) => <Orb key={i} x={dx} y={dy} colour={colours[seat]} />)}</g>
                  </g>
                </g>
                <text x={x + 0.07} y={y + 0.24} fontSize={0.2} className="pointer-events-none fill-ink font-display font-extrabold" aria-hidden="true">{labels[seat]}</text>
              </>
            )}
            {waiting && <g opacity={0.5} transform={`translate(${x + 0.53} ${y + 0.54})`}><Orb x={0} y={0} colour={colours[pending.seat]} /></g>}
            <rect x={x + 0.05} y={y + 0.05} width={0.9} height={0.9} rx={0.14} fill="none" strokeWidth={0.07} className="cr-focus stroke-lav-text opacity-0" />
          </g>
        );
      })}

      <g className="pointer-events-none transition-colors" stroke={PAINT[turn].base} strokeWidth={0.05} aria-hidden="true">
        {Array.from({ length: rows - 1 }, (_, i) => <line key={`r${i}`} x1={0} x2={cols} y1={i + 1} y2={i + 1} />)}
        {Array.from({ length: cols - 1 }, (_, i) => <line key={`c${i}`} y1={0} y2={rows} x1={i + 1} x2={i + 1} />)}
        <rect x={0} y={0} width={cols} height={rows} rx={0.22} fill="none" strokeWidth={0.1} />
      </g>

      {burst && (
        <g key={burst.wave} className="pointer-events-none" aria-hidden="true">
          {burst.cells.flatMap((cell) => near[cell].map((to) => {
            const x = cell % cols, y = Math.floor(cell / cols);
            const style = { "--dx": `${(to % cols) - x}px`, "--dy": `${Math.floor(to / cols) - y}px`, "--ms": `${burst.ms}ms` } as CSSProperties;
            return <g key={`${cell}-${to}`} className="cr-fly" style={style}><Orb x={x + 0.53} y={y + 0.54} colour={turn} /></g>;
          }))}
        </g>
      )}
    </svg>
  );
}

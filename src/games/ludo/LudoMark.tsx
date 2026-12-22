import { PAINT } from "@/lib/colours";

/**
 * Ludo's mark for the game header: a tiny board with four coloured yards and the centre's four
 * triangles. Same props as a Lucide icon, so `GameShell` can show it next to the title.
 * Like the game covers, it keeps its piece colours in both themes; the frame follows the text colour.
 */
export default function LudoMark({ size = 24, strokeWidth = 2, className, ...rest }: { size?: number; strokeWidth?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }) {
  const yards = [
    { x: 3.5, y: 3.5, c: PAINT.red },
    { x: 13.5, y: 3.5, c: PAINT.green },
    { x: 13.5, y: 13.5, c: PAINT.yellow },
    { x: 3.5, y: 13.5, c: PAINT.blue },
  ];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} {...rest}>
      <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="none" stroke="currentColor" strokeWidth={strokeWidth} />
      {yards.map(({ x, y, c }) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="7" height="7" rx="2" fill={c.base} stroke={c.edge} strokeWidth="1" />
          <circle cx={x + 3.5} cy={y + 3.5} r="1.5" fill="#FFFDF8" />
        </g>
      ))}
      <path d="M10.5 10.5 L12 12 L10.5 13.5 Z" fill={PAINT.red.base} />
      <path d="M10.5 10.5 L12 12 L13.5 10.5 Z" fill={PAINT.green.base} />
      <path d="M13.5 10.5 L12 12 L13.5 13.5 Z" fill={PAINT.yellow.base} />
      <path d="M10.5 13.5 L12 12 L13.5 13.5 Z" fill={PAINT.blue.base} />
    </svg>
  );
}

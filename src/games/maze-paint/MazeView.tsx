import type { Maze, Play } from "./engine";

/** Milliseconds the ball takes to cross one square. */
export const ROLL_MS = 32;
/** One paint colour per level, in turn. */
const PAINT = ["bg-pink", "bg-mint", "bg-sun", "bg-peach"];

/** The maze. Squares take their colour as the ball reaches them. */
export default function MazeView({ maze, play }: { maze: Maze; play: Play }) {
  const n = maze.size, painted = play.painted.filter(Boolean).length, paint = PAINT[(play.level - 1) % PAINT.length], pct = 100 / n;
  return (
    <div role="img" aria-label={`Maze, ${painted} of ${maze.open} squares painted`} data-ball={play.ball} className="relative aspect-square w-full overflow-hidden rounded-3xl border-4 border-lav bg-lav shadow-[0_6px_0_0_var(--line)]">
      <div className="grid size-full" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: `repeat(${n}, 1fr)` }}>
        {maze.walls.map((wall, i) => {
          const at = play.roll.indexOf(i);
          return wall
            ? <span key={i} className="shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(41,38,56,0.14)]" />
            : <span key={i} className={`border border-line/60 transition-colors duration-100 ${play.painted[i] ? paint : "bg-card"}`} style={at > 0 ? { transitionDelay: `${at * ROLL_MS}ms` } : undefined} />;
        })}
      </div>
      <span
        aria-hidden="true" className="absolute ease-linear [transition-property:left,top] motion-reduce:transition-none"
        style={{ width: `${pct}%`, height: `${pct}%`, left: `${(play.ball % n) * pct}%`, top: `${Math.floor(play.ball / n) * pct}%`, transitionDuration: `${(play.roll.length - 1) * ROLL_MS}ms` }}
      >
        <span className="absolute inset-[10%] rounded-full border-2 border-white bg-lav-strong shadow-[0_2px_4px_rgba(41,38,56,0.35)]">
          <span className="absolute left-[20%] top-[16%] size-[26%] rounded-full bg-white/70" />
        </span>
      </span>
    </div>
  );
}

import { ballOf, type Maze, type Play } from "./engine";

/** Milliseconds the ball takes to reach the next tile. */
const STEP_MS = 70;
/** One paint colour per level, in turn. */
const PAINT = ["bg-pink", "bg-mint", "bg-sun", "bg-peach"];

/** The maze, the painted tiles with the line through them, and the ball at the end of the line. */
export default function MazeView({ maze, play }: { maze: Maze; play: Play }) {
  const n = maze.size, ball = ballOf(play), painted = new Set(play.path), paint = PAINT[(play.level - 1) % PAINT.length], pct = 100 / n;
  return (
    <div role="img" aria-label={`Maze, ${painted.size} of ${maze.open} tiles painted`} data-ball={ball} className="relative aspect-square w-full overflow-hidden rounded-3xl border-4 border-lav bg-lav shadow-[0_6px_0_0_var(--line)]">
      <div className="grid size-full" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: `repeat(${n}, 1fr)` }}>
        {maze.walls.map((wall, i) => wall
          ? <span key={i} className="shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(41,38,56,0.14)]" />
          : <span key={i} className={`border border-line/60 transition-colors duration-100 ${painted.has(i) ? paint : "bg-card"}`} />)}
      </div>
      <svg viewBox={`0 0 ${n} ${n}`} className="absolute inset-0 size-full text-lav-strong" aria-hidden="true">
        <polyline points={play.path.map((i) => `${(i % n) + 0.5},${Math.floor(i / n) + 0.5}`).join(" ")} fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="0.16" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span
        aria-hidden="true" className="absolute ease-linear [transition-property:left,top] motion-reduce:transition-none"
        style={{ width: `${pct}%`, height: `${pct}%`, left: `${(ball % n) * pct}%`, top: `${Math.floor(ball / n) * pct}%`, transitionDuration: `${STEP_MS}ms` }}
      >
        <span className="absolute inset-[10%] rounded-full border-2 border-white bg-lav-strong shadow-[0_2px_4px_rgba(41,38,56,0.35)]">
          <span className="absolute left-[20%] top-[16%] size-[26%] rounded-full bg-white/70" />
        </span>
      </span>
    </div>
  );
}

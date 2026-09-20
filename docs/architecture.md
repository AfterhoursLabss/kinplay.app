# Architecture

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 (tokens in `src/app/globals.css`) |
| Motion | Framer Motion, wrapped in `MotionConfig reducedMotion="user"` |
| Fonts | Bricolage Grotesque (display) and DM Sans (body) via `next/font` |
| Backend / DB / auth | None |

> This Next.js version has breaking changes from older releases. Before using a Next API you're unsure of, read the matching guide in `node_modules/next/dist/docs/` (see `AGENTS.md`).

## Directory layout

```text
docs/                         Documentation (you are here)
  games/                      One doc per playable game
src/
  app/
    layout.tsx                Fonts, metadata, theme-init script
    globals.css               Design tokens (light + dark), base styles
    page.tsx                  Landing page composition
    play/<game-id>/page.tsx   One thin route per game
  components/
    landing/                  Landing-page sections (Hero, GameGrid, GameCard, ...)
    layout/                   Navbar, Footer, Logo, ThemeToggle, GameShell
    art/                      Decorative SVG: GameArt (game covers), Avatar
    motion/                   Reveal, Float, MotionRoot (Framer Motion helpers)
    game/                     UI shared by several games (PlayerSetup)
  games/
    <game-id>/
      index.ts                Re-exports the game's default component
      <GameName>.tsx          The game itself ("use client")
      <data>.ts               Game-specific content (word bank, questions, ...)
  data/
    games.ts                  Catalogue shown on the landing page
  lib/
    ui.ts                     Shared class strings (buttons, panel, input)
    random.ts                 randInt, pick, shuffle
```

**Rule of thumb:** anything used by exactly one game lives in that game's directory. Once a second game needs it, move it to `components/game/` or `lib/`.

## Routing

| Route | File | Notes |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Static landing page |
| `/play/<id>` | `src/app/play/<id>/page.tsx` | Server component: sets `metadata`, renders `GameShell` around the client game |

All routes are statically prerendered. Game pages are deliberately tiny:

```tsx
export default function Page() {
  return (
    <GameShell title="…" blurb="…">
      <TheGame />
    </GameShell>
  );
}
```

## Data flow

- `src/data/games.ts` is the single source for the catalogue (`Game[]`). Each entry has `status: "live" | "soon"`. `live` cards link to `href` (`/play/<id>`), `soon` cards render as non-clickable teasers.
- `GameGrid` accepts an optional `games` prop, so swapping the hardcoded array for an API later is a one-line change at the call site.
- Game content (words, questions, prompts) is TypeScript data next to the game. Nothing is fetched.
- There is no persistence. Refreshing a game resets it. Only the theme choice is stored (`localStorage["theme"]`).

## State and logic conventions

- Each game is one client component using `useState`, with a `phase`/step variable driving a small state machine (setup → play → result).
- **Randomness:** call `randInt` / `pick` / `shuffle` from `lib/random.ts` **inside event handlers**, never during render. The React purity lint rule rejects `Math.random()` in render.
- **Time:** wrap `Date.now()` in a module-level helper if a lint rule complains, and keep timers in `useEffect` (with cleanup) or `useRef`.
- Use `aria-live="polite"` for text that changes as the game progresses.

## Theming

The theme lives on `<html data-theme="light|dark">`. An inline script in `layout.tsx` sets it before first paint (saved choice, else system preference), so there's no flash. `ThemeToggle` flips the attribute and saves it. CSS variables switch values; Tailwind's `dark:` variant is bound to the same attribute. Full details in [design-system.md](design-system.md).

## Motion

- `MotionRoot` (in `components/motion/Reveal.tsx`) wraps the landing page in `MotionConfig reducedMotion="user"`. Framer Motion disables transform animations for users who prefer reduced motion.
- CSS motion uses `motion-safe:` / `motion-reduce:` variants.
- Keep motion subtle: hover lift, fade-rise on scroll, gentle floating decoration.

## Quality gates

Run before every commit:

```bash
npx tsc --noEmit
npm run lint
npm run build   # for larger changes
```

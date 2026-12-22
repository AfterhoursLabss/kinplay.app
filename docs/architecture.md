# Architecture

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 (tokens in `src/app/globals.css`) |
| Icons | `lucide-react` (only; see design-system.md) |
| Analytics | Firebase Analytics (GA4), see [analytics.md](analytics.md) |
| Motion | Framer Motion, wrapped in `MotionConfig reducedMotion="user"` |
| Fonts | Bricolage Grotesque (display) and DM Sans (body) via `next/font` |
| Backend / DB / auth | None, except online play: Firebase Realtime Database + anonymous auth, no server code ([online-play.md](online-play.md)) |

> This Next.js version has breaking changes from older releases. Before using a Next API you're unsure of, read the matching guide in `node_modules/next/dist/docs/` (see `AGENTS.md`).

## Directory layout

```text
docs/                         Documentation (you are here)
  games/                      One doc per playable game
public/                       Static assets: logo, favicons, social image (see below)
src/
  app/
    layout.tsx                Fonts, metadata, viewport, theme-init script
    globals.css               Design tokens (light + dark), base styles
    page.tsx                  Landing page composition
    play/<game-id>/page.tsx   One thin route per game
  components/
    landing/                  Landing-page sections (Hero, GameGrid, GameCard, ModeFilter, Backdrop, ...)
      nostalgia/              Kite (hero), BachpanCorner with Slate, OldTv and Lattu
    layout/                   Navbar, Footer, Logo, ThemeToggle, SoundToggle, ClickSounds, GameShell
    art/                      Decorative SVG: GameArt (game covers), Avatar
    motion/                   Reveal, Float, MotionRoot (Framer Motion helpers); Scroll.tsx: PinIn, Scribble, Parallax,
                              ScrollPath, ScrollProgress (scroll-triggered motion for the landing page)
    seo/                      JsonLd (structured data), GameInfo (per-game search copy), FaqList
    analytics/                AnalyticsProvider (page views), GameAnalytics (game_open/exit)
    online/                   Online play screens shared by every game: OnlineRoom (join, lobby, room bar),
                              OnlineButton, useInviteCode / invite (?room= links)
    game/                     UI shared by games: PlayerSetup, PlayerAvatar, Select, Segmented,
                              ProgressBar, TimerRing, TimerBar, ColourPicker, FeedbackSheet, Die (3D), ResultCard, Enter
  games/
    <game-id>/
      index.ts                Re-exports the game's default component
      <GameName>.tsx          The game itself ("use client")
      <data>.ts               Game-specific content (word bank, questions, ...)
  data/
    games.ts                  Catalogue shown on the landing page
    seo.ts                    Per-game search copy (title, intro, how-to, FAQ, related)
    collections.ts            Topic pages (/games/<slug>) and the home FAQ
  lib/
    catalogue.ts              liveGames, parsePlayers, livePlayerRange
    analytics.ts              track(event, params): Firebase Analytics, lazy-loaded
    firebase.ts               Firebase web config (env-overridable)
    site.ts                   Site name, tagline, description, URL (SEO constants)
    seo.ts                    gameMetadata, gameJsonLd, homeJsonLd, collectionMetadata, collectionJsonLd
    ui.ts                     button(variant, size), panel, input class strings
    random.ts                 randInt, pick, shuffle
    prng.ts                   Seeded random for pure game reducers (nextRandom, randomSeed)
    bestScore.ts              useBestScore: a personal best in localStorage
    colours.ts                Player colours and their fills: six (Ludo, Dots and Boxes) or all eight (Chain Reaction)
    useCountdown.ts           Milliseconds left until a deadline, for online timers
    initials.ts               Short unique labels from player names, for squares and orbs
    levels.ts                 Level ("Easy" | "Medium" | "Hard") shared by Imposter and Trivia Trail
    sessionHistory.ts         loadKeys/saveKeys/takeFresh: "never repeat within a session" helpers
    feedback.ts               Sound (Web Audio) and haptics: sfx.click (site-wide) and tap/flip/correct/wrong/win/boom/dice and more (games)
    online/                   Online play (see online-play.md): types.ts (OnlineGame contract), rooms.ts (Firebase),
                              host.ts (RoomHost runs a game on the host's phone)
```

**Rule of thumb:** anything used by exactly one game lives in that game's directory. Once a second game needs it, move it to `components/game/` or `lib/`.

## Brand assets and metadata

Assets live in `public/`. `public/logo.svg` is the source of truth for the logo mark; the PNGs are rendered from it.

| File | Use |
| --- | --- |
| `logo.svg` | Logo mark. Used by `components/layout/Logo.tsx` and as the SVG favicon |
| `logo.png` | 512×512 transparent PNG of the mark |
| `icon-192.png` | 192×192 PNG icon (PWA / Android) |
| `apple-touch-icon.png` | 180×180 on the cream background (iOS home screen) |
| `favicon.ico` | 48×48 legacy favicon |
| `og.png` | 1200×630 home cover (Open Graph and Twitter), made by `npm run og` |
| `og/<game-id>.png` | 1200×630 cover for each playable game, made by `npm run og` |

`src/app/layout.tsx` wires these into `metadata` (title template `%s | Kinplay`, description, keywords, robots, icons, Open Graph, Twitter card) and `viewport.themeColor` (cream). Game pages get their metadata and JSON-LD from `lib/seo.ts`. The manifest, `robots.txt` and `sitemap.xml` are generated from `src/app/`. Everything SEO-related, including the `npm run og` cover generator, is documented in [seo-and-metadata.md](seo-and-metadata.md).

Set `NEXT_PUBLIC_SITE_URL` to the production origin (see `.env.example`). Without it the build tries the host's own variables (Vercel, Netlify, Render, ...) and otherwise falls back to localhost, which breaks link previews. Details and the `npm run check:social` checker are in [seo-and-metadata.md](seo-and-metadata.md).

To change the logo, edit `logo.svg`, re-render the PNGs at the sizes above, and run `npm run og` to refresh the covers.

## Routing

| Route | File | Notes |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Static landing page |
| `/play/<id>` | `src/app/play/<id>/page.tsx` | Server component: sets `metadata`, renders `GameShell` around the client game |

All routes are statically prerendered. Game pages are deliberately tiny (title in the shell, description in `metadata`):

```tsx
export default function Page() {
  return (
    <GameShell title="…">
      <TheGame />
    </GameShell>
  );
}
```

## Data flow

- `src/data/games.ts` is the single source for the catalogue (`Game[]`). Each entry has `status: "live" | "soon"` and `modes` (`online`, `local` = several people on one device, `computer`, `solo`), which drive the home page "How do you want to play?" filter (`components/landing/ModeFilter.tsx`, combined with the category chips in `GameGrid`) and the "Online" badge on cards. Add `"online"` when a game gets an online mode. `live` cards link to `href` (`/play/<id>`), `soon` cards render as non-clickable teasers.
- `src/lib/catalogue.ts` exposes `liveGames` (status `live`), `parsePlayers` and `livePlayerRange`. Anything that should only feature playable games builds on it.
- **Sharing:** each live game card has a `ShareButton` (native share sheet, else copy link) pointing at `/play/<id>`, whose metadata and cover are that game's own.
- **Hero shelf:** the floating cards in `Hero.tsx` are the live games, not a fixed list. They start with the first three and swap one card every ~3.6s so every live game gets shown (the loop is skipped under reduced motion; the first render is deterministic, so there is no hydration mismatch). Making a game live adds it to the rotation automatically.
- `GameGrid` accepts an optional `games` prop, so swapping the hardcoded array for an API later is a one-line change at the call site.
- Game content (words, questions, prompts) is TypeScript data next to the game. Nothing is fetched.
- There is no persistence. Refreshing a game resets it. Only the theme choice is stored (`localStorage["theme"]`).

## State and logic conventions

- Each game is one client component using `useState`, with a `phase`/step variable driving a small state machine (setup → play → result).
- **Feedback:** call `sfx.*` from event handlers (browsers need a user gesture before audio starts). Sounds are synthesised, so there are no audio assets. Mute state lives in `localStorage["sound-muted"]` and is read with `useSyncExternalStore`.
- **Randomness:** call `randInt` / `pick` / `shuffle` from `lib/random.ts` **inside event handlers**, never during render. The React purity lint rule rejects `Math.random()` in render.
- **Time:** wrap `Date.now()` in a module-level helper if a lint rule complains, and keep timers in `useEffect` (with cleanup) or `useRef`.
- Use `aria-live="polite"` for text that changes as the game progresses.

## Theming

The theme lives on `<html data-theme="light|dark">`. An inline script in `layout.tsx` sets it before first paint (light by default; dark only if the visitor chose it with the toggle, which is remembered in `localStorage`; the system colour scheme is ignored), so there's no flash. `ThemeToggle` flips the attribute and saves it. CSS variables switch values; Tailwind's `dark:` variant is bound to the same attribute. Full details in [design-system.md](design-system.md).

## Motion

- `MotionRoot` (in `components/motion/Reveal.tsx`) wraps the landing page in `MotionConfig reducedMotion="user"`. Framer Motion disables transform animations for users who prefer reduced motion.
- CSS motion uses `motion-safe:` / `motion-reduce:` variants.
- Keep motion subtle: hover lift, fade-rise on scroll, gentle floating decoration.

## Known dev-console warnings

- **"A tree hydrated but some attributes … didn't match"** listing `bis_skin_checked` / `bis_register`: caused by a browser extension (Bitdefender and similar) that adds attributes to the DOM before React hydrates. It is not an app bug and only shows in development. `<html>` and `<body>` carry `suppressHydrationWarning`, but nested elements can't be silenced, so test in a private window or disable the extension for `localhost` to get a clean console.
- `<html data-scroll-behavior="smooth">` is set because the page uses CSS `scroll-behavior: smooth` (Next needs the attribute to handle route transitions correctly).

## Quality gates

Run before every commit:

```bash
npx tsc --noEmit
npm run lint
npm run build   # for larger changes
```

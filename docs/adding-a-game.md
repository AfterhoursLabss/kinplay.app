# Adding a game

Follow this checklist for every new game. The game is not done until the docs are.

## 1. Plan

- **Understand the rules first, then put them in a pure engine.** Put all game logic in `src/games/<id>/engine.ts` as plain functions with no React, and import only with relative paths so it can be compiled and tested on its own. The screen should only draw state and call the engine.
- **Test the engine before building the screen.** Put the tests next to the engine as `<name>.test.ts` (`node:test` + `node:assert`); `npm test` compiles every `src/**/*.test.ts` with `tsconfig.test.json` and runs them (see `src/games/page-wars/engine.test.ts`). Write rule tests (each rule, edge cases, invalid input, no mutation) and a fuzz/simulation run that asserts invariants after every step. Then test the screen in a real browser with controlled dice/seeds, and compare what is on screen with an independently written model of the rules. Check the game visually in both themes: a test that only reads the DOM cannot tell if something is drawn at zero size.
- Keep reducers pure: use `lib/prng.ts` (a seed in state) instead of `Math.random`.

- One device, pass-and-play unless a backend exists (see [app-context.md](app-context.md)).
- Pick a kebab-case id, e.g. `word-nest`. It becomes the folder name, route and doc name.
- Design mobile first, using the [design system](design-system.md) only.

## 2. Create the game directory

```text
src/games/word-nest/
  index.ts          export { default } from "./WordNest";
  WordNest.tsx      "use client" component
  words.ts          content, if any
```

- Reuse the shared pieces: `PlayerSetup`/`cleanNames`, `PlayerAvatar`, `Select`, `Segmented`, `ProgressBar`, `FeedbackSheet`, `Enter`, `button()`/`panel` from `lib/ui.ts`, `sfx` from `lib/feedback.ts`, and `lib/random.ts`.
- Choose one Lucide icon for the game and pass it to `GameShell` (it shows next to the title in the header). Don't repeat it at the top of the game screen.
- Follow the "Game feel" rules in the [design system](design-system.md#game-feel): centred stage, big primary action, progress, instant feedback, sound and haptics.
- Every button comes from `button()` (3D style). Dropdowns use `Select`, never a bare `<select>`.
- Randomness only in event handlers ([architecture.md](architecture.md#state-and-logic-conventions)).
- Support light and dark by using tokens, not raw colours.

## 3. Add the route

`src/app/play/word-nest/page.tsx`:

```tsx
import type { Metadata } from "next";
import { Puzzle } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import JsonLd from "@/components/seo/JsonLd";
import WordNest from "@/games/word-nest";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("word-nest");

export default function Page() {
  return (
    <>
      <JsonLd data={gameJsonLd("word-nest")} />
      <GameShell title="Word Nest" icon={Puzzle}>
        <WordNest />
      </GameShell>
    </>
  );
}
```

## 4. Register it in the catalogue

In `src/data/games.ts`: set (or add) the entry with `status: "live"`, `href: "/play/word-nest"` and its `modes` (`online`, `local`, `computer`, `solo`). New games need an `art` kind: add a scene to `src/components/art/GameArt.tsx` and to the `ArtKind` union.

## 4b. Online play (recommended for multiplayer games)

Give it a "Play online with friends" mode with the shared online layer: an `online.ts` (`OnlineGame`), a `PlayOnline.tsx` (`OnlineRoom`), the `OnlineButton` under Start, and `"online"` in its `modes`. No database rules change is needed. Steps in [online-play.md](online-play.md#adding-online-play-to-a-game).

## 5. Analytics

Pass `gameId` to `GameShell` (it sends `game_open` and `game_exit`). Call `track("game_start", { game_id, replay, ...options })` when a round starts and `track("game_end", { game_id, ...outcome })` when it reaches its results, using `start(replay = false)` so "Play again" is flagged as a replay. Never send player names. Add the game's parameters to the tables in [analytics.md](analytics.md).

## 6. Cover image and SEO

Wrap the page in `<GamePhaseProvider>` (from `@/lib/gamePhase`) around `GameShell` and `GameInfo`, and call `useGamePhase(isSetup)` once near the top of the game component with an expression for "the setup screen is showing" (e.g. `screen === "setup"` or `!tiles`) — this hides the About/FAQ text while playing and resets scroll when the game starts. See `docs/seo-and-metadata.md`.

Add an entry for the game in `src/data/seo.ts` (page title, meta description, other names people search for, keywords, an intro paragraph, how-to steps, 3 to 5 FAQ answers and related game ids). Write it from what the game really does. `gameMetadata` reads it, and the page renders it below the game with `<GameInfo id="<id>" />` (place it after `</GameShell>`). Also add the game to the `games` list of any matching topic in `src/data/collections.ts`. The sitemap, `llms.txt` and footer pick the game up automatically. Then generate its social cover with `npm run og` (dev server running) and commit `public/og/<id>.png`. See [seo-and-metadata.md](seo-and-metadata.md).

## 7. Document it

Create `docs/games/word-nest.md` using the template below, and add a row to the games table in [docs/README.md](README.md). Update any other doc the change touches.

## 8. Verify

```bash
npx tsc --noEmit && npm run lint && npm run build
```

Then play it through at phone width (390px) in **both** themes. Check: the header stays at the top, the game is centred, buttons feel pressable, nothing overflows horizontally, and the dropdown chevron is inset.

## 9. Commit and push

One commit per logical change, then push (see `CLAUDE.md`).

## Game doc template

```markdown
# <Game name>

- **Route:** `/play/<id>`
- **Players:** N–M, single device
- **Category:** Party | Strategy | Trivia | Casual | Multiplayer
- **Code:** `src/games/<id>/`

## Concept
One paragraph: what it is and why it's fun.

## How to play
Numbered steps a player would follow.

## Options
Every setup choice and its default.

## Interaction and feel
How it responds: transitions, feedback, rewards, sound.

## Flow / state machine
Phases and transitions.

## Content
Where the data lives, its shape, how to add more.

## Files
Each file and its responsibility.

## Edge cases and decisions
Anything non-obvious.

## Ideas / future
```

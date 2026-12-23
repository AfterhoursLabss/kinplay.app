@AGENTS.md

# Kinplay App: project rules

Kinplay App is the installable version of the Kinplay website: the same games as Android, iOS, Windows, Mac and Linux apps. Read [docs/app.md](docs/app.md) first, then [docs/README.md](docs/README.md), which indexes everything below.

## Always follow these

1. **Use the app theme.** All UI, including every game, uses the pastel design system and the tokens in `src/app/globals.css` (see [docs/design-system.md](docs/design-system.md)). No raw hex, no new palettes, no `bg-white`. Every screen must work in **both light and dark**.
2. **Mobile first.** Design and test at ~390px wide first, then scale up with `sm:`/`md:`/`lg:`. Tap targets ≥ 44px, no horizontal overflow.
3. **Keep the file structure clean.** Each game lives in its own directory `src/games/<game-id>/` with its component, data and `index.ts`. Landing sections go in `components/landing/`, chrome in `components/layout/`, shared game UI in `components/game/`, helpers in `lib/`. See [docs/architecture.md](docs/architecture.md).
4. **Update the docs with every change.** If code changes behaviour, structure, design tokens or content, update the affected file in `docs/` in the same change.
5. **New game → new doc.** Create `docs/games/<game-id>.md` (template in [docs/adding-a-game.md](docs/adding-a-game.md)), add it to the table in `docs/README.md`, add its how-to-play copy to `src/data/seo.ts`, and follow the full checklist in `docs/adding-a-game.md`.
6. **Icons come from `lucide-react` only.** No emojis, no unicode arrows/symbols (→ ← ✓ ♥ ★) and no hand-drawn icons in the UI; they look generic. Prefer no icon to a decorative arrow. Exceptions: the logo, game cover art and avatars. See the Icons section of [docs/design-system.md](docs/design-system.md).
7. **Buttons are 3D and games feel like Duolingo.** Build every button with `button()` from `src/lib/ui.ts` (never hand-rolled classes) and use `Select`/`Segmented` for choices (no bare `<select>`). Each game keeps the pinned header, centres its content, and gives instant feedback (progress, feedback sheet, sound/haptics via `sfx`). See "Buttons" and "Game feel" in [docs/design-system.md](docs/design-system.md).
8. **Commit after each change.** One commit per logical change, checks below first. Push only when asked.

## Before every commit

```bash
npm run typecheck && npm run lint   # both must pass; add `npm run build` for larger changes
```

Play any changed game through in the browser at phone width in both themes.

## Conventions

- **Offline first.** Everything except "Play online with friends" must work with no internet: no runtime fetches, CDN scripts or remote fonts.
- Navigate with `Link` or `router.push`, never a plain `<a>` to a page. Links for other people come from `publicUrl()` in `src/lib/native.ts`; platform checks live only there.
- Pinned elements clear the notch with `--safe-top` / `--safe-bottom`.
- No backend server of our own. Game data is hardcoded in the frontend (`src/data/games.ts`, `src/games/<id>/…`). The one exception is online play (games with a "Play online with friends" mode), which uses Firebase Realtime Database and anonymous sign-in with the rules in `database.rules.json`; see [docs/online-play.md](docs/online-play.md).
- Call randomness (`lib/random.ts`) only inside event handlers, never during render.
- Every clickable element already plays a click sound via `ClickSounds` (no per-button code needed). Games use `sfx.*` in their handlers; a widget that plays its own sound on `pointerdown` needs `data-sfx="off"`. See "Sound" in [docs/design-system.md](docs/design-system.md).
- Track meaningful interactions with `track()` from `src/lib/analytics.ts` (never send player names or other personal data). A new game must send `game_start` and `game_end`. Every event is listed in [docs/analytics.md](docs/analytics.md); keep it in sync.
- Prefer existing shared pieces (`PlayerSetup`, `GameShell`, `lib/ui.ts`) over new ones.
- Accessibility: semantic HTML, visible focus, don't rely on colour alone, `aria-hidden` on decoration, respect reduced motion.
- Commit messages: conventional style (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`).

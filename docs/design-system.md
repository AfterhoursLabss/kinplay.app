# Design system

Every screen, including every game, uses this system. Do not introduce off-theme colours, fonts or component styles.

## Principles

- **Soft pastel + playful editorial.** Cream background, dark text, lavender for primary actions, small amounts of pink / mint / yellow / peach for personality.
- **Not** dark-gaming, neon, cyberpunk, glassy, or heavily gradient.
- Generous radii, pill tags, subtle borders, soft shadows.
- The page must still look good with decoration removed.

## Colour tokens

Defined in `src/app/globals.css`. Use the Tailwind names, never raw hex (exceptions: SVG artwork, which keeps fixed pastel fills in both themes, and the paper and 12 pens of Scribble drawings in `games/scribble/palette.ts`, which must look the same for every player).

### Brand fills (same in both themes)

| Token | Hex | Use |
| --- | --- | --- |
| `lav` | `#8B7CF6` | Decorative lavender fills, panels |
| `lav-strong` | `#6D5DE8` | **Primary buttons and active states** (white text passes AA; plain `lav` does not) |
| `pink` | `#FFB7C5` | Accent |
| `mint` | `#A8D8C8` | Accent, "correct" |
| `sun` | `#FFD98E` | Accent, highlights |
| `peach` | `#FFCBA4` | Accent |
| `night` | `#292638` | Text that sits on pastel/lavender fills in either theme |

### Theme-aware tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `cream` | `#FFF9F3` | `#1E1B2E` | Page background |
| `card` | `#FFFFFF` | `#2A2641` | Cards and panels |
| `ink` | `#292638` | `#F1EEFA` | Body text |
| `muted` | `#777384` | `#B3AFC8` | Secondary text |
| `line` | `#ECE4DA` | `#433E61` | Borders |
| `lav-text` | `#6D5DE8` | `#C0B6FF` | Lavender text, links, focus ring |
| `lav-soft` / `pink-soft` / `mint-soft` / `sun-soft` / `peach-soft` | pastel tints | deep muted tints | Soft backgrounds, tag pills |
| `suit-red` | `#D6456B` | `#FF9AB1` | Hearts and diamonds on playing cards only (readable on `card` in both themes) |

Rules of thumb:

- Card surfaces: `bg-card`. Never `bg-white`.
- Inverse elements (dark chip on light page, light chip on dark page): `bg-ink text-cream`.
- White text only on `lav-strong` buttons. Text on pastel fills or the lavender CTA panel uses `text-night`.
- Hover for lavender text: `hover:text-lav-text`.

## Dark theme

- `<html data-theme="dark">` swaps the CSS variables. Tailwind `dark:` targets the same attribute (`@custom-variant dark` in `globals.css`).
- Icons that differ per theme use `dark:hidden` / `hidden dark:block`, so no JavaScript state is needed.
- Dark tints are lifted and lavender-leaning (plum, teal, amber) rather than near-black, so dark mode still feels soft and pastel, not "gaming". Avoid warm, low-lightness browns.
- Game artwork (`GameArt`, `Avatar`) intentionally stays light pastel on dark cards.
- Check every new screen in both themes.

## Typography

- Headings: `font-display` (Bricolage Grotesque), usually `font-extrabold tracking-tight`.
- Body: default sans (DM Sans).
- In-world handwriting (Page Wars only): **Kalam** (`src/games/page-wars/font.ts`, applied through `--font-kalam` on the game's desk). Use it for things written inside the game world (book pages, sheets, callouts), never for site chrome or buttons.
- Large, short, high-contrast. Lots of whitespace.

## Shape language

Large radii (`rounded-3xl`, `rounded-[2rem]`), pill tags and buttons (`rounded-full`), subtle 1px `border-line`, soft shadows only on cards.

## Scrapbook feel (landing page)

The landing page should feel like a well-loved scrapbook: paper, tape and things pinned to a board, with motion that reacts to scrolling. Same colours and fonts as everywhere else.

- **Backdrops by section** (`components/landing/Backdrop.tsx`, styles in `globals.css`). Wrap a section in `<Backdrop kind=…>` in `app/page.tsx`:

  | Kind | Look | Used for |
  | --- | --- | --- |
  | `paper` | Static crumpled paper: two grey textures lit from different angles (`public/textures/crumpled-paper*.svg`), the second laid over at 35 %; strength `--crease-opacity` (0.55 light, 0.28 dark) | Hero only |
  | `graph` | Graph paper | Why Kinplay |
  | `pinboard` | Dotted pinboard | Game grid |
  | `gingham` | Checked tablecloth | Bachpan corner |
  | `confetti` | Soft pastel dots | Together |
  | `ruled` | Notebook lines with a pink margin | How it works |
  | `index` | Index-card lines | FAQ |

  Non-hero backdrops fade in as the section scrolls into view and fade out at their top and bottom edges, so sections blend. Patterns draw with `--pattern` (the line colour, softened in dark mode) and the soft tints. The crumpled texture is high-contrast grey: it multiplies onto the cream in light mode (flat areas stay near white so the cream stays warm), and in dark mode it is inverted and screened so creases show as soft light lines with no grey haze. Tape (`--tape-opacity`) and paper shadows (`--paper-shadow`) are also toned per theme. Each backdrop wrapper clips horizontal overflow so tilted cards can never cause sideways scrolling.
- **Indian childhood nostalgia** (`components/landing/nostalgia/`):
  - `Kite`: a patang over the hero on a string wound from a charkhi (spool) in the hero's bottom-right corner. **With a mouse** it follows the pointer (measured on pointer events only, size cached with a ResizeObserver, loop paused off screen by an IntersectionObserver), tilts as it's pulled, and drifts in a lazy loop when left alone. **On phones and tablets** (touch) it's a fixed string and a kite that bobs with a CSS animation (`kp-kite-bob`), so nothing runs per frame. Decorative (`aria-hidden`, ignores clicks); still under reduced motion.
  - `BachpanCorner` (on the `gingham` tablecloth backdrop) holds three taped toy cards:
    - `Slate`: a pati to draw on in chalk (canvas, finger or mouse), with "अ आ इ" and "1 2 3" faintly written, and a **Wipe the slate** button.
    - `OldTv`: a box TV with rabbit ears and a channel knob. Each channel is a live game (its `GameArt` with scanlines); changing channel shows a burst of static; **Watch it, play it** opens the game.
    - `Lattu`: drawn in 3D (stripes are computed each frame as bands wrapping round the body's profile, only the front half shows; shading, highlight and a top cap seen from above). Press and hold to wind the string (a meter fills), let go to throw: a longer wind (plus any flick) spins longer, with a random ±18 % so no two throws match, about 4 to 10 s. Fast spins blur the stripes together; as it slows it wobbles and precesses, then topples. Remembers your longest spin.
  - The toy art keeps fixed pastel fills and dark outlines (`night`) so it reads the same in both themes. First use of each sends `toy_play`.
- **Paper and tape** (`globals.css`): `.paper` is a card with a lifted paper shadow; `.tape` is a strip of washi tape with torn ends, coloured with `--tape` (a pastel fill). Game cards, the hero cards (as polaroids), the Why Kinplay cards and the How it works sticky notes use them.
- **Scroll motion** (`components/motion/Scroll.tsx`):
  - `PinIn`: drops in from well above with a big spin and lands at a slight `tilt`, like a card being pinned up. Cards use a set of small angles so neighbours differ.
  - `Scribble`: wraps a word in a heading; a marker underline draws itself when it scrolls into view.
  - `Parallax`: decoration that moves slower than the page.
  - `ScrollPath`: a dotted path that draws as you scroll (joins the How it works steps; vertical on phones).
  - `ScrollProgress`: a pastel crayon line across the top of the page.
  - `RevealHeading`: section headings whose words rise in one by one (pass a `<Scribble key=…>` as a child to keep it whole).
  - `SlideIn` (Why Kinplay cards, alternating sides), `FlipIn` (How it works notes fold down from the top), `GrowIn` (the final call to action grows and straightens, scroll-linked).
  - Hero (scroll-linked): the headline lifts and fades as you scroll away, and the three photo cards fan apart.
  - Together (scroll-linked): the four people fly in from the corners and settle around the game.
- Keep the page light: decorations that loop forever use CSS keyframes, not JavaScript (`Float` is the CSS `kp-float` animation; the lattu's frame loop only runs while it's winding or spinning). All of it respects reduced motion (`MotionConfig reducedMotion="user"`, `useReducedMotion` for scroll-linked values, and the crease animation stops).

## Shared UI (`src/lib/ui.ts`)

| Export | Use |
| --- | --- |
| `button(variant, size, extra)` | The way to build any button (see above) |
| `btnPrimary` / `btnGhost` | Shorthands for `button("primary")` / `button("ghost")` |
| `panel` | Rounded card container for a game screen |
| `input` | Text input |

Other shared components: `GameShell` (game page chrome), `Stat` (a small labelled number, inside a `<dl>`), `PlayerSetup` (name list editor), `ThemeToggle`, `Logo`.

## Mobile first

- Write the base classes for a **~390px wide phone**, then add `sm:` / `md:` / `lg:` for larger screens. Game screens stay in a single centred column even on desktop.
- Tap targets at least 44px high (the `md` button is 48px). Put the main action where a thumb reaches it.
- Use `min-h-dvh` (not `vh`) so mobile browser toolbars don't cut the layout, and respect `env(safe-area-inset-bottom)` for bottom-fixed UI.
- Single-column layouts by default; grids expand at `sm:`.
- No horizontal page overflow. Horizontally scrollable strips (like the category filter) are contained.
- Primary actions are large, full-width on phones where it helps.
- Test at 390×800 before anything else.

## Navigation

- **Landing navbar:** a floating pill, 56px tall. Below `md` it shows only the logo, theme toggle and a menu button (the "Play Now" button in the bar appears from `sm`). The menu opens as a separate rounded panel under the bar (icon rows plus a full-width Play Now), never inside the pill, so the pill keeps its shape. It closes on Escape, an outside tap, or choosing a link. Checked from 320px up.
- **Game header:** back button (square 3D, top-left), the game's Lucide icon next to its title (centred), sound and theme toggles (right). The icon lives in the header only; game screens do not repeat it. Don't give the back button `w-fit` or it collapses; it is a fixed `size-10`.
- Don't put a button's display utility (`hidden`, `flex`) on the same element as `button()`, since it already sets `inline-flex`. Hide a wrapper instead.

## Icons

- Use **`lucide-react`** for every icon (arrows, controls, status, game symbols). Import the specific icon (`import { Play } from "lucide-react"`), size it with `size`/`className`, and keep the default stroke style.
- **No emojis and no unicode symbol characters** (arrows, checks, hearts, stars) in UI text, and no hand-drawn one-off icons. They read as generic and inconsistent.
- Decorative icons get `aria-hidden` (Lucide does this by default); icons that carry meaning need an `aria-label` or adjacent text.
- Prefer no icon over a decorative arrow on a button. Primary CTAs are plain text.
- Exceptions: the brand logo (`public/logo.svg`), the game cover illustrations in `components/art/GameArt.tsx`, the avatar faces, and a game's own header mark when no Lucide icon fits (Ludo's mini board, `games/ludo/LudoMark.tsx`). These are illustrations, not UI icons.
- `GameShell`'s `icon` takes a Lucide icon or a component with the same props (`HeaderIconProps`: `size`, `strokeWidth`, `className`, `aria-hidden`). Draw such a mark on a 24×24 grid with its frame in `currentColor` so it follows the header's text colour in both themes.

## Buttons (3D, Duolingo-style)

Every button has a solid "edge" beneath its face and sinks into it when pressed, so a tap feels physical.

- Never hand-roll button classes. Use `button(variant, size, extra)` from `src/lib/ui.ts`.
  - Variants: `primary` (lavender), `ghost` (outlined card), `ink`, `mint` (correct), `pink` (wrong).
  - Sizes: `sm`, `md`, `lg`, `xl` (`xl` is the big primary action on game screens).
- Custom pressables (tiles, pads, chips) add `btn-3d` and set `--edge` (edge colour) and `--depth` (thickness), e.g. `btn-3d [--depth:4px] [--edge:var(--lav-edge)]`.
- Edge tokens: `--lav-edge`, `--mint-edge`, `--pink-edge`, `--line`.
- Buttons are `rounded-2xl` (filter chips are `rounded-full`). Text is bold, sentence case.
- The press effect is a small translate and is kept under reduced motion; only the transition is shortened.

## Form controls

- **Dropdowns:** use `components/game/Select.tsx`. Pass `options` as `{ value, label }`. It opens our own list (arrow keys, Escape and tapping outside work; it opens upwards when there is little room below) instead of the phone's or browser's picker. Never use a native `<select>`.
- **Small option sets** (lives, board size, questions each): use `Segmented` chips instead of a dropdown.
- Toggles use `role="switch"`.

## Game feel

Games should feel like Duolingo: chunky, bright, instant, and rewarding.

- **Layout:** the shell pins a compact header (back, title, sound, theme) to the top; on desktop it spans the page (up to `max-w-6xl`) so the controls sit at the edges. The game is centred in the remaining space, in a `max-w-lg` column on phones that grows to `max-w-2xl` from `md`. Board and table games pass `wide` for a `max-w-3xl` column; a board game with a side panel on laptops (Ludo, Bingo, Dots and Boxes, UNO, Scribble, Hangman, Sudoku, Block Puzzle, Maze Paint) passes `wide="xl"`, which widens to `max-w-5xl` from `lg`. Games that fill the screen (Fast Fingers, Slice the Fruit) pass `stretch`.
- **One idea per screen.** Big type, one primary action full-width at the bottom of the content.
- **Progress:** show a `ProgressBar` for anything with steps (questions, pairs, players).
- **Feedback:** answers get an immediate colour change plus a bottom `FeedbackSheet` (mint = correct, pink = wrong) with a Continue button. Wrong answers shake, correct ones pop.
- **Results replace the board.** When a game ends, render a `ResultCard` (`components/game/ResultCard.tsx`) *instead of* the board and controls, in the same place, not underneath them. It takes a title, subtitle, optional standings and a list of actions.
- **Dice** are real 3D cubes (`components/game/Die.tsx`): set `value` and bump `rollKey` together and it tumbles to that face. Pips are thick (22% of a face). Ludo has its own die (`games/ludo/Dice.tsx`): it rests face-on so the number is clear, tumbles in 3D when rolled, and you tap the die itself to roll, as in the board game apps people know.
- **Rewards:** streak/combo chips (Lucide `Flame`), star ratings, trophy on the results screen.
- **Avatars:** `PlayerAvatar index={i}` gives each player a consistent face and colour.
- **Sound and haptics:** `sfx.*` from `lib/feedback.ts` (synthesised, no assets). Call it from event handlers. The header's sound toggle mutes it.
- **Transitions:** wrap each screen in `<Enter key={...}>` so it pops in (about 200ms). Keep everything under 300ms.

## Sound

- **Site-wide click sounds.** `components/layout/ClickSounds.tsx` (mounted once in the root layout) plays a soft click for every button, link, chip, tab, `summary` and `select` on every page, not just in games. Toggles and pressed/unpressed controls (`role="switch"`, `aria-pressed`) get a single softer tone. Plain text, disabled controls and `aria-disabled` elements are silent.
- **No double sounds.** Games play their own sounds with `sfx.*` inside their handlers. `lib/feedback.ts` records when a game sound played, and the global listener (which runs after React's handlers) stays quiet if one just did. Controls a game does not score (e.g. `Segmented`, add/remove player) fall back to the site click.
- **Opt out.** Put `data-sfx="off"` on a widget that reacts on `pointerdown` and plays its own sound (the Fast Fingers pads do), so the later `click` doesn't add a second sound.
- **Mute.** The sound toggle is in the landing navbar and the game header; the choice is remembered (`localStorage["sound-muted"]`). Muting silences everything, and unmuting plays a confirmation tick.
- Click sounds are sound only (no vibration); the game sounds also vibrate on phones.
- The listener reads `event.composedPath()` because controls that swap their icon on click (menu, sound toggle) detach the clicked element before the document listener runs.

## Interaction

- Every clickable element shows a pointer cursor; disabled ones show `not-allowed`. This is set globally in `globals.css` (Tailwind preflight otherwise resets buttons to the default cursor), so new buttons need no extra class.

## Accessibility

- Semantic landmarks, one `h1` per page.
- Visible focus ring (global `:focus-visible` uses `lav-text`).
- Don't rely on colour alone (e.g. correct/wrong answers also show ✓ / ✗; tiles have glyphs).
- Decorative SVG/emoji get `aria-hidden="true"`.
- Respect `prefers-reduced-motion`.
- Live updates use `aria-live="polite"`.

## Launch animation (splash)

On the first page load of a browser session, `components/layout/Splash.tsx` plays the Kinplay logo animation over the page: the two blobs start on opposite sides (lavender left, pink right), pass through each other and swap sides, then come back to their own places. While they return, the dark dot drops in from the top of the screen and lands in the middle just as they arrive, with a small squash. It is about 3.6 seconds long and then fades out.

- It is pure CSS (the `splash` block in `globals.css`), so it plays and hides without JavaScript. The page underneath is still server-rendered, so crawlers see the content.
- The inline script in `app/layout.tsx` sets `data-splash="off"` after the first visit of a session (`sessionStorage`), so navigating or reloading does not replay it. Reduced-motion users never see it.
- Edit the timings in `globals.css` only. `npm run brand:loader` renders the same CSS to `brand/kinplay-loader.mp4` and `.gif` (add `-- dark` for the dark background variant, files ending `-dark`). It needs `ffmpeg` and Chrome. Re-run it after any animation change.

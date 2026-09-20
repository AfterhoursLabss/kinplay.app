# Design system

Every screen, including every game, uses this system. Do not introduce off-theme colours, fonts or component styles.

## Principles

- **Soft pastel + playful editorial.** Cream background, dark text, lavender for primary actions, small amounts of pink / mint / yellow / peach for personality.
- **Not** dark-gaming, neon, cyberpunk, glassy, or heavily gradient.
- Generous radii, pill tags, subtle borders, soft shadows.
- The page must still look good with decoration removed.

## Colour tokens

Defined in `src/app/globals.css`. Use the Tailwind names, never raw hex (exception: SVG artwork, which keeps fixed pastel fills in both themes).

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
- Large, short, high-contrast. Lots of whitespace.

## Shape language

Large radii (`rounded-3xl`, `rounded-[2rem]`), pill tags and buttons (`rounded-full`), subtle 1px `border-line`, soft shadows only on cards.

## Shared UI (`src/lib/ui.ts`)

| Export | Use |
| --- | --- |
| `btnPrimary` | Main action (lavender, white text) |
| `btnGhost` | Secondary action (outlined) |
| `btn` | Base for custom buttons |
| `panel` | Rounded card container for a game screen |
| `input` | Text input |

Other shared components: `GameShell` (game page chrome), `PlayerSetup` (name list editor), `ThemeToggle`, `Logo`.

## Mobile first

- Write the base classes for a **~390px wide phone**, then add `sm:` / `md:` / `lg:` for larger screens.
- Tap targets at least 44px high (`min-h-11` / `min-h-12`).
- Single-column layouts by default; grids expand at `sm:`.
- No horizontal page overflow. Horizontally scrollable strips (like the category filter) are contained.
- Primary actions are large, full-width on phones where it helps.
- Test at 390×800 before anything else.

## Icons

- Use **`lucide-react`** for every icon (arrows, controls, status, game symbols). Import the specific icon (`import { Play } from "lucide-react"`), size it with `size`/`className`, and keep the default stroke style.
- **No emojis and no unicode symbol characters** (arrows, checks, hearts, stars) in UI text, and no hand-drawn one-off icons. They read as generic and inconsistent.
- Decorative icons get `aria-hidden` (Lucide does this by default); icons that carry meaning need an `aria-label` or adjacent text.
- Prefer no icon over a decorative arrow on a button. Primary CTAs are plain text.
- Exceptions: the brand logo (`public/logo.svg`), the game cover illustrations in `components/art/GameArt.tsx`, and the avatar faces. These are illustrations, not UI icons.

## Interaction

- Every clickable element shows a pointer cursor; disabled ones show `not-allowed`. This is set globally in `globals.css` (Tailwind preflight otherwise resets buttons to the default cursor), so new buttons need no extra class.

## Accessibility

- Semantic landmarks, one `h1` per page.
- Visible focus ring (global `:focus-visible` uses `lav-text`).
- Don't rely on colour alone (e.g. correct/wrong answers also show ✓ / ✗; tiles have glyphs).
- Decorative SVG/emoji get `aria-hidden="true"`.
- Respect `prefers-reduced-motion`.
- Live updates use `aria-live="polite"`.

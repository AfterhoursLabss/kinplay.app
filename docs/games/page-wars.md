# Page Wars

- **Route:** `/play/page-wars` (dev-only character sheet: `/play/page-wars/sprites`)
- **Players:** 2 on one phone, 1 against the computer, or 2 online on their own phones
- **Category:** Strategy
- **Code:** `src/games/page-wars/`
- **Original spec:** [page_wars_spec.md](page_wars_spec.md)

## Concept

The notebook game from the last bench. One player is **Odd** (1 3 5 7 9), the other **Even** (0 2 4 6 8), and every digit is a stick-figure character. Flip the handbook open and **read your own side**: Even reads the left page (always even), Odd the right page (always odd). The last digit of your page picks one of your characters, which gets its next part. Once a character has its doodle gun it must **load 3 bullets** (one per hit on its digit); with the gun full, every hit fires one bullet at one of the other side's characters, and once all 3 are spent it has to load 3 again. Scribble out all of theirs to win.

## How to play

1. On the cover tap **Play** (or **Continue the last game**, **House rules**, **How to play**, **Play online with friends**).
2. Choose **Pass & play** or **Vs computer** (Easy or Normal), names, and who is Odd (**Coin toss** by default). Odd flips first.
3. Tap **Flip!** (lavender on Odd's turn, pink on Even's, matching each side's tape), tap the book, or press Space/Enter. The book opens with a riffle; your page (left for Even, right for Odd) gets a pencil circle, its last digit pulses, and the other page dims.
4. That digit's character draws its next part in pencil (head, face, body, hands, legs, gun). A taken-down character's digit (or, in a quick game, an unused one) wastes the turn.
5. An armed character loads one bullet per hit (shown as three dots under it). With all 3 loaded it fires on each hit: the other side's living characters get a crosshair. Tap one (or use the arrow keys and Enter). It's hit with a dashed pencil shot and "PEW!", scribbled out, and its face turns X_X.
6. Take down all of the other side's characters to win: the winner's sheet gets an "Excellent!" teacher stamp and a gold star, and the school bell rings.

## Rules (fixed)

| Step | Stage | Drawn |
| --- | --- | --- |
| 1 | Head | head outline (plus the character's hair, cap, crown...) |
| 2 | Face | eyes, nose, mouth (Shunya's specs) |
| 3 | Body | torso |
| 4 | Hands | both arms and hands |
| 5 | Legs | both legs and feet |
| 6 | Gun | a childlike doodle gun: armed |

- **Bullets:** a gun holds 3 (`MAGAZINE`). Each hit on an armed character loads one (`load` result) until it is full (`ready`); then each hit fires one (`shoot`, with `left`), until it is empty and must load 3 again. Loading passes the turn like drawing a part. Games saved before bullets existed start with an empty gun.
- Dead is dead. The shooter picks any living enemy, even a half-drawn one. The shooter picks any living enemy, even a half-drawn one. Win = all of the other side's characters are down.
- **Whose page:** in every book, left pages are even and right pages odd, so Even reads the left page and Odd the right page of the spread the book falls open at. Every flip therefore picks one of the flipper's own characters. `pickPage(seed, side)` draws the digit first (exactly 1 in 5 for each of the side's digits) and then a random page of that side ending in it, so the book still opens anywhere and every character has the same chance. The seed lives in state (`lib/prng.ts`), so games replay. (The original spec read one circled page for both players and wasted the turn on the other side's digit; this was changed at the product owner's request so it plays like the classroom game.)

## Options

| Option | Values | Default |
| --- | --- | --- |
| Mode | Pass & play, Vs computer | Pass & play |
| Computer | Easy (random target), Normal (loaded guns first, then guns still loading, then the most drawn) | Normal |
| Who is Odd? | Coin toss, Player 1 is Odd, Player 1 is Even | Coin toss |
| Quick game (house rule) | 3 characters each: Odd 1 3 5, Even 0 2 4; Even's 6 and 8 and Odd's 7 and 9 waste the turn | Off |
| Bonus turn (house rule) | Taking down an enemy character gives another flip | Off |
| Fast mode | Shorter riffle and pauses | Off |

## Online

Two people, each on their own phone: **Play online with friends** on the cover, create a room, share the code. The host sets the two house rules. Seats are shuffled, so it's a coin toss who is Odd. The host's phone flips; the shuffle **seed never leaves the host** (the public view has `seed: 0`), so nobody can work out the next page. Each phone plays the riffle and only then shows the result. 30 s per decision (6 s when a phone has dropped off), plus 2.5 s for the animation; when time runs out the host flips for you or picks a random target. Shared rooms and rules: [online-play.md](../online-play.md).

## The book

`handbook.ts` builds all 240 pages of **"The Official Handbook of Page Wars"** as data (`BookPage`: number, chapter, template, title, body, data). About sixty pages are written by hand: title, dedication, contents, How to Play (with stage and digit diagrams), Meet the Characters (one per digit), Strategy Tips, House Rules, The Odds Corner (game length measured by simulation: usually 50 to 70 flips), Kinplay Games (from the catalogue, so new games appear automatically), Hall of Fame (local stats), an index and the back cover. The rest cycle character diaries, tips, odds facts, teacher remarks and game blurbs, so no page is blank. Templates: `title`, `text`, `character`, `tip`, `diagram`, `doodle`, `platform-game`, `stats`.

## Characters

Ten original kids, one per digit (`crew.ts`): Shunya (specs), Ekka (spiky hair), Dugga (pigtails), Teja (school cap), Chowka (headband), Panchu (mohawk), Chakka (curly hair), Satto (paper crown), Atthu (pom-pom beanie), Navu (big bow). Odd's are drawn in "blue pen" (`lav-text`), Even's in "red pen" (`suit-red`), with shapes as well as colour telling them apart.

## Interaction and feel

- **Desk:** a wooden school desk (pastel peach planks) with an eraser and a sharpener lying about; everything in-world uses the **Kalam** handwriting font (`font.ts`, loaded only here; site chrome keeps the platform fonts).
- **Book:** CSS 3D (`Book.tsx`): hardcover with a cloth spine, page-block edge, ribbon bookmark, tilted towards you. It **rests closed** (centred, cover up, "Tap to open" before the first flip). A flip closes it if it's open, then opens it: the book slides to the middle, the cover swings over to the left, 10 leaves (5 in fast mode) riffle past and slow down, and it lands on the spread holding the page. The page number is then circled in pencil, in the owner's pen colour (blue for an odd digit, red for even), and its last digit pulses. Reduced motion: quick fades.
- **Characters:** `Doodle.tsx` draws each new part stroke by stroke (`pathLength`), with an SVG displacement filter for a slight pencil wobble. Takedowns: a hard scribble plus X_X eyes.
- **Sheets:** `Sheet.tsx`: ruled notebook paper with a red margin, spiral holes and tape; the active side has a highlight **and** a "Your turn" / "Pick a target" label; slots show the digit, the stage reached, and once armed three bullet dots (pencilled in as they load, red once the gun is full and firing) plus tally marks for kills. **Both sheets are always visible** (stacked and compact on phones, side by side on wide screens), so every drawing is seen as it happens; the character the last flip drew on glows with a "new!" label.
- **Callout and log:** a sticky note with the result in plain words ("Page 147 ends in 7. Satto (7) gets a face!", "Page 46 ends in 6. That's Even's number (even), so Odd's turn is wasted.", "In a quick game only 0 to 5 are used, so ... turn is wasted."), also announced in a live region; a "Last 10 flips" sticky note.
- **Sound** (`lib/feedback.ts`, muted with the site toggle): `riffle`, `pencil`, `pew`, `scribble`, `bell` (school bell on a win), plus the usual taps.
- **Keyboard:** Space/Enter flips; arrow keys move between targets, Enter shoots.
- **Saving:** an unfinished local game is kept in `localStorage` (`page-wars-game`) and offered as **Continue the last game**; Hall of Fame stats (`page-wars-stats`: games, wins by side, fastest human win) show on page 76 of the book.

## Flow

```text
cover → setup → [flip: riffle → settle → circle] → wasted | build | armed | load | shoot → choose target → takedown → (win?) → next turn
```

The engine applies a flip immediately; the screen keeps the previous state until the book settles, and blocks input while it animates.

## Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules: `newGame`, `pickPage`, `flip`, `applyPage`, `chooseTarget`, `isGameOver` (pure, seeded, serializable) |
| `engine.test.ts` | 17 tests: ownership, stage order, wasted turns, loading 3 bullets and reloading, shooting, dead characters, win, both house rules, each side reading its own page, no mutation, bad input, 100k-flip fairness per side (20% per digit), replay, AI, 400 simulated games, all 240 book pages, game length |
| `ai.ts` | `pickTarget` (Easy / Normal) |
| `crew.ts` | The ten characters (names, looks, bios) |
| `handbook.ts` | The 240-page book as data |
| `Doodle.tsx` | A character at any stage, drawing itself; takedown scribble |
| `Book.tsx` | The 3D book, riffle, page templates, pencil circle |
| `Sheet.tsx` | A player's notebook sheet, targets, PEW |
| `parts.tsx` | Desk, closed book, switches, result wording (shared by both modes) |
| `PageWars.tsx` | Cover, setup, game, win; computer turns; saving |
| `online.ts`, `PlayOnline.tsx` | Online mode |
| `font.ts` | Kalam handwriting font |
| `src/app/play/page-wars/page.tsx`, `sprites/page.tsx` | Route, dev-only character sheet |

## Edge cases and decisions

- Odd always flips first; the coin toss decides who is Odd.
- The computer's "fastest win" doesn't count in the Hall of Fame.
- 3D is plain CSS transforms (no WebGL), so it stays light on low-end phones.

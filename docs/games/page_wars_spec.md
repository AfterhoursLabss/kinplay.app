# Page Wars — Game Blueprint

> Build spec for adding a new game to our existing game platform.
> Working title: **Page Wars** (rename freely).
> A digital remake of the childhood notebook game where you flip open a book, read the page number, and use its last digit to draw, arm, and fight with your characters.

---

## 0. Before you write any code

1. **Explore the existing platform first.** Find:
   - The tech stack (framework, styling system, state management, routing, build tooling).
   - How existing games are registered, routed, and listed (game registry, lobby, cards, thumbnails).
   - Shared design tokens: colors, fonts, spacing, radii, shadows, buttons, modals, sound handling, settings.
   - Any shared components for player names, turn indicators, scoreboards, win screens, multiplayer/rooms.
2. **Reuse, don't reinvent.** Page Wars must feel like part of the platform. Use the platform's tokens and components, and add a *nostalgic layer* on top (section 5) rather than a separate design system.
3. Summarize what you found and propose a file plan before implementing.

---

## 1. Core concept

- Two players: **Odd** and **Even**.
  - Odd owns digits **1, 3, 5, 7, 9**.
  - Even owns digits **0, 2, 4, 6, 8**.
- Each digit is **one character**, so each player has **5 characters**.
- On your turn you flip open the book. The **last digit of the page number** decides what happens.
- If the digit belongs to you, that character advances one step.
- If the digit belongs to your opponent, **your turn is wasted**. Nothing happens for anyone, and play passes.

---

## 2. Rules (canonical)

### 2.1 Character stages (fixed order, no skipping)

| Step | Stage  | What gets drawn |
|------|--------|-----------------|
| 1    | Head   | Head outline |
| 2    | Face   | Eyes, nose, mouth |
| 3    | Body   | Torso |
| 4    | Hands  | Both arms + hands |
| 5    | Legs   | Both legs |
| 6    | Gun    | A doodle gun in the hand |
| 7+   | Shoot  | Character can now take down enemies |

A character becomes **armed** after step 6. Each later hit on an armed character's digit is a **shot**.

### 2.2 Shooting
- When your armed character's digit comes up, you choose **one living enemy character** (at any stage, even half-drawn) and take it down.
- A taken-down character is **scribbled out** (pencil cross-out animation) and stays dead.
- If a dead character's digit comes up later, the turn is wasted for its owner.

### 2.3 Turns
- Players alternate turns. One flip per turn.
- No bonus turns by default (see options).

### 2.4 Winning
- The first player to take down **all 5** enemy characters wins.
- Safety valve: if neither player has any armed **and** living characters that can still progress… (this can't actually happen, since living characters can always progress, so no draw rule is needed unless options change this).

### 2.5 How the page number is chosen (important)
In a real book, left pages are always even and right pages are always odd. Reading a fixed side would rig the game. In our book:
- A **random page** between 2 and the last page is chosen uniformly.
- The book animates open to the spread that contains that page.
- The chosen page is marked by a **thumb / pencil circle** around its page number. That is the page that counts.
- Result: every last digit 0–9 has an equal 10% chance, so Odd and Even are perfectly fair.
- Use a seedable RNG so games can be replayed and tested.

### 2.6 Defaults that need confirming (implement as configurable options)
These weren't fully settled. Implement them with the defaults below and expose them in a "House Rules" settings panel:

| Option | Default | Alternatives |
|--------|---------|--------------|
| Dead characters | Stay dead | Can be redrawn from step 1 |
| Shots per gun | Unlimited (shoots every time its digit comes up) | One shot, then must redraw gun |
| Target choice | Shooter chooses | Random enemy |
| Characters per player | 5 | 3 (quick game: Odd uses 1/3/5, Even uses 0/2/4; other digits = wasted turn) |
| Bonus turn on own digit | Off | On |

---

## 3. Game modes

1. **Pass & Play** (same device, 2 players). Required.
2. **vs Computer**. Required. The AI only makes one decision (which enemy to shoot):
   - Easy: random target.
   - Normal: shoot the enemy closest to being armed (armed enemies first, then most steps completed).
3. **Online** — only if the platform already supports rooms/multiplayer. Reuse that system; the game state must be fully serializable for it. Otherwise out of scope.

---

## 4. Screens & flow

1. **Title / Cover**: the closed 3D book on a school desk. Title is handwritten on the cover. Buttons: Play, House Rules, How to Play, Back to platform.
2. **Setup**: player names (reuse platform component), choose who is Odd/Even (or coin toss), mode, house rules.
3. **Game screen**
   - **Center:** the 3D book.
   - **Left sheet:** Odd player's notebook page with 5 character slots labelled 1, 3, 5, 7, 9.
   - **Right sheet:** Even player's notebook page with slots 0, 2, 4, 6, 8.
   - The active player's sheet is highlighted. Turn indicator says e.g. "Riya's turn (Odd)".
   - Big **"Flip!"** button. Also allow clicking/dragging the book's page edge, plus the Space key.
   - **Result callout** after each flip: "Page 147 → 7 → Character 7 gets a Face!" / "Page 82 → 2 → Not yours. Turn wasted." / "Page 53 → 3 → Character 3 fires! Choose a target."
   - Target selection: enemy characters become clickable with a crosshair cursor. Dead ones are disabled.
   - **Move log** in a small sticky note or margin: last ~10 flips.
4. **Win screen**: the winner's sheet with a gold star sticker / "Excellent!" teacher stamp. Buttons: Rematch, Change rules, Back to platform.

### Turn state machine
```
IDLE → FLIPPING → RESOLVING →
   ├─ WASTED        → NEXT_TURN
   ├─ BUILD_STEP    → NEXT_TURN
   ├─ ARMED (gun)   → NEXT_TURN
   └─ SHOOT → CHOOSING_TARGET → TAKEDOWN → (WIN? → GAME_OVER) → NEXT_TURN
```
Block input during FLIPPING/RESOLVING animations. Support a "fast mode" toggle that shortens animations.

---

## 5. Visual direction: nostalgic notebook

Keep the platform's tokens (brand colors, fonts for UI chrome, buttons, modals). Layer on top:

- **Desk background**: a soft wooden school desk texture, maybe with a few faint pencil scratches and a rubber eraser and sharpener lying around as decoration.
- **Player sheets**: ruled notebook paper (blue lines, red margin line), slightly off-white and grainy, with a small torn edge or spiral holes. A strip of tape at the corners.
- **Characters**: drawn in **pencil/ballpoint doodle style**. Use hand-drawn SVG paths animated with stroke-dashoffset so each new part looks like it's being drawn live. Add slight wobble/jitter so lines aren't perfect.
- Each of the 10 characters gets a small personality variation (hair, hat, cap, specs, pigtails, etc.) so they're distinguishable. All original designs, no existing characters.
- **Takedown**: an aggressive pencil scribble over the character, plus a small "X_X" face swap.
- **Gun**: a simple childlike doodle gun, cartoonish and not realistic. Shots are a dashed pencil line with a "PEW!" in comic handwriting.
- **Handwriting font** for in-world text (labels, callouts, page content), e.g. a free Google font like *Patrick Hand*, *Kalam*, or *Gochi Hand* (Kalam suits an Indian school-notebook feel). UI chrome keeps the platform font.
- **Sound** (respect platform sound settings/mute): page-flip rustle, pencil scratch while drawing, eraser rub/scribble for takedowns, a soft "pew", a school-bell chime on win.
- Subtle paper grain overlay; avoid heavy filters that hurt readability.

---

## 6. The 3D book

### 6.1 Implementation
- If the platform already uses **three.js / react-three-fiber**, build the book there.
- Otherwise use **CSS 3D transforms** (`perspective`, `transform-style: preserve-3d`, `rotateY` on page leaves, `backface-visibility`). That's lighter and easier to style with page HTML content.
- Book look: hardcover with a cloth spine, worn corners, visible page-block thickness on the edges, a ribbon bookmark.
- Resting state: book open, slightly tilted toward the viewer on the desk.

### 6.2 Flip animation
- On flip, several pages riffle quickly (thumb-flip feel, 0.8–1.5 s), slowing down and settling on the target spread.
- Only the final spread needs full content rendered. In-between riffle pages can be lightweight textured leaves with faint lines of "text".
- After settling, the counted page number gets a hand-drawn circle around it, and its last digit pulses.
- Honor `prefers-reduced-motion`: replace the riffle with a quick fade to the spread.

### 6.3 Page count
- The book has a fixed length, e.g. **240 pages** (configurable). Page 1 is the title page. Pages 2–240 are eligible for flips.

---

## 7. Book content (every page has real content)

The book is in-world: **"The Official Handbook of Page Wars"** (and of the platform). Every page shows a header, body content, and a page number footer. Content must be **about the game or the platform only**.

### 7.1 Chapters (example structure)
1. **Title page & dedication** ("To everyone who got caught playing this in the last bench").
2. **How to Play**: the rules, spread over several pages with doodle diagrams.
3. **Meet the Characters**: one page per character (0–9), each with an invented name, a short quirky bio, and its doodle.
4. **Strategy Tips**: e.g. which enemy to shoot first, how the odds work (each digit is 10%).
5. **House Rules**: describes each option from 2.6.
6. **The Odds Corner**: fun probability facts about the game.
7. **About the Platform**: the other games on the platform, each with a short blurb. Pull names/descriptions from the platform's game registry if available instead of hardcoding.
8. **Hall of Fame**: optional, shows local stats (games played, wins by Odd vs Even, fastest win).
9. **Doodle pages & notes**: margin scribbles, "Do not open in class" warnings, fake teacher remarks.
10. **Index & back cover blurb**.

### 7.2 Generating 240 pages
- Write content as structured data (JSON/TS), not hardcoded markup. For example:
  ```ts
  type BookPage = {
    number: number;
    chapter: string;
    template: 'title' | 'text' | 'character' | 'tip' | 'diagram' | 'doodle' | 'platform-game' | 'stats';
    title?: string;
    body?: string;      // short paragraphs
    data?: Record<string, unknown>;
  };
  ```
- Hand-write about 40–60 unique pages. Fill the rest by cycling templates (tips, doodle pages, character "diary entries", platform game blurbs) with variations, so no page is ever blank and repetition isn't obvious.
- Keep text short per page (it's read at a glance after a flip). The page header shows the chapter name.

---

## 8. Data model (suggested)

```ts
type Side = 'odd' | 'even';
type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = nothing drawn … 5 = legs, 6 = armed
type Character = { digit: number; owner: Side; stage: Stage; alive: boolean; kills: number };

type FlipResult =
  | { kind: 'wasted'; page: number; digit: number }
  | { kind: 'build'; page: number; digit: number; newStage: Stage }
  | { kind: 'armed'; page: number; digit: number }
  | { kind: 'shoot'; page: number; digit: number; target?: number }
  | { kind: 'dead-character'; page: number; digit: number };

type GameState = {
  seed: string;
  options: HouseRules;
  players: Record<Side, { name: string; isAI: boolean }>;
  turn: Side;
  characters: Character[];   // 10 entries, or 6 in quick mode
  log: FlipResult[];
  phase: 'idle' | 'flipping' | 'resolving' | 'choosing-target' | 'game-over';
  winner?: Side;
};
```

- Put all game logic in a **pure, framework-free module** (`engine.ts`): `flip(state, rng)`, `chooseTarget(state, digit)`, `isGameOver(state)`. The UI only renders state and dispatches actions.
- Persist an in-progress game to local storage (wrapped in try/catch) so a refresh doesn't lose it.

---

## 9. Accessibility & responsiveness

- Full keyboard play: Space/Enter to flip, arrow keys + Enter to choose a target.
- Screen-reader live region announcing each result ("Page 147. Digit 7. Character 7 drew its face.").
- Don't rely on color alone for whose turn it is. Use labels and position too.
- **Mobile layout**: book on top, the two player sheets as tabs or stacked below. Tap the book to flip.
- Ensure 3D doesn't tank performance on low-end phones. Fall back to 2D page turns if needed.

---

## 10. Testing

- Unit-test the engine:
  - Digit ownership (0 belongs to Even).
  - Stage progression is strictly ordered and stops at armed.
  - Opponent's digit → wasted turn, no state change except turn.
  - Shooting removes exactly one living enemy. Dead characters can't act.
  - Win detection.
  - Every house-rule option.
  - RNG fairness: over 100k seeded flips, each digit lands at ~10%.
- A simple visual check: render every character at every stage, side by side (a dev-only "sprite sheet" route).

---

## 11. Acceptance criteria

- [ ] Game appears in the platform's game list/lobby like other games, using existing styles.
- [ ] Pass & Play and vs Computer are fully playable start to finish.
- [ ] 3D book opens to a random page with a satisfying riffle. The counted page is clearly circled.
- [ ] Every page in the book has readable game- or platform-related content.
- [ ] Characters draw themselves stroke by stroke in fixed order: head → face → body → hands → legs → gun.
- [ ] Shooting, target selection, and scribble-out takedown all work. The winner is declared after all 5 enemies are down.
- [ ] House Rules options work and are explained in the book.
- [ ] Respects mute and reduced motion. Works on mobile and desktop.
- [ ] Engine tests pass.

---

## 12. Suggested build order

1. Engine + tests (no UI).
2. Bare-bones UI: 2D placeholder book, character slots, log. Prove the full loop works.
3. Character doodle SVGs + draw-on animation.
4. 3D book + flip animation + page circle.
5. Book content data + page templates.
6. Nostalgic styling pass, sounds, win screen.
7. vs Computer, house rules panel, persistence.
8. Mobile, accessibility, performance polish.
9. Platform integration (registry, thumbnail, routes) and final QA.

## 13. Out of scope (for now)
- More than 2 players.
- Online play, unless the platform already has rooms.
- Custom character drawing by players.
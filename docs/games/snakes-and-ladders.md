# Snakes & Ladders

- **Route:** `/play/snakes-and-ladders`
- **Players:** 2–4 on one shared phone, or 2–4 online on their own phones (computer players can fill seats)
- **Category:** Multiplayer
- **Code:** `src/games/snakes-and-ladders/`

## Concept

The classic race to square 100. Roll a die, move that many squares, climb ladders and slide down snakes. First to reach 100 wins.

## How to play

1. Enter 2–4 player names and choose the rules.
2. Everyone starts off the board. On your turn tap **Roll**; the token walks square by square.
3. Landing on the **bottom of a ladder** climbs to its top. Landing on a **snake's head** slides down to its tail.
4. Reach 100 first to win.


## Online

2–4 players, each on their own phone. Tap **Play online with friends**, **Create a room** and share the code; friends tap **Join**. In the lobby the host sets the two rule switches and can add up to 3 **computer players** (they just roll; there are no decisions in this game). Seats are random.

- The host's phone rolls and works out the move. Every phone then plays the same animation (die tumble, step-by-step walk, ladder or snake jump), timed from the roll's server time so all phones move in step. The result only counts once the animation has finished.
- Each person has 20 s to roll (5 s if their phone has dropped off); after that the die is rolled for them.
- The game ends when someone reaches 100; the host can take everyone **Back to lobby**.

Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 2–4 | 2 |
| Exact roll to finish | On: you must land exactly on 100, a bigger roll is wasted. Off: any roll that reaches or passes 100 wins. | On |
| Roll again on a 6 | On: a six gives another roll, and **three sixes in a row lose the turn** (no move). | On |

## The board

10×10, numbered in a zig-zag starting at the bottom left: row 1 runs left to right (1–10), row 2 right to left (11–20), and so on up to 100 at the top left. Every square touches the next one, so the path is continuous.

| Ladders (bottom → top) | Snakes (head → tail) |
| --- | --- |
| 1→38, 4→14, 9→31, 21→42, 28→84, 36→44, 51→67, 71→91, 80→92 | 16→6, 47→26, 49→11, 56→53, 62→19, 64→60, 87→24, 93→73, 95→75, 98→78 |

This is the classic layout with one change: **no ladder reaches 100 (or even 99)**. The last square has to be earned by walking onto it, so a lucky ladder can never win the game outright.

## Logic

All rules are in `src/games/snakes-and-ladders/engine.ts` (pure functions, no UI):

- `squareToCell(n)` gives the board position of a square (used for drawing).
- `resolveMove(pos, roll, rules)` returns the walking `path`, the square it `landed` on, the `final` square after any snake or ladder, and a `kind` (`plain`, `ladder`, `snake`, `blocked`, `win`, `lost-turn`).
- `applyRoll(state, roll)` returns the new game state (turn passes, positions, roll counts, winner) plus whether the same player rolls again. It never mutates its input.
- Snake/ladder tables never chain (no tail or top is another start), so one landing resolves in one jump.
- With exact finish on, a roll that would pass 100 is `blocked`: the token stays put and the turn passes.

## Flow

```text
setup → roll (dice tumble) → reveal → walk square by square → [ladder/snake jump] → commit → next turn / win
```

The engine result is computed the instant you roll. The UI then plays it back as a timeline of steps (`reveal` 650 ms, `walk` 190 ms per square, `jump` 520 ms, `commit` 450 ms). Only at `commit` is the game state updated, so the turn indicator and player list never run ahead of the animation. The Roll button is disabled while an animation is playing.

## Content

None. The board layout is the `LADDERS` / `SNAKES` tables in `engine.ts`; the drawing is in `Board.tsx` (grid, snakes and ladders as SVG, numbers on top so they stay readable).

## Interaction and feel

- A real 3D `Die` (`components/game/Die.tsx`) tumbles on both axes, hops, and lands on the number rolled, with thick pips. The token starts moving once the die has landed.
- **When someone wins, the win card replaces the whole play area** (board, player chips and roll button) and shows the final standings.
- The player chips use one column per player (two per row on phones), so names are never squeezed. On desktop the board grows to fit the screen (up to 42 rem, limited by the viewport height).
- Tokens are coloured to match each player's avatar. When several tokens share a square they are spread out; the current player's token has a ring.
- Messages announce every result ("Ladder! Player 2 climbs from 4 to 14."), in a polite live region.
- Sounds: a soft tick per step, a chime on a ladder, a buzz on a snake, a fanfare on winning.

## Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules, board tables, `applyRoll` |
| `Board.tsx` | Grid, numbers, snakes and ladders drawing, token colours, `TokenBoard` (board plus tokens, shared by both modes) |
| `SnakesAndLadders.tsx` | Setup, animation timeline, turn UI, win screen |
| `index.ts` | Re-export |
| `src/app/play/snakes-and-ladders/page.tsx` | Route |
| `online.ts` | `snlOnline`: the online game (host rolls, animation timing, computer players, turn timer) |
| `PlayOnline.tsx` | Online screen: board, players, die, results |

Shared: `components/game/Die.tsx`, `PlayerSetup`, `PlayerAvatar`.

## Testing notes

- **Engine:** 184 checks: board geometry (every square distinct, consecutive squares always neighbours), table validity (ladders go up and none reaches 100, snakes go down, nothing chains), hand-worked moves (ladders including 80→92 which climbs without winning, snakes, exact finish, blocked overshoot, 99+1), the three-sixes rule, a winning six, and 16,000 simulated games across all four rule combinations that all terminate with exactly one winner on 100.
- **UI:** with the dice controlled in the browser, four full games (2, 3 and 4 players, exact finish and six-again on and off) were played at accelerated speed. After every roll the token positions on screen were compared with a separately written model of the rules: no mismatches, and each game ended on the win screen.

## Edge cases and decisions

- Tokens off the board sit in "Start" and appear on the board after their first move.
- A blocked six (exact finish) does not move the token; it still counts as the roll.
- The board uses the theme colours; ladders take the text colour so they show in dark mode.

## Ideas

- Computer players, custom boards, "snakes bite two squares extra" variants.

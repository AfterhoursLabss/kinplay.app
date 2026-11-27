# Snake

- **Route:** `/play/snake`
- **Players:** 1, or 2–8 online in a race on their own phones
- **Category:** Casual
- **Code:** `src/games/snake/`

## Concept

The arcade classic. Steer a snake around a 15×15 board to eat apples. Every apple adds one segment and one point, and every few apples the snake gets faster. The game ends if you hit a wall (in Solid mode) or your own body. Beat your best score.

## How to play

1. Choose a speed and wall mode, then tap **Play**.
2. Tap the board (or press any arrow key) to start.
3. Steer with a **swipe** on the board, the **on-screen arrows** (touch devices), or the **arrow keys / WASD**.
4. Eat the pink apples. Pause with the pause button, **Space** or **P**.


## Online

**Snake race** for 2–8 players, each on their own phone. Tap **Play online with friends**, **Create a room** and share the code; friends tap **Join**. The host picks the speed and walls.

- After a 3-2-1 countdown everyone plays their own snake at the same time, **starting from the same board** (shared random seed; apples then appear wherever each board allows).
- A live leaderboard above the board shows everyone's score as it changes, plus the time left. The race lasts **2 minutes**, or ends early once every snake is out.
- If your snake crashes you see your score while the others finish. Highest score wins.

Built on the shared race layer (`raceGame`, `RaceRoom`); `Snake` takes an optional `race` prop that skips setup, uses the shared seed and reports the score. Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Speed | Easy (170 ms per step), Medium (130 ms), Hard (95 ms) | Easy |
| Walls | Solid (walls end the game) or Wrap (go through an edge and come out the other side) | Solid |

Your personal best is kept per speed and wall setting in `localStorage` (`kinplay-best:snake:<speed>:<walls>`).

## Rules and logic

All rules live in `src/games/snake/engine.ts` as pure functions, so they can be tested without the UI.

- The snake is a list of cells, head first. It starts with 3 segments in the middle facing right.
- Each tick the head advances one cell in the current direction. Unless it ate, the tail cell is dropped, so the snake keeps its length.
- **Eating:** if the new head is on the apple, the tail is kept (the snake grows), the score goes up by one, and a new apple is placed on a random cell the snake is not occupying. If the board is full the player wins.
- **Death:** leaving the board in Solid mode, or entering a cell occupied by the body. The cell the tail is *leaving* counts as free, so chasing your own tail is legal; but if you eat on that tick the tail stays, so it is a collision.
- **Steering:** a turn straight back into the neck (or repeating the current direction) is ignored. Up to two turns are queued, so two quick swipes within one tick both count. Any input on the "Tap to start" screen begins the game.
- **Speed:** `speedMs(base, score) = max(55, base - floor(score / 3) * 5)`.
- Randomness comes from a seeded generator (`lib/prng.ts`) stored in the state, so the reducer stays pure.

## Flow

```text
setup → ready ("Tap to start") → playing ⇄ paused → over | won → Play again (ready) / Change setup
```

The loop is a `setTimeout` re-armed on every tick (`useEffect` keyed on `ticks`), so it speeds up smoothly and stops on pause. The game also pauses if the browser tab is hidden.

## Content

None. The board size (`COLS`/`ROWS`) and speeds (`BASE_MS`) are constants at the top of `Snake.tsx`.

## Interaction and feel

- Swipes are recognised after 22 px of movement, and a swipe can chain into another without lifting the finger.
- Turn buttons react on `pointerdown` for instant response (no 300 ms tap delay). They and the board are marked `data-sfx="off"` so the site-wide click sound doesn't fire on every steer.
- Sounds: apple, game over / win. The snake has eyes that face the direction of travel.
- On mouse or trackpad devices the on-screen arrows are hidden and a keyboard hint is shown instead.
- **Size:** on desktop the board grows with the window (up to 46 rem, limited by the viewport height so it never needs scrolling); on a phone it fills the width. The page uses `GameShell` `wide`.
- **Game over:** the result card (score, best, length and why the game ended) **replaces** the board and controls rather than sitting on top of it.

## Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Pure rules: `newGame`, `step`, `reduce`, `speedMs` |
| `Snake.tsx` | Setup, board rendering, input, game loop |
| `index.ts` | Re-export |
| `src/app/play/snake/page.tsx` | Route |
| `PlayOnline.tsx` | Snake race: `snakeRace` (2 minutes), lobby settings, race screen around `<Snake race>` |

Shared: `lib/prng.ts`, `lib/bestScore.ts`, `lib/levels.ts`.

## Testing notes

The engine was checked with rule tests (movement, growth, walls, wrap, self-collision, tail-chase, full-board win, turn queue) and a fuzz run of 3,000 random games (about 940,000 moves) asserting after every move that the length equals 3 + score, the snake never overlaps itself or leaves the board, and the apple is never on the snake. The UI was checked with a bot that steers to apples through the real keyboard, and with touch controls at phone size.

## Edge cases and decisions

- Cell sizes use `inset-*` on an inner box: percentage *padding* resolves against the board's width, not the cell's, and made the snake invisible in an earlier version.
- Turning twice quickly in one tick cannot make the snake reverse into itself, because each queued turn is validated against the previous queued one.

## Ideas

- Obstacles, bonus apples, a two-player mode.
- Global leaderboard (needs a backend).

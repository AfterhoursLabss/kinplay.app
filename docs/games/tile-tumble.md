# Tile Tumble

- **Route:** `/play/tile-tumble`
- **Players:** 1–4, one shared phone
- **Category:** Casual
- **Code:** `src/games/tile-tumble/`

## Concept

A memory-match game. Flip two face-down tiles; if they match they stay revealed and you score and go again, otherwise they flip back and the turn passes. Play solo to beat your own move count, or take turns to see who remembers best.

## How to play

1. Enter players (one is fine) and choose a board size.
2. Tap two tiles per turn.
3. Match → +1 point and another turn. Miss → tiles hide after a moment and the next player goes.
4. When every pair is found the result screen shows the winner (or your move count when solo).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 1–4 | 1 |
| Board | Easy (6 pairs, 3 columns), Medium (8 pairs, 4 columns), Hard (10 pairs, 4 columns) | Medium |

## Flow

```text
setup → playing (flip, flip → match | mismatch) → all matched → Play again / Change setup
```

- `up` holds the indexes of the currently face-up (unmatched) tiles, at most two. While two are up, further taps are ignored.
- Match: after 450 ms both tiles are marked matched, the current player scores, `up` clears.
- Mismatch: after 900 ms `up` clears and the turn advances.
- A timeout ref is cleared on unmount and when a new game starts.

## Content

Ten faces (Lucide icon + pastel colour) in `TileTumble.tsx`: `Star`, `Heart`, `Circle`, `Triangle`, `Square`, `Diamond`, `Moon`, `Clover`, `Sun`, `Flower2`. Each pair shares the same icon **and** colour, so it's playable without colour vision. Pairs are matched by `label`. Add faces by extending `faces` (and the max size). Face-down tiles show `CircleHelp`.

## Files

| File | Responsibility |
| --- | --- |
| `TileTumble.tsx` | Setup, board, flip logic, result |
| `index.ts` | Re-export |
| `src/app/play/tile-tumble/page.tsx` | Route |

## Interaction and feel

- 3D chunky tiles that press down when tapped and flip with a CSS 3D rotation (instant under reduced motion).
- Progress bar of pairs found, with a moves counter.
- Combo chip (flame) when the same player makes consecutive matches.
- Matched tiles pop, then dim. Sound and haptics on flip, match, miss and win (`lib/feedback.ts`).
- When every pair is found the result card (stars or standings) **replaces the board**.
- Solo clears earn 1–3 stars: 3 for `moves ≤ pairs + 2`, 2 for `moves ≤ round(pairs × 1.6)`, otherwise 1.
- Multiplayer shows avatar score chips; the current player's chip is highlighted.

## Edge cases and decisions

- Tiles are real buttons with labels ("Tile 3, face down", "star, matched").
- The flip is a CSS 3D rotate, disabled under `prefers-reduced-motion`.
- Ties in multiplayer are announced.
- The count "moves" counts every pair of flips, hit or miss.

## Ideas

- Timer / best-time tracking.
- Themed tile sets (animals, emoji, images).
- Online multiplayer (needs a backend).

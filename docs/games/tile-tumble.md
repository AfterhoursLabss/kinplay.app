# Tile Tumble

- **Route:** `/play/tile-tumble`
- **Players:** 1–4 on one shared phone, or 2–4 online on their own phones (computer players can fill seats)
- **Category:** Casual
- **Code:** `src/games/tile-tumble/`

## Concept

A memory-match game. Flip two face-down tiles; if they match they stay revealed and you score and go again, otherwise they flip back and the turn passes. Play solo to beat your own move count, or take turns to see who remembers best.

## How to play

1. Enter players (one is fine) and choose a board size.
2. Tap two tiles per turn.
3. Match → +1 point and another turn. Miss → tiles hide after a moment and the next player goes.
4. When every pair is found the result screen shows the winner (or your move count when solo).


## Online

2–4 players, each on their own phone. Tap **Play online with friends**, **Create a room** and share the code; friends tap **Join**. The host picks the board size and can add up to 3 **computer players**. Seats are random.

- The tile layout stays on the host's phone. Other phones only receive the faces of tiles that are face up or matched, so nobody can peek at the board.
- Find a pair and you go again; miss and the tiles flip back after 1.2 s and the turn passes.
- Computer players remember tiles that have been shown, but imperfectly: each picks a memory strength (55–85 %) per game, so they sometimes forget where a tile was, like a person.
- Each person has 30 s per flip (6 s if their phone has dropped off); after that a random tile is flipped for them.
- When every pair is found, the player with the most pairs wins; the host can take everyone **Back to lobby**.

Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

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
| `tiles.ts` | Tile faces and board sizes, shared by both modes |
| `TileCard.tsx` | One flipping tile |
| `online.ts` | `tileOnline`: the online game (hidden layout, turns, computer players with imperfect memory) |
| `PlayOnline.tsx` | Online screen: scores, board, results |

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

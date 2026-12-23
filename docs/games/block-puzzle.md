# Block Puzzle

- **Route:** `/play/block-puzzle`
- **Players:** 1
- **Category:** Casual
- **Code:** `src/games/block-puzzle/`

The numbered sections up to "Screens" are the game specification. The sections after it describe how it is built.

## 1. Overview

- Players: 1 (solo).
- The player places block pieces on an 8×8 board and clears full lines.
- Endless play with no timer.
- Devices: phone, tablet and laptop.

## 2. Game rules

1. The board starts empty and 3 random pieces are shown below it.
2. The player drags a piece onto empty squares. The 3 pieces can be placed in any order.
3. Pieces cannot be rotated, and placed pieces cannot be moved.
4. A full row or column clears. Several can clear in one move.
5. After all 3 pieces are placed, 3 new ones appear. At least one of them must fit on the board.
6. The game ends when none of the remaining pieces fits.

## 3. Pieces

| Shape | Sizes |
|---|---|
| Single square | 1×1 |
| Straight line | 2 to 5 squares |
| Square | 2×2, 3×3 |
| Rectangle | 2×3 |
| L shape | Small (3 squares), large (5 squares) |
| T shape | 4 squares |
| S and Z shapes | 4 squares |

Each direction of a shape is a separate piece.

## 4. Score

| Action | Points |
|---|---|
| Placing a piece | 1 per square |
| Clearing a row or column | 10 per line |
| Clearing more than one line at once | 10 extra for each line after the first |
| Clearing on moves in a row | 5 extra for the 2nd, 10 for the 3rd, and so on |

The best score and any unfinished game are saved on the device.

## 5. Screens

| Screen | What it shows |
|---|---|
| Start | Play, Continue, best score |
| Game | Board, 3 pieces, score, best score, combo, Back |
| Result | Score, best score, Play again, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Score on top, board in the middle, pieces at the bottom |
| Tablet | Same arrangement with a larger board |
| Laptop | Board in the centre, score and pieces on the right |

While dragging, show where the piece will land. On touch screens, hold the piece above the finger so it stays visible.

## 6. Interaction and feel

- **Dragging:** the piece grows to board size and follows the pointer; on touch screens it floats 56px above the finger. An outline shows where it will land: the nearest place that fits within about one square. Letting go anywhere else returns it.
- **Without dragging:** tap a piece, then tap the board. With a keyboard, pick a piece, move it with the arrows and press Enter.
- **Clearing:** the squares shrink away and the points rise from the board. `sfx.correct` for one line, `sfx.win` for several or a combo.
- **Pieces that don't fit** anywhere are faded.
- **Layout:** as in section 5, with `wide="xl"`.

## 7. Flow / state machine

`start` → `play` → `over` → result (1.1s later) → Play again or Back. Back during a game keeps it for **Continue**.

## 8. Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules: pieces, dealing, placing, clearing, score, snapping, checking a saved game. Pure, no React. |
| `engine.test.ts` | Rule tests and 300 random games. |
| `parts.tsx` | The board and a piece. |
| `BlockPuzzle.tsx` | Screens, dragging, saving, sounds, analytics. |

## 9. Edge cases and decisions

- **29 pieces**, all equally likely. When a deal has none that fits, one of the three is swapped for a random piece that does.
- **Score for one move:** squares + 10 per line + 10 per line after the first + 5 × (clearing moves in a row − 1). A move that clears nothing ends the run.
- **A square shared by a row and a column** that clear together is only cleared once; both lines count.
- **Combo** on screen is the number of clearing moves in a row.
- **Saving** uses `useSaved("block-puzzle")` after every move. A finished game is removed.

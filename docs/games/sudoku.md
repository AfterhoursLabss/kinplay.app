# Sudoku

- **Route:** `/play/sudoku`
- **Players:** 1
- **Category:** Casual
- **Code:** `src/games/sudoku/`

The numbered sections up to "Screens" are the game specification. The sections after it describe how it is built.

## 1. Overview

- Players: 1 (solo).
- The player fills a 9×9 grid with the numbers 1 to 9.
- Devices: phone, tablet and laptop.

## 2. Game rules

- Every row, column and 3×3 box must contain each number from 1 to 9 exactly once.
- Starting numbers are fixed and cannot be changed.
- The puzzle is solved when every cell is filled correctly.
- Every puzzle has exactly one solution.

## 3. Levels

Difficulty is graded by the solving methods a puzzle needs, not only by how many numbers are given.

| Level | Methods needed |
|---|---|
| Easy | Only one number fits a cell, or only one cell fits a number |
| Medium | Also pairs and locked candidates |
| Hard | Also triples and patterns such as X-Wing |

No level requires guessing.

## 4. Playing

1. Select a level.
2. Tap a cell, then tap a number. On a laptop, the number and arrow keys also work.

| Control | What it does |
|---|---|
| Notes | Adds or removes small pencil numbers in a cell |
| Undo | Reverses the last action. It does not give back a used mistake or hint |
| Erase | Clears the player's number or notes |
| Hint | Fills the selected empty cell, or another if none is selected. 3 per puzzle |

The selected cell's row, column and box are highlighted, as are matching numbers.

## 5. Mistakes

| Level | A wrong number | Game over |
|---|---|---|
| Easy | Shows in red for a second, then clears itself. It is not kept or counted | Never |
| Medium | Stays, marked in red, and counts as a mistake | 5th mistake |
| Hard | Stays, marked in red, and counts as a mistake | 3rd mistake |

- After a game over the player can retry the same puzzle or take a new one.
- Notes never count as mistakes.

## 6. Saving

- An unfinished puzzle is saved on the device and can be continued.
- The number of puzzles solved at each level is saved.

## 7. Screens

| Screen | What it shows |
|---|---|
| Start | Easy, Medium, Hard, Continue, puzzles solved |
| Game | Grid, number pad, Notes, Undo, Erase, Hint, mistakes (cells to go on Easy), level, Back |
| Result | Solved or game over, New puzzle, Retry (after game over), Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Grid on top, controls and number pad below |
| Tablet | Same arrangement with larger cells |
| Laptop | Grid on the left, controls and number pad on the right |

## 8. Interaction and feel

- **Cells:** the selected cell is lavender, its row, column and box soft lavender, matching numbers yellow. A wrong number is red and underlined. Fixed numbers are darker and bolder than the player's.
- **Text size:** numbers are 7.6% of the grid's width and notes 3.3% (`cqw` units), so they fill the cells on every screen.
- **Wrong on Easy:** the number flashes red in its cell for 1s, the pill at the top says "7 is wrong", then the cell goes back to what it held, notes included.
- **Number pad:** each key shows how many of that number are left and switches off at zero.
- **Sounds:** `sfx.correct` for a right number, `sfx.wrong` for a wrong number, `sfx.win` when solved.
- **Keyboard:** arrows move, 1 to 9 enter, Backspace erases, N notes, U or Ctrl+Z undo, H hint.
- **Layout:** as in section 7, with `wide="xl"`.

## 9. Flow / state machine

`start` → `play` → `solved` or `over` (never on Easy) → result (1.1s later) → New puzzle, Retry or Back.

## 10. Content

- `puzzles.ts` holds 60 puzzles per level, made by `scripts/generate-sudoku.mjs` with the game's own solver.
- Each game takes one and shuffles it: numbers swapped, rows and columns mixed within and between their bands, sometimes flipped. That gives billions of different-looking puzzles of exactly the same difficulty.
- **Grading** (`solver.ts`): Easy is solved by singles alone. Medium can't be, and needs locked candidates or pairs. Hard can't be solved by those either, and needs triples, X-Wing, Swordfish or XY-Wing. The solver never guesses, so a puzzle it finishes has one solution; the tests confirm that with a separate trial-and-error count.
- **More puzzles:** run `npx tsc -p tsconfig.test.json`, then `node scripts/generate-sudoku.mjs` (about a minute), then `npm test`.

## 11. Files

| File | Responsibility |
| --- | --- |
| `solver.ts` | Solving methods and grading. |
| `puzzles.ts` | The generated puzzles. |
| `engine.ts` | Rules: shuffling, numbers, notes, mistakes, undo, erase, hints, checking a saved puzzle. Pure, no React. |
| `engine.test.ts` | Every puzzle's solution count and level, and rule tests. |
| `SudokuGrid.tsx` | The grid. |
| `Sudoku.tsx` | Screens, saving, sounds, analytics. |

## 12. Edge cases and decisions

- **A right number tidies up:** it removes the same pencil number from its row, column and box. One Undo brings all of it back.
- **Hints** take the selected cell if it is empty; otherwise the empty cell with the fewest possible numbers. If only wrong numbers are left, a hint corrects one.
- **Older saved Easy puzzles** may hold wrong numbers from before Easy cleared them; `checkSaved` removes those when loading.
- **The same wrong number again** (Medium and Hard) in the same cell is not a second mistake; putting it back after Undo or Erase is.
- **Saving** uses `useSaved("sudoku")` after every action, including undo history. A finished puzzle is removed. There is one saved puzzle; a new one replaces it.
- **Solved counts:** `kinplay-best:sudoku-solved:<level>`.

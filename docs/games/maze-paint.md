# Maze Paint

- **Route:** `/play/maze-paint`
- **Players:** 1
- **Category:** Casual
- **Code:** `src/games/maze-paint/`

The numbered sections up to "Screens" are the game specification. The sections after it describe how it is built.

## 1. Overview

- Players: 1 (solo).
- The player draws one line through a maze and paints every open tile.
- 100 levels that get harder.
- Devices: phone, tablet and laptop.

## 2. Game rules

- The line starts at the ball. Dragging up, down, left or right makes it longer. On a laptop, the arrow keys work.
- **One step paints one tile.** The ball never slides on by itself.
- **The line can't cross itself.** Each tile is painted once; walls and painted tiles stop the line.
- The level is complete when every open tile is painted.
- **Undo** goes back to the last tile where the line could have gone another way.
- **Restart** resets the level at any time.

## 3. Levels

| Levels | Grid | Stars | Undo limit |
|---|---|---|---|
| 1 to 20 | 6×6 | No | None |
| 21 to 40 | 8×8 | No | None |
| 41 to 60 | 10×10 | Yes | None |
| 61 to 80 | 12×12 | Yes | 20 |
| 81 to 100 | 14×14 | Yes | 10 |

- Levels unlock one at a time. Completed levels can be replayed.
- If the line is stuck and no undos are left, the level restarts.

**Stars**

| Stars | Undos used |
|---|---|
| 3 | None |
| 2 | 1 to 5 |
| 1 | More than 5 |

## 4. Level design

- All 100 layouts are different. None is repeated.
- Every level can be painted in one line; a test draws each one.
- Within each group, levels go from easy to hard.

## 5. Saving

Unlocked levels and the best stars for each level are saved on the device.

## 6. Screens

| Screen | What it shows |
|---|---|
| Start | Play, Levels |
| Level list | 100 levels, locked or unlocked, stars |
| Game | Maze, line, ball, level number, undos used or left, percent painted, Undo, Restart, Back |
| Level complete | Tiles painted, undos, stars (from level 41), Next level, Replay, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Level and undos on top, maze filling the width, buttons below |
| Tablet | Same arrangement with a larger maze |
| Laptop | Maze in the centre, level details and buttons on the right |

## 7. Interaction and feel

- **Drag:** the ball follows the finger tile by tile, wherever on the maze the drag began, so the finger needn't cover it. A tile is painted when the finger is just past the edge of the ball's tile (`REACH`). Overshooting a wall is forgotten, so turning works at once.
- **Keys:** arrow keys or WASD, one tile each (hold to go on). Backspace or Z undoes.
- **Colours:** the paint changes with each level (pink, mint, yellow, peach). A line through the painted tiles shows the way taken.
- **Stuck:** a sound and the text "Stuck! Undo or restart." With no undos left, a message covers the maze for 1.5s, then the level starts again.
- **Layout:** as in section 6, with `wide="xl"`.

## 8. Flow / state machine

`start` → `levels` or `game`; `play` → `done` (result) or `out` (restarts by itself).

## 9. Content

- `levels.ts` is made by `scripts/generate-maze-levels.mjs` (a few seconds). Each line is a maze and one way to paint it.
- **How a maze is made:** it starts with a random line through every tile of the grid, then cuts off small detours. The tiles they used become walls, so the line that is left is always a solution.
- **Difficulty:** the number of places with more than one way on, plus the average number of wrong turns made by a simulated player who looks a little ahead.
- No two mazes are the same, even when turned or mirrored.
- Making new levels changes them for everyone, so players' stars would no longer match.

## 10. Files

| File | Responsibility |
| --- | --- |
| `levels.ts` | The 100 mazes with solutions. |
| `engine.ts` | Rules: stepping, undo, undo limits, stars, progress. Pure, no React. |
| `engine.test.ts` | Draws every level's solution, checks that no line can cross itself, sizes and repeats, plus rule tests. |
| `MazeView.tsx` | The maze, line and ball. |
| `MazePaint.tsx` | Screens, input, saving, sounds, analytics. |

## 11. Edge cases and decisions

- **Dragging back** over the line does nothing. Only Undo takes paint away, so a shaky finger can't use up undos.
- **Undo skips tiles with only one way on**, because going back to them wouldn't help.
- **Restart** sets the undos back to none.
- **Replaying** a level keeps the better stars.
- **Play** opens the newest unlocked level.
- **Saving** uses `useSaved("maze-paint")`: the highest open level and stars from level 41. A level in progress is not saved. Progress from before the one-line rule (when the ball rolled to the wall) is kept.

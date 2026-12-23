# Maze Paint

- **Route:** `/play/maze-paint`
- **Players:** 1
- **Category:** Casual
- **Code:** `src/games/maze-paint/`

The numbered sections up to "Screens" are the game specification. The sections after it describe how it is built.

## 1. Overview

- Players: 1 (solo).
- The player slides a ball through a maze and paints every open square.
- 100 levels that get harder.
- Devices: phone, tablet and laptop.

## 2. Game rules

- The player swipes up, down, left or right. On a laptop, the arrow keys work.
- The ball rolls in that direction until it hits a wall.
- It paints every square it passes. It can cross painted squares again.
- A swipe that does not move the ball is not counted.
- The level is complete when every open square is painted.
- **Restart** resets the level at any time.

## 3. Levels

| Levels | Grid | Stars | Move limit |
|---|---|---|---|
| 1 to 20 | 6×6 | No | None |
| 21 to 40 | 8×8 | No | None |
| 41 to 60 | 10×10 | Yes | None |
| 61 to 80 | 12×12 | Yes | 1.5 × best moves |
| 81 to 100 | 14×14 | Yes | 1.2 × best moves |

- **Best moves** is the fewest moves the level solver finds. Limits are rounded up.
- Levels unlock one at a time. Completed levels can be replayed.
- If the moves run out before the maze is painted, the level restarts.

**Stars**

| Stars | Moves used |
|---|---|
| 3 | Best moves or fewer |
| 2 | Up to 1.3 × best moves |
| 1 | More than that |

## 4. Level design

- All 100 layouts are different. None is repeated.
- Every level is checked by a solver to make sure it can be completed.
- Within each group, levels are ordered by how many moves they need.

## 5. Saving

Unlocked levels and the best stars for each level are saved on the device.

## 6. Screens

| Screen | What it shows |
|---|---|
| Start | Play, Levels |
| Level list | 100 levels, locked or unlocked, stars |
| Game | Maze, ball, level number, moves used or left, Restart, Back |
| Level complete | Moves, stars (from level 41), Next level, Replay, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Level and moves on top, maze filling the width, Restart below |
| Tablet | Same arrangement with a larger maze |
| Laptop | Maze in the centre, level details and Restart on the right |

## 7. Interaction and feel

- **Rolling:** the ball crosses a square every 32ms and each square takes its colour as the ball reaches it. A swipe made while it rolls is played next.
- **Swipe:** 24px in any direction, one roll per swipe. Arrow keys or WASD on a laptop.
- **Colours:** the paint changes with each level (pink, mint, yellow, peach).
- **Out of moves:** a message covers the maze for 1.5s, then the level starts again.
- **Layout:** as in section 6, with `wide="xl"`.

## 8. Flow / state machine

`start` → `levels` or `game`; `play` → `done` (result) or `out` (restarts by itself).

## 9. Content

- `levels.ts` is made by `scripts/generate-maze-levels.mjs` (about a minute). Each line is a maze and the shortest solution found.
- **How a maze is made:** a ball is rolled about in solid rock, carving squares as it goes; whatever stops it stays a wall. So there is always a way to paint it all.
- **Checks:** the ball can never get stuck (from any stop it can get back to every other), and no two mazes are the same even when turned or mirrored.
- **Best moves:** the solver searches move by move and keeps the most painted positions. Its answer is proven shortest for levels 1 to 40 and most of 41 to 60. On larger mazes a slightly shorter way may exist; finding one still earns 3 stars.
- Making new levels changes them for everyone, so players' stars would no longer match.

## 10. Files

| File | Responsibility |
| --- | --- |
| `levels.ts` | The 100 mazes with solutions. |
| `engine.ts` | Rules: rolling, painting, move limits, stars, progress. Pure, no React. |
| `engine.test.ts` | Plays every level's solution, checks sizes, order, repeats and dead ends, plus rule tests. |
| `MazeView.tsx` | The maze and ball. |
| `MazePaint.tsx` | Screens, input, saving, sounds, analytics. |

## 11. Edge cases and decisions

- **Painting the last square with the last allowed move** wins.
- **Replaying** a level keeps the better stars.
- **1 star can't happen from level 81:** the limit (1.2 × best) is under the 2-star line (1.3 × best).
- **Play** opens the newest unlocked level.
- **Saving** uses `useSaved("maze-paint")`: the highest open level and stars from level 41. A level in progress is not saved.

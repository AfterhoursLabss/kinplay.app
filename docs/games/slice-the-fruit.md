# Slice the Fruit

- **Route:** `/play/slice-the-fruit`
- **Players:** 1
- **Category:** Casual
- **Code:** `src/games/slice-the-fruit/`

The numbered sections up to "Screens" are the game specification. The sections after it describe how it is built.

## 1. Overview

- Players: 1 (solo).
- Fruit is tossed up the screen and the player swipes to slice it.
- Devices: phone, tablet and laptop.

## 2. Modes

| Mode | Time | Bombs | Game ends when |
|---|---|---|---|
| Classic | No limit | Yes | 3 fruits are missed or a bomb is sliced |
| Timed | 60 seconds | Yes | Time runs out |
| Relaxed | 90 seconds | No | Time runs out |

## 3. Game rules

- Fruit flies up from the bottom edge and falls back down.
- A swipe slices every fruit it crosses. On a laptop, hold the mouse button and drag.
- A fruit that falls off the screen unsliced is missed. Misses count only in Classic.
- In Timed, slicing a bomb removes 10 points. The score does not go below zero.
- A bomb that falls off the screen has no effect.

## 4. Score

- Each fruit: 1 point.
- Combo: slicing 3 or more fruits in one swipe adds a bonus equal to the number of fruits (3 fruits = 3 + 3 points).
- The best score is saved on the device for each mode.

## 5. Difficulty

- As the score grows, fruit is tossed faster and in larger groups.
- In Classic and Timed, bombs appear more often.
- Speed has an upper limit, so the game stays playable.

## 6. Safety for children

A sliced fruit splashes juice. A sliced bomb shows a simple cartoon puff, with no violent effect.

## 7. Screens

| Screen | What it shows |
|---|---|
| Start | Classic, Timed, Relaxed, best scores |
| Game | Fruit, swipe trail, score, misses left (Classic) or time left, Pause |
| Result | Score, best score, Play again, Back |

### Layout by device

| Device | Layout |
|---|---|
| Phone | Full screen, portrait, score on top |
| Tablet | Full screen, fruit sized for the larger display |
| Laptop | Wide play area, sliced with the mouse or touchpad |

## 8. Interaction and feel

- **Slicing:** the fruit splits along the swipe, juice flies out and a pop rises in pitch through the swipe. A combo shows its bonus.
- **Bomb:** dark with a pink cross and a lit fuse, so it doesn't depend on colour. It turns into a white puff.
- **Misses:** a red cross appears where the fruit fell, and one of three crosses at the top fills in.
- **Pause:** the button, P or Escape, and by itself when the app or tab is hidden.
- **Layout:** the shell uses `stretch` and `wide="xl"`, so the play area fills the space under the score.

## 9. Flow / state machine

`start` → `play` (or paused) → `over` → result (1s later) → Play again or Back.

## 10. Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules and movement: tossing, falling, slicing, combos, bombs, time, difficulty. Pure, no React. |
| `engine.test.ts` | Rule tests, and simulated games on narrow and wide screens. |
| `art.tsx` | Fruit, bomb and effects as SVG with theme colours. |
| `SliceTheFruit.tsx` | Screens, frame loop, swipes, saved scores, sounds, analytics. |

## 11. Edge cases and decisions

- **Units:** the play area is always 100 units high and as wide as its shape makes it, so fruit grows with the display. Turning the phone moves fruit to match.
- **What one swipe is:** from touching to lifting. It also ends after half a second without another fruit, so scribbling without lifting isn't one endless combo.
- **Difficulty:** grows in a straight line up to a score of 150, then stays: 1.45 times the speed, groups of up to 5, up to 26% bombs. No bombs before 5 points, always a fruit in every toss, and at most two bombs.
- **Fruit and bomb in one stroke:** the fruit counts first, and a combo in hand is paid before the bomb.
- **Slow phones:** one frame never moves the game by more than 0.05s, so fruit doesn't jump.
- **Best scores:** `kinplay-best:slice-the-fruit:<mode>`.

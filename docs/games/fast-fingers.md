# Fast Fingers

- **Route:** `/play/fast-fingers`
- **Players:** 2, split screen on one device
- **Category:** Multiplayer
- **Code:** `src/games/fast-fingers/`

## Concept

A two-player reflex duel. Lay the phone flat between you: each player owns half the screen. Wait for **TAP!**, then tap your half first. Tap too early and you lose the round. First to 3 wins the match.

## Layout

```text
┌───────────────┐
│  Player 2     │  ← rotated 180° so it reads from the other side
├───────────────┤
│  status + btn │
├───────────────┤
│  Player 1     │
└───────────────┘
```

## How to play

1. Tap **Start**. Both zones say *Wait…*.
2. After a random 1.5–5 second delay both zones turn mint and say **TAP!**.
3. First tap wins the round and shows the reaction time in ms.
4. A tap during the wait is a **false start**: the other player wins the round.
5. **Next round** continues. First to 3 round wins takes the match; **Play again** resets.

## Flow

```text
ready → wait → go → round → (wait → go → round)* → over → ready
```

- `wait → go` is a `setTimeout` (stored in a ref, cleared on tap and unmount). `goAt` (a ref) stores the timestamp when GO shows.
- Input uses `onPointerDown` (fires immediately on touch, supports two thumbs at once). Space/Enter also work for keyboard users.
- Winner of a tap during `go` is whoever's event is processed first.

## Options

None. The target is the `TARGET = 3` constant.

## Interaction and feel

- Two huge 3D pads fill the screen (the top one rotated 180° with its edge on the player's side). They turn mint on GO, mint/pink for winner/loser.
- Three score pips per player fill as rounds are won; the winning pad shows the reaction time.
- When the match is over the result card **replaces the tap pads** (with "Play again").
- A short beep and vibration mark GO; success and false-start have their own sounds.
- Needs no setup beyond **Start**; everything is thumb-sized.

## Files

| File | Responsibility |
| --- | --- |
| `FastFingers.tsx` | Zones, timers, scoring |
| `index.ts` | Re-export |
| `src/app/play/fast-fingers/page.tsx` | Route |

## Edge cases and decisions

- The GO state uses text ("TAP!") and colour so it doesn't depend on colour perception. Pads react to `pointerdown`, so there is no 300ms tap delay.
- `touch-none select-none` on zones stops scrolling, zoom and text selection mid-duel.
- Rounds and matches never end in a tie: a simultaneous tap goes to whichever event arrives first.

## Ideas

- 3–4 player corner layout.
- Best-of options and a reaction-time leaderboard.
- Fake-out rounds with a decoy colour.

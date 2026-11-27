# Hold or Roll

- **Route:** `/play/hold-or-roll`
- **Players:** 2–4 on one shared phone, or 2–4 online on their own phones (computer players can fill seats)
- **Category:** Party
- **Code:** `src/games/hold-or-roll/`

## Concept

A push-your-luck dice race (the classic game "Pig"). On your turn you keep rolling one die and adding to a **turn total**, but if you roll a **1** you lose the whole turn total and your turn. You can **hold** at any time to bank the turn total into your score and pass the turn. First to the target wins. Every roll is a small decision: roll again for more, or bank what you have?

## How to play

1. Enter 2–4 names and pick a target (50 for a quick game, 100 for the full one).
2. Tap **Roll**. Anything but a 1 adds to your turn total (shown big in the middle, and as "+N at risk" on your score card).
3. Tap **Roll** again to gamble for more, or **Hold** to bank the turn total and pass.
4. Roll a 1 and the turn total is lost and the turn passes.
5. Reach the target and you win immediately (no need to hold).


## Online

2–4 players, each on their own phone. Tap **Play online with friends**, **Create a room** and share the code; friends tap **Join**. In the lobby the host picks the target (50 or 100) and can add up to 3 **computer players** (Dot, Pip, Lucky, Rolo, Sixer). Seats are random.

- The host's phone rolls the die. Every phone sees it tumble for 0.85 s before the result counts, so nobody sees it early.
- Computer players bank once their turn total reaches a personal target (15–25, picked at random each game). They push harder when someone is close to winning and play safer when far ahead.
- Each person has 30 s per decision (8 s if their phone has dropped off). When time runs out they hold if they have points at risk, otherwise roll.
- The game ends when someone reaches the target; the host can take everyone **Back to lobby**.

Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 2–4 | 2 |
| Race to | 50 or 100 points | 50 |

## Logic

Everything is in `src/games/hold-or-roll/engine.ts` (pure functions):

- `roll(state, die)` (die 1–6): a 1 sets the turn total to 0 and passes the turn (`pig`); any other roll adds to the turn total (`add`). If the player's banked score plus the turn total reaches the target, the score is banked and they win (`win`). Banked scores are never affected by a 1.
- `hold(state)` banks the turn total and passes the turn. Holding with a turn total of 0 is rejected (nothing to hold).
- Both functions return new states and throw if the game is over or the die value is invalid.

## Flow

```text
setup → roll (die tumbles 600 ms) → result → roll again | hold → … → win → Play again / Change setup
```

Buttons are disabled while the die is tumbling; Hold is disabled until there is something to bank.

## Content

None.

## Interaction and feel

- A real 3D `Die` (`components/game/Die.tsx`): a cube with thick pips that tumbles on both axes, hops, and lands on the number rolled (about 0.75 s). The turn total updates when it lands.
- **When someone wins, the win card replaces the scoreboard, die and buttons** and shows the final standings.
- Each player card has a progress bar towards the target, and the active player shows "+N at risk".
- Messages explain each result ("Player 1 rolled a 1 and loses 8 points."), in a polite live region.
- Sounds: a tick per roll, a buzz on a pig-out, a chime on holding, a fanfare on winning.

## Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | `roll`, `hold`, `newGame` |
| `HoldOrRoll.tsx` | Setup, scoreboard, die and buttons, win screen |
| `index.ts` | Re-export |
| `src/app/play/hold-or-roll/page.tsx` | Route |
| `online.ts` | `horOnline`: the online game (host rolls, computer players, turn timer) |
| `PlayOnline.tsx` | Online screen: scores, die, Roll/Hold, results |

Shared: `components/game/Die.tsx`, `ProgressBar`, `PlayerSetup`, `PlayerAvatar`.

## Testing notes

- **Engine:** turn passing and wrapping, a 1 losing only the turn total, banked scores surviving later pig-outs, winning exactly on and past the target, a 1 just before the finish, invalid input, no mutation, and 6,000 simulated games (a "hold at 20" strategy beat "hold at 8" 4,712 to 1,288, in line with known strategy for this game) plus 4-player games at both targets, all finishing.
- **UI:** with the dice controlled, three full games (2, 3 and 4 players, both targets) were played with a hold-at-N strategy, comparing scores, turn total and whose turn it is with an independent model after every action: no mismatches.

## Edge cases and decisions

- Reaching the target wins immediately, because there is never a reason to keep rolling once you can win.
- Rolling a 1 with nothing at risk still ends the turn.

## Ideas

- A "double dice" variant, custom targets.

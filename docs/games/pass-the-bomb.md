# Pass the Bomb

- **Route:** `/play/pass-the-bomb`
- **Players:** 2–12 on one shared phone, or 2–12 online on their own phones
- **Category:** Party
- **Code:** `src/games/pass-the-bomb/`

## Concept

Hot potato with a category prompt. The holder has a limited time to say something that fits the prompt, then taps **Answered. Pass it!** and hands the phone on. A **timer ring around the bomb** shows how long they have; if it runs out, the bomb explodes and the holder loses a life. Last player standing wins.

## How to play

1. Enter names, choose lives per player and how long each player gets to answer.
2. The **ready** screen says who has the bomb. Tap **Light the fuse** and the ring starts to drain.
3. A prompt appears ("Name… a fruit"). Say an answer out loud (no repeats!), tap **Pass it**, and pass the phone. The prompt changes and **the timer resets to full for the next player**.
4. If the ring empties, *Boom!*: the holder loses a life. If it was their last they're out.
5. Continue until one player is left.


## Online

2–12 players, each on their own phone. Tap **Play online with friends**, **Create a room** and share the code; friends tap **Join**. The host sets lives (1, 2, 3 or 5) and the time to answer (10, 15 or 20 s; longer than on one phone because answers are typed).

- When the bomb is yours, type an answer to the prompt and tap **Pass**. It goes to the next player still alive with a new prompt and a full fuse.
- An answer needs at least two letters and can't repeat any answer already given this game (checked on your phone for instant feedback, and again by the host).
- Everyone sees the last three answers and who gave them.
- If the fuse runs out, the holder loses a life (Boom!, 3.5 s), then keeps the bomb with a new prompt if they're still alive. A player whose phone has dropped off gets only 4 s.
- The last player with lives wins; the host can take everyone **Back to lobby**.

There are no computer players (they would need to understand the prompts). Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 2–12 | 3 |
| Lives each | 1, 2, 3, 5 | 3 |
| Time to answer | 5, 8 or 12 seconds per turn | 8 |

## Flow

```text
setup → ready → live ⇄ (pass) → boom → ready → … → over → Play again / Change setup
```

- **Per-turn timer.** Every turn gets the full "time to answer". `startTurn()` sets `deadline = now + turnSeconds` when the fuse is lit and again on every pass, so answering always refills the ring. (Earlier versions used one hidden random fuse of 10–35 s that ran through every pass and was never reset.)
- An interval checks the deadline every 100 ms and updates `left` (the fraction of the turn remaining, 1 → 0). Using a timestamp means a throttled background tab still explodes on time.
- The ring is the shared `TimerRing`: it clears away as time runs out, turns yellow under 50% and pink under 25% (and pulses), and its label announces the seconds left to assistive tech.
- After a boom the next round starts with the same player, or the next living player if they were eliminated.
- Passing skips eliminated players.

State (in `PassTheBomb.tsx`): `phase`, `players`, `lives[]`, `holder`, `deck` (shuffled prompts), `cardIdx`, `turnSeconds`, `deadline`, `left`.

## Content

The 35 prompts are the `prompts` array at the top of `PassTheBomb.tsx`, phrased to complete "Name…". The deck is reshuffled per game and cycles when exhausted. Add more by appending strings.

## Interaction and feel

- The bomb wiggles inside the timer ring, which drains smoothly from full to empty each turn.
- The prompt card swaps with a quick slide when you pass. **Answered. Pass it!** is a tall 3D button in easy thumb reach.
- On explosion: screen flash, shake, a springing flame, a boom sound and a vibration.
- A roster of avatar chips shows lives (hearts) and highlights the holder. The winner screen shows an avatar and trophy.

## Files

| File | Responsibility |
| --- | --- |
| `PassTheBomb.tsx` | All screens, timer effect, prompts |
| `index.ts` | Re-export |
| `src/app/play/pass-the-bomb/page.tsx` | Route |
| `prompts.ts` | The "Name…" prompts, shared by both modes |
| `online.ts` | `bombOnline`: the online game (typed answers, fuse timer, lives, no repeats) |
| `PlayOnline.tsx` | Online screen: fuse ring, prompt, answer box, recent answers, boom, results |

## Edge cases and decisions

- The explosion effect depends on `[phase, deadline, holder, turnSeconds]` and clears its interval on cleanup and when it fires, so it can only trigger once per turn. A pass changes `deadline`, which restarts the interval.
- The roster shows Lucide `Heart` icons (filled = life left, outline = lost) with an `aria-label` for lives; eliminated players are struck through.
- Reduced-motion users don't get the pulse animation.
- Icons are Lucide: `Bomb` while the fuse burns, `Flame` on explosion, `PartyPopper` for the winner.

## Ideas

- Sound / haptic tick (`navigator.vibrate`).
- Custom prompt packs and difficulty.
- Screen shake on boom.

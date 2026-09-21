# Pass the Bomb

- **Route:** `/play/pass-the-bomb`
- **Players:** 2–12, one shared phone
- **Category:** Party
- **Code:** `src/games/pass-the-bomb/`

## Concept

Hot potato with a category prompt. A bomb with a **hidden random fuse** is ticking. The holder must say something that fits the prompt, tap **Answered. Pass it!** and hand the phone on. Whoever is holding it when it explodes loses a life. Last player standing wins.

## How to play

1. Enter names and choose lives per player.
2. The **ready** screen says who has the bomb. Tap **Light the fuse**.
3. A prompt appears ("Name… a fruit"). Say an answer out loud (no repeats!), tap **Pass it**, and pass the phone. The prompt changes each pass.
4. On *Boom!*, the holder loses a life. If it was their last they're out.
5. Continue until one player is left.

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 2–12 | 3 |
| Lives each | 1, 2, 3, 5 | 3 |

## Flow

```text
setup → ready → live ⇄ (pass) → boom → ready → … → over → Play again / Change setup
```

- Fuse length: random 10–35 seconds, chosen when the fuse is lit. It is stored as an absolute timestamp (`explodeAt`); an interval checks every 100 ms.
- The bomb pulses at a constant rate so the remaining time can't be guessed.
- After a boom the next round starts with the same player, or the next living player if they were eliminated.
- Passing skips eliminated players.

State (in `PassTheBomb.tsx`): `phase`, `players`, `lives[]`, `holder`, `deck` (shuffled prompts), `cardIdx`, `explodeAt`.

## Content

The 35 prompts are the `prompts` array at the top of `PassTheBomb.tsx`, phrased to complete "Name…". The deck is reshuffled per game and cycles when exhausted. Add more by appending strings.

## Interaction and feel

- The bomb wiggles and pulses at a constant rate (it does not speed up, so the fuse can't be guessed).
- The prompt card swaps with a quick slide when you pass. **Answered. Pass it!** is a tall 3D button in easy thumb reach.
- On explosion: screen flash, shake, a springing flame, a boom sound and a vibration.
- A roster of avatar chips shows lives (hearts) and highlights the holder. The winner screen shows an avatar and trophy.

## Files

| File | Responsibility |
| --- | --- |
| `PassTheBomb.tsx` | All screens, timer effect, prompts |
| `index.ts` | Re-export |
| `src/app/play/pass-the-bomb/page.tsx` | Route |

## Edge cases and decisions

- The explosion effect depends on `[phase, explodeAt, holder]` and clears its interval on cleanup and when it fires, so it can only trigger once per fuse.
- The roster shows Lucide `Heart` icons (filled = life left, outline = lost) with an `aria-label` for lives; eliminated players are struck through.
- Reduced-motion users don't get the pulse animation.
- Icons are Lucide: `Bomb` while the fuse burns, `Flame` on explosion, `PartyPopper` for the winner.

## Ideas

- Sound / haptic tick (`navigator.vibrate`).
- Custom prompt packs and difficulty.
- Screen shake on boom.

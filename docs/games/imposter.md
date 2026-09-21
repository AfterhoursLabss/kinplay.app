# Imposter

- **Route:** `/play/imposter`
- **Players:** 3–12, one shared phone (pass-and-play)
- **Category:** Party
- **Code:** `src/games/imposter/`

## Concept

Everyone privately sees a secret word **and a hint**. Most players get the same word, but the imposter gets a *related look-alike* word with its own hint. Players take turns giving one clue out loud; then the group votes on who's the odd one out.

The related word is what makes it interesting: the imposter has enough to bluff, and the crew has to give clues that are true for their word without being so obvious that the imposter can copy them.

## How to play

1. Enter player names, choose a category and the number of imposters.
2. The phone shows "Pass the phone to *Name*" with their avatar. That player taps **I'm Name**, then taps the card to flip it and read their word and hint. **Hide and pass it on** unlocks once the card has been flipped.
3. After the last player, the discussion screen names who speaks first and starts a 3-minute timer (optional).
4. Everyone says one clue about their word, discuss, and vote out loud.
5. Tap **Reveal** to see the imposter(s), the crew word and the imposter word.

## What each player sees

| Role | Word shown | Hint shown | Extra |
| --- | --- | --- | --- |
| Crew | the real word (e.g. *Penguin*) | its hint (*Cold, waddles, black and white*) | Category |
| Imposter | the related word (e.g. *Seal*) | the related word's hint (*Cold, slides on ice, whiskers*) | Category, plus a "You are the imposter" badge if role reveal is on |

The screen layout is identical for both roles. In sneaky mode (role reveal off) nothing tells an imposter that they're different.

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 3–12 (add/remove) | 4 |
| Category | "Surprise me" (all) or one of six | Surprise me |
| Imposters | 1 up to `floor((players − 1) / 2)` | 1 |
| Tell imposters their role | on / off | on |

## Flow

```text
setup → pass ⇄ reveal (once per player) → discuss → result
                                             ↑        │
                                   Play again ┴────────┘   (Change setup → setup)
```

State (in `Imposter.tsx`): `phase`, `names`, `impostersWanted`, `category`, `tellImposter`, `round` (`{ entry, category, imposters[], starter }`), `turn`, `used` (words already played), `secs`/`running` for the timer.

## Content

`src/games/imposter/words.ts` exports `wordCategories`: six categories (Food & drink, Animals, Places, Activities, Everyday things, Festivals), 34 entries in total.

```ts
{ word: "Penguin", hint: "Cold, waddles, black and white",
  related: "Seal",  relatedHint: "Cold, slides on ice, whiskers" }
```

To add words: append `e(word, hint, related, relatedHint)` to a category. Good pairs share a domain but differ in specifics; hints should be true and non-obvious, never the word itself. Add a category by adding an object to `wordCategories`; the setup dropdown builds itself from that array.

## Interaction and feel

- The word card is a 3D flip card (tap to reveal, tap again to hide); the button below stays disabled until it has been flipped, like Duolingo's Continue.
- A progress bar shows how many players have seen their word; each player gets an avatar.
- The discussion timer is a ring that drains, with Timer/Pause and +30 sec buttons.
- Sound on select, flip and reveal (`lib/feedback.ts`). Category uses the shared `Select`; imposter count uses `Segmented`; role reveal is a `role="switch"`.

## Files

| File | Responsibility |
| --- | --- |
| `Imposter.tsx` | All screens and the state machine |
| `words.ts` | Word bank and types |
| `index.ts` | Re-export |
| `src/app/play/imposter/page.tsx` | Route, metadata, `GameShell` |

Shared: `PlayerSetup`, `lib/ui.ts`, `lib/random.ts`.

## Edge cases and decisions

- Words don't repeat until the selected pool is used up, then the history resets.
- Imposters are chosen with a shuffle of player indexes; the starter is random and may or may not be an imposter.
- The number of imposters is clamped whenever players are removed.
- Blank names fall back to "Player N".
- The timer never blocks the game; it's advisory. It stops at 0.

## Ideas

- Scoring across rounds.
- Voting UI with per-player tallies.
- Custom word packs.

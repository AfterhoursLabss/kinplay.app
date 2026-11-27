# Imposter

- **Route:** `/play/imposter`
- **Players:** 3–12 on one shared phone, or 3–12 online on their own phones
- **Category:** Party
- **Code:** `src/games/imposter/`

## Concept

Everyone privately sees a secret word **and a hint**. Most players get the same word, but the imposter gets a *related look-alike* word with its own hint. Players take turns giving one clue out loud; then the group votes on who's the odd one out.

The related word is what makes it interesting: the imposter has enough to bluff, and the crew has to give clues that are true for their word without being so obvious that the imposter can copy them.

## How to play

1. Enter player names, choose a category, a difficulty (or your own words) and the number of imposters.
2. The phone shows "Pass the phone to *Name*" with their avatar. That player taps **I'm Name**, then taps the card to flip it and read their word and hint. **Hide and pass it on** unlocks once the card has been flipped.
3. After the last player, the discussion screen names who speaks first and **starts a 3-minute timer automatically**. A ring around the clock clears away as the time runs out.
4. Everyone says one clue about their word, discuss, and vote out loud.
5. Tap **Reveal** to see the imposter(s), the crew word and the imposter word.


## Online

3–12 players, each on their own phone, so nobody has to pass a phone around. Tap **Play online with friends**, **Create a room** and share the code; friends tap **Join**. The host picks the category (built-in sets; custom words are for one-phone play), difficulty, number of imposters (capped below half the table) and whether imposters are told.

1. **Words (60 s):** everyone taps their card to see their secret word and hint, then taps **Got it, I'm ready**. The round moves on when all are ready.
2. **Clues (40 s each):** starting from a random player, each person types one short clue (up to 40 characters). Everyone sees the clues appear in order. A player who runs out of time shows "(no clue)".
3. **Vote (60 s):** everyone taps who they think is the imposter (not themselves). Votes stay hidden until everyone has voted.
4. **Reveal:** the imposters, both words, each player's vote count and the running score. The crew catches the imposter only if one player has the most votes and is an imposter. Then each crew member scores 1; otherwise each imposter scores 1.

The host taps **Next round** for a new pair and new imposters (pairs don't repeat until the set is used up) or **Back to lobby**. Words are sent only to their own player's phone (`private/<uid>`), so nobody can read anyone else's. Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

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
| Category | "Surprise me" (all), one of eight categories, or "Custom words" | Surprise me |
| Difficulty | Easy, Medium, Hard (hidden for custom words) | Easy |
| Custom pairs | Up to 10 pairs of crew word + imposter word, each with optional hints | one empty pair |
| Imposters | 1 up to `floor((players − 1) / 2)` | 1 |
| Tell imposters their role | on / off | on |

## Flow

```text
setup → pass ⇄ reveal (once per player) → discuss → result
                                             ↑        │
                                   Play again ┴────────┘   (Change setup → setup)
```

State (in `Imposter.tsx`): `phase`, `names`, `impostersWanted`, `category`, `tellImposter`, `round` (`{ entry, category, imposters[], starter }`), `turn`, `used` (words already played), `secs` (time left), `total` (what the ring is measured against) and `running` for the timer.

## Difficulty

| Level | Words | Hints |
| --- | --- | --- |
| Easy | Everyday words that are clearly different (Dog vs Cat, Coffee vs Tea) | Direct |
| Medium | Familiar words from the same family (Penguin vs Seal, Karaoke vs Concert) | Subtler |
| Hard | Near-identical pairs (Crocodile vs Alligator, Latte vs Cappuccino, Referee vs Umpire) | Deliberately vague; could describe either word |

## Custom words

Pick **Custom words** in the category list to type your own pairs. Each pair has a **crew word** and an **imposter word** (required, must differ ignoring case) and optional hints under "Add hints". Blank hints are simply not shown in the game. Add up to 10 pairs; the Deal button is disabled until at least one pair is valid. Custom pairs live in component state only (they aren't saved between visits).

## No repeats in a session

Every pair has a stable key (`<category>|<word>|<related>`; custom pairs use `Custom words|<word>|<related>` in lower case). Keys of pairs already played are kept in `sessionStorage["imposter-used-pairs"]`, so a pair never repeats for the rest of the browser session, including after a reload or "Change setup".

Each round picks at random from the unused pairs in the chosen set (category + difficulty, or the custom list). When every pair in a set has been played, that set's history is cleared, a notice is shown ("You've played every pair in this set…") and play continues, never repeating the pair just played. Sets are independent: exhausting Easy Animals doesn't affect Hard Places.

## Content

`src/games/imposter/words.ts` holds the built-in bank: 8 categories (Food & drink, Animals, Places, Activities, Everyday things, Festivals & celebrations, Sports & games, Jobs & school), each with Easy, Medium and Hard tiers, 159 pairs in total.

```ts
["Penguin", "Cold, waddles, black and white",   // crew word + hint
 "Seal",    "Cold, slides on ice, whiskers"]     // imposter word + hint
```

To add pairs, append a tuple to the right tier inside `category(...)`. Guidelines: crew words are unique across the whole bank; a hint never contains either word; Easy pairs should be obviously different, Hard pairs should be so close that the hints could fit both. Add a category by adding a `category("Name", { Easy, Medium, Hard })` call; the dropdown builds from `wordCategories`. `builtInPool(category, level)` returns a set's pairs.

## Files

| File | Responsibility |
| --- | --- |
| `Imposter.tsx` | All screens and the state machine |
| `words.ts` | Word bank, levels, `builtInPool` |
| `CustomPairs.tsx` | Custom pair editor and validation (`customEntries`) |
| `index.ts` | Re-export |
| `src/app/play/imposter/page.tsx` | Route, metadata, `GameShell` |
| `online.ts` | `imposterOnline`: the online game (secret words per phone, clue turns, secret vote, scoring), `nextRound` |
| `PlayOnline.tsx` | Online screen: word card, clues, vote, reveal |

Shared: `PlayerSetup`, `lib/ui.ts`, `lib/random.ts`.

## Edge cases and decisions

- See "No repeats in a session" above for how repeats are prevented.
- Imposters are chosen with a shuffle of player indexes; the starter is random and may or may not be an imposter.
- The number of imposters is clamped whenever players are removed.
- Blank names fall back to "Player N".
- The timer never blocks the game; it's advisory. It starts by itself, can be paused and resumed, and "+30 sec" adds time to both the clock and the ring's total (so the ring visibly refills a little). At 0 the ring clears fully, the clock says "Time's up" and a single beep plays; "+30 sec" then restarts it.

## Ideas

- Scoring across rounds.
- Voting UI with per-player tallies.
- Saving custom pairs between visits (needs storage beyond the session).

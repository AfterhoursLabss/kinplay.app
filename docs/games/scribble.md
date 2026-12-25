# Scribble (draw and guess): game specification

## 1. Overview

- Players: 2 to 10, friends only. There is no bot mode.
- Each player uses their own device.
- One player draws a word and the others guess it.
- The highest total score wins.
- Devices: phone, tablet and laptop.

## 2. Creating and joining a room

1. The host enters a name and creates a room. A room code is shown.
2. The host selects the number of players (2 to 10) and rounds (2 to 8, default 3).
3. Friends enter their name and the room code.
4. The host starts the game once at least 2 players have joined.

Rooms are private and can be joined only with the code.

## 3. Turns and rounds

- A round is complete when every player has drawn once.
- The first drawer is picked at random and shown to everyone. Turns then follow the joining order.

**A turn**

1. The drawer is shown 5 words and picks one within 15 seconds. If they do not, one is picked at random.
2. The drawer has 80 seconds to draw.
3. The others type their guesses.
4. The turn ends when everyone has guessed correctly or the time runs out.
5. The word and the scores are shown.

## 4. Guessing

- No letters, blanks or word length are shown to guessers. The only hint is the feedback on each guess.
- Players can guess as many times as they want, with no penalty.
- Wrong guesses are visible to everyone.
- A correct guess is hidden. Others only see that the player guessed it.
- Each guess shows its result to the player who made it: **correct**, **close** (one letter off) or **wrong**.
- Capital letters and extra spaces are ignored.
- The drawer cannot type in the chat. Players who have guessed cannot post until the turn ends.

## 5. Drawing tools

- Pen with 3 sizes
- 12 colours
- Eraser
- Fill
- Undo
- Clear

Writing the word or its letters is not allowed. Players can report the drawing to the host, who can end the turn.

## 6. Scoring

| Who | Points |
|---|---|
| Guesser | 50 to 100: 50 + 50 × (seconds left ÷ 80), rounded |
| Drawer | 20 for each player who guesses correctly |

Players tied for the highest score share the win.

## 7. Words

- Words are suitable for children and grouped by category.
- The host can add their own words before the game starts.
- A word does not repeat within a game.

## 8. Disconnection

- A disconnected player's drawing turns are skipped. If they are drawing, the turn ends.
- They can rejoin with the same name and code, and keep their score.
- If the host leaves, the next player in joining order becomes the host.
- If only one player remains connected for 60 seconds, the game ends and the scores are final.

## 9. Safety

- A bad-word filter applies to names, guesses and custom words.
- The host can remove a player. A removed player cannot rejoin that room.

## 10. Game over

- The final ranking and scores are shown.
- **Play again** restarts in the same room with those who choose it (at least 2).
- **Back** returns to the start screen.

## 11. Screens

| Screen | What it shows |
|---|---|
| Start | Create room, Join room |
| Room | Room code, players joined, rounds, custom words, Start |
| Who starts | The name of the first drawer |
| Word choice | 5 words and a timer (drawer only) |
| Game | Canvas, tools (drawer), chat, timer, round number, scores |
| Turn result | The word and points earned |
| Final result | Ranking, Play again, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Timer and round on top, canvas in the middle, chat and guess box below |
| Tablet | Canvas with scores at the side and chat below |
| Laptop | Scores on the left, canvas in the centre, chat on the right |

The drawing must look the same on every screen size.

---

# Implementation

- **Route:** `/play/scribble`
- **Players:** 2–10, online only
- **Category:** Party
- **Code:** `src/games/scribble/`

## Decisions

Where the specification leaves something open:

- **Start screen.** The shared room screen is the first screen (create or join), as online is the only way to play.
- **Spaces.** All spaces are ignored in guesses, so "icecream" matches "ice cream".
- **Close guesses** are shown to everyone as an ordinary guess. Only the player who made it is told it was close.
- **Custom words** (up to 100, 2 to 24 characters) stay on the host's phone until the start. While there are unused ones, up to 2 of the 5 choices come from them. The drawer sees each word's category; guessers never do.
- **A word that wasn't picked** can be offered again. Only drawn words are used up.
- **Turn result** shows for 7 seconds, "who starts" for 3.5.
- **Ended turns** (reported, or the drawer dropped off) keep the points already earned.
- **Alone.** While only one player is connected, no new turn starts. The 60 seconds stop if someone comes back.
- **Removed players** disappear from the scores. Their name and phone can't rejoin that room.
- **Host leaves:** see [Resilient rooms](../online-play.md#resilient-rooms). A host whose connection drops has 5 seconds to come back first.
- **Play again** starts 10 seconds after two people choose it, or at once when everyone connected has. The others can watch.
- **The bad-word filter** is a short list (English, romanised Hindi and Tamil) in `src/lib/badWords.ts`. It is a courtesy between friends, not moderation.

## Flow

`first` (who starts) → `choose` → `draw` → `result` → next `choose` … → `over`. Everything that happens by itself is in `timers()` in `online.ts`.

## The drawing

Every phone gets the same list of small text ops (`p` stroke part, `f` fill, `u` undo, `c` clear) and paints them into the same 1000 × 750 grid with its own code in `raster.ts`, not with the browser's drawing functions. Those smooth edges differently on each device, and a fill could then leak on one phone and not on another. The finished grid is scaled to fit the screen. The drawer sends a stroke about every 70 ms through the room's [live channel](../online-play.md#live-channel). Someone who joins late replays the list.

Paper and pens keep the same colours in light and dark (`palette.ts`).

## Interaction and feel

- Guess box right under the canvas on phones, so both stay visible above the keyboard. Newest guesses are at the top, next to the box.
- Sounds: go when drawing starts, a pop when someone guesses it, correct/wrong for your own guess, the bell at the end of a turn, a fanfare at the end of the game.
- Guessed players turn mint with a check in the scores.

## Files

| File | Job |
|---|---|
| `online.ts` | All the rules: turns, guesses, points, custom words, dropping out, Play again |
| `raster.ts` | The drawing: ops, undo, fill, pixels |
| `words.ts` | Built-in words by category. Add words here; a test checks that none repeats |
| `palette.ts` | Paper and the 12 colours |
| `Scribble.tsx` | Room settings, screen layout, final result |
| `Board.tsx` | Canvas and drawing tools |
| `parts.tsx` | Word choice, turn result, chat, scores, report |
| `*.test.ts` | Rules and drawing tests (`npm test`) |

## Known limits

- The host's phone knows the word, because it runs the game. See [Trust](../online-play.md#trust).
- Needs the current `database.rules.json` to be published in Firebase.

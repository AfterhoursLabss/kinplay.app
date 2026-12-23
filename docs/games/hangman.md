# Hangman

- **Route:** `/play/hangman`
- **Players:** 1, against the computer
- **Category:** Casual
- **Code:** `src/games/hangman/`

Sections 1 to 11 are the game specification. Sections 12 onwards describe how it is built.

## 1. Overview

- Players: 1 (solo).
- The computer picks a hidden word and the player guesses it one letter at a time.
- Each wrong letter draws one part of a stick figure.
- The game is safe for children.
- Devices: phone, tablet and laptop.

## 2. Starting a game

1. The player selects **Easy**, **Medium** or **Hard**.
2. The player selects a category or **Random**.
3. Tap **Start**.

## 3. Levels

| Level | Letters in the word | Wrong letters allowed |
|---|---|---|
| Easy | 3 to 5 | 5 |
| Medium | 6 to 8 | 10 |
| Hard | 9 or more | 10 |

## 4. Categories

- Animals
- Birds
- Fruits and vegetables
- Food
- Countries
- Cities
- Movies
- Sports
- Nature
- Space
- Vehicles
- Jobs
- School
- Household items
- Body parts
- Musical instruments
- Random (picks from all categories)

## 5. Words

- All words and movie titles must be suitable for children.
- Each category needs words for all three levels.
- A word does not repeat until the other words in its category and level have been used.
- Only the letters A to Z are guessed. Spaces and hyphens are shown from the start and do not count towards the length.

## 6. Game rules

1. The word is shown as one blank for each letter.
2. The player taps a letter on the on-screen keyboard. On a laptop, the physical keyboard also works.
3. A correct letter appears in every position where it occurs.
4. A wrong letter draws the next part of the figure.
5. A used letter is marked as correct or wrong and cannot be chosen again.
6. The player wins by revealing every letter.
7. The game is over when the last part, the right leg, is drawn.

## 7. Drawing

- The figure is a simple, flat 2D line drawing with a friendly, smiling face.
- There is no rope or noose.
- There is no dying or falling animation. When the last part is drawn, the figure stays still and the game over message appears.

| Wrong letter | Easy (5) | Medium and Hard (10) |
|---|---|---|
| 1 | Head with face | Head |
| 2 | Body | Eyes |
| 3 | Both arms | Nose |
| 4 | Left leg | Mouth |
| 5 | **Right leg** | Body |
| 6 |  | Left arm |
| 7 |  | Right arm |
| 8 |  | Hands |
| 9 |  | Left leg |
| 10 |  | **Right leg** |

The screen also shows the number of wrong letters left.

## 8. Hint

- One hint per word.
- It reveals one hidden letter, in every position where it occurs.
- It does not draw a part, but it lowers the score.

## 9. Score and streak

- A win gives 100 points, minus 10 for each wrong letter and minus 20 if the hint was used.
- A win always gives at least 10 points.
- A loss gives 0 points.
- The streak counts wins in a row. A loss, or leaving an unfinished word, resets it.
- The best score for one word, the total score and the best streak are saved on the device.

There is no timer.

## 10. Game over

- The result (won or lost), the full word and the score are shown.
- **Play again** starts a new word with the same level and category.
- **Back** returns to the start screen.

## 11. Screens

| Screen | What it shows |
|---|---|
| Start | Level, category, Start, total score, best streak |
| Game | Drawing, blanks, category, keyboard, wrong letters left, Hint, score, streak, Back |
| Result | Won or lost, the word, score, streak, Play again, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Drawing on top, word in the middle, keyboard at the bottom |
| Tablet | Same arrangement with a larger drawing and keys |
| Laptop | Drawing on the left; word and keyboard on the right |

A long word must wrap or shrink to fit the screen.

## 12. Interaction and feel

- **Start screen:** level chips, category chips (all visible, no dropdown), Start, then total score, best streak and best word.
- **Right letter:** pops into the word, its key turns mint with a tick (`sfx.correct`).
- **Wrong letter:** the next part fades in, its key turns pink with a cross (`sfx.wrong`).
- **Status line** (`aria-live`) says what the last letter did. The drawing and the word have text descriptions for screen readers.
- **End of a word:** the finished drawing or word stays up for 1.4s, then the result replaces it. A lost word shows the figure standing still and the letters that were missing in red.
- **Keyboard:** A to Z in 7 columns on phones (6 below 360px, 9 from `sm`), so keys stay 44px high.
- **Long words:** letters shrink to fit; phrases wrap between words, never inside one.
- **Layout:** as in section 11, with `wide="xl"`. The drawing's height follows the height of the screen.

## 13. Flow / state machine

`start` → `play` → `won` or `lost` → result → Play again (`play`) or Back (`start`).

## 14. Files

| File | Responsibility |
| --- | --- |
| `words.ts` | The words of each category. |
| `engine.ts` | Rules: levels, picking a word, guessing, hint, score. Pure, no React. |
| `engine.test.ts` | Rule tests, word list checks and random games. |
| `Figure.tsx` | The drawing, part by part, for both part lists. |
| `parts.tsx` | Word tiles, letter keys and number boxes. |
| `Hangman.tsx` | Screens, saved scores, sounds, analytics. |

The cover art is the `hangman` scene in `components/art/GameArt.tsx`.

**Adding words:** put them in the right category in `words.ts`; the level comes from the length. The tests check that every category has at least 8 words per level, that no word appears twice and that only letters, spaces and hyphens are used.

## 15. Edge cases and decisions

- **Score on the game screen** is what the word is worth right now: it starts at 100 and goes down.
- **Random** picks a category first, then a word, so every category comes up equally often. The word's own category is shown.
- **No repeats:** used words are remembered on the device (`localStorage["kinplay-hangman-used"]`), so closing the game does not bring them back. When a list runs out it starts over, without repeating the last word straight away.
- **Hint on the last hidden letter** finishes the word and counts as a win.
- **Streak:** the current streak lasts while the game is open. Back during a word, or leaving the game, ends it. The best streak is saved.
- **Saved scores:** `kinplay-best:hangman` (best word), `kinplay-best:hangman-total` and `kinplay-best:hangman-streak`.

## 16. Ideas / future

- One player types a word for the others to guess on the same phone.

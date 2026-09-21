# Trivia Trail

- **Route:** `/play/trivia-trail`
- **Players:** 1–8, one shared phone (hot-seat)
- **Category:** Trivia
- **Code:** `src/games/trivia-trail/`

## Concept

A pass-the-phone quiz. Each player answers their own multiple-choice question in turn; the player with the most points at the end wins. Solo play works too as a personal score.

## How to play

1. Enter names and pick how many questions each player gets.
2. The card shows whose turn it is, the topic, the question and four options.
3. Tap an answer. The right answer turns mint with a check icon; a wrong pick turns pink with an X icon and the correct answer is shown.
4. Tap **Pass to *Name*** for the next turn.
5. After the last question the results screen lists scores; ties are called out.

## Options

| Option | Values | Default |
| --- | --- | --- |
| Players | 1–8 | 2 |
| Difficulty | Easy, Medium, Hard | Easy |
| Questions each | 3, 5 or 8 (only values that fit the level's bank: `players × n ≤ questions at that level`) | 3 |

## Difficulty

| Level | Questions | Wrong answers |
| --- | --- | --- |
| Easy | Common knowledge anyone can answer (largest planet, capital of India, national bird) | Clearly wrong |
| Medium | General knowledge most adults know (who was the first PM of India, what is the capital of Canada) | Tempting |
| Hard | Specific facts that take real knowledge (which star is closest to the Sun, who won the 2020 Best Picture Oscar) | Every option looks right |

## No repeats in a session

Each question has a stable key (its text). Keys already asked are stored in `sessionStorage["trivia-used-questions"]` (oldest first), so a question is not repeated for the rest of the browser session, including across "Play again", "Change setup" and reloads. Each game draws from the unplayed questions at the chosen level (`takeFresh` in `src/lib/sessionHistory.ts`).

When fewer unplayed questions remain than a game needs, all the unplayed ones are used first, the **least recently played** ones fill the gap, that level's history starts over, and a notice ("You've played most questions at this level…") is shown on the first question. So the questions you saw most recently are the last to come back. Levels are tracked separately.

## Flow

```text
setup → question (answer → feedback → next) × N → results → Play again / Change setup
```

- Total questions = players × questions each. The deck is drawn as above and shuffled.
- Whose turn: `step % players.length`.
- One point per correct answer. Answers lock after the first tap.

State (in `TriviaTrail.tsx`): `names`, `perPlayer`, `level`, `used`, `notice`, `deck` (`null` = setup), `players`, `scores`, `streaks`, `step`, `picked`.

## Content

`src/games/trivia-trail/questions.ts` holds 260 questions (84 Easy, 91 Medium, 85 Hard) across Space, Geography, Science, Nature, History, Culture, Movies, Food, Sports, Tech, Maths, India and Fun & games.

```ts
["Space", "Which planet is known as the Red Planet?",   // topic, question
 "Mars", "Venus", "Mercury", "Jupiter"]                  // correct answer FIRST, then 3 wrong
```

The correct answer is always first in the data; options are shuffled when a game starts. To add questions, append a tuple to the right tier. Rules: question text must be unique across the whole bank (it is the key); the four options must differ; only factual, unambiguous answers (avoid "largest/first/most" questions that have changed or are disputed); keep the level guide above in mind. Each level needs at least 64 questions so 8 players × 8 questions works.

## Interaction and feel

- Progress bar across the whole deck, current player's avatar, points and a flame streak chip after two correct answers in a row.
- Options are chunky 3D buttons with A–D badges. Correct answers pop; wrong ones shake.
- A bottom `FeedbackSheet` slides up (mint for correct, pink for wrong) with the correct answer and a **Pass to *Name*** button.
- The results screen has an animated trophy and a leaderboard with bars filling in; sounds for correct, wrong and win.

## Files

| File | Responsibility |
| --- | --- |
| `TriviaTrail.tsx` | Setup, question, results screens |
| `questions.ts` | Question bank and `Question` type |
| `index.ts` | Re-export |
| `src/app/play/trivia-trail/page.tsx` | Route |

## Edge cases and decisions

- The "questions each" choices shrink with more players so a game never needs more questions than the level has.
- Correct/wrong feedback uses Lucide `Check` / `X` icons and text as well as colour.
- Solo mode shows `score / total` instead of a leaderboard.

## Ideas

- Topic picker, timers per question.
- Streak bonuses.
- Larger or user-supplied question packs.

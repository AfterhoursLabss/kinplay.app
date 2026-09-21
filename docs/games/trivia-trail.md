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
| Questions each | 3, 5 or 8 (only values that fit the bank: `≤ floor(34 / players)`) | 3 |

## Flow

```text
setup → question (answer → feedback → next) × N → results → Play again / Change setup
```

- Total questions = players × questions each. The deck is a shuffled slice of the bank.
- Whose turn: `step % players.length`.
- One point per correct answer. Answers lock after the first tap.

State (in `TriviaTrail.tsx`): `names`, `perPlayer`, `deck` (`null` = setup), `players`, `scores`, `step`, `picked`.

## Content

`src/games/trivia-trail/questions.ts` holds 34 questions across Space, Geography, Science, Nature, Culture, Fun & games and Maths.

```ts
{ topic: "Space", q: "Which planet is known as the Red Planet?",
  a: ["Mars", "Venus", "Mercury", "Jupiter"] }   // a[0] is ALWAYS the correct answer
```

Options are shuffled when a game starts, so keep the correct answer first in the data. To add questions, append objects; use factual, unambiguous answers with plausible distractors.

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

- With many players the per-player choices shrink so no question repeats within a game.
- Correct/wrong feedback uses Lucide `Check` / `X` icons and text as well as colour.
- Solo mode shows `score / total` instead of a leaderboard.

## Ideas

- Category picker, difficulty levels, timers per question.
- Streak bonuses.
- Larger or user-supplied question packs.

# Tic-Tac-Toe

- **Route:** `/play/tic-tac-toe`
- **Players:** 1–2 (two people on one phone, you against the computer, or two people online on their own phones)
- **Category:** Strategy
- **Code:** `src/games/tic-tac-toe/`

## Concept

The classic 3×3 game. Players take turns placing X and O; the first to get three in a row (across, down or diagonally) wins, and a full board with no line is a draw. Against the computer on Hard it can never be beaten: the best you can do is draw.

## How to play

1. Choose **Two players** or **Vs computer** (and its level), and enter your name(s).
2. Tap a square (or press **1–9**, left to right and top to bottom) to place your mark.
3. Three in a row wins. The winning line is struck through, then the result card replaces the board.
4. **Play again** swaps who plays X, and X always moves first, so the starter alternates. A scoreboard (wins for each player and draws) is kept until you change the setup.


## Online

Two people, each on their own phone. Tap **Play online with friends** on the setup screen, then **Create a room** and share the 4-character code or invite link; the other player taps **Join**. Seats (and so who starts as X) are random. After each round either player taps **Play again**: marks swap so the other player starts, and a running score of wins and draws is kept. Rooms, the lobby and the rules are shared by every online game ([online-play.md](../online-play.md)).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Opponent | Two players, Vs computer | Vs computer |
| Computer level | Easy, Medium, Hard | Medium |

## Rules and logic

All rules and the computer live in `src/games/tic-tac-toe/engine.ts` (pure functions):

- The board is 9 cells (`0 1 2 / 3 4 5 / 6 7 8`). `LINES` holds the 8 winning lines; `winner(board)` returns the mark and its line, and `play` rejects taken or out-of-range squares without mutating the board.
- **Computer:** full minimax search (the game is tiny, so it looks at every possible continuation).
  - **Hard** plays perfectly: it wins whenever the position allows and never loses. Among equally good moves it picks one at random so games vary.
  - **Medium** takes a winning move, blocks an immediate loss, and otherwise plays a random square, so a fork will beat it.
  - **Easy** plays a random square, with a 25% chance of a perfect move.
- Randomness comes from the seeded generator in `lib/prng.ts`.

## Flow

```text
setup → playing (turns alternate; the computer waits 550 ms) → won | draw → result card → Play again (marks swap) / Change setup
```

The winning line stays on the board for 1.3 s (0.7 s for a draw) before the result card replaces the board, so the win can be seen.

## Content

None.

## Interaction and feel

- X and O are drawn as thick rounded strokes that draw themselves in; empty squares preview your mark faintly on hover.
- The strike line animates across the three winning squares.
- Turn chips show each player's mark and running win count; the computer shows "Thinking…".
- Keys 1–9 place a mark. Sounds on each move, and a win / lose / draw sound.

## Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules, `winner`, minimax, `chooseMove` |
| `TicTacToe.tsx` | Setup, board, marks, strike line, turn flow, scoreboard |
| `index.ts` | Re-export |
| `src/app/play/tic-tac-toe/page.tsx` | Route |
| `BoardGrid.tsx` | The 3x3 board and winning line, shared by both modes |
| `MarkIcon.tsx` | The drawn X and O |
| `online.ts` | `tttOnline`: the online game (turn check, rounds, score) |
| `PlayOnline.tsx` | Online screen: both players, board, round result and Play again |

## Testing notes

- **Engine (11,563 checks):** every winning line for both marks, no false wins, illegal moves rejected, no mutation, and an **exhaustive walk of every possible game** that reproduces the known totals: 255,168 games (131,184 X wins, 77,904 O wins, 46,080 draws) and 958 distinct end positions (626 / 316 / 16).
- **Perfect play:** Hard, playing as X and as O, was tested against every possible sequence of opponent replies (and every equally good choice it might make): it lost 0 games. Hard vs Hard always draws, and Hard's chosen move was checked against the optimal set for 10,830 positions.
- **Levels:** Hard beat a random player 348–0 (52 draws); Medium 321–16; Easy 223–125; Hard beat Medium 99–0 and Easy 151–0.
- **UI:** scripted win (top row), scripted draw, the mark swap and key `5`; then 9 games against Hard with random human moves (the human won none) and games at Medium and Easy.

## Edge cases and decisions

- Marks, not players, are tracked by the engine; the screen maps marks to players so the tally follows the person, not the symbol.
- Clicks during the computer's turn or on a taken square are ignored.

## Ideas

- Best-of-3/5 series, a 4×4 board, ultimate tic-tac-toe.

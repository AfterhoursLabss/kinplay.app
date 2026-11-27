# Four in a Row

- **Route:** `/play/four-in-a-row`
- **Players:** 1–2 (two people on one device, you against the computer, or two people online on their own phones)
- **Category:** Strategy
- **Code:** `src/games/four-in-a-row/`

## Concept

The classic drop-a-disc game on a 7-column, 6-row board. Players take turns dropping a disc into a column; it falls to the lowest free slot. The first to line up four discs (horizontally, vertically or diagonally) wins. If the board fills up first, it's a draw.

## How to play

1. Choose **Two players** or **Vs computer** (and its level), and enter your name(s).
2. Tap a column (or press **1–7**) to drop a disc.
3. Connect four. The winning discs light up.

The starting player alternates on every "Play again".


## Online

Two people, each on their own phone. Tap **Play online with friends**, **Create a room** and share the code or invite link; the other player taps **Join**. Seats are random; the first seat plays pink and starts. After each round either player taps **Play again**; the other player starts the next round and a running score of wins and draws is kept. Rooms and rules are shared by every online game ([online-play.md](../online-play.md)).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Opponent | Two players, Vs computer | Vs computer |
| Computer level | Easy, Medium, Hard | Medium |

## Rules and logic

All rules and the computer live in `src/games/four-in-a-row/engine.ts` (pure functions):

- The board is a flat array of 42 cells, row 0 at the **bottom**, so gravity simply fills row 0 upwards. `drop` returns the new board and the row a disc landed in, or `null` if the column is full.
- `winLine(board, row, col)` looks in four directions from the last disc (across, up, and both diagonals), counting both ways. If a line of 4+ exists it returns **all** its cells (so a five-in-a-row highlights all five). It works on (row, col) pairs, so a run can never wrap from the end of one row to the start of the next.
- **Computer:** negamax search with alpha-beta pruning. It takes an immediate win, blocks the opponent's, and otherwise looks ahead: 2 moves (Easy), 4 (Medium) or 6 (Hard). Positions are scored by counting every window of four cells (own discs help, mixed windows are ignored, opponent threats hurt) plus a centre-column bonus, and centre columns are tried first. Easy also plays a random legal move 30% of the time so it can be beaten. Ties are broken with the seeded random generator. A Hard move takes roughly 15 ms.

## Flow

```text
setup → playing (human / computer turns alternate) → won | draw → Play again (other player starts) / Change setup
```

The computer waits 650 ms ("Thinking…") before dropping its disc so the move is easy to follow. Human input is ignored while it is the computer's turn.

## Content

None.

## Interaction and feel

- **Result:** the winning four discs pulse for about 1.5 s (0.8 s for a draw), then the result card **replaces the board**. The board also grows on desktop (up to 38 rem, limited by the window height).
- Discs fall in with a springy drop from the top of the board; the last disc is the only one that animates.
- Each disc carries a shape as well as a colour (player 1: a solid dot, player 2: a ring) so the players can be told apart without seeing colour.
- Column buttons highlight on hover/focus and show a drop arrow; full columns are disabled. Keyboard: Tab to a column and press Enter, or press 1–7 anywhere.
- Sounds on each drop and a win/lose/draw sound. In the computer game, losing plays the "wrong" sound.

## Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Board, `drop`, `winLine`, computer (`chooseMove`, `scoreMoves`) |
| `FourInARow.tsx` | Setup, board rendering, turn flow, computer scheduling |
| `index.ts` | Re-export |
| `src/app/play/four-in-a-row/page.tsx` | Route |
| `DiscBoard.tsx` | The 7x6 board with falling discs and the pulsing winning line, shared by both modes |
| `online.ts` | `fourOnline`: the online game (turn check, rounds, score) |
| `PlayOnline.tsx` | Online screen: both players, board, round result and Play again |

## Testing notes

- **Engine (155 checks):** gravity and stacking, full columns, wins in all four directions checked from every cell, five in a row, wins touching the board edges, no false win across the row boundary, gaps breaking a line, a genuine drawn board, the computer taking a win, blocking a loss, choosing the double-threat setup that forces a win, and never choosing a full column.
- **Strength:** in matches the computer beat a random player 60–0 on Hard, 60–0 on Medium and 56–4 on Easy; Hard beat Medium 8–1 (15 draws) and Medium beat Easy 26–2.
- **UI:** a scripted two-player game (win, highlight, alternating starter, key `4`) and games against the computer at every level, where the result the screen showed was compared with a separate, independently written read of the board every time.

## Edge cases and decisions

- The column is the button, so the whole column is the tap target (mobile friendly). Clicks on full columns or during the computer's turn are ignored.
- Winning discs pulse for people who allow motion.

## Ideas

- Undo, hints, board sizes, a "connect five" mode.

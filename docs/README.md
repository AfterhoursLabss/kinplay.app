# Kinplay App docs

Start here. Keep these files in sync with the code: every change updates the docs it touches.

| Doc | What it covers |
| --- | --- |
| [app.md](app.md) | How the installable app works, its rules, and how it differs from the website |
| [releasing.md](releasing.md) | Publishing to Google Play, the App Store, the Microsoft Store and GitHub |
| [app-context.md](app-context.md) | What Kinplay is, who it's for, product principles, current scope |
| [architecture.md](architecture.md) | Stack, directory layout, routing, data flow, state and motion conventions |
| [design-system.md](design-system.md) | Colour tokens, light/dark theme, mobile-first rules, shared UI classes |
| [adding-a-game.md](adding-a-game.md) | Step-by-step checklist for shipping a new game |
| [analytics.md](analytics.md) | Firebase Analytics setup, every event and parameter, and how to measure each game |
| [online-play.md](online-play.md) | Online rooms (Poker with friends): Firebase setup, data layout, security rules, local emulator testing |

## Games

| Game | Route | Players | Doc |
| --- | --- | --- | --- |
| Imposter | `/play/imposter` | 3–12 | [games/imposter.md](games/imposter.md) |
| Trivia Trail | `/play/trivia-trail` | 1–8 | [games/trivia-trail.md](games/trivia-trail.md) |
| Pass the Bomb | `/play/pass-the-bomb` | 2–12 | [games/pass-the-bomb.md](games/pass-the-bomb.md) |
| Fast Fingers | `/play/fast-fingers` | 2 | [games/fast-fingers.md](games/fast-fingers.md) |
| Tile Tumble | `/play/tile-tumble` | 1–4 | [games/tile-tumble.md](games/tile-tumble.md) |
| Snake | `/play/snake` | 1 | [games/snake.md](games/snake.md) |
| Ludo | `/play/ludo` | 2–6: vs 1–5 bots, on one phone, or online | [games/ludo.md](games/ludo.md) |
| Bingo | `/play/bingo` | 1 vs a bot, or 2–5 online | [games/bingo.md](games/bingo.md) |
| Dots and Boxes | `/play/dots-and-boxes` | 1 vs a bot, 2–6 on one phone, or 2–6 online | [games/dots-and-boxes.md](games/dots-and-boxes.md) |
| Chain Reaction | `/play/chain-reaction` | 1 vs a bot, 2–8 on one phone, or 2–8 online | [games/chain-reaction.md](games/chain-reaction.md) |
| UNO | `/play/uno` | 1 vs three bots, or 2–10 online | [games/uno.md](games/uno.md) |
| Scribble | `/play/scribble` | 2–10 online | [games/scribble.md](games/scribble.md) |
| Hangman | `/play/hangman` | 1 | [games/hangman.md](games/hangman.md) |
| Sudoku | `/play/sudoku` | 1 | [games/sudoku.md](games/sudoku.md) |
| Block Puzzle | `/play/block-puzzle` | 1 | [games/block-puzzle.md](games/block-puzzle.md) |
| Maze Paint | `/play/maze-paint` | 1 | [games/maze-paint.md](games/maze-paint.md) |
| Slice the Fruit | `/play/slice-the-fruit` | 1 | [games/slice-the-fruit.md](games/slice-the-fruit.md) |
| Snakes & Ladders | `/play/snakes-and-ladders` | 2–4 | [games/snakes-and-ladders.md](games/snakes-and-ladders.md) |
| Four in a Row | `/play/four-in-a-row` | 1–2 | [games/four-in-a-row.md](games/four-in-a-row.md) |
| Tic-Tac-Toe | `/play/tic-tac-toe` | 1–2 | [games/tic-tac-toe.md](games/tic-tac-toe.md) |
| 2048 | `/play/2048` | 1 | [games/2048.md](games/2048.md) |
| Hold or Roll | `/play/hold-or-roll` | 2–4 | [games/hold-or-roll.md](games/hold-or-roll.md) |
| Page Wars | `/play/page-wars` | 1 vs computer, 2 on one phone, or 2 online | [games/page-wars.md](games/page-wars.md) |
| Poker | `/play/poker` | 1 vs 1–7 computer players, or 2–8 online (friends + optional computer players) | [games/poker.md](games/poker.md) |

Catalogue entries marked `soon` in `src/data/games.ts` (Word Nest, Bluff Café, Pixel Picnic) are teasers with no playable game yet, so they have no doc.

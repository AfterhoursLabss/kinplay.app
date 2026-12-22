# Dots and Boxes: game specification

## 1. Overview

- Players: 2 to 6 with friends, or one player against one bot.
- Players take turns drawing lines between dots to close squares.
- Whoever closes a square gets their initial in it.
- Goal: have the most squares when the board is full.
- Devices: phone, tablet and laptop.

## 2. Choosing how to play

The start screen has two buttons: **Play with bot** and **Play with friends**.

### 2.1 Play with bot

1. The player enters a name.
2. The player selects **Easy**, **Medium** or **Hard**.
3. The player selects the board size (default 6×6 dots).
4. The game starts. There is no turn timer.

### 2.2 Play with friends

The player selects **One device** or **Own device**. Both need 2 to 6 players.

**One device**

1. Select the number of players and the board size.
2. Enter each player's name.
3. Each player picks a colour.
4. Tap **Ready** to start. There is no turn timer.

**Own device**

1. The host creates a room and selects the number of players and the board size. A room code is shown.
2. Friends join with the room code.
3. Each player enters a name, picks a colour and taps **Ready**.
4. The game starts when the room is full and everyone is ready.

The turn timer is 15 seconds.

## 3. Board size

A board of N×N dots has (N−1)×(N−1) squares and 2×N×(N−1) lines.

- The host (or the player, on one device or against a bot) can pick any size from **4×4 to 9×9 dots**.
- The default follows the player count:

| Players | Dots | Squares | Lines |
|---|---|---|---|
| 2 | 6×6 | 25 | 60 |
| 3 | 7×7 | 36 | 84 |
| 4 | 7×7 | 36 | 84 |
| 5 | 8×8 | 49 | 112 |
| 6 | 9×9 | 64 | 144 |

## 4. Colours and initials

- Available colours: Red, Green, Yellow, Blue, Purple, Orange.
- A taken colour cannot be picked by anyone else until the game ends. Bots take a free colour at random.
- A player's lines and squares are shown in their colour.
- A square shows the first letter of the owner's name.
- If two names share a first letter, both show two letters (Ravi = **Ra**, Riya = **Ri**). If those also match, a number is added (**Ra1**, **Ra2**).

## 5. Game rules

### 5.1 Who starts

The first player is picked at random and shown to everyone before the first move, including after **Play again**. Turns then follow the joining or name-entry order.

### 5.2 Turns

- On a turn, a player draws one line between two neighbouring dots.
- Lines are horizontal or vertical only, never diagonal.
- A drawn line cannot be drawn again or removed.

### 5.3 Closing squares

- The player who draws the fourth side of a square owns it and gets 1 point.
- Closing a square gives another turn.
- If one line closes two squares, the player gets both squares and one extra turn.
- A player is not forced to close a square.

### 5.4 Game end and winning

- The game ends when all lines are drawn.
- The player with the most squares wins.
- Players tied for the most squares share the win.

## 6. Turn timer and disconnection (Own device only)

### 6.1 Turn timer

- Each line has 15 seconds. The timer restarts after an extra turn is earned.
- When the time ends, a line is drawn automatically using the Medium bot logic.

### 6.2 Disconnection

- The game plays for a disconnected player for up to **5 turns**. Extra turns are part of the same turn.
- If they rejoin within the 5 turns, they continue with the same colour and squares. The count starts again from zero.
- After the 5th turn, they are removed and cannot rejoin. Their lines and squares stay on the board, but they cannot win.
- If only one player remains, that player wins.
- If the host disconnects, the same rules apply and the game continues.

## 7. Bot logic

| Level | How it chooses a line |
|---|---|
| Easy | Any free line at random |
| Medium | 1. Close a square if possible. 2. Otherwise, avoid drawing the third side of a square. 3. If every line does that, give away as few squares as possible. |
| Hard | As Medium, and also plans around chains (see below) |

**Chain:** a row of connected squares that can be closed one after another.

**Hard bot with chains**

- When it must give squares away, it opens the shortest chain.
- When taking a long chain (3 or more squares) while other long chains remain, it may leave the last 2 squares for the opponent, so the opponent has to open the next chain.

A bot waits about 1 second before each line, so players can follow.

## 8. Game over

- The final ranking and each player's square count are shown.
- Two buttons are shown: **Play again** and **Back**.
- **Play again** keeps the same mode and board size. In own-device games, it restarts with those who choose it (at least 2).
- **Back** returns to the start screen.

## 9. Screens

| Screen | What it shows |
|---|---|
| Start | Play with bot, Play with friends |
| Bot setup | Name, level, board size, Start |
| Friends setup | One device or Own device |
| One device setup | Player count, board size, names, colours, Ready |
| Room | Room code, board size, players joined, names, colours, Ready |
| Who starts | The name of the randomly picked first player |
| Game | Dot board, scores, whose turn, timer (Own device) |
| Result | Ranking, square counts, Play again, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Scores on top, board filling the width, whose turn below |
| Tablet | Same arrangement with a larger board |
| Laptop | Board on the left; scores and whose turn on the right |

On a phone, the tap area around each line must be wider than the line itself, especially on 8×8 and 9×9 boards.

## 10. Interaction and feel

- **Route:** `/play/dots-and-boxes`. **Code:** `src/games/dots-and-boxes/`.
- **Drawing:** tap anywhere near a gap between two dots. Each line's tap area is a diamond that reaches the middle of the squares beside it, so the areas never overlap. Hovering previews the line in the player's colour.
- **Newest line:** has a white core, so everyone can see what was just drawn.
- **Closing a square:** the square pops in with the owner's initials (`sfx.correct`). An ordinary line sounds like a pencil (`sfx.pencil`); squares closed by the other side play `sfx.flip`.
- **Keyboard:** the board is one tab stop. Arrow keys move between lines, Enter or Space draws.
- **Status line** (`aria-live`) says whose turn it is and when someone goes again.
- **Layout:** as in section 9, with `wide="xl"`. On phones, 8×8 and 9×9 boards extend past the page padding to use the screen width.

## 11. Flow / state machine

- **Bot and one device** (`DotsAndBoxes.tsx`): `start` → `bot`, or `friends` → `local` → `first` (who starts) → `game` → result.
- **Online** (`online.ts`): lobby (the host picks room and board size; it starts by itself when full) → `pick` (colour and Ready) → `first` → `play` → `over` → `first` again for those who tap Play again.

## 12. Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules: board geometry, drawing, closing squares, ranking, removing a player, bots (`botLine`). Pure, no React. |
| `engine.test.ts` | Rule and bot tests, plus simulated games for every size and player count. |
| `online.ts` | The `OnlineGame`: colours, turn timer, away players, Play again. |
| `online.test.ts` | Online rules, plus random games with players dropping off. |
| `DotBoard.tsx` | The board (SVG), taps and keyboard. |
| `parts.tsx` | `Table` (the game screen), `WhoStarts`, `Result`, `SizeSelect` and the initials `Tag`. |
| `DotsAndBoxes.tsx` | Start and setup screens, the bot and one-device games, analytics. |
| `PlayOnline.tsx` | Online screens. |

Colours and the picker are shared with Ludo and Chain Reaction (`lib/colours.ts`, `components/game/ColourPicker.tsx`), and the initials with Chain Reaction (`lib/initials.ts`). The cover art is the `dots` scene in `components/art/GameArt.tsx`.

## 13. Edge cases and decisions

- **Colour against a bot:** the setup in section 2.1 has no colour choice, so the player is always blue and the bot takes one of the others at random.
- **When the Hard bot leaves two squares:** it adds up what the remaining chains are worth and only gives up the two if that wins more squares overall. It also splits a chain of two down the middle when it must open one, so the player can't use the same trick.
- **Host disconnection:** the game pauses until the host is back, because the host's phone runs it (see [online-play.md](../online-play.md)). This differs from section 6.2, which asks for the game to continue; it needs host hand-over in the shared online layer.
- **Away players:** the first line of each of their turns waits the full 15 seconds, so a short drop-out costs nothing. Extra lines in the same turn come after 1 second. Only turns that end while they are offline count towards the 5.
- **Removed on the last line:** if a player's 5th missed turn also ends the game, they still can't win.
- **Removed players** can watch, and can join again with **Play again**.
- **Changing the number of players** resets the board size to the default for that number.
- **Play again with friends:** once two people have tapped it, the others have 10 seconds to join in (it starts at once if everyone connected has chosen). Colours stay the same.

## 14. Ideas / future

- Host hand-over so a game continues when the host leaves.

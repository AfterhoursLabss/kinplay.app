# Chain Reaction: game specification

## 1. Overview

- Players: 2 to 8 with friends, or one player against one bot.
- Players take turns placing orbs on a grid. Full cells explode and take over neighbouring cells.
- Goal: be the last player with orbs on the board.
- Devices: phone, tablet and laptop.

## 2. Choosing how to play

The start screen has two buttons: **Play with bot** and **Play with friends**.

### 2.1 Play with bot

1. The player enters a name and picks a colour.
2. The player selects **Easy**, **Medium** or **Hard**.
3. The bot takes a random colour from those not taken.
4. The game starts on a 9×6 board. There is no turn timer.

### 2.2 Play with friends

The player selects **One device** or **Own device**. Both need 2 to 8 players.

**One device**

1. Select the number of players.
2. Enter each player's name.
3. Each player picks a colour.
4. Tap **Ready** to start. There is no turn timer.

**Own device**

1. The host creates a room and selects the number of players. A room code is shown.
2. Friends join with the room code.
3. Each player enters a name, picks a colour and taps **Ready**.
4. The game starts when the room is full and everyone is ready.

The turn timer is 15 seconds.

## 3. Colours

- Available colours: **Red, Green, Yellow, Blue, Purple, Orange, Pink, Cyan**.
- A taken colour cannot be picked by anyone else until the game ends.
- In an online room, a colour is freed if its player leaves before the game starts.

## 4. Board

| Players | Board (rows × columns) | Cells |
|---|---|---|
| 2 to 4 (and bot) | 9×6 | 54 |
| 5 or 6 | 12×8 | 96 |
| 7 or 8 | 14×9 | 126 |

The board starts empty. Its size is set when the game starts and does not change.

**Critical mass:** the number of neighbours a cell has (up, down, left, right).

| Cell | Explodes at |
|---|---|
| Corner | 2 orbs |
| Edge | 3 orbs |
| Middle | 4 orbs |

## 5. Game rules

### 5.1 Who starts

The first player is picked at random and shown to everyone before the first move, including after **Play again**. Turns then follow the joining or name-entry order.

### 5.2 A turn

- The player places one orb in an empty cell or a cell of their own colour.
- An orb cannot be placed in another player's cell.
- The turn ends when all explosions have finished.

### 5.3 Explosions

1. A cell explodes when its orbs reach its critical mass.
2. It loses that many orbs and sends one to each neighbouring cell. Diagonals get nothing.
3. Each cell that receives an orb, with all the orbs already in it, changes to the colour of the player whose turn it is.
4. All cells that are full at the same moment explode together. This repeats until no cell is full.
5. Explosions are animated one step at a time, and input is blocked until they finish.

### 5.4 Elimination

- A player with no orbs left is out, and their turns are skipped.
- Nobody can be eliminated before they have had their first turn.

### 5.5 Winning

- The last player with orbs on the board wins.
- The game checks for a winner after each explosion step. Explosions stop as soon as there is a winner, so they cannot loop forever.
- The ranking follows the reverse order of elimination. Players eliminated in the same turn are ranked in turn order from the player who made the move.

## 6. Turn timer and disconnection (Own device only)

### 6.1 Turn timer

- Each turn has 15 seconds.
- When the time ends, an orb is placed automatically using the Medium bot logic.

### 6.2 Disconnection

- The game plays for a disconnected player for up to **5 turns**.
- If they rejoin within the 5 turns, they continue with the same colour and orbs. The count starts again from zero.
- After the 5th turn, they are removed and cannot rejoin. Their orbs are taken off the board.
- If only one player remains, that player wins.
- If the host disconnects, the same rules apply and the game continues.

## 7. Bot logic

| Level | How it chooses a cell |
|---|---|
| Easy | Any allowed cell at random |
| Medium | 1. Win if possible. 2. Set off the explosion that captures the most orbs. 3. Avoid cells next to an opponent's cell that is one orb from exploding. 4. Prefer corners, then edges. |
| Hard | Tries each allowed move, then the player's best reply to it, and picks the move that leaves the bot strongest |

A bot waits about 1 second before placing its orb.

## 8. Game over

- The winner and the ranking are shown.
- Two buttons are shown: **Play again** and **Back**.
- **Play again** keeps the same mode and level. In own-device games, it restarts with those who choose it (at least 2), and the board size follows the new player count.
- **Back** returns to the start screen.

## 9. Screens

| Screen | What it shows |
|---|---|
| Start | Play with bot, Play with friends |
| Bot setup | Name, colour, level, Start |
| Friends setup | One device or Own device |
| One device setup | Player count, names, colours, Ready |
| Room | Room code, player count, players joined, names, colours, Ready |
| Who starts | The name of the randomly picked first player |
| Game | Board, players, whose turn, timer (Own device) |
| Result | Ranking, Play again, Back |

The colour of the grid lines matches the player whose turn it is.

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Players and turn on top, board filling the rest |
| Tablet | Same arrangement with a larger board |
| Laptop | Board in the centre, players on the right |

The whole board must fit on screen without scrolling, including 14×9 on a phone.

## 10. Interaction and feel

- **Route:** `/play/chain-reaction`. **Category:** Strategy. **Code:** `src/games/chain-reaction/`.
- **Placing:** tap an empty cell or one of your own. Cells you can use light up on hover or press.
- **Cells:** each shows its orbs in the owner's colour and the owner's initials in the corner, so colour is never the only clue. A cell one orb from exploding gently pulses.
- **Explosions:** the orbs fly to the neighbouring cells, one step at a time, with a pop that rises in pitch (`sfx.pop`). Long chains speed up: 320 ms a step at first, then 230 ms, then 150 ms. The status line counts the steps. When someone is knocked out, `sfx.boom` plays. With reduced motion, the orbs don't fly and nothing pulses; the board still changes step by step.
- **Keyboard:** the board is one tab stop. Arrow keys move between cells, Enter or Space places an orb.
- **Status line** (`aria-live`) says whose turn it is and who has just gone out.
- **Fitting the screen:** the board's width is worked out from the height left under the header, players and status (`--top` and `--side` in `parts.tsx`), so all of it shows without scrolling.

## 11. Flow / state machine

- **Bot and one device** (`ChainReaction.tsx`): `start` → `bot`, or `friends` → `local` → `first` (who starts) → `game` → result, once the last explosions have played.
- **Online** (`online.ts`): lobby (the host picks the room size; it starts by itself when full) → `pick` (colour and Ready) → `first` → `play` → `over` → `first` again for those who tap Play again.
- Only the position before the move and the cell travel online. Each phone works out the same explosions and plays them from the same server time.

## 12. Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules: board sizes, critical mass, placing and explosions (`play`, `wavesOf`), elimination, ranking, removing a player, bots (`botCell`). Pure, no React. |
| `engine.test.ts` | Rule and bot tests, plus simulated games for every player count. |
| `anim.ts` | Explosion timings, shared by the board and the online host. |
| `online.ts` | The `OnlineGame`: colours, turn timer, away players, Play again. |
| `online.test.ts` | Online rules, plus random games with players dropping off. |
| `useExplosions.ts` | Plays the latest move step by step, with sounds. |
| `OrbBoard.tsx` | The board (SVG), taps and keyboard. |
| `parts.tsx` | `Table` (the game screen), `WhoStarts`, `Result` and the initials `Tag`. |
| `ChainReaction.tsx` | Start and setup screens, the bot and one-device games, analytics. |
| `PlayOnline.tsx` | Online screens. |

Chain Reaction uses all eight player colours (`COLOURS_8` in `lib/colours.ts`); Ludo and Dots and Boxes keep the first six. The cover art is the `chain` scene in `components/art/GameArt.tsx`.

## 13. Edge cases and decisions

- **Small cells on the biggest board:** 14×9 has to fit a phone without scrolling, so its cells are smaller than the usual 44 px tap size (about 38 px on a 390×844 phone). The cells touch each other, so there are no gaps to miss.
- **Online timer:** the 15 seconds start when the explosions of the last move have finished.
- **Late taps:** a tap carries the number of the move the player last saw, so one sent just as the time runs out can't land on a changed board.
- **Hard bot:** strength counts orbs, corners, edges and cells about to burst, minus cells an opponent could take on their next move.
- **Host disconnection:** the game pauses until the host is back, because the host's phone runs it (see [online-play.md](../online-play.md)). This differs from section 6.2, which asks for the game to continue; it needs host hand-over in the shared online layer.
- **Away players:** each of their turns waits the full 15 seconds, so a short drop-out costs nothing. Coming back resets the count to zero.
- **Removed players** can watch, and can join again with **Play again**.
- **Play again with friends:** once two people have tapped it, the others have 10 seconds to join in (it starts at once if everyone connected has chosen). Colours stay the same.

## 14. Ideas / future

- Host hand-over so a game continues when the host leaves.

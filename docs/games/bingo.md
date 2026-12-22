# Bingo

- **Route:** `/play/bingo`
- **Players:** 2–5 online with each on their own phone, or you against one bot
- **Category:** Multiplayer
- **Code:** `src/games/bingo/`

Sections 1 to 11 are the game specification. Sections 12 onwards describe how it is built.

## 1. Overview

- Players: 2 to 5 with friends, or one player against one bot.
- Each player arranges numbers on their own grid. A grid is visible only to its owner.
- Players take turns calling a number, and everyone strikes it.
- Completed lines cut the letters of a word. A player with all letters cut can press **BINGO** to win.
- Devices: phone, tablet and laptop.

## 2. Choosing how to play

The start screen has two buttons: **Play with bot** and **Play with friends**.

### 2.1 Play with bot

1. The player selects **Easy**, **Medium** or **Hard**.
2. The game is one against one on a 5×5 grid.
3. The player arranges their grid and the bot arranges its own randomly.
4. There are no timers. The player or the bot is picked at random to call first.

### 2.2 Play with friends

1. The host selects 2 to 5 players and creates a room. A room code is shown.
2. Friends enter their name and the room code.
3. Each friend taps **Ready** in the room.
4. When the room is full and everyone is ready, the host taps **Start**. Only the host has this button.
5. Everyone arranges their grid within the time limit.
6. A player is picked at random to call first, then turns follow the joining order.

## 3. Grid size and word

| Players | Grid | Numbers | Word | Lines needed | Time to arrange |
|---|---|---|---|---|---|
| 2 (or bot) | 5×5 | 1 to 25 | BINGO | 5 | 60s |
| 3 | 6×6 | 1 to 36 | WINNER | 6 | 90s |
| 4 | 7×7 | 1 to 49 | VICTORY | 7 | 120s |
| 5 | 8×8 | 1 to 64 | CHAMPION | 8 | 150s |

The size is set when the game starts and stays the same until it ends.

The **BINGO** button keeps this name on every grid size.

## 4. Arranging the grid

- The grid starts empty.
- Each tap on an empty square adds the next number in order (1, 2, 3 and so on).
- **Undo** removes the last number.
- **Shuffle** fills the whole grid randomly.
- **Ready** confirms a full grid. The first turn starts when everyone is ready.
- When the time ends, empty squares are filled randomly with the remaining numbers.
- The grid cannot be changed after the first call.

## 5. Calling and striking

**Who starts:** in both bot and friends games, the first caller is picked at random once all grids are ready, including after **Play again**. Everyone is shown who starts before the first call.

1. On their turn, a player taps a number on their grid that has not been called.
2. That number is struck on the caller's grid.
3. The other players see the called number at the top of the screen.
4. Each of them finds it on their own grid and taps it to strike it. No other number can be struck.
5. The next turn starts when every player has struck the number.

| Timer (friends only) | Time | When it ends |
|---|---|---|
| Call a number | 15s | A number is called automatically |
| Strike the called number | 10s | The number is struck automatically |

## 6. Lines and letters

- A line is a full row, a full column, or one of the two corner-to-corner diagonals.
- Each completed line is struck through and cuts one letter of the word, automatically and from left to right.
- If one number completes several lines, one letter is cut for each.
- Lines beyond the length of the word have no extra effect.

## 7. Winning

- The **BINGO** button appears **only for a player who has cut all their letters**. Other players do not see it.
- **The first player to press it wins.** Completing the letters first is not enough.
- Two players with similar grids can complete on the same number. Both see the button, and whoever presses first wins.
- Until someone presses it, the game continues and the button stays available.
- In friends games, the server decides which press arrived first. If two are exactly equal, the earlier player in turn order wins.
- A disconnected player who has cut all their letters wins if nobody presses **BINGO** within 10 seconds (see section 9).
- A bot presses the button after a delay: Easy 3s, Medium 2s, Hard 1s.

## 8. Bot logic

| Level | Which number it calls |
|---|---|
| Easy | A random number that has not been called |
| Medium | A number from the line closest to completion |
| Hard | The number that helps the most near-complete lines at once |

A bot never sees the player's grid. It strikes called numbers automatically.

## 9. Disconnection (friends only)

- The game plays for a disconnected player for up to **5 of their turns**: it calls using the Medium logic and strikes numbers for them.
- If they are away while arranging, their grid is filled randomly when the time ends.
- If a disconnected player has cut all their letters, a 10 second wait starts. They win if they do not press **BINGO** and no other player presses it in that time.
- Another player with all letters cut wins by pressing within those 10 seconds. A player who rejoins in time can still press.
- If they rejoin within the 5 turns, they continue with the same grid. The count starts again from zero.
- After the 5th turn, they are removed and cannot rejoin.
- If only one player remains, that player wins.
- If the host disconnects, the same rules apply and the game continues.

## 10. Game over

- Everyone sees the winner.
- Two buttons are shown: **Play again** and **Back**.
- **Back** returns to the start screen.
- **Play again** against a bot starts a new game at the same level.
- **Play again** with friends restarts in the same room with those who choose it (at least 2). The grid size and word follow the new player count.

## 11. Screens

| Screen | What it shows |
|---|---|
| Start | Play with bot, Play with friends |
| Bot setup | Easy, Medium, Hard |
| Room | Room code, player count, players joined and who is ready, Ready (friends), Start (host) |
| Arrange | Empty grid, timer, Undo, Shuffle, Ready |
| Who starts | The name of the randomly picked first caller |
| Game | Own grid, word letters, called number, whose turn, timer, players |
| Result | Winner, Play again, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Called number and word on top, grid in the middle, players below |
| Tablet | Same arrangement with a larger grid |
| Laptop | Grid on the left; word, called number, players and call history on the right |

The **BINGO** button appears below the grid. On an 8×8 grid, a phone must use the full screen width for the grid.

## 12. Interaction and feel

- **Arranging:** empty squares are dashed; each tap adds the next number, and the line above the grid says which number comes next.
- **Striking:** struck squares turn mint with the number crossed out (`sfx.pencil`). Each completed line is drawn across the grid and cuts a letter (`sfx.correct`); cutting the last letter rings `sfx.bell`.
- **Finding the called number:** it shows in a yellow ball at the top and is never highlighted on the grid. Tapping another number shakes it (`sfx.wrong`) and strikes nothing.
- **BINGO button:** pops in below the grid. Until then its space holds a short hint, so the grid never moves. On short screens it sticks to the bottom, so nobody has to scroll to press it.
- **Status line** (`aria-live`) says who called what and what to do next.
- **Bot pace:** the bot waits 1.4s before calling and 0.9s before striking.
- **Layout:** as in section 11. The shell uses `wide="xl"`. On phones an 8×8 grid extends past the page padding to use the screen width.

## 13. Flow / state machine

- **Bot** (`Bingo.tsx`): `start` → `bot` (level) → `arrange` → `first` (who starts) → `game` → result.
- **Engine** (`engine.ts`): `call` → `strike` → `call` for the next player → … → `over`.
- **Online** (`online.ts`): lobby (the host picks the room size; friends tap Ready; the host taps Start once the room is full and everyone is ready) → `arrange` → `first` → `play` → `over` → `arrange` again for those who tap Play again.

## 14. Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules: grid sizes and words, arranging, lines, calling, striking, winning, removing a player, bot choice (`botNumber`). Pure, no React. |
| `engine.test.ts` | Rule tests plus simulated games for 2–5 players and all bot levels. |
| `online.ts` | The `OnlineGame`: arranging clock, turn timers, press order, away players, Play again. |
| `online.test.ts` | Online rules, plus random games with players dropping off. |
| `BingoGrid.tsx` | The grid, used for arranging and playing. |
| `parts.tsx` | `Arrange`, `WhoStarts`, `Table` (the game screen), `Result` and the small pieces they use. |
| `useCountdown.ts` | Time left until a deadline. |
| `Bingo.tsx` | Start and bot screens, the bot game, analytics. |
| `PlayOnline.tsx` | Online screens. |

The cover art is the `bingo` scene in `components/art/GameArt.tsx`.

## 15. Edge cases and decisions

- **Privacy:** the public online state holds no grids and nothing about how many letters anyone has cut. Letters are shown only on the results screen.
- **Who pressed first:** there is no game server; the host's phone decides. Each press carries its time in server time and the host waits 0.4s before deciding, so the host's own phone has no head start. A press can claim to be at most 1.5s old.
- **Host disconnection:** the game pauses until the host is back, because the host's phone runs it (see [online-play.md](../online-play.md)). This differs from section 9, which asks for the game to continue; it needs host hand-over in the shared online layer.
- **Room size** is picked in the lobby just after the room is created, like Ludo. The default is 4.
- **Automatic calls** when the 15 seconds run out also use the Medium logic. Only turns played while the person is offline count towards the 5.
- **Away players** are called for when the 15 seconds are over, which leaves them time to come back, and strike after 1 second, so nobody waits for them.
- **The 5th turn and a finished word:** a disconnected player who has cut all their letters is not removed, so their 10 second wait can finish.
- **Arranging time:** an unfinished grid is sent when the clock ends and the host fills the gaps. The host waits 1.5s for late grids. Reloading the page while arranging loses the unfinished grid.
- **Every number called:** if nobody presses BINGO, the game waits with the button showing.
- **Play again with friends:** once two people have tapped it, the others have 10 seconds to join in (it starts at once if everyone connected has chosen). Anyone else watches that game and can join the next.

## 16. Ideas / future

- Host hand-over so a game continues when the host leaves.
- Pass-and-play is left out on purpose: grids are private.

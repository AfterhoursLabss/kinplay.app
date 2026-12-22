# Ludo

- **Route:** `/play/ludo`
- **Players:** 2–6: you against 1–5 bots, pass-and-play on one device, or online with each on their own device
- **Category:** Multiplayer
- **Code:** `src/games/ludo/`

Sections 1 to 8 are the game specification. Sections 9 onwards describe how it is built.


## 1. Overview

- Players: 2 to 6 (4 is the standard game).
- Each player has one colour and 4 tokens.
- Goal: get all 4 tokens to the centre.
- Devices: phone, tablet and laptop.
- Mode: Classic.

## 2. Choosing how to play

The start screen has two buttons: **Play with bot** and **Play with friends**. Bots and friends are never mixed when a game is set up.

### 2.1 Play with bot

1. The player enters a name and picks a colour.
2. The player selects 1 to 5 bots (2 to 6 players in total) and a bot level: Easy, Medium (default) or Hard. See section 7.
3. Each bot gets a random colour from those not taken.
4. The game starts. There is no turn timer.

### 2.2 Play with friends

The player selects **One device** or **Own device**. Both need 2 to 6 players.

**One device**

1. Select the number of players.
2. Enter each player's name.
3. Each player picks a colour.
4. Tap **Ready** to start.

There is no turn timer.

**Own device**

1. The host creates a room and selects the number of players. A room code is shown.
2. Friends join with the room code.
3. Each player enters a name, picks a colour and taps **Ready**.
4. The game starts when the room is full and everyone is ready.

The turn timer is 15 seconds.

## 3. Colours

- Available colours: **Red, Green, Yellow, Blue, Purple, Orange**.
- Players pick from all six before the game, including in 2 to 4 player games.
- A taken colour cannot be picked by anyone else until the game ends.
- In an online room, a colour is freed if its player leaves before the game starts.
- The board uses the chosen colours for yards, start squares and home columns.

## 4. Board

| | Four-sided board | Six-sided board |
|---|---|---|
| Used for | 2 to 4 players | 5 or 6 players |
| Shared track squares | 52 | 78 |
| Squares between start squares | 13 | 13 |
| Safe squares | 8 | 12 |
| Home column squares, per colour | 5 | 5 |

- Each colour has a yard, a start square and a home column.
- Unused sides stay empty (for example, one side in a 5 player game).
- With 2 players, they sit on opposite sides.

**Safe squares:** every start square, and one star square 8 steps after each start square.

**Token positions, counted from the token's own start square**

| Position | Four-sided | Six-sided |
|---|---|---|
| In the yard | -1 | -1 |
| Shared track | 0 to 50 | 0 to 76 |
| Home column | 51 to 55 | 77 to 81 |
| Centre (finished) | 56 | 82 |

## 5. Game rules

### 5.1 Turns and dice

- One die, 1 to 6, with the same odds for every player and bot.
- Turns pass clockwise.
- A **6** is needed to bring a token from the yard to the start square.
- A token moves forward by the number rolled.
- If a token can move, the player must move one. If none can, the turn passes.

### 5.2 Extra rolls

A player rolls again after:

- rolling a 6 (even if no token can move),
- capturing an opponent's token,
- getting a token to the centre.

**Three 6s in a row:** the third 6 is not played and the turn ends. The first two moves stay.

### 5.3 Capturing

- Landing on a single opponent token on a normal square sends it back to its yard.
- There is no capture:
  - on a safe square,
  - on your own colour,
  - on two or more tokens of the same colour,
  - when only passing over a token.
- Tokens of the same colour can share a square. They do not block anyone.

### 5.4 Home column and finishing

- Only a token's own colour can enter its home column. Tokens there cannot be captured.
- The exact number is needed to reach the centre. A larger roll cannot be used for that token.

### 5.5 Winning

- The first player with all 4 tokens in the centre wins.
- The others play on for 2nd, 3rd and so on.
- The game ends when only one player is left unfinished. That player is placed last.

## 6. Turn timer and disconnection (Own device only)

### 6.1 Turn timer

- Each roll and move has 15 seconds.
- When the time is over, the game rolls the dice (if not yet rolled) and moves a token automatically, using the bot logic in section 7.

### 6.2 Disconnection

- A bot plays for the disconnected player for up to **5 turns**. Extra rolls are part of the same turn. Each turn is played when the 15 seconds are over.
- If the player rejoins before the 5 turns are used, they continue with the same colour and tokens. The count starts again from zero.
- After the 5th turn, the player is removed from the game and cannot rejoin. Their tokens are taken off the board.
- A removed player's colour stays locked until the game ends.
- If only one player remains, that player wins.
- If the host disconnects, the same rules apply and the game continues.

## 7. Bot logic

Bots have three levels, chosen in Bot setup:

- **Easy:** 70% of the time a random movable token; otherwise the Medium choice.
- **Medium:** the list below. It is also used for timed-out turns and disconnected players, at any level.
- **Hard:** scores every possible move instead of taking the first rule that fits, all in "squares of progress": progress made, a token brought out (a token in the yard counts as 30 squares behind), a token home or into its home column, captures (worth the victim's progress), the chance each of its tokens gets captured before and after the move (from how many opponents sit 1 to 6 behind), pairs that can't be captured, and lone opponents 1 to 6 ahead that it could capture next turn. In simulated two-player games Hard beats Medium about 54% of the time and Medium beats Easy about 85% (Ludo is mostly luck, so a few points is a real edge).

Medium logic: pick the first action on this list that is possible:

1. Move a token to the centre.
2. Capture an opponent's token (the one furthest ahead).
3. Move a token that is in danger to a square that is not.
4. Move a token into the home column.
5. Bring a new token out with a 6.
6. Move a token to a safe square.
7. Move the front token that will not end up in danger.
8. Otherwise, move the front token.

**In danger:** the token is alone on a normal track square, with an opponent's token 1 to 6 squares behind it that can reach it.

**Ties:** choose the token that is furthest ahead.

A bot waits about 1 second before rolling and before moving, so players can follow.

## 8. Screens

| Screen | What it shows |
|---|---|
| Start | Play with bot, Play with friends |
| Bot setup | Name, colour, number of bots, bot level, Start |
| Friends setup | One device or Own device |
| One device setup | Player count, names, colours, Ready |
| Room | Room code, player count, players joined, names, colours, Ready |
| Game | Board, players, whose turn, die, timer (Own device) |
| Result | Ranking of all players |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Players above and below the board, die at the bottom |
| Tablet | Same arrangement with a larger board |
| Laptop | Board on the left; players and die on the right |

With 5 or 6 players, all player panels must fit around the six-sided board without covering it.

## 9. Interaction and feel

- **Board:** drawn as SVG (`Board.tsx`) like a real printed board: cream squares with ink lines, yards with four token spots, coloured start squares with a white star, grey star squares, coloured home columns and a centre split into coloured triangles. The board keeps the same fixed colours in light and dark mode (like the game covers), on a frame with a soft 3D edge. Unused sides are grey.
- **Tokens** are classic pawns (shaded base, body and head). Tokens that can move pulse with a ring and have a big invisible tap area (about 44px). Tokens that share a square spread out and shrink so all of them show.
- **Die** (`Dice.tsx`): a white die that rests showing its top face straight on, so the number is never in doubt. There is no Roll button: tap the die itself. When it's your turn it sits in a glow of your colour that pulses. Tapped (or when a bot rolls), it is a real 3D cube that tumbles over two to three times on both axes, hops and bounces with a shadow that shrinks under it, then lands flat on the number (about 0.7s, with a rattle from `sfx.dice`). With reduced motion it stays still and flicks through faces instead. It keeps showing the number while you pick a token. The pip on a 1 is red.
- **Moves animate step by step:** the token hops square by square (`kp-ludo-hop`, 190ms a step, with a tick sound). A captured token stays until the attacker lands, then slides back to its yard with a bang (`sfx.boom`). A token reaching the centre chimes (`sfx.correct`); finishing all four plays `sfx.win`.
- **Only one possible move:** it plays by itself after a short pause (also when all movable tokens sit on the same square), so nobody has to tap the obvious.
- **Status line** (`aria-live`) says what just happened ("Rani captured Your token! Roll again.") and what to do next ("Tap a red token to move 4.").
- **Bots** wait about a second before each roll and move. Once no person is still racing, they speed up to about 0.35s so the remaining places are settled quickly.
- **Layout:** as in section 8. The shell uses `wide="xl"`: on laptops (`lg`) the board sits on the left and players, status and the die sit in a sticky column on the right. There is no move history on screen. The board's width is capped by the screen height so the die stays on screen on phones.
- Reduced motion turns off the hop and pulse animations.

## 10. Flow / state machine

- **Screens** (`Ludo.tsx`): `start` → `bot` (name, colour, bots) or `friends` → `local` (count, names, colours, Ready) or online (`PlayOnline.tsx`). Then `game`, then the `ResultCard` (ranking, Play again, Change setup) in place of the board.
- **Engine phases** (`engine.ts`): `roll` → (`move` when a token can move) → `roll` for the same or next player → … → `over`.
- **Online** (`online.ts`): lobby (host picks room size 2–6; friends join with the code; the game starts by itself when the room is full and everyone is online) → `pick` (everyone picks a colour and taps Ready; the game starts when all are ready) → `play` → `done` (results).

## 11. Files

| File | Responsibility |
| --- | --- |
| `engine.ts` | Rules: board sizes, seats, safe squares, roll, move, captures, finishing, ranking, removing a player, bot logic (`botChoice`), `inDanger`, `onlyChoice`. Pure, no React. |
| `engine.test.ts` | Rule tests plus a simulation of hundreds of bot games for 2–6 players with random removals. |
| `geometry.ts` | Where each square, yard, centre triangle and token sits, for the four- and six-sided boards. |
| `anim.ts` | Animation timings and `displayAt` (where tokens are drawn mid-move). Shared with the online host so it waits for animations. |
| `useTable.ts` | Animation clock and sounds for a roll or move. |
| `Board.tsx` | The SVG board and pawns. |
| `paint.ts` | Piece colours (`PAINT`), shared by the board, die and mark. |
| `LudoMark.tsx` | The header mark next to the title: a mini board with four coloured yards and the centre triangles. |
| `parts.tsx` | `ColourPicker`, player panels, and `Table` (the game screen layout for phones and laptops). |
| `text.ts` | Log entries for each roll and move, and the status line text built from them. |
| `Dice.tsx` | The tap-to-roll die that tumbles in 3D and lands face-on. |
| `Ludo.tsx` | Setup screens, the bot and one-device game, results, analytics. |
| `online.ts` | The `OnlineGame`: colour picks, Ready, turn timer, away players. |
| `online.test.ts` | Online rules: picks, Ready, stale taps, time-outs, away players removed after 5 turns. |
| `PlayOnline.tsx` | Online screens: room size setting, colour pick room, game, results. |

The cover art is the `ludo` scene in `components/art/GameArt.tsx`.

## 12. Edge cases and decisions

- **Seats and arms:** players sit in setup order, clockwise. Two players use opposite sides; 3 players use three sides of the four-sided board; 5 players leave one side of the six-sided board empty. Start and star squares on empty sides are still safe.
- **Track numbering:** each arm has 13 track squares; a colour starts one square in from the outer end of its own arm, and its home column runs up the middle of that arm.
- **Mixed squares:** if one square holds single tokens of several opponents, landing there captures each of them. Two or more of one colour hold the square.
- **Who starts:** the first player in setup order (you, against bots). Online, a random player.
- **Name in bot mode** is optional; it shows "You" when blank.
- **Online colour picking** happens on a pick screen once the room is full, not in the lobby, because the lobby's player records (database rules) only hold a name. A player who drops off while picking has their colour freed; the host can go back to the lobby.
- **Online turn counting:** a turn played by the bot counts towards the 5 only when the person was away when it timed out. A present player who just doesn't tap is played for, but never removed.
- **Host disconnection:** the host's phone runs the game (see [online-play.md](../online-play.md)), so if the host drops off the game pauses for everyone until the host is back. This differs from section 6.2, which asks for the game to continue; it needs host hand-over in the shared online layer.
- **"Play again" online** returns the room to the lobby; if the room is still full it starts a new game straight away.

## 13. Ideas / future

- Host hand-over so a game continues when the host leaves.
- Optional house rules (no capture without a 6, team play for 4 players).


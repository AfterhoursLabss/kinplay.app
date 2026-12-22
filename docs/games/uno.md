# UNO with stacking: game specification

## 1. Overview

- Players: 2 to 10 with friends, or 4 in a bot game (one user and three bots).
- Each player sees only their own cards.
- Players empty their hands one by one to take 1st, 2nd, 3rd and so on. The last player left with cards loses.
- Draw cards can be stacked.
- Devices: phone, tablet and laptop.
- With friends, everyone plays on their own device. There is no single-device play.

## 2. Choosing how to play

The start screen has two buttons: **Play with bot** and **Play with friends**.

### 2.1 Play with bot

1. The player enters a name and selects **Easy**, **Medium** or **Hard**.
2. The game starts with 4 players: the user and 3 bots. There is no turn timer.
3. The selected level applies to all 3 bots.

Each bot plays for itself. The bots do not team up against the user. The ranking runs from 1st to 4th, as in section 7.

### 2.2 Play with friends

1. The host creates a room and selects 2 to 10 players. A room code is shown.
2. Friends join with the room code.
3. Each player enters a name and taps **Ready**.
4. The game starts when the room is full and everyone is ready.

The turn timer is 15 seconds.

## 3. Cards

### 3.1 One deck (108 cards)

| Card | Per colour (Red, Yellow, Green, Blue) | Total |
|---|---|---|
| 0 | 1 | 4 |
| 1 to 9 | 2 of each | 72 |
| Skip | 2 | 8 |
| Reverse | 2 | 8 |
| Draw Two (+2) | 2 | 8 |
| Wild | no colour | 4 |
| Wild Draw Four (+4) | no colour | 4 |

### 3.2 Decks by player count

| Players | Decks | Total cards |
|---|---|---|
| 2 to 4 (including bot games) | 1 | 108 |
| 5 to 7 | 2 | 216 |
| 8 to 10 | 3 | 324 |

The number of decks is set when the game starts and does not change.

## 4. Game rules

### 4.1 Start

- Each player gets 7 cards.
- One card is turned face up to start the discard pile. If it is not a number card, another is turned until a number card appears.
- The first player is picked at random and shown to everyone, including after **Play again**.
- Turns start clockwise, in joining order.

### 4.2 A turn

- Play one card that matches the top card's colour, number or symbol, or play a Wild card.
- Otherwise, draw one card. If it can be played, the player may play it at once. If not, or if they keep it, the turn ends.
- A player may choose to draw even when holding a playable card.

### 4.3 Special cards

| Card | Effect |
|---|---|
| Skip | The next player misses their turn |
| Reverse | The direction changes. With 2 players left, it works as a Skip |
| +2 | Starts or adds to a stack of 2 cards |
| Wild | The player chooses the colour |
| +4 | The player chooses the colour and starts or adds to a stack of 4 cards |

A +4 can be played at any time. There is no challenge.

## 5. Stacking

When a +2 or +4 is played, the next player must either stack or draw.

| Top of the stack | Can be stacked | Cannot be stacked |
|---|---|---|
| +2 | +2 (any colour) or +4 | All other cards |
| +4 | +4 | All other cards, including +2 |

- Each stacked card adds to the total, and the turn passes to the next player.
- A player who has no card to stack, **or chooses not to stack**, draws the total number of cards and misses their turn.
- The total then returns to zero. After a +4, the colour chosen by the last +4 stays.
- The current total is shown to everyone.

**Example:** +2, then +2, then +4. The fourth player plays no card, so they draw 8 and miss their turn.

## 6. Calling UNO

- A player going down to one card must tap **UNO**, either just before or just after playing their second-last card.
- If they forget, any other player can tap **Catch** before the next player acts. The caught player draws 2 cards.

## 7. Ranking and game end

- The first player to empty their hand takes 1st place. The others keep playing for 2nd, 3rd and so on.
- Finished players are skipped.
- The game ends when only one player still has cards. That player is last and loses.
- If a player's last card is a +2 or +4, they still finish. The next player stacks or draws as usual.
- If a player's last card is a Skip or Reverse, its effect still applies.
- There is one round and no points.

## 8. Draw pile

- When the draw pile runs out, the discard pile (except the top card) is shuffled to make a new one.
- If there are still not enough cards, the player draws all that are available and the rest of the penalty is cancelled.

## 9. Turn timer and disconnection (friends only)

### 9.1 Turn timer

- Each turn has 15 seconds, including choosing a colour.
- When the time ends, the game plays the turn using the Medium bot logic.

### 9.2 Disconnection

- The game plays for a disconnected player for up to **5 turns**. It calls UNO for them.
- If they rejoin within the 5 turns, they continue with the same cards. The count starts again from zero.
- After the 5th turn, they are removed and cannot rejoin. Their cards are shuffled into the draw pile.
- A removed player takes the lowest place still open. If several are removed, the first one removed is placed lowest.
- If removals leave only one player in play, the game ends and that player takes the highest place still open.
- If the host disconnects, the same rules apply and the game continues.

## 10. Bot logic

| Level | How it plays |
|---|---|
| Easy | Plays any allowed card at random. Sometimes forgets to call UNO |
| Medium | Stacks when it can. Plays action cards and high numbers early. Keeps Wilds for later. Picks the colour it holds most. Always calls UNO |
| Hard | As Medium, and also saves +2 and +4 to answer stacks, targets opponents with few cards, and catches missed UNO calls |

A bot sees only its own cards, the discard pile and how many cards others hold. It waits about 1 second before acting.

## 11. Game over

- The full ranking is shown, with the loser marked.
- Two buttons are shown: **Play again** and **Back**.
- **Play again** against a bot starts a new game at the same level.
- **Play again** with friends restarts with those who choose it (at least 2). The number of decks follows the new player count.
- **Back** returns to the start screen.

## 12. Screens

| Screen | What it shows |
|---|---|
| Start | Play with bot, Play with friends |
| Bot setup | Name, level (Easy, Medium, Hard), Start |
| Room | Room code, player count, players joined, Ready |
| Who starts | The name of the randomly picked first player |
| Game | Own cards, top card, current colour, draw pile, stack total, direction, players with card counts, UNO and Catch buttons, timer |
| Result | Ranking, Play again, Back |

### Layout by device

| Device | Game screen |
|---|---|
| Phone | Other players on top, piles in the middle, own cards at the bottom with sideways scrolling |
| Tablet | Other players around the table, own cards at the bottom |
| Laptop | Round table with players around it, own cards spread at the bottom |

A large stack can give one player many cards, so the hand must stay easy to scroll and be sorted by colour.

## 13. Interaction and feel

- **Route:** `/play/uno`. **Category:** Multiplayer. **Code:** `src/games/uno/`.
- **Hand:** sorted by colour, then number, with Wilds last. Cards that can be played are raised; on your turn the rest are dimmed. Hands of more than 8 cards (4 on a phone) overlap a little, and scroll sideways when they still don't fit.
- **Cards:** our own design in the shared player colours, the same in both themes. The first letter of the colour is in the corner and the current colour is written out, so colour is never the only clue. 6 and 9 are underlined.
- **Wild cards:** tapping one swaps the buttons for the four colours. Tapping it again cancels.
- **Buttons:** Draw (or **Draw 8** for a stack, or **Keep it** after drawing a playable card), UNO and Catch are always in the same place and light up when they can be used. The draw pile can be tapped too.
- **Status line** (`aria-live`) says what just happened and what to do next.
- **Sounds:** cards flip (`sfx.flip`), your turn chimes (`sfx.go`), UNO rings the bell, a penalty on you booms and a finish chimes.
- **Bot pace:** 1.1 s before each step, and 0.5 s once the player has finished. When someone hasn't called UNO, the next bot waits 2.8 s and a Hard bot catches after 2.2 s, so there is time to press UNO or Catch.

## 14. Flow / state machine

- **Bot** (`Uno.tsx`): `start` → `bot` (name, level) → `first` (who starts) → `game` → result.
- **Online** (`online.ts`): lobby (the host picks the room size; friends tap Ready; the host taps Start once the room is full and everyone is ready) → `first` → `play` → `over` → `first` again for those who tap Play again.

## 15. Files

| File | Responsibility |
| --- | --- |
| `cards.ts` | The deck: colours, faces, names, deck counts, sorting a hand. |
| `engine.ts` | Rules: dealing, matching, stacking, drawing, UNO and Catch, finishing, removing a player. `publicView` is what everyone may see. Pure, no React. |
| `bot.ts` | Easy, Medium and Hard bots. They get only the public view and their own hand. |
| `engine.test.ts` | Rule and bot tests, plus simulated games for 2 to 10 players. |
| `online.ts` | The `OnlineGame`: turn timer, away players, private hands, Play again. |
| `online.test.ts` | Online rules, plus random games with players dropping off. |
| `UnoCard.tsx` | A card and a card back. |
| `parts.tsx` | `Table` (the game screen), `WhoStarts` and `Result`. |
| `text.ts` | The sentence for each event. |
| `Uno.tsx` | Start and bot screens, the bot game, analytics. |
| `PlayOnline.tsx` | Online screens. |

The cover art is the `uno` scene in `components/art/GameArt.tsx`.

## 16. Edge cases and decisions

- **Privacy:** the public online state holds card counts only. A hand, and a card just drawn, go only to their owner.
- **Host starts:** the lobby works like Bingo's. Friends tap Ready and the host's Start counts as the host's own Ready.
- **Host disconnection:** the game pauses until the host is back, because the host's phone runs it (see [online-play.md](../online-play.md)). This differs from section 9.2, which asks for the game to continue; it needs host hand-over in the shared online layer.
- **Away players:** each of their turns waits the full 15 seconds, so a short drop-out costs nothing.
- **Drawing doesn't restart the 15 seconds**, because it is the same turn.
- **A UNO call made before playing** is lost if the player then draws instead.
- **Reverse with two players left:** counted before the card is played. If a third player finishes on a Reverse, the direction changes and nobody is skipped.
- **Finished players can still catch** others; removed players can't.
- **The loser** is whoever is in last place, which is the first removed player if anyone was removed.
- **Bot strength:** luck decides much of UNO. Over thousands of simulated games Hard places only slightly better than Medium.
- **Late taps:** plays and draws carry their turn number, so one sent as the time runs out can't count for the next turn.

## 17. Ideas / future

- Host hand-over so a game continues when the host leaves.

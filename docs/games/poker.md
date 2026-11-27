# Poker

- **Route:** `/play/poker`
- **Players:** 1 against 1–7 computer players on one device, or 2–8 online (friends on their own phones, plus optional computer players)
- **Category:** Multiplayer
- **Code:** `src/games/poker/`

## Concept

No-limit Texas Hold'em against computer players that play like people, not like a machine that knows everything. Each computer player decides using only what a person at the table could see: its own two cards, the shared cards and the bets. It estimates its chances, misjudges a little, reads big bets as strength, and then its personality and a dice roll decide whether it folds, calls, raises or bluffs. So it can be bluffed, it can bluff you, and it sometimes gets it wrong.

## How to play

1. Choose **Vs computer** (pick 1–7 opponents and a starting stack, then tap **Deal me in**) or **With friends** (see below).
2. Two blinds are posted and everyone gets two private cards.
3. On your turn: **Fold**, **Check**/**Call**, or **Raise**/**Bet** (opens a panel with Min, Half pot, Pot, All in and -/+ steps of one big blind).
4. The flop (3 cards), turn (1) and river (1) follow, with a betting round before each.
5. Best five-card hand from your two cards and the five shared cards wins at the showdown, unless everyone else folds first.
6. Win every chip to win the game. Run out and the game ends.

## With friends (online)

1. One player taps **With friends → Continue**, types a name and taps **Create a room**. They become the host and get a 4-letter code with a **Share invite** button (link `/play/poker?room=CODE`).
2. Friends open the link (the code is filled in) or type the code, enter a name and tap **Join**. Up to 8 seats in total.
3. In the lobby the host chooses **Computer players** (0 up to the free seats, off by default) and the starting chips, can remove a player, and taps **Start with N**. Everyone else sees the settings and "Waiting for … to start".
4. Seats are shuffled. Everyone sees their own cards only. A 30-second timer runs on each person's turn.
5. When one player has every chip, everyone sees the standings (computer players' styles are revealed). The host can take the room **Back to lobby** for another game. Anyone can **Leave**.

How it works (host runs the game, Firebase carries it, security rules keep cards private) is in [online-play.md](../online-play.md).

## Options

| Option | Values | Default |
| --- | --- | --- |
| Play | Vs computer, With friends | Vs computer (With friends when opened from an invite link) |
| Opponents (vs computer) | 1–7 | 2 |
| Computer players (with friends) | 0 to the free seats | 0 |
| Starting chips | 500, 1,000, 2,000 | 1,000 |

Blinds start at 10/20 and rise every 8 hands (`BLINDS` and `HANDS_PER_LEVEL` in `engine.ts`), so every game finishes.

## How the computer players think (`bot.ts`)

- **What they know:** `decide()` takes a `PlayerView` built by `viewFor()` in the engine. It holds the bot's own cards, the board, pot, amount to call, stacks and how many raises were made. It never contains other players' cards or the deck, so bots can't cheat.
- **Hand strength:** `equity()` deals the unseen cards out at random 160 (preflop) or 220 (later) times against the number of opponents still in the hand and counts how often the bot wins. It's an estimate, like a person's guess.
- **Human error:** a random misjudgement is added to the estimate. Less skilled styles misjudge more.
- **Reading bets:** facing a bet, the estimate is lowered according to the bet size and the number of raises (tighter players respect bets more).
- **Personality:** eight styles (`STYLES`: Rocky, Maya, Jules, Priya, Sam, Leo, Nina, Omar; online, styles whose name matches a person at the table are skipped) with different values for tightness, aggression, bluffing, slow-playing and skill. Each game picks some at random and nudges their numbers with `jitterStyle`, so no two games feel the same. The results screen says how each one played.
- **Decisions:** junk hands are usually folded before the flop (loose players still limp sometimes). After that, a bot calls when its chances beat the price (pot odds), raises strong hands, sometimes checks a monster to set a trap, makes continuation bets after raising before the flop, bluffs more heads-up and in late position, and now and then makes a stubborn call.
- **Bet sizes:** rough fractions of the pot with some variety, rounded to 5 (25 at higher blinds), going all in when the bet would be most of the stack.
- **Tilt:** losing a big pot (over 30% of its chips) at a showdown raises a bot's `mood`. A tilted bot plays looser, wilder and bluffs more. Mood fades by a quarter each hand.
- **Thinking time:** 0.65–1.75 s, longer for big decisions, with an occasional long pause. Faster once you've folded.

Measured over 4,347 simulated bot-only hands: Sam played 14% of hands, Rocky 24%, Priya 30%, Leo 35%, Maya 40% (mostly calling) and Jules 44% (raising 30% of actions and bluffing 12%). No style won every game.

## Interaction and feel

- Cards deal in with a short flip, and the board fills in as each street comes.
- Opponent seats show stack, face-down cards, last action and their bet. The seat that's acting pulses "Thinking". Folded seats fade and their cards are gone.
- Showdown: cards still in the hand turn face up, the winning five cards are outlined in yellow and lifted, and the other board cards fade. If everyone folds, the winner's cards stay hidden, as in a real game.
- Your seat shows what you currently have ("Pair of Nines").
- Sounds: a flip for deals and folds, a tap for checks and calls, a select tone for raises, a fanfare when you win a pot, a buzz when you lose a showdown.
- On tablet and desktop (`md`+) your seat and the controls sit side by side, and the page uses the `wide` shell.
- With 4 or more other players the seats shrink and sit in a 4-column grid, starting with the player on your left.
- Online: the acting person's seat shows a countdown, offline players show a Wi-Fi-off badge, your phone plays a "go" tone when it's your turn, and the result panel counts down to the next hand.

## Flow / state machine

```text
setup → hand (preflop → flop → turn → river → showdown | everyone folds) → hand result → Next hand … → See results → results card
```

## Content

None. Styles are in `bot.ts`.

## Files

| File | Responsibility |
| --- | --- |
| `cards.ts` | Card encoding (0–51), `evaluate` (best 5 of 5–7 cards with a score, best cards and name), `describe` |
| `engine.ts` | Table state, blinds, `startHand`, `legal`, `act`, side pots (`buildPots`), showdown, `viewFor` |
| `bot.ts` | Styles, Monte Carlo `equity`, `decide`, `sizeBet` |
| `PlayingCard.tsx` | Face-up/face-down card with Lucide suit icons |
| `TableView.tsx` | The table as one player sees it (seats, board, your cards, controls, raise panel, hand result, timers), used by both modes |
| `text.ts` | Action, deal and result messages; `STACKS`; style labels |
| `Standings.tsx` | Final chip counts on the results card |
| `Poker.tsx` | Mode choice, vs-computer game and results |
| `Online.tsx` | With friends: join/create, lobby, online game, results |
| `rooms.ts` | Firebase connection and room reads/writes |
| `host.ts` | `PokerHost`: runs an online game on the host's phone |
| `index.ts` | Re-export |
| `src/app/play/poker/page.tsx` | Route |

## Testing notes

- **Hand ranking:** royal and steel-wheel straight flushes, quads, full houses (with two sets of trips), flush over pair, wheel and broadway straights, three pairs, kickers, ties, and the wheel being the lowest straight.
- **Engine:** heads-up blinds and acting order, big blind option, illegal checks/calls/raises, no mutation, side pots with folded chips and uncalled bets.
- **Simulation:** 120 bot-only games with 2–4 players (4,347 hands). After every action: chips are conserved, no stack goes negative, the acting seat is valid, and the bot's view holds no seat data. Every game finished.
- **UI:** played at 390px in light and dark and at 1440px wide, with no console errors and no horizontal overflow. Seven computer opponents fit at 390px.
- **Online (Firebase emulators, three browser sessions + two computer players):** join by code and by link, four hands with no other player's cards ever face up before a showdown, host reload mid-game, an idle player auto-folded by the timer, and a rule probe as separate users (see [online-play.md](../online-play.md)).

## Edge cases and decisions

- Seat 0 is always you. Heads-up, the dealer posts the small blind and acts first before the flop.
- Any raise, including a short all-in, reopens the betting (a simplification of casino rules).
- Odd chips in a split pot go to the first winner left of the button.
- Everyone still in the hand shows at the showdown (nobody mucks).
- The deck is shuffled from a seed in state (`lib/prng.ts`); the bots' own randomness is `Math.random`, used only in timers.

## Ideas / future

- Show/muck choice, hand history, host hand-over when the host leaves, a cheat-proof host in a Cloud Function.

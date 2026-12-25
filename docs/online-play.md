# Online play

Games with an online mode let friends play together on their own phones: one person creates a room and the others join with a 4-character code or an invite link. It is the only part of Kinplay that uses a database. There is still no server running our code: the room creator's phone (the **host**) runs the game, and Firebase Realtime Database carries the state between phones.

## One-time Firebase setup

Done once per Firebase project, in the [Firebase console](https://console.firebase.google.com/) for `kinplayy-119b7`:

1. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.** Players get an anonymous id, with no account or email.
2. **Build → Realtime Database → Create database.** Pick a location and start in **locked mode**.
3. **Deploy the rules** from this repo: `npx -y firebase-tools@13 deploy --only database --project kinplayy-119b7` (after `npx -y firebase-tools@13 login`). Or paste `database.rules.json` into the console's **Rules** tab and publish.
4. The live database is in Singapore (`asia-southeast1`), and `src/lib/online/rooms.ts` uses its URL by default. For a database in another location, copy its URL from the console into `NEXT_PUBLIC_FIREBASE_DATABASE_URL` (see `.env.example`) for every environment. The default is `https://kinplayy-119b7-default-rtdb.asia-southeast1.firebasedatabase.app`. With the wrong location, creating a room fails and the console says "Database lives in a different region".
5. Do not restrict the browser API key to website domains in Google Cloud: the apps have no web domain, so online play would stop working in them.

Until the database exists, online play shows "Couldn't reach the game server", and Vs computer keeps working.

## How a game runs

Every online game uses the same pieces:

| Piece | File | Job |
| --- | --- | --- |
| Game contract | `src/lib/online/types.ts` | `OnlineGame`: `start`, `move`, `view` (public), `secret` (per player), `timers`, `over`, seat and computer-player limits, lobby settings |
| Rooms | `src/lib/online/rooms.ts` | Firebase sign-in, create/join by code, reads and writes |
| Host | `src/lib/online/host.ts` | `RoomHost` runs a game on the room creator's phone: applies moves, fires timers, publishes views |
| Screens | `src/components/online/OnlineRoom.tsx` | Name and code, lobby (players, computer players, settings, start), room bar, back to lobby. With `seatTarget(opts)` the room has a fixed size chosen in the lobby settings: joins stop at that size and the host's phone starts the game by itself once it is full and everyone is online (Ludo, Dots and Boxes). Add `readyUp` and it waits instead: everyone but the host taps Ready, then the host taps Start (Bingo, UNO). Ready taps are sent as intents and the host's phone notes them in `meta/opts` as `ready:<uid>`, so the database rules need no change. With `capacity(opts)` the settings only limit how many may join and the host starts whenever there are enough people. `isStart` is for games with no other start screen, and `startOpts` adds settings that never leave the host's phone until the start (all three: Scribble) |
| Bad words | `src/lib/badWords.ts` | `hasBadWord()`, used by Scribble for names, guesses and custom words |
| Setup button | `src/components/online/OnlineButton.tsx` | "Play online with friends" under each game's Start button |
| Invite links | `src/components/online/useInviteCode.ts`, `invite.ts` | Reads and clears `?room=CODE` |
| Races | `src/lib/online/race.ts`, `src/components/online/RaceRoom.tsx` | `raceGame()`: everyone plays their own board from the same seed against the clock, with a 3-2-1 countdown, live leaderboard and standings. A game supports it by taking an optional `race` prop (`seed`, `onProgress(score, done)`) |

```text
host phone                                    Firebase                           other phones
RoomHost(game) ──────────────────────────► public  (game.view)          ─────► game's online screen
               ──────────────────────────► private/<uid> (game.secret)  ─────► only that player
               ──────────────────────────► secret  (full state)              (host only, for reloads)
               ◄──────────────────────────  intents/<uid> { n, m }       ◄──── a player's move
```

- The host checks every move with the game's own `move()`, which returns null for anything illegal or out of turn. Games that need turn order put a `turn` number in their moves.
- **Timers** (computer moves, turn timeouts, countdowns, "next round") come from `game.timers(state)`. They are recomputed after every change, so they survive a host reload. Deadlines are stored in server time; each phone converts with `.info/serverTimeOffset` (`room.local()`).
- **Away players:** seats whose phone dropped off or who left are passed to the game as `ctx.away`, so it can shorten their turn.
- **Host reload:** the full state is saved in `secret`. Coming back to the room (same browser, same code) carries on.
- **Play again in the room:** a game that sets `rematch: true` keeps getting moves and timers after `over`, so it can collect "Play again" taps and start its next round with only those players (Bingo, Dots and Boxes, Chain Reaction, UNO, Scribble). Other games go back to the lobby.
- **Host gone:** the game pauses for everyone until the host is back, unless the game is `resilient` (below).
- **Joining from the home screen:** picking the **Online** filter shows `components/landing/JoinRoom.tsx`, which takes a code, looks up which game it belongs to and opens it with the code filled in. Handy in the apps, where an invite link opens the website instead.
- **No internet:** `useOnline` turns the online buttons off and explains why. Server calls that get no answer give up after 15 seconds (`withTimeout`).
- A code typed into the wrong game says which game it belongs to, with a link.

### Resilient rooms

A game that sets `resilient: true` (only Scribble so far) gets:

- **Host hand-over.** When the host leaves, or has been offline for 5 seconds, the next connected player in joining order writes their own uid to `meta/host` (`claimHost`), reads the saved state from `secret` and carries on. If that phone doesn't react, the next in line tries 3 seconds later. The old host's `RoomHost` stops as soon as it sees the change, and the database refuses its late writes. This works in the lobby too.
- **Coming back.** `keepOnline` marks a phone online again when its connection returns. Someone on another phone, or who left, rejoins with the same name and code while that seat is empty, and the host's phone gives them the seat (`RoomHost.reseat`). Names are therefore unique in the room.
- **Removing players for good.** The host's Remove stores `banned:<uid>` = name in `meta/opts`. The rules refuse that uid, and the join screen also refuses that name.
- **No lost moves.** `moveQueue` sends one move at a time and waits until the host has taken it. Without it, two quick moves can overwrite each other.

Hand-over and rejoining a running game need database access that is only granted to rooms whose `game` is `scribble`; add another game's id to those two rules in `database.rules.json` to use it there.

### Live channel

A game with a `stage(state)` has a stream that is too frequent for moves (Scribble's drawing). `stage` names a `key` and the one seat that may write now. The host's phone sets `live` to match, and that player adds small text ops under `live/ops`, which every phone reads directly with `room.live.watch`. A new key empties it.

## Adding online play to a game

1. Write `src/games/<id>/online.ts` exporting an `OnlineGame` (pure functions, relative imports only). Keep secrets (hidden cards, words, the deck, a random seed) out of `view`.
2. Write `src/games/<id>/PlayOnline.tsx`: render `<OnlineRoom game={...} title blurb settings>` with a child function that draws the game from `room.view`/`room.secret` and calls `room.send(move)`. When `room.over`, show a `ResultCard` with `room.backToLobby` (host only) and `room.leave`.
3. In the game component: `const invite = useInviteCode()`, add `<OnlineButton onClick={() => setOnline(true)} />` under Start, and render `PlayOnline` when `online || invite` (call `clearInvite()` on exit).
4. Add `"online"` to the game's `modes` in `src/data/games.ts` so the home page filter and badge pick it up.
5. Test with the emulators (below) using two or more browser profiles, and update the game's doc.

## Data layout

Under `/rooms/<CODE>` (4 characters, no I/O/0/1). Game state is stored as JSON strings under `v`, because the database drops empty arrays and nulls.

| Path | Who reads | Who writes | What |
| --- | --- | --- | --- |
| `meta` | signed-in | host (creator, or whoever took over) | `host`, `game` (fixed once set), `status` (`lobby`/`playing`), `bots`, `opts` (lobby settings, `ready:<uid>`, `banned:<uid>`), `createdAt` |
| `players/<uid>` | signed-in | that player (joining only while in the lobby); host can remove | `name` (1–16 chars), `joinedAt`, `online` (set false by `onDisconnect`) |
| `public` | signed-in | host | `{ seats, view, over, version }` |
| `private/<uid>` | that player only | host | That player's `secret` view |
| `secret` | host only | host | Full host state |
| `intents/<uid>` | host, that player | that seated player | Their next move |
| `live` | signed-in | host (`key`, `by`); the player named in `by` can only add `ops` (up to 600 characters each) | The live channel |

The rules are in `database.rules.json` (with `firebase.json` for the CLI and emulator). Nobody can list rooms or read `/rooms`. A room is only reachable by its code. **After changing the rules, publish them again** (console Rules tab, or `npx -y firebase-tools@13 deploy --only database`).

## Trust

Hidden information (cards, secret words, answers) is protected by the rules: a player's phone never receives anyone else's `private` view or the host's `secret`. The **host's** phone does hold everything, so a host who opens the developer tools could peek. That's fine for friends and family. A cheat-proof version would run `RoomHost` in a Cloud Function (Blaze plan); the screens wouldn't change, since they only read `public`/`private` and write `intents`.

## Testing locally with the emulators

```bash
npm run emulators                     # auth on :9099, database on :9000, loads database.rules.json (needs Java)
NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm run dev
```

Open the game in several browser profiles or private windows (each is a different player). Tested this way with three phones plus two computer players: create, join by code and by invite link, play several hands, host reload mid-game, an idle player timed out, and a rule probe. The probe confirmed a player cannot read another's cards, the deck, the room list or others' moves, cannot write the table or their own cards, cannot take over a room, and cannot join a game that has started.

## Cleanup

Rooms are small and are not deleted automatically. If they pile up, delete `/rooms` children whose `meta/createdAt` is old (a scheduled Cloud Function or a manual console clean-up).

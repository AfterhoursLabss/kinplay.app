# Online play

Poker's **With friends** mode lets up to 8 people play on their own phones. It is the only part of Kinplay that uses a database. There is still no server running our code: the room creator's phone (the **host**) runs the game, and Firebase Realtime Database carries the state between phones.

## One-time Firebase setup

Done once per Firebase project, in the [Firebase console](https://console.firebase.google.com/) for `kinplayy-119b7`:

1. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.** Players get an anonymous id, with no account or email.
2. **Build → Realtime Database → Create database.** Pick a location and start in **locked mode**.
3. **Deploy the rules** from this repo: `npx -y firebase-tools@13 deploy --only database --project kinplayy-119b7` (after `npx -y firebase-tools@13 login`). Or paste `database.rules.json` into the console's **Rules** tab and publish.
4. If the database location is **not** `us-central1`, copy its URL from the console into `NEXT_PUBLIC_FIREBASE_DATABASE_URL` (see `.env.example`) for every environment. The default is `https://kinplayy-119b7-default-rtdb.firebaseio.com`.
5. Optional: in Google Cloud → APIs & Services → Credentials, restrict the browser API key to your domains.

Until the database exists, **With friends** shows "Couldn't reach the game server", and Vs computer keeps working.

## How a game runs

```text
host phone                               Firebase                         friend phones
PokerHost (engine + bots + timer) ─────► public   (redacted table)  ─────► TableView
                                  ─────► private/<uid> (2 cards)    ─────► only that friend
                                  ─────► secret   (full state)            (host only, for reloads)
              ◄─────────────────────────  intents/<uid> { turn, action } ◄── a friend's move
```

- The host checks every move with the same engine as offline play. A move only counts if it is that player's turn and quotes the current `turn` number. Illegal or stale moves are dropped.
- **Turn timer:** 30 s per move (8 s when the player's phone is offline or they left). When it runs out the host checks if it can, otherwise folds.
- **After a hand** the result shows for 7 s, then the next hand is dealt. The host can tap **Deal now**.
- **Computer players** run on the host's phone and see only their own `PlayerView`, as offline.
- **Host reload:** the host's full state is saved in `secret`. When they come back to the room (same browser, same code) the game carries on, and timers restart from the saved deadlines.
- **Host gone:** the game pauses for everyone ("The host's phone dropped off or left"). There is no host hand-over yet.
- Clocks: deadlines are stored in server time. Each phone corrects with `.info/serverTimeOffset`.

## Data layout

Under `/poker/<CODE>` (4 characters, no I/O/0/1). Game state is stored as JSON strings under `v`, because the database drops empty arrays and nulls.

| Path | Who reads | Who writes | What |
| --- | --- | --- | --- |
| `meta` | signed-in | host (creator) | `host`, `status` (`lobby`/`playing`), `stack`, `bots`, `createdAt` |
| `players/<uid>` | signed-in | that player (joining only while in the lobby); host can remove | `name` (1–16 chars), `joinedAt`, `online` (set false by `onDisconnect`) |
| `public` | signed-in | host | Redacted table (`redact()` in `engine.ts`: no deck, no seed, no hidden cards), seat uids, turn, deadline, message |
| `private/<uid>` | that player only | host | Their two cards for the current hand |
| `secret` | host only | host | Full host state (deck, all cards, bot styles) |
| `intents/<uid>` | host | that seated player | Their next move |

The rules are in `database.rules.json` (with `firebase.json` for the CLI and emulator). Nobody can list rooms or read `/poker`. A room is only reachable by its code.

## Trust

Hidden cards are protected by the rules: a friend's phone never receives other players' cards or the deck. The **host's** phone does hold everything, so a host who opens the developer tools could peek. That's fine for friends and family. A cheat-proof version would move `PokerHost` into a Cloud Function (Blaze plan). The client code wouldn't change, since it only reads `public`/`private` and writes `intents`.

## Testing locally with the emulators

```bash
npm run emulators                     # auth on :9099, database on :9000, loads database.rules.json (needs Java)
NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm run dev
```

Open the game in several browser profiles or private windows (each is a different player). Tested this way with three phones plus two computer players: create, join by code and by invite link, play several hands, host reload mid-game, an idle player timed out, and a rule probe. The probe confirmed a player cannot read another's cards, the deck, the room list or others' moves, cannot write the table or their own cards, cannot take over a room, and cannot join a game that has started.

## Cleanup

Rooms are small and are not deleted automatically. If they pile up, delete `/poker` children whose `meta/createdAt` is old (a scheduled Cloud Function or a manual console clean-up).

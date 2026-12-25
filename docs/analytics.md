# Analytics (Firebase / Google Analytics 4)

> **Off in the apps.** Kinplay App builds send nothing, which keeps the app stores' privacy forms simple. The `track()` calls are kept so games stay identical to the website's. To turn it on, build with `NEXT_PUBLIC_ANALYTICS_FORCE=1` and declare analytics in each store's privacy form.

Kinplay uses Firebase Analytics, which reports into Google Analytics 4 (measurement ID `G-8DE7JF82HT`, Firebase project `kinplayy-119b7`). The main use is to measure **how often each game is opened, started, finished and replayed**.

## How it works

| Piece | File |
| --- | --- |
| Firebase web config (env-overridable) | `src/lib/firebase.ts` |
| `track(event, params)` helper and the list of event names | `src/lib/analytics.ts` |
| `page_view` on load and every route change | `src/components/analytics/AnalyticsProvider.tsx` |
| `game_open` / `game_exit` for every game page | `src/components/analytics/GameAnalytics.tsx` (rendered by `GameShell`) |
| Everything else | `track(...)` calls next to the interaction |

- **Lazy.** The Firebase SDK is loaded with a dynamic `import()` the first time it is needed (warmed up when the browser is idle), so it never blocks first paint.
- **Sent only when forced.** In development `track()` just prints `[analytics] <event> {params}` to the browser console. Set `NEXT_PUBLIC_ANALYTICS_FORCE=1` to send (it also turns on GA `debug_mode` so events show up in DebugView). Set `NEXT_PUBLIC_ANALYTICS_DISABLED=1` to turn everything off.
- **Do Not Track** is respected (`navigator.doNotTrack === "1"` sends nothing). If Analytics isn't supported (cookies off, some blockers) nothing happens and nothing breaks.
- `page_view` is sent manually (automatic page views are switched off) so client-side navigation is counted once per route.
- **No personal data.** Player names are never sent. Only counts and option choices are.

## Configuration

The Firebase web config is in `src/lib/firebase.ts` with the current values as defaults, so it works with no setup. These values identify the project and are safe to be public. To use another project, set the `NEXT_PUBLIC_FIREBASE_*` variables in `.env.example` (they are baked in at build time, so rebuild after changing them). Do not restrict the API key to website domains: the apps have none.

## Events

`AnalyticsEvent` in `src/lib/analytics.ts` is the source of truth for names; adding an event means adding it there, at the call site, and in this table.

### Platform

| Event | When | Parameters |
| --- | --- | --- |
| `page_view` | Load and every route change | `page_path`, `page_title`, `page_location` |
| `toy_play` | First use of a toy in the Bachpan corner (draw on the slate, spin the lattu, turn the TV knob) | `toy` (`slate`/`lattu`/`tv`) |
| `filter_games` | Play-mode or category chip on the game grid | `mode` (`all`/`online`/`local`/`computer`/`solo`), `category` |
| `game_card_click` | Opening a game from the grid | `game_id`, `game_title`, `category`, `position` (1-based), `list` (`grid`) |
| `share` (GA4 recommended) | Share button on a game card | `method` (`native`, `copy`), `content_type` (`game`), `item_id` (game id) |
| `theme_change` | Theme toggle | `theme` (`light`, `dark`) |
| `sound_toggle` | Sound toggle | `muted` (true/false) |

### Games (use these to compare games)

`game_id` is the catalogue id: `imposter`, `trivia-trail`, `pass-the-bomb`, `fast-fingers`, `tile-tumble`.

| Event | When | Parameters |
| --- | --- | --- |
| `game_open` | A game page is shown | `game_id`, `game_title` |
| `game_start` | A round/match is started (setup screen, or "Play again") | `game_id`, `replay` (true when started via "Play again"), plus the game's options below |
| `game_end` | A round/match reaches its results | `game_id`, plus the game's outcome below |
| `game_exit` | The visitor leaves the game inside the app | `game_id`, `duration_sec` |

Per-game parameters:

Online games (any game, sent only by the host's phone) send `game_start` with `mode: "online"`, `players` (people) and `bots`, and `game_end` with the same three. "Play again" inside the room (Bingo, Dots and Boxes, Chain Reaction, UNO, Scribble) also sends `replay: true`. The per-game parameters below are for play on one device.

| Game | `game_start` | `game_end` |
| --- | --- | --- |
| Imposter | `players`, `imposters`, `category` (`custom` for own words), `difficulty` (`Easy`/`Medium`/`Hard`/`custom`), `tell_role` | `players`, `imposters`, `category`, `difficulty` |
| Trivia Trail | `players`, `questions_each`, `difficulty` (`Easy`/`Medium`/`Hard`) | `players`, `questions`, `top_score`, `difficulty` |
| Pass the Bomb | `players`, `lives`, `turn_seconds` | `players`, `lives` |
| Fast Fingers | `players` (2) | `players`, `winner` (1 or 2), `rounds` |
| Tile Tumble | `players`, `board` (`Easy`/`Medium`/`Hard`), `pairs` | `players`, `board`, `pairs`, `moves` |
| Hold or Roll | `players`, `target` (50/100) | `players`, `target`, `winner` (1-based), `rolls` (total) |
| Poker | `mode` (`computer`), `opponents` (1-7), `chips` | `mode`, `opponents`, `chips`, `result` (`won`/`lost`), `hands` |
| Page Wars | `mode` (`local`/`computer`), `ai_level`, `quick`, `bonus_turn` | `mode`, `winner_side` (`odd`/`even`), `winner_type` (`human`/`computer`/`player`), `flips`, `quick` |
| 2048 | *(none)* | `score`, `best_tile`, `moves`, `won` |
| Tic-Tac-Toe | `mode` (`Two players`/`Vs computer`), `difficulty` (vs computer only) | `mode`, `difficulty`, `moves`, `result` (`p1`/`p2`/`draw`), `winner_type` (`human`/`computer`/`player`) |
| Four in a Row | `mode` (`Two players`/`Vs computer`), `difficulty` (vs computer only) | `mode`, `difficulty`, `moves`, `result` (`p1`/`p2`/`draw`), `winner_type` (`human`/`computer`/`player`) |
| Ludo | `mode` (`bot`/`local`), `players` (2-6), `bots`, `level` (`Easy`/`Medium`/`Hard`, bot mode only) | `mode`, `players`, `bots`, `level`, `turns`, `winner_type` (`human`/`computer`/`player`), `human_place` (bot mode only) |
| Bingo | `mode` (`computer`), `difficulty` (`Easy`/`Medium`/`Hard`) | `mode`, `difficulty`, `result` (`won`/`lost`), `calls` (numbers called) |
| Dots and Boxes | `mode` (`computer`/`local`), `players` (2-6), `board_size` (dots per side, 4-9), `difficulty` (`Easy`/`Medium`/`Hard`, vs computer only) | `mode`, `players`, `board_size`, `difficulty`, `top_score`, `result` (`won`/`lost`/`tie`; on one device `won`/`tie`) |
| Chain Reaction | `mode` (`computer`/`local`), `players` (2-8), `difficulty` (`Easy`/`Medium`/`Hard`, vs computer only) | `mode`, `players`, `difficulty`, `result` (`won`/`lost`; on one device always `won`) |
| Hangman | `difficulty` (`Easy`/`Medium`/`Hard`), `category` (a category or `Random`) | `difficulty`, `category` (the word's own), `result` (`won`/`lost`), `score`, `wrong` (wrong letters), `hint` (true/false), `streak`. Never the word. Leaving an unfinished word sends no `game_end` |
| Sudoku | `difficulty` (`Easy`/`Medium`/`Hard`). Not sent by Continue | `difficulty`, `result` (`solved`/`over`), `mistakes` (always 0 on Easy), `hints` |
| Block Puzzle | *(none)*. Not sent by Continue | `score`, `moves` (pieces placed) |
| Maze Paint | `level` (1-100) | `level`, `result` (`won`/`lost`, lost = out of moves), `moves`, `best_moves`, `stars` (0-3) |
| Slice the Fruit | `mode` (`Classic`/`Timed`/`Relaxed`) | `mode`, `score`, `reason` (`misses`/`bomb`/`time`), `fruits`, `best_combo` |
| UNO | `mode` (`computer`), `players` (4), `difficulty` (`Easy`/`Medium`/`Hard`) | `mode`, `players`, `difficulty`, `human_place` (1-4), `turns` |
| Snakes & Ladders | `players`, `exact_finish`, `six_again` | `players`, `winner` (1-based), `rolls` (total), `exact_finish`, `six_again` |
| Snake | `difficulty` (`Easy`/`Medium`/`Hard`), `walls` (`Solid`/`Wrap`) | `score`, `difficulty`, `walls`, `result` (`over`/`won`), `cause` (`wall`/`self`), `length` |

Notes: `game_exit` fires for in-app navigation only. Closing the tab or typing a new address can't be observed reliably, so it undercounts. Fast Fingers `game_start` fires once per match (not per round).

## Answering "how often is each game played?"

**Works immediately (no setup):** GA4 → Reports → Engagement → *Pages and screens*, filter the page path to `/play/`. Views per game page = visits per game.

**Per-game event counts:** GA4 only reports custom parameters after you register them.

1. GA4 → Admin → Data display → **Custom definitions** → *Create custom dimension*, scope **Event**, once for each parameter you want to slice by. Start with: `game_id`, `replay`, `players`, `difficulty`, `category`, `board`, `lives`, `cta_id`, `location`, `method`, `theme`. Use the parameter name as the *Event parameter* (data appears from the day you register it, not retroactively).
2. Also create a custom **metric** for `duration_sec` (unit: seconds) to get average time spent.
3. Build the report in GA4 → **Explore** → *Free form*: rows = `game_id`, columns/values = *Event count*, filter *Event name* = `game_open` (popularity), `game_start` (rounds played) or `game_end` (finished).

Useful ratios per game:

| Question | How |
| --- | --- |
| Which game is opened most? | `game_open` count by `game_id` |
| How many rounds are played? | `game_start` count by `game_id` |
| How often do people finish? | `game_end` ÷ `game_start` |
| Do people play again? | `game_start` where `replay = true` ÷ all `game_start` |
| Group size | `game_start` by `players` |
| Which options are popular? | `difficulty`, `category`, `board`, `lives` on `game_start` |
| Time spent | average `duration_sec` on `game_exit` |
| Which cards convert? | `game_card_click` by `game_id` and `position`; compare with `game_open` |
| Share rate | `share` by `item_id` and `method` |

Firebase console → Analytics shows the same data (Events, DebugView). For deeper analysis, link the property to BigQuery in Firebase project settings → Integrations.

## Debugging

- **Console (dev):** open any page in development and watch `[analytics]` lines.
- **DebugView:** run with `NEXT_PUBLIC_ANALYTICS_FORCE=1` (or on a deployed site with it set) and open Firebase console → Analytics → DebugView. Remove the flag afterwards, since forced events from your own machine pollute real numbers.
- **Network:** in production, requests to `google-analytics.com/g/collect` with `tid=G-8DE7JF82HT` are the events (later ones are batched in the request body).
- Ad blockers and Do Not Track visitors are not counted, so expect GA numbers to be a little lower than real usage.

## Privacy and consent

The site sends no personal data and honours Do Not Track, but Google Analytics on the web sets first-party cookies. Depending on where your visitors are (for example the EU/UK), you may need a consent banner before sending anything. That is not built yet; when it is, gate `shouldSend()` in `src/lib/analytics.ts` on the visitor's choice and call Firebase's consent settings.

## Adding tracking

- **A new game:** add `game_start` and `game_end` calls (see the existing games), pass `gameId` to `GameShell` (it sends `game_open`/`game_exit`), and document its parameters above. See [adding-a-game.md](adding-a-game.md).
- **A new interaction worth measuring:** add the name to `AnalyticsEvent`, call `track(...)` from the handler, and add a row here. Keep names snake_case and under 40 characters, at most 25 parameters, values under 100 characters, and no personal data.

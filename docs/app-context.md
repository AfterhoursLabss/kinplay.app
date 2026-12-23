# App context

> Written for the website. The app shares its audience and principles; [app.md](app.md) lists what differs.

## What Kinplay is

Kinplay is a **game launcher and discovery page**: a friendly place where people browse a shelf of games and jump into one to play with their cousins and friends. The tagline is *"Games are better together."*

The landing page (`/`) is the shelf. Each playable game lives on its own page under `/play/<game-id>`.

## Who it's for

Groups hanging out together: cousins at a family gathering, friends on a weekend call, a group chat looking for something to do. Most sessions happen around **one phone passed between people**, so games are designed for a single shared device.

## Product principles

1. **Emotion → discovery → play.** The page should make someone want to pick a game within seconds. No dashboards, no clutter.
2. **Social first.** Every game is about playing *with* people in the same room or call.
3. **Zero friction.** No accounts, no installs, no sign-up. Click a card and play.
4. **Playful but premium, never childish.** Pastel, editorial, rounded; not neon or "gaming".
5. **Mobile first.** Most people will open this on a phone.
6. **Themed everywhere.** The landing page and every game share one design system, in light and dark.

## Current scope

- Landing page with a hero whose floating cards rotate through the live games, a "One place. All your games." value section (three feature cards plus live facts such as the game count and player range, computed from the catalogue), a filterable game grid, a "made for together" section, how-it-works and a closing CTA.
- Light and dark theme with a toggle (light by default, dark only when the visitor picks it, then remembered).
- Twelve playable, **single-device** games (see [README](README.md)): party games (Imposter, Pass the Bomb, Hold or Roll), trivia, reflex and board games (Fast Fingers, Snakes & Ladders, Four in a Row and Tic-Tac-Toe with a computer opponent), solo arcade/puzzle games (Snake, 2048, Tile Tumble), and Texas Hold'em Poker against computer players or with up to 8 friends online, each on their own phone.
- Catalogue of 15 games; the four unfinished ones render as "Coming soon".

## Explicitly out of scope (for now)

- A server, CMS or API of our own. Game data is hardcoded in the frontend. Online play is the one exception: it uses Firebase Realtime Database with anonymous sign-in, and no server runs our code (see [online-play.md](online-play.md)).
- Authentication or user profiles.
- Multi-device play (each player on their own phone). It would need realtime infrastructure and is not planned yet.
- Admin dashboard.

If any of these become in scope, update this file and [architecture.md](architecture.md).

## Brand

- Name: **Kinplay** (kin + play).
- Logo: two overlapping circles (lavender and pink) with a dark centre dot, in `public/logo.svg`.
- Voice: warm, short, a little cheeky. Prefer "Pass the phone" over "Proceed to the next player".

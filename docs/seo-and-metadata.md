# SEO, metadata and cover images

## Where things live

| What | File |
| --- | --- |
| Site name, tagline, default title/description, keywords, URL | `src/lib/site.ts` |
| Site-wide metadata (title template, Open Graph, Twitter, robots, icons, viewport) | `src/app/layout.tsx` |
| Per-game metadata and structured data builders | `src/lib/seo.ts` |
| JSON-LD renderer | `src/components/seo/JsonLd.tsx` |
| Web app manifest | `src/app/manifest.ts` |
| `robots.txt` | `src/app/robots.ts` |
| `sitemap.xml` | `src/app/sitemap.ts` |
| Cover image generator | `scripts/generate-og.mjs` (`npm run og`) |
| Cover images | `public/og.png`, `public/og/<game-id>.png` |

## Site URL

Set `NEXT_PUBLIC_SITE_URL` to the production origin (for example `https://kinplay.example`). It feeds `metadataBase`, canonical links, Open Graph URLs, the sitemap, `robots.txt` and structured data. It defaults to `http://localhost:3000`, which is fine in development but **must be set in production** or share previews and the sitemap will point at localhost.

## What each page gets

**Home (`/`)**
- Title `Kinplay: Free party games for friends and family`, description, keywords, canonical `/`.
- Open Graph and Twitter `summary_large_image` using `public/og.png` (1200×630).
- JSON-LD: `WebSite`, `Organization` (with logo) and an `ItemList` of the playable games.

**Game pages (`/play/<id>`)**
- `gameMetadata(id)` builds everything from the catalogue in `src/data/games.ts`:
  - title: `<Game>: free <category> game to play with friends | Kinplay`
  - description: the game's blurb plus player count, "one phone, no sign-up" and the game name
  - canonical `/play/<id>`, Open Graph and Twitter using `public/og/<id>.png`
- JSON-LD from `gameJsonLd(id)`: a `VideoGame` (genre, players, free, web platform) and a `BreadcrumbList`.

**Site files**
- `manifest.webmanifest`: name, short name, standalone display, portrait, cream theme/background colour, icons.
- `robots.txt`: allows everything and points to the sitemap.
- `sitemap.xml`: the home page and every game with `status: "live"`. It updates itself when the catalogue changes.
- `<meta name="theme-color">` is cream. Icons: SVG logo, 192px PNG, Apple touch icon, `favicon.ico`.

Open Graph objects replace (not merge with) the parent's, so `gameMetadata` sets `type`, `siteName`, `locale` and `url` itself.

## Cover images

`npm run og` renders the home cover and one cover per playable game (1200×630) with the logo, tagline, chips and the real game artwork. It reads game names, descriptions, player counts and artwork from the running site's game cards, so the catalogue stays the single source of truth.

```bash
npm run dev                     # terminal 1
OG_BASE=http://localhost:3000 npm run og   # terminal 2
```

- `CHROME_PATH` overrides the browser (defaults to macOS Chrome). `puppeteer-core` is a dev dependency and downloads no browser.
- The script loads Bricolage Grotesque and DM Sans from Google Fonts while rendering, so it needs internet.
- Re-run it whenever a game is added or changed, or the tagline/logo changes, and commit the PNGs.
- Layout and colours are the template strings inside the script; they use the same palette as the app (light theme).

## Checklist when adding a game

1. The game's page calls `gameMetadata("<id>")` and renders `<JsonLd data={gameJsonLd("<id>")} />`.
2. The catalogue entry has `status: "live"` and a real `href` (so it enters the sitemap and the cover run).
3. Run `npm run og` and commit `public/og/<id>.png`.

## Verifying

- View source of `/` and `/play/<id>` and check `<title>`, description, canonical, `og:*`, `twitter:*` and the two `application/ld+json` scripts.
- Open `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`.
- Validate structured data with Google's Rich Results Test or validator.schema.org, and share a link in a chat app to check the cover preview.

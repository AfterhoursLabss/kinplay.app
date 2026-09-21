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
| Deployed-preview checker | `scripts/check-social.mjs` (`npm run check:social`) |
| Cover images | `public/og.png`, `public/og/<game-id>.png` |

## Site URL (the usual cause of missing link previews)

Link crawlers (Facebook, WhatsApp, X, LinkedIn, Slack, iMessage) can only load an image from an **absolute, public URL**. Everything that needs one (`og:image`, `twitter:image`, `og:url`, canonical links, the sitemap, `robots.txt`, structured data) is built from `SITE_URL` in `src/lib/site.ts`.

`SITE_URL` is resolved at **build time**, first match wins:

1. `NEXT_PUBLIC_SITE_URL`: set this to your real domain, e.g. `https://kinplay.example` (recommended; see `.env.example`)
2. `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`
3. `URL` (Netlify), `RENDER_EXTERNAL_URL`, `RAILWAY_PUBLIC_DOMAIN`, `CF_PAGES_URL`, `FLY_APP_NAME`
4. `http://localhost:3000`: fine for development. **If a production build falls back to this, every preview URL points at localhost and no image will load anywhere.** The build prints a `[kinplay] NEXT_PUBLIC_SITE_URL is not set…` warning when this happens.

After changing the value, **rebuild and redeploy** (it is baked in at build time), then re-check the previews (below). Chat apps cache previews per URL, so an old failed preview can linger; use the platform's debugger (Facebook Sharing Debugger, LinkedIn Post Inspector) to re-scrape.

### Checking a deployment

```bash
npm run check:social -- https://your-domain.com
```

`scripts/check-social.mjs` fetches the home page and every game page as a link crawler would and verifies, for each: `og:title` and `og:description` exist; `og:url` and `canonical` are on your domain and not localhost; `og:image` and `twitter:image` are absolute, not localhost, and actually return an image under 5MB. It exits non-zero if anything fails, so it can run in CI after a deploy.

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

`npm run og` renders the home cover and one cover per playable game (1200×630). All of them share one design: logo top-left, a big headline with the pink underline, a short line of copy, pill chips, and a cluster of tilted game cards on a lavender blob.

- **Home cover** (`public/og.png`): headline "Games are better together." with three live games in the cluster.
- **Game covers** (`public/og/<game-id>.png`, their own directory): the headline is the game name, the copy is its description, the chips are its category, player count and "Free · one phone", and that game is the front card of the cluster with two other live games behind it.

It reads game names, descriptions, player counts and artwork from the running site's game cards, so the catalogue stays the single source of truth. **That means the wording in `src/data/games.ts` (description, `players`) is what appears in link previews, search results and structured data, so keep it accurate for each live game.**

```bash
npm run dev                     # terminal 1
OG_BASE=http://localhost:3000 npm run og   # terminal 2
```

- `CHROME_PATH` overrides the browser (defaults to macOS Chrome). `puppeteer-core` is a dev dependency and downloads no browser.
- The script loads Bricolage Grotesque and DM Sans from Google Fonts while rendering, so it needs internet.
- Re-run it whenever a game is added or changed, or the tagline/logo changes, and commit the PNGs.
- Layout and colours are the template strings inside the script; they use the same palette as the app (light theme).

## Sharing a game link

Every live game card on the landing page has a share button (`components/landing/ShareButton.tsx`). It opens the phone's native share sheet, or copies the link on desktop ("Link copied"). The link is the game's own page (`/play/<id>`), so what people see in chats and social feeds is that game's title, description and cover from `gameMetadata` and `public/og/<id>.png`, not the home page's. This needs `NEXT_PUBLIC_SITE_URL` to be set in production so the image URL is absolute.

To check a preview, paste the link into a chat app or a validator such as the Facebook Sharing Debugger or opengraph.xyz. Chat apps cache previews, so re-check after regenerating a cover with a new URL or a cache-busting query.

## Checklist when adding a game

1. The game's page calls `gameMetadata("<id>")` and renders `<JsonLd data={gameJsonLd("<id>")} />`.
2. The catalogue entry has `status: "live"` and a real `href` (so it enters the sitemap and the cover run).
3. Run `npm run og` and commit `public/og/<id>.png`.

## Verifying

- Run `npm run check:social -- <your domain>` (above), or view source of `/` and `/play/<id>` and check `<title>`, description, canonical, `og:*`, `twitter:*` and the two `application/ld+json` scripts.
- Open `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`.
- Validate structured data with Google's Rich Results Test or validator.schema.org, and share a link in a chat app to check the cover preview.

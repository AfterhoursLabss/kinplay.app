# How the app works

Kinplay App is a copy of the Kinplay website (git remote `upstream`) wrapped as installable apps. `next build` exports everything as plain files into `out/`, and each app carries those files inside it. Nothing is loaded from a website, so the games work with no internet.

```text
src/ ── npm run build ──► out/ ─┬─► android/   Capacitor: Android web view at https://localhost
                                ├─► ios/       Capacitor: iOS web view at capacitor://localhost
                                └─► electron/  Desktop window at app://kinplay
```

| File | Job |
| --- | --- |
| `next.config.ts` | Static export, one folder per page |
| `scripts/postbuild.mjs` | Lets the phone apps reopen on any page, not only the home screen |
| `capacitor.config.ts` | Phone app id, name, background |
| `electron/main.js`, `electron-builder.yml` | Desktop window, installers |
| `src/lib/native.ts` | Sharing and vibration, which differ per platform. The only place that asks "which platform is this?" |
| `src/components/layout/NativeShell.tsx` | Android back button, status bar colours |
| `src/lib/useOnline.ts` | Whether the device has a network |
| `resources/` | Icon and splash sources |

## Rules

- **Offline first.** A game may only need the internet for its "Play online with friends" mode. The exception is Scribble, which is only played online; without a network its start screen says so and turns the buttons off. Never fetch content, fonts or scripts at runtime.
- **Move between pages with `Link` or `router.push`,** never a plain `<a href="/play/…">`. A full page load is slower and takes a detour in the phone apps.
- **Links for other people** go through `publicUrl()`. The app's own address means nothing on another phone. Without `NEXT_PUBLIC_SITE_URL` the build doesn't know the website, so game share buttons are hidden and invites carry only the room code.
- **Keep clear of the notch.** Anything pinned to a screen edge uses `--safe-top` / `--safe-bottom` from `globals.css`.
- `android/` and `ios/` are real projects and are committed. `npx cap sync` refreshes the web files inside them; those copies are not committed.

## What differs from the website

The home screen opens straight on the games. On phones they are small cards two to a row, the play-mode filter is five equal buttons and the category filter is a menu in the same style (`CategoryMenu`), so nothing scrolls sideways; from 640px wide it uses the website's larger cards and chips. Cards don't animate in. The room code box appears only when the **Online** filter is picked. The landing-page sections, topic pages, sitemap, robots, manifest and social images are gone. "Coming soon" games are hidden, because app stores reject placeholder content. Analytics is off ([analytics.md](analytics.md)).

## Bringing in new games from the website

```bash
git fetch upstream
git merge upstream/games      # or upstream/main
```

Files deleted here but changed on the website show up as "deleted by us" conflicts: keep them deleted with `git rm`. Then test, and raise `version` in `package.json` before releasing.

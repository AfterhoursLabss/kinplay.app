# Kinplay App

> Games are better together.

The installable version of [Kinplay](https://github.com/oxvishall/kinplay): 19 games for Android, iPhone, iPad, Windows, Mac and Linux, from one codebase.

- **Offline:** every game works with no internet, against bots, solo or passing one device around.
- **Online:** friends play from their own devices with a 4-character room code. Website and app players can share a room.

| Platform | Wrapper | Comes out as |
| --- | --- | --- |
| Android phones and tablets | [Capacitor](https://capacitorjs.com) (`android/`) | `.apk`, `.aab` (Play Store) |
| iPhone and iPad | Capacitor (`ios/`) | App Store build, made with Xcode on a Mac |
| Windows, Mac, Linux | [Electron](https://www.electronjs.org) (`electron/`) | `.exe`, `.dmg`, `.AppImage`, `.deb`, `.appx` (Microsoft Store) |

## Quick start

```bash
npm install
npm run dev              # the games in a browser, http://localhost:3000
npm run desktop          # build and open the desktop app
npm run desktop:build    # installer for this computer, in release/
npm run android          # build and open in Android Studio
npm run ios              # build and open in Xcode (Mac only)
```

GitHub builds the Android, Windows and Linux apps on each push to `main` (Actions tab); Mac and iPhone build for tags or from the "Run workflow" button. Pushing a tag such as `v1.0.0` puts the installers on the Releases page.

## Docs

Start with [docs/app.md](docs/app.md) (how the app works) and [docs/releasing.md](docs/releasing.md) (publishing to the stores). The rest is indexed in [docs/README.md](docs/README.md). Rules for contributors and AI assistants are in [CLAUDE.md](CLAUDE.md).

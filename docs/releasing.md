# Releasing

## Every release

1. Raise `version` in `package.json` (for example `1.0.1`). All apps read it from there. Stores refuse a version they already have.
2. Commit, then tag and push: `git tag v1.0.1` and `git push origin main v1.0.1`.
3. GitHub builds everything and puts the installers on the Releases page.

## Before the first store release

- **The app id `com.kinplay.app` is permanent** once published. To change it, do it now in `capacitor.config.ts`, `electron-builder.yml`, `android/app/build.gradle` (`namespace`, `applicationId`), the Java package folder and the Xcode project.
- **The name "UNO" is a Mattel trademark.** Stores can reject or remove an app that uses it without permission. Rename that game (and its card art) before submitting.
- **Privacy policy.** Every store asks for a public web page. What the app does: online play sends the typed name, a random anonymous id and the game's moves to Firebase; nothing else is collected; there are no ads and analytics is off.
- **Website address.** Set the repository variable `NEXT_PUBLIC_SITE_URL` (GitHub: Settings > Secrets and variables > Actions > Variables) so invites include a link.
- **Firebase.** If the API key is restricted to website domains in Google Cloud, online play fails in the apps, because they have no web domain.
- Poker uses play chips only. Say so in the age-rating questionnaires: simulated gambling raises the rating.

## Android: Google Play

1. Make the signing key once, and keep the file and password safe. Losing them means you can't update the app outside Play.
   ```bash
   keytool -genkeypair -v -keystore kinplay.jks -alias kinplay -keyalg RSA -keysize 2048 -validity 10000
   ```
2. In GitHub (Settings > Secrets and variables > Actions) add the secrets `ANDROID_KEYSTORE_BASE64` (the file as base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` (`kinplay`). The key must use the same password as the keystore, which is keytool's default.
3. The next build makes `Kinplay-<version>-play-store.aab`. Upload that in a [Play Console](https://play.google.com/console) account (one-time fee).

Without the key, the build makes `Kinplay-<version>-android-test.apk`. It installs for testing, but each build is signed differently, so uninstall the old one first.

## iPhone and iPad: App Store

Needs a Mac with Xcode and an [Apple Developer](https://developer.apple.com/programs/) membership (yearly fee). Run `npm run ios`, choose your team under Signing & Capabilities, set Version to match `package.json`, then Product > Archive > Distribute. Apple gives no way to install from a download link outside the App Store or TestFlight for most countries.

## Windows: Microsoft Store

1. Reserve the name in [Partner Center](https://partner.microsoft.com/dashboard) and copy Product management > Product identity into the `appx` section of `electron-builder.yml`.
2. Run `npm run desktop:store` on Windows and upload the `.appx` from `release/`. The Store signs it.

The `.exe` on the Releases page isn't signed, so Windows SmartScreen warns the first time. A code-signing certificate removes that; Store installs don't have it.

## Mac and Linux

The `.dmg` isn't signed or notarised, so macOS blocks it until the person allows it in System Settings > Privacy & Security. Signing uses the same Apple membership. Linux: the `.AppImage` runs on most distributions and the `.deb` is for Ubuntu and Debian.

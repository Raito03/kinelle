# Releasing Kinelle

The repository is on GitHub and releases are published by the Release workflow. The Android keystore and the desktop updater key (secrets `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, variable `TAURI_UPDATER_PUBKEY`) are set up; keep backups of both private keys outside the repository. Release notes are the matching section of `CHANGELOG.md` (`scripts/release-notes.mjs`), so add it before tagging.

## One-time setup

1. Create the repository and push `main`.
2. Create a signing key **once** and keep a safe backup. Android only installs an update over the old app if both are signed with the same key. If the key is lost, users must uninstall and reinstall.

   ```bash
   keytool -genkeypair -v -keystore kinelle-release.keystore -alias kinelle -keyalg RSA -keysize 4096 -validity 10000
   ```

   `*.keystore` is in `.gitignore`. Never commit it.
3. In the repository, open Settings, then Secrets and variables, then Actions, and add:

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | The keystore file, base64 encoded (`base64 -w0 kinelle-release.keystore`) |
   | `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
   | `ANDROID_KEY_ALIAS` | `kinelle` |
   | `ANDROID_KEY_PASSWORD` | Key password |

4. The in-app update check reads the public GitHub releases API without signing in. It only works if the **repository (or its releases) is public**. For a private repository the app stays quiet.

## Each release

1. Set the new version in `package.json` (and run `npm install` so the lock file matches). The Android `versionName` and `versionCode` come from it. In `CHANGELOG.md`, put the "Unreleased" entries under the new version and date.
2. Commit, then tag and push:

   ```bash
   git tag v1.1.0
   git push origin main v1.1.0
   ```

3. The Release workflow checks the changelog has notes for the version, then tests, builds and publishes the signed APK, a zip of the web build, and the desktop installers for Windows (.msi, .exe), macOS (.dmg, Apple Silicon and Intel) and Linux (.AppImage, .deb).

The release is created as a pre-release and only becomes the latest release (the one apps update from) once the desktop installers and `latest.json` are attached, so nobody is offered an update that is half uploaded.

The first release replaces any debug build on a device only after uninstalling it, because the signing keys differ.

## The update prompt

`VITE_GITHUB_REPO=owner/name` at build time turns the check on. Production builds read it from `.env.production` (`Raito03/kinelle`), and the workflows set it to the repository they run in. To point a local build elsewhere:

```bash
VITE_GITHUB_REPO=owner/name npm run build
```

Without it, the app never contacts GitHub. The web build only gets a new version once the new files are deployed to wherever the site is hosted.

### Installing updates inside the app

Settings → Updates and the update prompt install the new release without leaving the app:

- **Android:** `AppUpdatePlugin.downloadAndInstall` downloads the release APK into the app's cache and commits it through `PackageInstaller`. Android asks once to allow "Install unknown apps" for Kinelle and shows its own "Update this app?" prompt. On Android 12 and later the prompt can be skipped once Kinelle installed the copy being replaced (`UPDATE_PACKAGES_WITHOUT_USER_ACTION`). The APK must be signed with the same release key, or Android refuses it. Nothing to set up.
- **Desktop:** the Tauri updater reads `latest.json` from the latest release, checks the installer's signature against the app's public key, installs it (Windows: the setup .exe in passive mode) and restarts the app. Until the key below is set up, desktop apps open the release page in the browser instead, as before.

One-time setup for desktop updates (a second key, separate from the Android one):

1. Create the key once and keep a backup with the Android keystore. Installed apps only accept updates signed with it, so never replace it.

   ```bash
   npx tauri signer generate -w kinelle-updater.key
   ```

   This writes `kinelle-updater.key` (private, never commit it) and `kinelle-updater.key.pub`.
2. In the repository settings add the secrets `TAURI_SIGNING_PRIVATE_KEY` (the contents of `kinelle-updater.key`) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, and the **variable** `TAURI_UPDATER_PUBKEY` (the contents of `kinelle-updater.key.pub`).

`release.yml` then builds the desktop apps with that public key and this repository's `latest.json` address, uploads the `.sig` files and writes `latest.json` (`scripts/updater-manifest.mjs`). Without the key it builds exactly as before. The first release built with the key still has to be installed by hand once, because older apps don't have the updater.

## Desktop app (Tauri)

The desktop app wraps the same web build in the system web view: WebView2 on Windows, WKWebView on macOS, WebKitGTK on Linux. Its code is in `src-tauri/`.

- Run it locally: `npm run tauri:dev`. Build installers: `npm run tauri:build`. Guard tests: `npm run test:desktop`.
- Needs Rust (rustup) and, on Linux, `libwebkit2gtk-4.1-dev`. On Windows, Tauri recommends the MSVC toolchain; the GNU toolchain also works for a local build.
- CI builds all three on every push to `main` and launches the Linux build under a virtual display. macOS and Linux builds are **beta** until someone tests them on a real machine.
- The ad guard on desktop: players can't replace the app or open popups, and nothing is downloaded. Ad requests inside a player are not filtered (the system web views offer no hook for that).

Signing, both optional for a first release:

- **macOS:** unsigned apps open with right-click → Open the first time. Signing and notarising need an Apple Developer account ($99 a year) and the `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD` and `APPLE_TEAM_ID` secrets.
- **Windows:** unsigned installers show a SmartScreen warning until a code-signing certificate is bought and configured in `src-tauri/tauri.conf.json` (`bundle.windows.certificateThumbprint`).

Desktop updates open the release page in the browser for now. Tauri's own updater (signed update files) can replace that later.

## Download page

`site/index.html` is published to GitHub Pages (raito03.github.io/kinelle) by `.github/workflows/pages.yml` whenever `site/` changes. It reads the latest release from the GitHub API in the visitor's browser, so a new release shows up without redeploying. Pages must be set to deploy from GitHub Actions once (repository Settings → Pages → Source: GitHub Actions). The page's icon is written by `node scripts/pixel-icons/build.mjs`.

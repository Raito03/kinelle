# Kinelle

A streaming app built with React, TypeScript and Capacitor. It searches for movies and TV shows and plays them in third-party embed players, in the browser, on Android phones and on Android TV.

**Download:** [raito03.github.io/kinelle](https://raito03.github.io/kinelle/) for Android, Android TV, Windows, macOS and Linux (or the [Releases](https://github.com/Raito03/kinelle/releases) page).

## Features

- **Search** through IMDbOT (with JustWatch details), with Stremio's Cinemeta catalog as a keyless backup
- **Voice search** from the mic beside the search bar: the Web Speech API in browsers that have it, and Android's speech dialog in the app (no microphone permission). Hidden where speech isn't available. The speech service may send audio to its provider
- **9 embed servers**, switchable in the player, with an ad label each. The app moves on by itself when a server can't be reached, and in the Android app also when play was pressed but the player loads no video for 20 s
- **Continue Watching** with resume, for players that report progress (see below); **Recently opened** and **My List** on the same page for every server
- **Detail screen** with synopsis, cast and an in-app trailer (keyless data from Cinemeta)
- **TV episodes** with the real seasons and episode titles, a radio-dial stepper, and the next season after a finale
- **Profile avatars**, a short launch splash and a stained-glass Settings background
- **Update prompt** when a newer GitHub release exists (off until built with `VITE_GITHUB_REPO`; see `docs/RELEASING.md`)
- **Back that works**: on-screen, Android system Back and gestures, and TV remote all return to your search
- **Ad protection in the Android app**: popups, redirects out of the app and known ad hosts are blocked; ad-request blocking can be switched off in Settings
- **Desktop app** for Windows, macOS and Linux with Tauri (`src-tauri/`; see `docs/RELEASING.md`)
- **8 colour eras** with original pixel-art icons: Monochrome, Neon Tokyo, Ember, Voltage, Rainfall, Midnight (default), Daybreak Radio, Cathedral
- **Android TV** D-pad navigation

## Tech stack

React 19, TypeScript, Vite, Material UI 7, React Router, Capacitor 8.

## Getting started

Needs Node.js 22+.

```bash
npm install
npm run dev
```

Open http://localhost:5173.

```bash
npm run build      # output in dist/
npm run lint
```

## Tests

```bash
npm test               # unit tests (Vitest)
npm run test:e2e       # browser smoke test (Playwright, outside services faked)
npm run test:android   # JVM tests for the Android ad guard (needs JDK 21)
npm run test:desktop   # Rust tests for the desktop guard (needs Rust)
```

These are a safety net. Before calling a change done, also use the app by hand in the browser, then on the phone emulator, then on the TV emulator, with real servers.

## Android

Needs JDK 21 and the Android SDK (set `ANDROID_HOME`).

```bash
npm run android:build            # web build + capacitor sync
cd android
JAVA_HOME="path/to/jdk-21" ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## Embed servers

Defined in `src/lib/peachify.ts`, in menu and fallback order. "Desktop" is desktop Chrome on 2026-11-28; "Ads" is ad requests the Android app blocked in 2 minutes and 10 taps on the phone emulator on 2026-11-29 (no server got a popup, redirect or app switch through). These services change often.

| Server | URL | Desktop | Ads (blocked) |
| --- | --- | --- | --- |
| Videasy (default) | `videasy.xyz/embed/{movie/id \| tv/id/s/e}` | Played. Sends no progress | Many (80) |
| Viduki (Multi Server) | `viduki.net/1/...` | Played. Reports progress | Few (1) |
| Viduki (Multi Language) | `viduki.net/2/...` | Played | Few (1) |
| VidSrc | `vsembed.ru/embed/...` | Played | Some (7) |
| Viduki (Multi Embeds) | `viduki.net/3/...` | Played, opened a popup | Some (13) |
| Viduki (Premium) | `viduki.net/4/...` | Played, opened a popup | Few (3) |
| 2Embed | `2embed.cc/embed/...` | Played, opened several popups | Didn't load |
| 111Movies | `111movies.net/...` | Stuck fetching | Some (12) |
| Peachify | `peachify.top/embed/...` | Refused to connect | Didn't load |

Stuck-player switching is on for Videasy and Viduki 3 and 4, whose video requests the app could see; players request no video until play is pressed.

VidLove and VidSrc 2 were removed because their domains no longer resolve.

Players can't be sandboxed: they refuse to play.

## Ads

- **Android app:** only the app can be the full page; popup windows are dropped; links that open the browser or another app are refused; ad hosts are blocked with domain rules from EasyList, downloaded at runtime. Some ads drawn inside a player can still appear.
- **Desktop app:** players can't replace the app, open popups or download files. Ad requests inside a player aren't filtered.
- **Browser:** a web page can't stop a cross-origin player from opening a popup tab. The player page asks before it is redirected away. A browser ad blocker such as uBlock Origin helps.

EasyList is by [The EasyList authors](https://easylist.to/), used under CC BY-SA 3.0.

## Project structure

```
src/
  components/   Layout, theme provider, background shader, player/
  hooks/        search, back navigation, server fallback, redirect guard, overlay
  lib/          search APIs, embed servers, progress messages, storage, themes
  pages/        Search, Player, Continue Watching, Settings
  icons/        generated pixel-art era tiles
android/        Capacitor project; ad guard in app/src/main/java/com/kinelle/app/
src-tauri/      Tauri desktop app; guard in src/guard.rs
scripts/pixel-icons/   icon generator (node scripts/pixel-icons/build.mjs)
tests/          unit/ and e2e/
```

## Disclaimer

Kinelle is a front end that brings together publicly available third-party services. It does not host, store, upload, transcode or distribute any video or other media, and it runs no servers of its own.

- **What it uses:** catalog and search data from public APIs (IMDbOT, JustWatch data through IMDbOT, Stremio's Cinemeta, YouTube trailers) and video players embedded from third-party websites (the servers listed above). Most of these need no API key. All media is loaded directly from those services into your browser or device.
- **Who is responsible for content:** each third-party service is solely responsible for what it hosts and serves, and for whether it has the rights to do so. Kinelle has no control over, and makes no claims about, the availability, accuracy, legality or safety of their content.
- **No affiliation:** Kinelle is not affiliated with, endorsed by or sponsored by any of these services, or by any studio, network or rights holder. Titles, posters and trademarks belong to their owners.
- **Use:** this project is shared for personal and educational purposes. You are responsible for making sure your use complies with the laws of your country, including copyright law, and with the terms of the services involved.
- **Copyright concerns:** Kinelle doesn't hold any content, so takedown requests should go to the service that hosts it. If you believe a link or embed in this project points to infringing material, open an issue and the reference will be removed promptly.
- **No warranty:** the software is provided "as is", without warranty of any kind (see the license).

This disclaimer is not legal advice.

## License

The app's source code is released under the [MIT License](LICENSE).

The license covers this project's own code only. It grants no rights to the films, shows, posters, trailers or other content shown through the app, which belong to their owners and are served by the third-party services described in the disclaimer above. EasyList, downloaded at runtime by the Android app, is used under CC BY-SA 3.0 (see Ads).

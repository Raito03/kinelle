# StreamFlix

A streaming app built with React, TypeScript and Capacitor. It searches for movies and TV shows and plays them in third-party embed players, in the browser, on Android phones and on Android TV.

## Features

- **Search** through IMDbOT (with JustWatch details), with Stremio's Cinemeta catalog as a keyless backup
- **Voice search** from the mic beside the search bar: the Web Speech API in browsers that have it, and Android's speech dialog in the app (no microphone permission). Hidden where speech isn't available. The speech service may send audio to its provider
- **9 embed servers**, switchable in the player, with automatic fallback when a server can't be reached
- **Continue Watching** with resume, for players that report progress (see below)
- **Detail screen** with synopsis, cast and an in-app trailer (keyless data from Cinemeta)
- **TV episodes** with season picker and a radio-dial episode stepper
- **Profile avatars**, a short launch splash and a stained-glass Settings background
- **Update prompt** when a newer GitHub release exists (off until built with `VITE_GITHUB_REPO`; see `docs/RELEASING.md`)
- **Back that works**: on-screen, Android system Back and gestures, and TV remote all return to your search
- **Ad protection in the Android app**: popups, redirects out of the app and known ad hosts are blocked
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

Defined in `src/lib/peachify.ts`, in menu and fallback order. Status is from desktop Chrome on 2026-11-28 with one movie; these services change often.

| Server | URL | Status then |
| --- | --- | --- |
| Videasy (default) | `videasy.xyz/embed/{movie/id \| tv/id/s/e}` | Played. Sends no progress, so Continue Watching doesn't record |
| Viduki (Multi Server) | `viduki.net/1/...` | Played. Reports progress |
| Viduki (Multi Language) | `viduki.net/2/...` | Played |
| VidSrc | `vsembed.ru/embed/...` | Played |
| Viduki (Multi Embeds) | `viduki.net/3/...` | Played, opened a popup |
| Viduki (Premium) | `viduki.net/4/...` | Played, opened a popup |
| 2Embed | `2embed.cc/embed/...` | Played, opened several popups |
| 111Movies | `111movies.net/...` | Stuck fetching |
| Peachify | `peachify.top/embed/...` | Refused to connect |

VidLove and VidSrc 2 were removed because their domains no longer resolve.

Players can't be sandboxed: they refuse to play.

## Ads

- **Android app:** only the app can be the full page; popup windows are dropped; links that open the browser or another app are refused; ad hosts are blocked with domain rules from EasyList, downloaded at runtime. Some ads drawn inside a player can still appear.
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
android/        Capacitor project; ad guard in app/src/main/java/com/streamflix/app/
scripts/pixel-icons/   icon generator (node scripts/pixel-icons/build.mjs)
tests/          unit/ and e2e/
```

## License

No license file has been chosen yet. Choose one before publishing.

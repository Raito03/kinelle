# StreamFlix

A free, open-source streaming platform built with React, TypeScript, and Capacitor. Stream movies and TV shows from multiple embed providers with a clean, Netflix-inspired UI.

## Features

- **Multi-server streaming** — 7 embed providers (Videasy, Peachify, VidSrc, VidLink, 111Movies, 2Embed, VidSrc 2)
- **Smart ID routing** — Automatically selects the correct ID type (TMDB or IMDb) for each server
- **Search** — Powered by IMDbOT API with JustWatch integration for streaming availability
- **Continue Watching** — Tracks your watch progress across sessions
- **Episode navigation** — Season/episode stepper for TV shows
- **Server switching** — Switch between embed providers on the fly
- **Responsive design** — Works on mobile, tablet, desktop, and Android TV
- **Android TV support** — D-pad navigation, auto-hiding overlays, gamepad input
- **Capacitor-ready** — Build APK for Android devices

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite
- **UI:** Material UI (MUI) 7
- **Routing:** React Router
- **Mobile/TV:** Capacitor 8
- **APIs:** IMDbOT (search + JustWatch streaming info)

## Getting Started

### Prerequisites

- Node.js 22+ (`nvm use 22`)
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

Output is in the `dist/` folder.

## Android (Capacitor)

### Prerequisites

- Android Studio
- JDK 21
- Android SDK

### Setup

```bash
npx cap sync android
```

### Build APK

```bash
cd android
JAVA_HOME="path/to/jdk-21" ./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Install on device

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## Embed Servers

| Server | ID Type | URL Pattern |
|--------|---------|-------------|
| Videasy | TMDB | `player.videasy.net/{type}/{id}/{s}/{e}` |
| Peachify | TMDB + IMDb | `peachify.top/embed/{type}/{id}/{s}/{e}` |
| VidSrc | TMDB | `vsembed.ru/embed/{type}/{id}/{s}/{e}` |
| VidLink | TMDB | `vidlink.pro/{type}/{id}/{s}/{e}` |
| 111Movies | TMDB + IMDb | `111movies.net/{type}/{id}/{s}/{e}` |
| 2Embed | TMDB + IMDb | `2embed.cc/embed/{id}` |
| VidSrc 2 | TMDB | `vidsrc.sbs/embed/{type}/{id}/{s}/{e}` |

## Project Structure

```
src/
├── components/
│   ├── Layout.tsx              # App shell (AppBar, BottomNav, search)
│   └── player/
│       ├── PeachifyPlayer.tsx   # Iframe embed player
│       └── ServerToggle.tsx     # Server selection dropdown
├── hooks/
│   ├── useIMDbSearch.ts        # Search hook with debounce
│   ├── useJustWatch.ts         # Streaming info hook
│   ├── useWatchHistory.ts      # Watch history hook
│   └── useOverlayAutoHide.ts   # TV overlay auto-hide
├── lib/
│   ├── imdbotApi.ts            # IMDbOT API client
│   ├── peachify.ts             # Embed server configs
│   ├── platform.ts             # Android TV detection
│   └── storage.ts              # localStorage persistence
├── pages/
│   ├── SearchPage.tsx          # Search results
│   ├── PlayerPage.tsx          # Player with controls
│   ├── ContinueWatchingPage.tsx # Watch history
│   └── SettingsPage.tsx        # App settings
├── types/
│   └── api.ts                  # TypeScript interfaces
├── App.tsx                     # Router setup
├── main.tsx                    # Entry point
└── theme.ts                    # MUI theme (dark, TV breakpoint)
```

## License

Open source — free to use and modify.

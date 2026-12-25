# Kinelle — Mobile/Phone Build Session Memory

> **Current state (2026-11-28).** `README.md` and `src/lib/peachify.ts` are the source of truth for servers: 9 of them, Videasy (videasy.xyz) default; VidLove and VidSrc 2 removed (dead domains).
> **Emulators:** phone `Kinelle_Phone` on port 5554 (emulator-5554), TV `Kinelle_TV` on port 5556 (emulator-5556). Older sections below that give other ports are history.
> The player route for Continue Watching is `/continue`. The old `window.open` popup override never worked and was removed; Android blocks popups natively (see MainActivity.java).

> This file tracks the **phone build** (emulator-5554, `sdk_gphone64_x86_64`) testing work.
> The TV build's memory lives in `MEMORY.md` — don't clobber it.

## Project Overview

**Kinelle** — streaming web app (search + embedded third-party players). React 19 · TypeScript · Vite · MUI 7 · React Router · Capacitor 8.

- Search via IMDbOT API + JustWatch for streaming info
- **11 embed providers** in `src/lib/peachify.ts` `EMBED_SERVERS[]` (index 0 = default = Videasy)
- Embed messaging: postMessage protocol (`MEDIA_DATA` / `PLAYER_EVENT`) → drives Continue Watching + resume
- Persistence: localStorage (`peachifyProgress`, `kinelle_watch_history`, `kinelle_server_preference`)
- Android via Capacitor, appId `com.kinelle.app`
- **Two agents**: TV build tracked in `MEMORY.md` (emulator-5556); phone build tracked here (emulator-5554)

## Current Status

### Done — Full mobile smoke test on emulator-5554 (2026-08-08)

**Test setup:**
- Emulator: **5554** (`sdk_gphone64_x86_64`, 1080×2400, 420dpi)
- WebView is remote-debuggable. **CDP forward:** `adb forward tcp:9222 localabstract:webview_devtools_remote_<PID>`
- WebView socket PID changes on app restart → re-detect: `adb -s emulator-5554 shell "cat /proc/net/unix | grep webview_devtools"` then re-forward.
- CDP driver: `test/cdp.mjs` (dep-free: node 22 global WebSocket + fetch). Methods: `connect()`, `eval()`, `location()`, `iframeInfo()`, `screenshot()`, `navigateTo()`, `networkFailures`.
- **Critical gotcha:** CDP-injected events (`Input.dispatchMouseEvent`, `Input.insertText`, synthetic `dispatchEvent`) do NOT trigger React's synthetic `onChange`. **Workaround:** call React handlers via `el.click()` (JS click works for buttons/menu items), and for MUI Select use a **real CDP mouse click** (JS `.click()` doesn't open MUI Select dropdowns).
- **Critical gotcha (MUI Dialog):** JS `.click()` does NOT trigger MUI Dialog open. Must use **CDP `Input.dispatchMouseEvent`** (real mouse click) to open dialogs and click dialog buttons. The "Delete" button in the Clear History dialog requires a real CDP click, not `el.click()`.
- **Critical gotcha (Continue Watching + localStorage):** `ContinueWatchingPage` uses `useWatchHistory` hook which reads from `getWatchHistory()` (separate key `kinelle_watch_history`) for count, AND `getPeachifyProgress()` for entries. Direct CDP `localStorage.setItem()` sets data correctly but React state doesn't re-render because: (1) `useMemo` depends on `count` from `useWatchHistory` which stays 0, (2) `tick` interval only fires every 2s. **Workaround:** Set localStorage BEFORE navigating to `/continue`, or trigger a page reload. The app must have localStorage populated when the component mounts.
- Port **9222** is used for phone; port **9226** belongs to the TV agent — don't cross.

### Flows verified

| Flow | Result |
|------|--------|
| Search: hero, movie, TV, no-results, chips/tomato score | ✅ |
| Search via typed input | ⚠️ typing path not testable via CDP (React onChange won't fire on synthetic events); verified via direct URL `/?q=` which exercises the same SearchPage |
| Movie player: all 11 servers switch iframe URL + label | ✅ |
| Movie servers DNS health | ⚠️ **Videasy** + **VidSrc (`vsembed.ru`)** show `net::ERR_NAME_NOT_RESOLVED` on subresources — external embed-host issue, not app bug |
| TV player: server persistence, season selector (20), prev/next ep, auto-advance on `ended` | ✅ |
| Continue Watching: progress saved via MEDIA_DATA, card lists, resume navigates correctly | ✅ (fixed: see Bug #2 below) |
| Clear History | ✅ MUI Dialog flow — click "Clear" → dialog opens → click "Delete" → `peachifyProgress` + `watch_history` cleared, `kinelle_server_preference` preserved. JS `.click()` does NOT open MUI Dialog; **must use CDP `Input.dispatchMouseEvent`** (real mouse click). |
| Settings: default server change + persistence | ✅ server preference persists in localStorage across sessions (index 1 = Peachify persisted from prior test) |
| Settings E2E: change server → verify player default | ✅ Changed from index 1 (Peachify) to index 2 (VidLink) via MUI Select. localStorage updated. Player loads `vidlink.pro/movie/550` — VidLink confirmed as default. |
| TV episode resume (season/episode/startAt) | ✅ TV episode with `season=1, episode=3, startAt=1800` correctly passes all params in iframe URL: `vidlink.pro/tv/1399/1/3?startAt=1800`. Card shows "50% watched" with correct poster. |
| Resume position (`startAt` in iframe URL) | ✅ **FIXED** (was bug #2, now passes `startAt=3960` correctly) |
| Progress % chip on Continue Watching | ✅ shows "45% WATCHED" correctly |
| Watch progress survives app relaunch | ✅ all localStorage keys persist after force-stop + cold start |

### Bug found + fixed: back button/title invisible on player (phone)

- **Symptom:** back button + title div top-left on player were invisible (`opacity:0.02`, `pointer-events:none`).
- **Root cause:** `src/lib/platform.ts` `isAndroidTV()` tertiary fallback returned `true` on phone emulator because `matchMedia('(pointer: coarse)')` is `false` (emulator reports mouse pointer, not touch), so `!coarse && isAndroid` → misclassified as TV → player wrapped controls in TV auto-hide overlay.
- **Fix applied:** added `&& !isMobile` guard to the fallback. Rebuilt + reinstalled, verified detection returns `MOBILE`, controls visible.
- **Severity:** High — made entire player unusable on phone.
- **Verified:** 2026-08-08 on emulator-5554.

### Bug found + fixed: resume position not passed to player (phone + TV)

- **Symptom:** Continue Watching card shows correct progress %, but clicking it opens player at 0:00 instead of saved position. `startAt`/`t` param missing from iframe URL.
- **Root cause (2 bugs):**
  1. `ContinueWatchingPage.tsx` `handleCardClick` navigated without `season`/`episode` params for TV shows → PlayerPage defaulted to S1E1.
  2. `PlayerPage.tsx` useEffect (line 60-70) rebuilt URL via `navigate()` with `replace: true` without preserving `startAt` → stripped it before PeachifyPlayer could read it.
- **Fix applied:**
  1. Added `season`/`episode` params to `handleCardClick` navigate URL for TV shows.
  2. Added `startAt` to PlayerPage useEffect navigate URL so it's preserved.
  3. Added `season`/`episode` fields to `MediaDataPayload` type.
- **Severity:** Medium — resume feature silently broken; user would have to manually seek.
- **Verified:** 2026-08-09 on emulator-5554. CDP test confirms: URL has `season=1&episode=3&startAt=1800`, iframe loads `vidlink.pro/tv/1399/1/3?startAt=1800`.
- **Note:** `getResumeTimestamp()` in `storage.ts` exists but is unused — orphaned code. Consider removing or wiring it up for TV episode resume.

## Remaining Tasks

- [x] Test Settings flow end-to-end: change server in Settings UI → verify it affects player default
- [x] Test TV episode resume (season/episode specific `startAt`)

## Important Context

- **Android SDK path:** `G:\AndroidSDK` (NOT `C:\Users\Anugraha\AppData\Local\Android\Sdk` — that path doesn't exist). Env var `ANDROID_HOME=G:\AndroidSDK`.
- **Build commands:** `npm run android:build` (vite build + cap sync), then in `android/`: `JAVA_HOME="C:\Users\Anugraha\.jdks\temurin-21.0.11" ./gradlew assembleDebug` (JDK 21; system `java` is JDK 19 → gradle fails with `invalid source release: 21`)
- **Install/relaunch:** `adb -s emulator-5554 install -r .../app-debug.apk` then `adb shell am force-stop com.kinelle.app` + `am start -n com.kinelle.app/.MainActivity`
- **Emulator launch:** `G:\AndroidSDK\emulator\emulator.exe -avd Kinelle_Phone -no-snapshot-load -port 5554` (use PowerShell, not Bash — Git Bash can't resolve Windows paths)
- **Continue Watching data format:** localStorage key `peachifyProgress` uses TMDB ID as key, with `progress.watched` (seconds) and `progress.duration` (seconds). NOT flat `currentTime`/`duration`. NOT IMDb ID.
- **Server preference:** Stored as index number in `kinelle_server_preference`. Index 0 = Videasy (default), 1 = Peachify. Persists across sessions.
- **`getResumeTimestamp()`** in `storage.ts` is defined but never called — orphaned code. Player reads resume only from URL query `startAt` param.
- **isAndroidTV logic** (after fix): TV if UA lacks "Mobile", or UA has TV marker, or (no coarse pointer AND Android AND **not** Mobile). Don't remove the `!isMobile` guard — phone emulators report mouse pointer.
- **Embed server order matters** (index 0 default). Servers accepting IMDb IDs: `peachify`, `111movies`, `2embed`; others need TMDB.
- **Server preference persists** in localStorage — a previous test's selection (Viduki Premium) persisted across player opens.
- `window.open` is blocked in player (ad-popup blocker in `PlayerPage`), so `window.open`-based embeds may be affected.
- Embed origin filtering: player only handles postMessage from `PROGRESS_ORIGINS` (in `peachify.ts`). To simulate progress in tests, dispatch `new MessageEvent('message', { origin: '<allowed-origin>', data })` — same-page `window.postMessage` won't pass the origin filter.
- **TV auto-advance:** only when `type==='tv'` and `PLAYER_EVENT.event==='ended'` → increments episode.

## 2026-11-29 device pass

- Phone app (android-34 google_apis) and TV app (android-33 android-tv) passed the new features: detail page, My List, real seasons drawer, Watching rows, voice button, back flow. No JS errors over CDP.
- Phone Chrome against the served web build passed too (`adb reverse tcp:4173 tcp:4173`, vite preview on `--host 127.0.0.1`; Chrome first-run skipped with `/data/local/tmp/chrome-command-line` + `am set-debug-app --persistent com.android.chrome`).
- The voice plugin method is `available()` (not `isAvailable`). On TV the mic sits before the search field, so "first button on the page" is the mic.
- Emulators and images deleted afterwards; recreate steps in MEMORY.md.

## 2026-11-29 afternoon

- New native pieces: `GuardStats.java`, `PlayerGuardPlugin.java` (registered in MainActivity), WebChromeClient subclass counting popups, `AdBlocker.setEnabled` from SharedPreferences at start-up.
- Resume and saved settings pass on phone and TV. WebView writes localStorage lazily: wait a few seconds before force-stopping in tests, or the write is lost.
- TV: Down/Left/Right inside the player used to move focus to an app button; fixed by returning focus to the iframe (window focus while IFRAME is active, then the key event). Up still leaves.

## 2026-12-08: search misses titles

Shared web and Android code: Cinemeta is never reached while IMDbOT `/justwatch` returns anything. Details and the pending plan are in `MEMORY.md` (same date).

## 2026-12-25 (late): v1.3.0 phone + TV emulator pass
- Phone (Pixel 6 AVD, Android 14): backup Save writes to Downloads and Restore through DocumentsUI works; Watching page with jump chips and remove buttons; scan banner and note.
- TV (Android TV 14): home Discover rows, detail, episodes and watched marks, Watching page, Clear History + Undo (Undo is one Down from the focused button), backup Save. Restore is off (no picker). See `docs/release-1.3.0-decisions.md`.

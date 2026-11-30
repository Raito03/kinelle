# Review of PR #1 — "Player controls through a frame bridge, server scan, pixel redesign"

PR: https://github.com/Raito03/kinelle/pull/1 (fork `Sayandeep1013:ux-overhaul` → `main`, 10 commits, 61 files, +6521 / −1891).
Reviewed on zeph's PC, fresh clone at `D:\Streamflix\kinelle`, local branch `review/pr-1` on top of the PR head (`df516ac`). Nothing pushed.

## Plan

| # | Task | How |
|---|------|-----|
| 1 | Read the diff and map what it adds | Native (Android `PlayerBridge`/`PlayerWindow`, Tauri `lib.rs`/`guard.rs`), `public/player-bridge.js`, app side (`usePlayerBridge`, `useServerScout`, `PlayerPage`, settings), redesign |
| 2 | Static checks | `npm ci`, `npm run lint`, `tsc -b`, `npm run build`, `npm test`, `npm run test:e2e` |
| 3 | Regressions vs `main` | Compare removed code (`useServerFallback`, `useOverlayAutoHide`, `PeachifyPlayer`, `ServerFallback`) with what replaced it; TV focus handling; guard rules |
| 4 | Fix what it misses | Small, separate local commits on `review/pr-1` |
| 5 | Android | JDK 21 + SDK on D:, `assembleDebug`, `testDebugUnitTest`; phone emulator and TV emulator with real servers |
| 6 | Desktop | Rust + MSVC, `cargo test` for the guard, `tauri build`, launch the app |
| 7 | Write up | Findings here and in `MEMORY.md`; remove emulators, SDK, Rust and build tools afterwards |

## Verdict (2026-11-30)

**An improvement; safe to merge with the one local fix below.** No regressions found against `main`.

## What the PR adds

- `public/player-bridge.js`, injected into every frame (Android `PlayerBridge.java` via `addDocumentStartJavaScript`; desktop `initialization_script_for_all_frames`). It finds the `<video>` and lets the app drive it: one set of Kinelle controls (seek, skip, speed, volume to 200%, subtitles incl. .srt/.vtt files, HLS quality, picture, A-B loop, sleep timer, auto-next, VLC keys).
- Server scan (`serverScout.ts`, `useServerScout.ts`) replacing `useServerFallback`: tries servers until one really plays, remembers it per title.
- Continue Watching for every server (progress from the bridge), Resume on the detail page.
- Pixel redesign of every page, home rails, Playback settings section, native full screen and keep-awake on Android, full screen on desktop.
- Desktop guard: `http://localhost` allowed only in debug builds; a player that takes over the whole window is sent back home (macOS/Linux).

## Test results

| Check | Result |
|---|---|
| `npm run lint`, `tsc -b`, `npm run build` | pass |
| Unit tests (vitest) | 67/67 pass |
| Playwright e2e | 22/22 pass |
| Android `assembleDebug` + `testDebugUnitTest` (JDK 21) | pass |
| Rust guard tests (`cargo test`) | 5/5 pass |
| `tauri build` (MSVC) | Windows NSIS installer built (2.2 MB) |
| Phone emulator (Android 14, WebView 113) | bridge installs; scan found VidSrc for Interstellar; Kinelle controls show/hide on tap, skip, pause work; Continue Watching filled from a server that posts no progress |
| TV emulator (Android 14 TV) | D-pad search → card → detail → Play; Videasy plays (with the fix); Back → detail shows "Resume 1:17" → Back → search; server remembered |
| Desktop app (release exe, WebView2) | bridge present; Videasy plays in ~15 s; skip, pause, quality/volume readout, window full screen on/off |

## Fixed here (local commit on `review/pr-1`)

1. **Scan skipped the default server on slow devices.** With the bridge, a server with no `<video>` after 18 s was skipped. On the emulators Videasy needs ~25–30 s before its `<video>` exists, so the scan always left Videasy (phone: it fell through Videasy and Viduki to VidSrc; with the scan off, Videasy played at ~40 s). Raised `SCOUT_TIMEOUT_MS` to 35 s. Dead servers are still caught fast by the unreachable / HTTP error / "not found" checks. Low-end TV boxes are likely as slow as the emulator.

2. **A search result could open another title's details** (bug from `main`, not from the PR; reported by zeph on the released app). The per-card JustWatch lookup searches by title text and fell back to the *first* entry when none matched. Searching "Jandara" (IMDbOT search down, results from Cinemeta), the lookup for "Jan Dara" returned only other titles, so the card got "Dara-san of Reiwa"'s SHOW tag, rating, TMDB id and IMDb id and opened its page. Fix: `src/lib/justwatchMatch.ts` accepts only the same IMDb id, or the same title with no conflicting IMDb id, year (±1) or kind; the result's own IMDb id and kind win. Unit tests plus an e2e test that fails on the old code. Checked live (real services) for "Jandara", "Interstellar", "Breaking Bad", "Dune": the first four results each opened their own page (Dune 1984 → TMDB 841, Dune 2021 → 438631). Re-checked in the Android app: phone emulator, 12 results across Jandara, Dune and Breaking Bad; TV emulator with the D-pad, 8 results across Jandara and Dune. Every one opened its own page.

3. **TV: Back now puts the remote's highlight on the card that was opened** (gap that `main` had too). Opening a poster card records which one it was for that page (`src/lib/cardFocus.ts`; title plus which of the same-titled cards, since one title can sit in two rails); when the page shows again, `useCardFocusRestore` (in `Layout`, TV only) focuses that card once it has loaded, unless the viewer already moved. Checked on the TV emulator: search results (first row and a lower row), home My List rail, Watching page. Unit tests for the helpers; a browser e2e can't run it because TV detection needs the Android app.

## Noted, not changed (low risk, for a follow-up)

- **Token reaches ad frames.** Commands are relayed with the token to every child frame, so an ad iframe inside a player can learn it and post fake `state` messages to the app (worst case: a wrong Continue Watching entry or the scan stopping on a bad server). Commands themselves are only accepted from `window.parent`, so frames can't drive each other.
- **Probe clicks play-button selectors in every frame**, ad frames included. Popups and redirects stay blocked by the existing guards.
- **"Not found" text check** could misfire on a page that says "coming soon" before the video loads; mitigated by requiring no `<video>` and short page text.
- **Phone portrait:** the provider's own title text (e.g. Vidsrc's "INTERSTELLAR 2014") sits over the app's top bar, because only layers over the video box are hidden.
- **Progress after seeking back** below the resume point isn't saved until play passes it again (guards against overwriting with ~0 s).
- `@fontsource/montserrat`, `oswald`, `roboto` are no longer imported but still in `package.json`.


## How it was tested here

Tools lived in `D:\Streamflix\tools` (JDK 21, Android SDK + emulator images, Gradle home, Rust, MSVC Build Tools, Playwright Chromium) and were removed afterwards. App driven over CDP: Android via `adb forward tcp:PORT localabstract:webview_devtools_remote_<pid>`; desktop via `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9447` on the release exe.

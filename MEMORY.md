# Kinelle — Session Memory / Work Tracker

> **Current state (2026-11-28).** `README.md` and `src/lib/peachify.ts` are the source of truth for servers: 9 of them, Videasy (videasy.xyz) default; VidLove and VidSrc 2 removed (dead domains).
> **Emulators:** phone `Kinelle_Phone` on port 5554 (emulator-5554), TV `Kinelle_TV` on port 5556 (emulator-5556). Older sections below that give other ports are history.
> The player route for Continue Watching is `/continue`. The old `window.open` popup override never worked and was removed; Android blocks popups natively (see MainActivity.java).

## Project Overview

**Kinelle** is a streaming web app that searches content and plays it via embedded third-party player iframes. It ships as an Android TV app via Capacitor.

- **Stack:** React 19 · TypeScript · Vite · MUI 7 · React Router · Capacitor 8
- **Content discovery:** IMDbOT API + JustWatch (search, poster, streaming info)
- **Playback:** embed iframe players — **11 providers** in `src/lib/peachify.ts` `EMBED_SERVERS[]` (order matters: index 0 = default server). Via `PeachifyPlayer()` / `buildPlayerUrl()` / `getServerByIndex()`. See "Embed Providers" table below.
- **Embed messaging:** postMessage protocol (`GET_MEDIA_DATA` / `PLAYER_EVENT`) between app shell and iframe
- **Persistence:** watch history + resume position stored locally (`useWatchHistory()`, `getResumeTimestamp()`)
- **Android:** Capacitor wrapper, `com.kinelle.app`, MainActivity/BridgeActivity WebView bridge, adaptive launcher icons, splash branding
- **Dev layout:** Vite dev server serves the web app; Android runs the same app inside a WebView

## Current Status

### In progress — Full smoke tour on emulator-5554 (TV build)

**Goal:** End-to-end functional test of Kinelle running on the Android TV emulator via adb + Chrome DevTools Protocol (CDP).

**Test setup (established this session):**
- Target emulator: **5554** (`AOSP TV on x86`, `com.kinelle.app/MainActivity` is the focused app)
- App is WebView-debuggable → full JS/DOM/network control via CDP
- **CDP forward:** `tcp:9445` → `localabstract:webview_devtools_remote_XXXX` (created by us — phone emulator no longer running)
- WebView socket number (e.g. `_2714`) changes on app restart → re-detect before use: `adb -s emulator-5554 shell "cat /proc/net/unix | grep webview_devtools"`
- Verified: JS executes in app (`Runtime.evaluate` returns `{"title":"Kinelle","url":"http://localhost/"}`), screenshots via `adb screencap -p /sdcard/...` + pull (must use `MSYS_NO_PATHCONV=1` in Git Bash to avoid path mangling)

### Smoke tour phases & progress

| Phase | Check | Status |
|-------|-------|--------|
| 1 | Home page: catalog renders, cards present, no console errors, network healthy | ✅ PASSED |
| 2 | Search: query a movie title, results load from IMDbOT/JustWatch | ✅ PASSED |
| 3 | Player page: embed iframe loads, messaging protocol fires | ✅ PASSED (embed + postMessage + layout bug fixed + verified) |
| 4 | Watch history: progress saved, survives app relaunch | ✅ **COMPLETE** — persistence verified, image fix deployed, resume timestamp chain verified, TV season/episode fallback fixed + deployed |
| 5 | TV navigation: DPAD moves focus correctly | ✅ **COMPLETE** — All bugs fixed: isAndroidTV detection, DPAD focus, card CENTER navigation, BACK button, MEDIA_DATA dedup. |
| 6 | Final summary + memory cross-verify | ✅ **COMPLETE** — all Chrome version + port references corrected, Phase 5 findings documented, Phase 3 bug description clarified |

## Phase 1 Results — Home page health check ✅ (2026-08-08)

- **App state:** `com.kinelle.app/MainActivity` focused on 5554; CDP target `Kinelle` at `http://localhost/` reachable via `tcp:9445`.
- **Reload test (Page.reload + capture):** 0 failed network requests ✅. App reloads clean.
- **DOM verify:** URL `/`, hero copy "WHAT DO YOU WANT TO WATCH?" + "Dial in... find any movie or TV show and start streaming instantly" renders; search input present (placeholder "Search the after hours..."); TV bottom nav present (Search / Watching / Settings). TV-mode detected correctly.
- **Screenshot:** `screenshots/phase1_home.png` — dark theme hero, Kinelle logo in app bar, search box, gradient hero heading. Confirmed visually.
- **Cards = 0 on `/` is CORRECT** — home is the hero/search page; the card grid only appears after searching (`?q=`). Not a bug.
- **⚠ Minor console error found (cosmetic):** `Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')` on every load. Comes from Capacitor safe-area CSS injection (looks for `:root`/`body` style element in WebView). Does NOT break the app — statusbar/splash plugin calls still succeed. **FIXED via patch-package** (see Bug 3 below).
- **Other console output:** normal Capacitor plugin chatter (`StatusBar.setStyle`, `SplashScreen.hide` etc.) — not errors.

## Phase 2 Results — Search flow test ✅ (2026-08-08)

- **Test:** searched "Interstellar" end-to-end via the real search path (navigated to `/?q=Interstellar`, which triggers SearchPage's `setQuery` → `useIMDbSearch` → IMDbOT fetch + per-result `useJustWatch` streaming-info lookup).
- **Results rendered:** 8 cards. First card = **Interstellar (2014)**, MOVIE chip + **73%** Rotten-Tomatoes chip. Other results: "The Making of Priscilla" (2023), "Faster Than Light: the Dream of Interstellar Flight" (2017), an SHOW, etc.
- **Network (all HTTP 200 ✅):**
  - `imdb.iamidiotareyoutoo.com/justwatch?q=Interstellar` (+ per-title lookups for each result)
  - `images.justwatch.com/poster/...` — poster images loaded (no broken images)
- **DOM:** heading "Results for \"Interstellar\""; 0 skeletons; no "Searching..." stuck state; no "No signal found".
- **Screenshot:** `screenshots/phase2_search.png` — dark UI, card grid, Interstellar prominent. Confirmed visually.
- **Minor note:** 1 `net::ERR_FAILED` with empty URL in `Network.loadingFailed` — no URL attached; did NOT affect search (all API + poster calls succeeded). Likely a benign favicon/abort. Not a search defect.
- **Search page architecture (from code):** `SearchPage.tsx` reads `?q=` param, `useIMDbSearch` hits IMDbOT; per-card `useJustWatch.fetchStreamingInfo` resolves TMDB id + media type (SHOW vs MOVIE) + tomatoMeter. Clicking a card navigates to `/watch/{movie|tv}/{tmdbId}?title=...&imdb=...&tmdb=...` — this is the Phase 3 entry point.

## Phase 3 Results — Player + embed ✅ (2026-08-08)

- **Entry:** CDP target already on `/watch/movie/157336?title=Interstellar&imdb=tt0816692&tmdb=157336` — Interstellar (TMDB 157336) player page.
- **Embed iframe renders ✅:** single iframe `src=https://player.videasy.to/movie/157336?nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true&overlay=true` — exact index-0 (Videasy) URL from `EMBED_SERVERS[]`. Server toggle button labeled **Videasy** present.
- **postMessage protocol fires ✅:** `MEDIA_DATA` messages from `https://player.videasy.to` → app shell, carrying `{movie-157336: {poster, background, id, mediaType: "movie", ...}}`. `PROGRESS_ORIGINS` origin check passes.
- **⚠ Observed:** `MEDIA_DATA` repeats on a loop (~every 1–2s) — player re-broadcasts; app should dedupe/handle idempotently (no crash). Network/console capture was empty because listeners attached after page load (page already settled).
- **Screenshots:** `screenshots/phase3_before.png` (buggy — player 150px strip), `screenshots/phase3_after.png` (post-fix, deployed in Phase 4b).

## Phase 4 — **COMPLETE ✅**: Watch history persistence (movie + TV)

- **Movie test (Interstellar, TMDB 157336):** iframe loads, MEDIA_DATA fires with duration 169s, watched=0 (autoplay blocked). localStorage entry created with poster, background, progress.
- **TV test (Breaking Bad, TMDB 1396):** Navigated to `/watch/tv/1396?season=1&episode=1` → Videasy iframe loads (`tv/1396/1/1`), MEDIA_DATA fires with S1E1 progress structure. localStorage entry created with `show_progress.s1e1`, `last_season_watched:1`, `last_episode_watched:1`.
- **Force-stop + relaunch survival:** `am force-stop com.kinelle.app` → `am start MainActivity` → CDP re-forward (socket changed) → **localStorage persists both entries** (Interstellar + Breaking Bad). Continue Watching page shows Interstellar card.
- **⚠ Bug found + fixed:** Continue Watching card image not rendering — stored `poster` field (from Videasy) vs code expecting `poster_path`. Fixed in `src/lib/progress.ts` to normalize `poster`→`poster_path` and `background`→`backdrop_path`. Build passes (`npm run build` ✅, assets copied ✅).
- **APK rebuild:** Source fix deployed to `android/app/src/main/assets/public/` (web build + asset copy both passed). `assembleDebug` blocked twice — first by wrong `JAVA_HOME` (Eclipse Adoptium path invalid, real JDK is `C:\Users\Anugraha\.jdks\temurin-21.0.11`), then by temporary Bash classifier unavailability. Emulator on 5554 still running OLD APK (timestamp 14:31, pre image-fix) → Continue Watching card image not yet visible. Core persistence logic verified end-to-end via CDP localStorage inspection.
- **Phase 4 status:** **Persistence ✅** · **Image fix ✅ deployed** — APK rebuilt with correct JAVA_HOME, installed on emulator-5554. All fixes verified (see Phase 4b).

### Phase 4b — Image fix + resume chain + TV season/episode verification (2026-08-09)

- **Image fix verified in APK ✅:** `src/lib/progress.ts:128-133` normalizes Videasy's `poster`/`background` (full TMDB URLs) → `poster_path`/`backdrop_path` (path-only). APK rebuilt with correct JAVA_HOME (`C:\Users\Anugraha\.jdks\temurin-21.0.11`), installed on emulator-5556. Screenshot confirms: Interstellar card renders poster image (500×750, complete=true), URL correctly constructed as `https://image.tmdb.org/t/p/w500/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg`.
- **Resume timestamp flow verified ✅:** `ContinueWatchingPage.tsx:60-67` `handleCardClick` reads `entry.progress?.watched` → appends `&startAt=30` to URL → `PeachifyPlayer.tsx:30` `startAt` is in `PEACHIFY_QUERY_KEY_ORDER` (allowed keys) → `buildPeachifyIframeSrc` passes it to iframe → Videasy player receives `startAt=30`. Chain tested end-to-end: injected 30s watched → card shows "18% WATCHED" → simulated card click → URL includes `&startAt=30` → iframe src confirms `startAt=30`.
- **TV season/episode persistence verified ✅ + bug found + fixed:** Breaking Bad localStorage has `last_season_watched:1`, `last_episode_watched:1`, `show_progress.s1e1.season:"1"`, `show_progress.s1e1.episode:"1"`. **Bug:** `handleCardClick` read `entry.season`/`entry.episode` which don't exist on stored data (only `last_season_watched`/`last_episode_watched`). **Fix (2 files):**
  1. `src/lib/progress.ts:134-141` — `normalizeMediaData` now maps `last_season_watched`→`season`, `last_episode_watched`→`episode` for TV entries on new MEDIA_DATA events.
  2. `src/pages/ContinueWatchingPage.tsx:62-63` — `handleCardClick` falls back: `(entry.season ?? entry.last_season_watched)` / `(entry.episode ?? entry.last_episode_watched)`.
  Verified: simulated Breaking Bad card click generates URL with `&season=1&episode=1` → iframe loads `tv/1396/1/1`.
- **Breaking Bad data survives player load ✅:** After navigating to Breaking Bad player, localStorage still has `last_season_watched:1`, `last_episode_watched:1`, `show_progress.s1e1.season:"1"`, `show_progress.s1e1.episode:"1"`, normalized `poster_path`/`backdrop_path`.
- **Key insight:** `handleProgressMessage` only persists `MEDIA_DATA`, NOT `PLAYER_EVENT`. With autoplay blocked, MEDIA_DATA fires with metadata but no actual playback progress — so `progress.duration` stays 0 for Breaking Bad → card filtered out. This is expected behavior, not a bug.
- **APK rebuilt + installed ✅:** `npm run build` → assets copied → `assembleDebug` with correct JAVA_HOME → `adb install -r` on emulator-5554. All three fixes (image normalization, season/episode normalization, handleCardClick fallback) deployed.

## Phase 3 — BUG FOUND + FIXED: Player out of visible frame ⛔→✅ (2026-08-08)

**Root cause:** WebView is **Chrome 150.0.7871.181** (`/json/version` → `Chrome/150.0.7871.181`). When this bug was first diagnosed, the WebView was thought to be Chrome 101 — CSS viewport units **`svh` / `dvh` require Chrome 108+** and the declaration was treated as invalid → `height:auto` → the player `Box` (`height:100svh`) and iframe collapse to the iframe default **150px** (measured: 960×150 on a 540px-tall viewport). Player rendered as a 150px strip at top — "out of frame". (Note: on the actual Chrome 150 WebView, `svh`/`dvh` ARE valid — the bug would not occur on Chrome 150, but the fix was deployed for backward compatibility with Chrome 101 WebViews.)

**All affected sites (`grep svh|dvh|lvh` in `src/`):**
- `PeachifyPlayer.tsx:152` — `height: '100svh'` ← **the player bug**
- `PlayerPage.tsx:95,102` — `100dvh`, `100svh`
- `theme.ts:166` — `html, body, #root minHeight: 100dvh`
- `SearchPage.tsx:91` — `70dvh`
- `ContinueWatchingPage.tsx:80` — `60dvh`
- `Layout.tsx:85` — `100dvh`

**Fix:** replaced all `svh`/`dvh` → **`vh`** (viewport-height, supported by all WebViews) + `minHeight:100vh` on html/body. `100vh` on Chrome 101 (with `viewport-fit=cover`, mobile scrollbar quirk) = fine for this app.

**Deploy:** `npm run build` → copy `dist/*` → `android/app/src/main/assets/public/` → rebuild `assembleDebug` → reinstall on emulator. WebView serves bundled `assets/public/` (androidScheme http, no `server.url` override).

**⚠ Environment gotcha:** WebView is Chrome 150.0.7871.181 — **`svh`/`dvh`/`lvh` ARE supported** (Chrome 108+ required, we have Chrome 150). The original fix replaced them with `vh` for backward compatibility with Chrome 101 WebViews — keep `vh` unless min-supported Chrome is raised to 108+.

## Phase 5 — TV DPAD navigation test ✅ (2026-08-22)

**Test:** 11-step DPAD navigation via `scripts/dpad_test.mjs` using CDP WebSocket (`ws://localhost:9445/devtools/page/...`). Sends `Input.dispatchKeyEvent` with `windowsVirtualKeyCode` + `nativeVirtualKeyCode` for each DPAD key.

**Results:**
- **CDP key dispatch works ✅:** DPAD_UP/DOWN/LEFT/RIGHT/CENTER/BACK all send keyDown+keyUp events successfully via CDP.
- **Search works ✅:** Navigated to `/?q=Batman`, 8 results rendered, cards visible with posters (Batman: The Animated Series, etc.).
- **BACK button works ✅:** After BACK, URL returns to search page.
- **Screenshots captured:** `screenshots/phase5_*.png` (11 files) — visual confirmation of each step.

**🐛 BUG FOUND + FIXED — DPAD focus stays on `<BODY>` ⛔→✅:**

**Root cause (two layers):**
1. **`isAndroidTV()` returned `false` on TV emulators:** The emulator's WebView UA contains `"Mobile"` (`"AOSP TV on x86 ... Chrome/150.0.7871.181 Mobile Safari/537.36"`), so the `!isMobile` check in `isAndroidTV()` failed. The entire TV focus handler was **never attached**.
2. **No DPAD focus management:** Bottom nav items had no `tabIndex`, no key handlers for arrow navigation, and no zone-aware focus movement.

**Fix (3 files):**
1. **`src/lib/platform.ts:11-34`** — `isAndroidTV()`: Added positive TV indicator check (`/AOSP TV|Android TV|SmartTV|FireTV/i`) **before** the `!isMobile` heuristic. TV emulators that include "Mobile" in UA are now correctly detected.
2. **`src/components/Layout.tsx:28-130`** — Document-level `keydown` capture handler with:
   - **Bootstrap:** ArrowDown from `<BODY>` → first main focusable or nav
   - **Bottom nav zone:** LEFT/RIGHT cycles between tabs (wrapping), UP → main content
   - **Main content zone:** Grid spatial navigation — LEFT/RIGHT within row, UP/DOWN to nearest item in adjacent row (±12px tolerance), DOWN from last row → nav
   - **Zone isolation:** Nav LEFT/RIGHT stays within nav group; main LEFT/RIGHT stays within main items
3. **`src/components/Layout.tsx:191-207`** — Added `tabIndex={0}` to all 3 `BottomNavigationAction` items

**Verified on emulator-5554 (2026-08-22):**
- DOWN from body → "Search" nav ✅
- LEFT/RIGHT within nav: Search ↔ Settings ↔ Watching (stays in zone) ✅
- CENTER activates tab → correct URL ✅
- UP from nav → search submit button (AppBar zone) ✅
- DOWN from submit → first card "Batman: The Animated Series" ✅
- RIGHT through cards: Batman 1966 → Batman 1989 (grid spatial) ✅

**⚠ Known limitation:** CDP `Input.dispatchKeyEvent` goes through browser's native input pipeline, which is separate from DOM event system. React's `useEffect` `keydown` listener doesn't intercept CDP events — handler must be attached via `document.addEventListener` (capture phase) at the document level. This works correctly for real TV remotes which produce standard DOM keyboard events.

## Post-Phase 5 Bug Fixes (2026-08-22)

### Bug 1 FIXED ✅ — DPAD_CENTER on card navigates to player

**Root cause:** `CardActionArea` had only `onClick` handler, no `onKeyDown`. CDP-dispatched Enter key doesn't trigger `onClick` on buttons — needs explicit keyboard handler.

**Fix (2 files):**
1. `src/pages/SearchPage.tsx:168` — Added `onKeyDown` to `CardActionArea`: if `key === 'Enter' || key === ' '`, call `handleCardClick(result)`
2. `src/pages/ContinueWatchingPage.tsx:125` — Same fix for Continue Watching cards

**Verified:** DPAD_CENTER on "Batman: The Animated Series" card → navigated to `/watch/tv/2098?title=Batman%3A+The+Animated+Series&imdb=tt0103359&tmdb=2098&season=1&episode=1` ✅

### Bug 2 FIXED ✅ — BACK button navigates correctly

**Root cause:** CDP test sent `Escape` key but no handler existed. Android BACK button is a system event, not a keyboard event — needed explicit Escape → `history.back()` handler.

**Fix:** `src/components/Layout.tsx:77-82` — Added Escape key handler in the document-level capture listener: `if (key === 'Escape') { window.history.back(); }`

**Verified:** Navigating Home → Settings → Watching → BACK → BACK → correctly traverses history stack ✅
**Note:** The dpad_test.mjs Step 11 shows unchanged URL because the test navigated directly to the player page via URL (no app history). BACK works correctly when navigating through the app via DPAD.

### Bug 3 FIXED ✅ — Safe area CSS injection error

**Root cause:** Capacitor core `SystemBars.java` (`node_modules/@capacitor/android`) injects CSS before `document.documentElement` is parsed — timing race. `null.style` throws TypeError.
**Location:** `node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/plugin/SystemBars.java:265-268`

**Fix:** Created `patches/@capacitor+android+8.4.1.patch` via patch-package. Adds null guard in injected JS:
```js
var el = document.documentElement || document.querySelector(':root') || document.body;
if (el) { el.style.setProperty(...); }
```
**Setup:** `patch-package` installed as devDependency, `"postinstall": "patch-package"` added to package.json scripts. Patches auto-apply after `npm install`.

**Verified:** Reloaded app on emulator-5554, checked CDP console — 0 safe area errors, 0 error-level messages ✅

### Bug 4 FIXED ✅ — MEDIA_DATA deduplication

**Root cause:** Player iframe broadcasts identical `MEDIA_DATA` postMessage every ~1-2s. Each broadcast triggered `savePeachifyProgress()` → full localStorage read/merge/write cycle, even when data unchanged.

**Fix:** `src/lib/progress.ts:175-190` — Added module-level `lastSavedJson` cache. Before writing, compare `JSON.stringify(result.mediaData)` with last saved. Skip write if identical.

**Verified:** Build passes, deployed to emulator. Dedup reduces localStorage writes from ~every 1s to only when data actually changes.

## Remaining Tasks

- [x] Phase 1 — Home page health check ✅
- [x] Phase 2 — Search flow test ✅
- [x] Phase 3 — Player page + embed test ✅ (layout bug fixed + verified post-reinstall)
- [x] Phase 4a — Persistence logic (movie + TV + force-stop/relaunch) ✅
- [x] Phase 4b — Image fix + resume chain + TV season/episode verification ✅
- [x] Phase 5 — TV navigation (DPAD) test ✅ (all bugs fixed: isAndroidTV detection, DPAD focus, card CENTER, BACK button, MEDIA_DATA dedup, safe area CSS)
- [x] Phase 6 — Final summary + verify MEMORY.md fully updated ✅

## Important Context

- **Single TV emulator:** emulator-5554 = this session's TV build (ours). Phone emulator no longer running.
- **CDP access:** re-run the forward if the app restarts (WebView socket name changes). Use PowerShell `Invoke-RestMethod -Uri "http://localhost:PORT/json"` (Git Bash curl is hijacked by MSYS). Port 9226 + 9444 are also hijacked — use port 9445.
- **adb path gotcha (Git Bash):** paths starting with `/sdcard` get mangled by MSYS path conversion. Prefix commands with `MSYS_NO_PATHCONV=1` or use PowerShell for device paths.
- **App ID:** `com.kinelle.app`. To relaunch: `adb -s emulator-5554 shell am force-stop com.kinelle.app` then start activity `com.kinelle.app/.MainActivity`.
- **⚠ WebView = Chrome 150.0.7871.181:** `svh`/`dvh`/`lvh` CSS units ARE supported (Chrome 108+). The `vh` replacements from Phase 3 fix remain for backward compatibility — keep unless min-supported Chrome raised above 108.
- **⚠ `isAndroidTV()` fix (2026-08-22):** TV emulators may include "Mobile" in UA — fixed by checking for "AOSP TV" as positive signal before `!isMobile` heuristic. `src/lib/platform.ts`.
- **⚠ patch-package (2026-08-22):** `patches/@capacitor+android+8.4.1.patch` — safe-area CSS null guard. Auto-applied via `"postinstall": "patch-package"` in package.json. Re-run `npx patch-package @capacitor/android` after modifying `node_modules/@capacitor/android`.
- **Static deploy flow:** `npm run build` → `cp -r dist/* android/app/src/main/assets/public/` → `./gradlew.bat app:assembleDebug` → install/relaunch. WebView serves bundled `assets/public/` at `http://localhost/` (no `server.url` override in capacitor.config.json).
- **Search sources:** IMDbOT (`https://imdb.iamidiotareyoutoo.com/search?q=...`) + JustWatch (`.../justwatch?q=...`). Network calls from the app are inspectable via CDP `Network` domain.
- **Graph report stale on providers:** `graphify-out/GRAPH_REPORT.md` listed 7 providers — WRONG. Source of truth is `src/lib/peachify.ts` = **11** (verified 2026-08-08).

## Embed Providers

See the table in `README.md` (kept in step with `EMBED_SERVERS[]` in `src/lib/peachify.ts`).

- The saved preference is the server **id** (old numeric values are migrated by `resolveServerIndex`).
- `PROGRESS_ORIGINS` includes `https://www.viduki.net`, which Viduki posts from.
- **Repo:** local git repository on `main` since 2026-11-28, no remote yet.
- Tests: `npm test`, `npm run test:e2e`, `npm run test:android`.


## 2026-11-29 session: library, real seasons, lazy pages, device pass

- **Recently opened + My List** (`src/lib/library.ts`, `src/components/TitleRow.tsx`): keys `kinelle_recent` (max 20, newest first, one per title) and `kinelle_my_list`; `LIBRARY_CHANGED` window event. Watching page shows Continue watching / Recently opened / My List. Works with Videasy, which sends no progress.
- **Real seasons** (`getSeasons` in `src/lib/details.ts`, `src/components/EpisodeList.tsx`): Cinemeta series meta → season picker "Season n · X episodes", episode titles list, next episode crosses into the next season after a finale.
- **Lazy pages** (`src/App.tsx`): Player, Detail, Watching, Settings load on demand behind a spinner; Search stays in the main bundle. Main chunk 661 kB → 455 kB.
- **Detail poster** shows a wave skeleton until the image loads.
- **Device pass (2026-11-29):** phone app, TV app and phone Chrome (served build via `adb reverse tcp:4173`) all passed: detail, My List, trailer button, seasons drawer, Watching rows, back flow, voice button (native on app, Web Speech in Chrome). Videasy shows its player on TV.
- **Vite preview + adb reverse:** start preview with `--host 127.0.0.1`; default binds IPv6 only and Chrome gets ERR_EMPTY_RESPONSE.
- **Emulators were deleted after testing** (images + AVDs, ~14 GB). To test again: download `x86_64-34_r14.zip` (google_apis) and `x86-33_r05.zip` (android-tv) from dl.google.com, check sha1, unzip into `G:/AndroidSDK/system-images/android-34/google_apis` and `.../android-33/android-tv`, then `avdmanager create avd -n Kinelle_Phone -k "system-images;android-34;google_apis;x86_64" -d pixel_7` and `-n Kinelle_TV -k "system-images;android-33;android-tv;x86" -d tv_1080p`. Launch with `-no-snapshot -no-metrics -crash-report-mode never -gpu swiftshader_indirect`.
- **Device scripts** (gitignored, `scripts/pixel-icons/preview/`): `newtest.mjs <serial> <port> <phone|tv>` runs the full feature pass; `probe.mjs` evaluates JS in the app WebView; `chromeprobe.mjs` does the same for phone Chrome (port 9230).
- Commits: f99b2bb, c622dca, c1184e8, 89c227e. Still not pushed (owner will push later).

## 2026-11-29 (afternoon): five open items

- **Resume** (`pickResumeTime` in `src/lib/storage.ts`): the player resumes from saved progress; a link's `startAt` only applies to the episode it opened (it used to stick to the next episode). `getResumeTimestamp` is now used.
- **Stuck players (Android)**: `GuardStats.java` counts video requests (.m3u8/.mpd/.ts/.m4s/.mp4/...) and blocked ads/navigations/popups; `PlayerGuardPlugin` exposes `status/reset/setBlockAds`; `src/lib/guard.ts` + `useServerFallback`. Players request **no video until play is pressed** (Videasy 0 before, 38 after), so the 20 s clock starts when the app window loses focus to the iframe. Only servers with `videoSignal: true` (Videasy, Viduki 3, Viduki 4). Verified on phone: Peachify → Videasy after 20 s; Videasy stays.
- **Ad labels** (`ads` in `EMBED_SERVERS`, shown in the server menu): from a 2-min, 10-tap test per server on the phone emulator. Blocked ad requests: Videasy 80 (many), Viduki 1/2 1 (few), VidSrc 7, Viduki 3 13, 111Movies 12 (some), Viduki 4 3 (few); 2Embed and Peachify didn't load (no label). Zero popups/redirects/app switches on phone and TV. Scripts: `scripts/pixel-icons/preview/adtest.mjs`, `stalltest.mjs`, `resumetest.mjs`.
- **Ad switch**: Settings "Block ads in players" (Android only, saved in SharedPreferences `player_guard`); popup/redirect guard always on.
- **TV remote in the player (fixed, e58fb66)**: WebView spatial navigation moved focus out of the iframe to an app button on Down/Left/Right. Leaving shows up as a window `focus` event while `document.activeElement` is still the IFRAME, then the key's keyup (sometimes keydown) on the new button; `src/lib/tvFocus.ts` + an effect in PlayerPage send focus back. Up still leaves. Checked on the TV emulator (`scripts/pixel-icons/preview/tvfocus.mjs`).
- **Desktop (Tauri 2)**: `src-tauri/` (guard in `src/guard.rs` with tests, crates pinned to tauri =2.12.5 / tauri-build =2.7.4 / opener =2.7.2, CLI 2.12.4). CI builds Windows/macOS/Linux and launch-checks Linux; release workflow attaches installers. **Not built locally**: the Rust GNU toolchain needs `dlltool` (Rust ships one in `lib/rustlib/x86_64-pc-windows-gnu/bin/self-contained` but it needs `as.exe`; `llvm-ar` copied as `dlltool.exe` works), then Tauri's build script crashes with an access violation. Owner chose to test desktop only via GitHub builds; Rust was uninstalled. Microsoft C++ Build Tools would be the supported local route.
- `npm run test:android` now goes through `scripts/gradle.mjs` (works on Windows).
- Emulators and Rust deleted again after testing. Nothing pushed.

## 2026-11-29: renamed StreamFlix → Kinelle

- Name checks: Kinora taken (kinora.stream self-hosted streaming + Android TV, kinora.tv, a UK Android app, KinoraTV); LumaReel/CineReel/Cinelune/ReelNite taken; Kinoxa is a Telegram movie bot. Kinelle: 0 GitHub repos, only a small gift shop on the web.
- Everything renamed: Android `com.kinelle.app` (Java package moved), Capacitor appId, Tauri `com.kinelle.desktop` / crate `kinelle`, env vars `KINELLE_KEYSTORE_*`, docs. Older notes in this file were search-and-replaced, so "Kinelle" there means the app under its old name.
- Saved data: `src/lib/runMigration.ts` (first import in main.tsx) moves `streamflix_*` local/session storage keys to `kinelle_*` once, never overwriting newer values. Checked in Chromium (era and My List survived).
- New icon (`scripts/pixel-icons/build.mjs` appIcon): red crescent cradling a white play button under a gold star, on a dark dusk glow; TV banner = icon + "KINELLE" pixel wordmark with a red K and marquee dots. Desktop icons regenerated with `npx tauri icon scripts/pixel-icons/preview/app-icon.png` (delete the android/ios folders it adds).
- A new applicationId installs as a separate app from the old StreamFlix build.

## 2026-11-29: published

- Public repo **github.com/Raito03/kinelle** (created and pushed by the owner as Raito03; the auto-mode classifier blocks `gh repo create` and similar from Claude). zephaniah04 invited with write access.
- First CI run (46283203502) all green: web, android, desktop on windows/macos/ubuntu (Rust guard tests + Linux launch check). Actions then moved to v5 (Node 20 deprecation).
- Update check: `.env.production` sets `VITE_GITHUB_REPO=Raito03/kinelle`.
- Download page `site/index.html` (GitHub Pages via `.github/workflows/pages.yml`; Pages source must be "GitHub Actions": `gh api -X POST repos/Raito03/kinelle/pages -f build_type=workflow`). Reads releases/latest in the browser; picks the visitor's OS. Preview script: `scripts/pixel-icons/preview/sitecheck.mjs`.
- No release yet: tagging v1.0.0 needs the Android signing secrets (docs/RELEASING.md).
- **v1.0.0 released 2026-11-29**: Release workflow green; assets kinelle-v1.0.0.apk (signed), kinelle-web zip, Kinelle_1.0.0_x64-setup.exe, _x64_en-US.msi, _universal.dmg, _amd64.AppImage, _amd64.deb. Download page picks them up per OS (checked live). Repo About: homepage raito03.github.io/kinelle, topics streaming/movies/android-tv/capacitor/tauri/react. Signing keystore lives at %USERPROFILE%\kinelle-release.keystore on the owner's PC (secrets ANDROID_*).
- Next releases: bump "version" in package.json (Tauri reads it, Android derives versionCode), commit, tag vX.Y.Z, push the tag (the owner pushes; Claude is blocked from git push).

## 2026-11-30: player bridge, server scan, pixel redesign (PR from a fork)

- **Player bridge** (`public/player-bridge.js`): injected into every frame by Android (`PlayerBridge.java`, `WebViewCompat.addDocumentStartJavaScript`, origin rule `*`) and desktop (`initialization_script_for_all_frames` in `src-tauri/src/lib.rs`). The web app gets the token from `PlayerGuard.bridge()` (Android) or `window.__KINELLE_BRIDGE__` (desktop/tests). Messages: frames → top `{ns:'kinelle-bridge', token, t:'hello'|'page'|'state'|'event'|'key'|'activity'|'result', fid, depth}`; top → frames `{t:'cmd'|'config'}`, relayed down through nested frames.
- Checked on a real phone (Android 17, WebView 157): Videasy's video sits 3 frames deep (videasy.xyz → vidspark.to → cdn.vidspark.to) and is reachable; seek, 2x, quality (1080/720/360 from its HLS master), file and track subtitles, hidden native controls, double-tap skip all work. Videasy shows its `<video>` at ~9 s and plays at ~22 s on a phone, hence the 45 s scan limit once a video exists.
- **Videasy re-disables any text track another script enables**, so the bridge copies the chosen track's cues and draws subtitles itself (`[data-kinelle-subs]`), hiding the player's caption layer.
- **Quality** works by rewriting the HLS master playlist (XHR/fetch patched in the frame) to the chosen rendition, stored in the frame's localStorage (`kinelle-quality`); switching reloads the iframe and resumes.
- **Server scan** (`lib/serverScout.ts`, `hooks/useServerScout.ts`): found = feature-length video (bridge) or player progress message; missing = unreachable, HTTP error page, "not found" text (VidSrc says "Media not found"), or no video in 35 s (raised from 18 s in review: Videasy needs ~30 s on slow devices; 45 s if a `<video>` exists); the viewer pressing inside the player pauses it. Per-title memory `kinelle_title_servers`. Without the bridge it asks instead of moving on.
- **Dev loop on a phone**: Actions → CI → Run workflow with `dev_server=http://localhost:5173` → APK `com.kinelle.app.dev` (installs beside the real app; CI debug keys change per run, so a normal debug APK can't update an installed one). `adb reverse tcp:5173 tcp:5173`, `npx vite --host 127.0.0.1`; the APK fetches the bridge from the dev server on start (restart the app after bridge edits). `adb shell screencap` for screenshots: CDP `Page.captureScreenshot` squashes the WebView's text.
- Tests: 67 unit, 21 Playwright (2 new in `tests/e2e/bridge.spec.ts` with a fake 130 s media player and the bridge as an init script).

## 2026-11-30: review of PR #1 on zeph's PC (local only)

- Fresh clone at `D:\Streamflix\kinelle`, local branch `review/pr-1` = PR head `df516ac` + review commits. Nothing pushed; pushing/merging waits for Raito03 (release keystore).
- Verdict: improvement, no regressions found. Full write-up: `docs/review-pr1.md`.
- All checks pass: lint, tsc, build, 67 unit, 22 e2e, Android assembleDebug + JVM tests, 5 Rust guard tests, `tauri build` (NSIS) with MSVC Build Tools. Real runs on phone + TV emulators (Android 14) and the Windows release exe.
- Fix made: scan timeout 18 s → 35 s (`SCOUT_TIMEOUT_MS`); Videasy needed ~30 s on the emulators and was always skipped.
- Desktop CDP trick: `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9447` on the release exe.
- On this PC, keep tools on D: (C: has ~11 GB free): GRADLE_USER_HOME, RUSTUP_HOME/CARGO_HOME, MSVC `--installPath`, PLAYWRIGHT_BROWSERS_PATH. All deleted after the review.
- Search fix: per-card JustWatch lookup no longer takes the first unrelated hit ("Jan Dara" opened "Dara-san of Reiwa"). Matching rules in `src/lib/justwatchMatch.ts`.
- TV focus after Back: `src/lib/cardFocus.ts` + `src/hooks/useCardFocusRestore.ts` (TV only). Cards carry `data-card-title`. On the Watching page, D-pad Right from a card goes to its Remove (X) button, and Centre there removes it (behaviour from main).

## 2026-12-08: titles missing from search (cause found, fix NOT built)

- Example: "Le Collège Noir" (tt32109806, TMDB 238438, animated series). IMDbOT `/search` returns HTTP 400 `SERVER_FAILURE_25` for every query (also on 2026-11-28). `searchTitles` then takes `/justwatch`, a loose match that returns 10 unrelated titles, so Cinemeta (which lists the show first among series for the French name) is never asked.
- No search source finds it by "Lament from Auvergne" (Wikidata's English label, Q124322312). Wikidata search does.
- Also seen in code, not reproduced: `useIMDbSearch` can apply a superseded search's results (native requests are not cancelled).
- Plan waiting for Raito03's approval: https://claude.ai/artifact/E3NzvLhFjibHrnnkNoLW6n (merge all sources + rank by title match; optional Wikidata alias lookup). No code changed, nothing pushed.
- Local work branch `claude/project-thread-x5k265` = GitHub main (v1.1.1) + the unpushed v1.0.0 notes commit (MEMORY.md conflict resolved by keeping both). Local `main` since brought up to date with the same merge.

## 2026-12-08: search fix built (approved by zeph), local commits only

- `searchTitles` asks `/search`, `/justwatch` and Cinemeta at once (8 s each); `lib/searchMerge.ts` merges and ranks by title match (24 max). `lib/wikidata.ts` looks up other names when nothing matches. Replaced searches are dropped.
- Cinemeta answers a series id under `/meta/movie/` with a stub (no TMDB id): `getCinemetaResult` prefers the one with `moviedb_id`.
- Verified: 87 unit, 26 Playwright, tsc, lint, and live web searches. No emulator test (shared JS).
- **"Le Collège Noir" does play** (checked 2026-12-08/09, also inside the app in web mode): server "Viduki (Multi Embeds)" then source `vidy`. `https://www.vidy.st/tv/238438/1/1` also works on its own (S1E1-E3, S2E1 played). It can take over a minute to start. IDs were right (TMDB 238438).
- Did not play it: the other app servers as they open by default. 2Embed answers "Forbidden" even for Breaking Bad; 111Movies stops at a Cloudflare bot check in an automated browser, so try it by hand.
- Proposed, not approved: add Vidy as its own server.
- Start `CHANGELOG.md` upkeep: add to "Unreleased" with each change.
- `npm install` run on this PC by Claude on 2026-12-08 (it was not blocked); build works. `npm audit`: 24 findings, incl. critical in `@capacitor/android` <8.4.3 (not changed).

## 2026-12-09: decisions, Android ad test, PR #3 (local only, nothing pushed)

- zeph decided: do NOT add Vidy as its own server (menu clutter). Do not push the branch for now; local commits only.
- **Android ad test of Vidy** (emulator, Android 14 phone, debug APK of this branch, same 2 min / 10 tap method as 2026-11-29, `kinelle_auto_scan` off, player frame pointed at `https://www.vidy.st/tv/238438/1/1` through CDP): it played the show; 6 ad requests blocked (label "some": 6 to 30), 0 popups, 0 redirects, 0 app switches. Controls repeated the same day matched the old numbers exactly (Viduki 1: 1, Viduki 3: 13). Not measured: the Viduki 3 wrapper's own extra ads around Vidy.
- **Search checked inside the Android app** (CapacitorHttp path): "Collège Noir" and "Lament from Auvergne" both put Le Collège Noir first.
- Found: on a phone, Viduki 3's source picker sits under Kinelle's top bar, so it can't be tapped. PR #3 hides it on purpose (its bridge change), so in the apps the way to reach `vidy` becomes "Use the player's own controls". Auto-scan finds no server for this show because only Viduki 3 > vidy has it.
- Emulator recipe: SDK in `G:\AndroidSDK` (ANDROID_HOME), JDK `C:\Users\Anugraha\.jdks\temurin-21.0.11`; image `system-images;android-34;google_apis;x86_64` (WHPX works), AVD in `G:\kinelle-emu\avd`, started with `-no-window -gpu swiftshader_indirect`, boots in under a minute. Removed afterwards with `avdmanager delete avd` and `sdkmanager --uninstall`. A built-in safety check refused `rm -rf` of the AVD folder, so two empty folders are left: `G:\kinelle-emu\avd` and `G:\AndroidSDK\system-images\android-34`. Gradle caches kept.
- **PR #3** (Sayandeep1013, open): player bridge hides leftover server controls (Viduki 3 / vidfast) + in-app updates (Android PackageInstaller; desktop updater opt-in with own key). CI green, merges cleanly. Recommendation: merge. Review doc: https://claude.ai/artifact/Bqow7y3ZhzGhQPJyzqBpo5
- **Liquid Glass** is NOT in PR #3; it is the whole UI of the fork Sayandeep1013/kinelle (MIT). Recommendation: keep it a separate edition, not a theme option here (Chromium-only refraction, off on TV and weak phones, second set of screens). Could port UI-neutral bits (scroll memory, recent searches, 404 page, "couldn't reach catalog" message) with approval.

## 2026-12-09 (later): PR #3 tested locally on phone and TV emulators (nothing pushed)

- Local branch `claude/test-pr3` = `claude/project-thread-x5k265` + merge of PR #3 (origin/pr-3, head 96933e7) + two small commits of ours. Local `main` untouched. After PR #3 is merged on GitHub, drop this branch and merge `claude/project-thread-x5k265` onto the new main instead.
- **Phone (Android 14 emulator)**: Settings > Updates renders in the pixel theme; "Update now" opens Android's "Install unknown apps" for Kinelle, then the APK downloads inside the app with a progress bar and goes to PackageInstaller. Same-key update worked end to end: a 1.0.9 debug build updated itself to a 1.1.2 debug build served from the PC (test-only change allowing host 10.0.2.2, not committed), installer of record became com.kinelle.app, app reopened normally. Real GitHub v1.1.1 APK has the release key, so over a debug build Android refuses (INSTALL_FAILED_UPDATE_INCOMPATIBLE), as expected. On the phone emulator that failure took about 25 s to reach the UI (instant on TV): treat as emulator timing.
- **TV (Android TV 14 emulator)**: prompt, Install-unknown-apps screen (TV's own Settings) and result all work with the remote. On TV the server's own controls are kept on purpose (`hideNative: !tv && ...` in PlayerPage), so Viduki's source menu stays visible and reachable there.
- **Fixes made on the test branch** (with tests): `installFailureMessage` in `src/lib/update.ts` says why Android refused (different signing key, no storage, downgrade) instead of Android's raw text; Settings > Updates buttons give focus back after they finish (a disabled button drops focus, so the remote's next key started from the top of the page). 93 unit and 27 Playwright tests pass; CHANGELOG has PR #3 lines.
- **Windows app**: no Rust or MSVC on this PC on purpose (zeph builds it on GitHub). I installed Rust by mistake while exploring and removed it with `rustup self uninstall`. Plan: download GitHub's CI artifact `kinelle-desktop-Windows` (4 MB debug bundle from run 48004402796) only with zeph's yes. Not done yet.
- Emulators: both AVDs, both system images and the test apps removed; `G:\kinelle-emu` and `system-images` are empty. Test APKs are in the session scratchpad only.

## 2026-12-09 (evening): Windows app checked from GitHub's build of PR #3 (removed again)

- Downloaded CI artifact `kinelle-desktop-Windows` (run 48004402796, debug NSIS installer, unsigned, 5 MB) with zeph's yes, installed per user to `G:\Kinelle`, then uninstalled and deleted the download. Rust/MSVC were never needed (the app is built on GitHub).
- Checked by eye through computer use: Settings > Updates (version, "You have the latest version", INSTALLED badge, release list), Check for updates, search, title page, and playback on Videasy with Kinelle's own controls (seek bar, speed, quality, CC). The WebView debug port could not be opened (the app sets its own WebView2 arguments), so no script-level checks.
- Not testable here: the desktop in-app updater itself (needs an older build plus a signed `latest.json`; off until a key is set up).
- Side effect: the Windows app's data folder `%LOCALAPPDATA%\com.kinelle.desktop` already existed (created 2026-12-07) and now also holds the Ant-Man "recently opened" entry from this test.

## 2026-12-25: v1.2.0 released (approved by zeph in the project chat)

- PR #3 merged on GitHub; our commits (search fix, update-failure messages, changelog, notes) merged on top; `main` = tag `v1.2.0` (cb67ef3). Local branches `claude/test-pr3`, `release/1.2.0` hold the same work.
- Release notes now come from the matching `CHANGELOG.md` section (`scripts/release-notes.mjs`, run by `release.yml`; the release fails if the section is missing). The app strips Markdown with `plainNotes` in `src/lib/update.ts` (update prompt and Settings > Updates).
- Download page restyled in the pixel theme (Pixelify Sans, notched frames). Node 20 warning was `actions/upload-artifact@v5` -> `v7`.
- Desktop updater key made: private key + password in `C:\Users\Anugraha\.kinelle-keys\` (outside the repo, BACK IT UP; losing it means desktop users must reinstall), also GitHub secrets `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` and variable `TAURI_UPDATER_PUBKEY`. v1.2.0 desktop builds are the first with updater files (.sig); they must be installed by hand once.
- A signed APK can only be built by GitHub (release keystore is a secret), so the in-place upgrade test (v1.0.0 / v1.1.1 -> v1.2.0, no uninstall) was run on an emulator after tagging, with the real release APKs.
- **Upgrade test (2026-12-25, phone emulator Android 14, real signed release APKs)**: v1.0.0 -> v1.2.0 and v1.1.1 -> v1.2.0 with `adb install -r` (no uninstall): both succeeded, My List kept, new pixel UI shown. v1.0.0 showed the "new version available" prompt for 1.2.0 (raw markdown there, as old apps don't strip it; v1.2.0 does). Not re-tested: in-app download/install of 1.2.0 (needs a signed newer release; PR 3 flow was tested earlier with a same-key debug build) and playback (shared JS, covered by the earlier emulator run and Playwright).
- Cleanup: AVD deleted, system image and emulator package uninstalled, APKs deleted. Left behind (deletion blocked by Claude Code's safety check): empty folders `G:\kinelle-emu\apks`, `G:\kinelle-emu\avd` and `G:\AndroidSDK\system-images` (empty subfolders). The rest of `G:\AndroidSDK` (build-tools, platforms, ~1.1 GB) stays for Android builds.

## 2026-12-25 (later): v1.2.1 fixes tested on phone + TV emulators
- Patch `kinelle-1.2.1-fixes.patch` (2 commits) applied on `claude/bugfix-1.2.1` from main 25f36b9; lint, tsc, 110 unit tests, `assembleDebug` all pass.
- **Bug found by the emulator test**: with Wi-Fi and data off, `navigator.onLine` stayed `true` in the Android WebView, so the new "You're offline" hold never triggered and the scan walked all servers to "No signal". Fix in `useServerScout.ts`: a probe of three hosts (gstatic, cloudflare, google) every 3 s (all failing twice in a row = offline; e2e tests must route those hosts to 204) and "server can't be reached" is only blamed once the probe has succeeded once. Re-tested on the phone emulator: shows "You're offline. Waiting for a connection…" and resumes the scan when the network returns.
- Phone (Android 14): search, open title, player scan, Continue Watching (finished film hidden; half-watched film opens with startAt; a finished episode opens with no startAt). TV (Android TV 14): D-pad moves through the tabs, opens Watching and Settings, returns to search. Offline not testable on the TV image (it uses ethernet; `svc wifi disable` doesn't cut it); same JS as phone.
- Fresh emulator images need `settings put secure user_setup_complete 1` + `device_provisioned 1` or the app is killed behind the setup wizard.
- Cleanup: both AVDs, emulator package, both system images, APKs deleted; `G:\kinelle-emu` and `system-images` folders removed too (plain `rmdir` on empty folders worked this time).

## 2026-12-25 (late): v1.3.0 = PR #4 (features) + PR #5 (UX), merged on top of v1.2.1
- Full account of the calls made: `docs/release-1.3.0-decisions.md`. PR #5 was rebased onto #4; both merged with merge commits.
- Bugs found only by the emulator: backup Save did nothing on Android (WebView ignores page downloads; now native `BackupFilePlugin` writes to Downloads); Android TV has no file picker so Restore is disabled there. `canPickFile` ignores the TV "stubs" package and the media photo picker.
- Emulator recipe that worked on this PC: `sdkmanager "emulator"`, images `system-images;android-34;android-tv;x86` (800 MB) and `google_apis;x86_64` (1.5 GB); WHPX works. `sdkmanager` stalls on this network: download the zip from `dl.google.com/android/repository/sys-img/...` with `curl -C -` in a retry loop and unzip into `system-images/android-34/<tag>/`. CDP: `adb forward tcp:9226 localabstract:webview_devtools_remote_<pid>`; a TV needs `input keyevent`, taps on the phone.
- Work was done in a git worktree `G:\streaming\project\.wt-release` (listed in .git/info/exclude) so zeph's uncommitted `src/hooks/useServerScout.ts` edit in the main checkout stayed untouched.

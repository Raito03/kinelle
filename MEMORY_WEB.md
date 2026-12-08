# Kinelle — Web Build & Embed Server Memory

> Tracks web-specific embed server status, player behaviors, and protocol integration.
> TV build: `MEMORY.md` | Mobile build: `MEMORY_MOBILE.md`

## 1. Videasy Black Iframe Issue (2026-08-22)

**Symptom:** Videasy (`player.videasy.to`) renders a black iframe/screen on desktop browsers (both inside app iframe and directly at `videasy.to/player`). Works smoothly on mobile browsers.

**Root Cause:**
- Videasy's backend API (`api.speedracelight.com`) blocks desktop user agents (`transferSize: 0` / empty responses for sources endpoint `https://api.speedracelight.com/cdn/sources-with-title?...`).
- On desktop, the page loads a Next.js poster overlay with a play button. Clicking play opens popunder ads but fails to load video sources because the backend API refuses to serve sources to desktop UAs.
- On mobile browsers, the backend API serves video sources normally.

**Fix/Mitigation:**
- Server-side restriction by Videasy's host — not fixable in frontend app code.
- Videasy remains index 0 (default) for mobile/TV builds where it works natively. On desktop, users can switch to VidLove or Peachify via the server selector.

---

## 2. VidLink → VidLove Replacement (2026-08-22)

**Change:** Replaced VidLink (`vidlink.pro`) with VidLove (`player.vidlove.cc`) at index 2 in `EMBED_SERVERS[]`.

**VidLove Official Documentation & Spec (`https://vidlove.cc/`):**
- **Movie Endpoint:** `https://player.vidlove.cc/embed/movie/{tmdbId}`
- **TV Endpoint:** `https://player.vidlove.cc/embed/tv/{tmdbId}/{season}/{episode}`
- **Parameters:** `autoplay=true`, `poster=true`, `chromecast=true`, `pip=true`, `primarycolor`, `secondarycolor`
- **postMessage Protocol:**
  - Emits: `play`, `pause`, `timeupdate`, `ended`
  - Accepts: `SET_TIME` (for resume position)
  - Data structure: object with `type`, `currentTime`, `duration`, `tmdbId` — fully compatible with `src/lib/progress.ts` Case A/B normalizer.

**Files Updated:**
1. `src/lib/peachify.ts`:
   - Updated `EMBED_SERVERS` index 2: `id: 'vidlove'`, `label: 'VidLove'`, `origin: 'https://player.vidlove.cc'`, `buildMovieUrl: .../embed/movie/${id}`, `buildTvUrl: .../embed/tv/${id}/${s}/${e}`
   - Updated `PROGRESS_ORIGINS`: included `'https://player.vidlove.cc'`
2. `src/lib/progress.ts`:
   - Updated comments & normalization cases for VidLove
3. `src/components/player/PeachifyPlayer.tsx`:
   - Updated comment note for TMDB-requiring servers (`videasy`, `vidsrc`, `vidlove`, `vidsrc-embed-2`)

**Verification:**
- `npm run build` passes with 0 errors.
- VidLove tested on desktop: loads HLS video stream via blob URL, `readyState: 4`, duration 10144s (Interstellar), `paused: false` — **fully functional on desktop**.

---

## 3. Embed Providers Health Matrix (Re-tested 2026-08-22)

All servers tested via our app iframe at `/watch/movie/550`. Desktop Playwright, `window.open` override active.

| # | id | label | origin | Desktop Status | Console Errors | Notes |
|---|----|-------|--------|----------------|----------------|-------|
| 0 | `videasy` | Videasy | player.videasy.to | ⚠️ Poster only | 5 | Backend API blocks desktop UAs — mobile only |
| 1 | `peachify` | Peachify | peachify.top | ⚠️ Partially working | 5 (incl CORS) | Loads, shows title + server list; CORS blocks skip-segment data only |
| 2 | `vidlove` | VidLove | player.vidlove.cc | ✅ Working | 0 | Clean playback, HLS stream, no errors |
| 3 | `111movies` | 111Movies | 111movies.net | ✅ Working | 0 | Redirects to VidLove, functional |
| 4 | `vidsrc-embed` | VidSrc | vsembed.ru | ⚠️ Partially loading | 5 | Shows server selector + loading spinner, video doesn't start (backend timeout) |
| 5 | `2embed` | 2Embed | www.2embed.cc | ⚠️ Redirects externally | 5 | Redirects to `2embed.skin` (blog/guide page), not actual embed |
| 6 | `vidsrc-embed-2` | VidSrc 2 | vidsrc.sbs | ⚠️ Partially loading | 5 | Shows server selector; `Cannot read properties of null (reading 'appendChild')` |
| 7 | `viduki-1` | Viduki 1 | viduki.net/1 | ⚠️ Partially loading | 5 | Loads with spinner, inner iframe X-Frame-Options issues |
| 8 | `viduki-2` | Viduki 2 | viduki.net/2 | ⚠️ Partially loading | 5 | Similar to Viduki 1 — loads but video uncertain |
| 9 | `viduki-3` | Viduki 3 | viduki.net/3 | ❌ Blocked | 5 | Black screen — inner iframes (vidfast.vc) block framing |
| 10 | `viduki-4` | Viduki 4 | viduki.net/4 | ⚠️ Partially loading | 5 | Loads with spinner, video uncertain |

**Key Findings (2026-08-22 re-test):**
- **Peachify is NOT broken** — loads in app, shows "Fight Club (1999)" + sub-server list (VidLink, VidEasy, VidStream, SuperFlix, 2Embed, Streamtape). CORS error for `x.eat-peach.sbs` only affects skip-segment data, not main embed. Video works when sub-server selected.
- **VidSrc** — loads server selector UI but video never starts (backend timeout, not fixable from frontend)
- **2Embed** — redirects to a different domain (`2embed.skin`) showing a Troypoint blog article, not an actual video embed
- **VidSrc 2** — server-side JS error (`appendChild` on null), not fixable from frontend
- **Viduki 3** — blocked by inner iframe `X-Frame-Options` from `vidfast.vc`

**Recommended User Experience:**
- Index 0: **Videasy** (default for Mobile/TV)
- Index 1: **Peachify** (loads, shows title + sub-servers, needs sub-server selection)
- Index 2: **VidLove** (best for Desktop & Continue Watching — clean, 0 errors)
- Index 3: **111Movies** (accepts IMDb `tt` IDs, redirects to VidLove)

---

## 4. Iframe Sandbox — FAILED Approach (2026-08-23)

**Symptom:** Clicking player controls inside Peachify/VidLove iframes opened external ad links.

**Attempted Fix:** Added `sandbox="allow-scripts allow-same-origin allow-presentation"` to iframe.

**Result: BROKEN — most servers detect sandbox and refuse to work.**

**Verified Server Behavior with Sandbox:**

| Server | Sandbox Result | Error Message |
|--------|---------------|---------------|
| **VidLove** | ✅ Works | No error |
| **111Movies** | ✅ Works | Redirects to VidLove |
| **VidSrc 2** | ✅ Works | Shows server selector |
| **Videasy** | ❌ BROKEN | "Iframe Sandbox Detected - sandbox restrictions prevent proper functionality" |
| **Peachify** | ❌ BROKEN | "Sandbox Detected - Please disable iframe sandboxing" |
| **Viduki 1-4** | ❌ BROKEN | "EMBED BLOCKED - This player was sandboxed" |

**Conclusion:**
- **Sandbox attribute is NOT viable** — breaks 3 of 6 active servers (Videasy, Peachify, Viduki)
- Only VidLove, 111Movies, and VidSrc 2 tolerate sandbox
- Sandbox removed from `PeachifyPlayer.tsx`

**Correction (2026-11-28):** an earlier version of this section said a parent-page `window.open` override blocked iframe popups. It does not: a cross-origin frame uses its own `window.open`. Verified with a two-origin test. The override was removed. Android now blocks popups, outward navigation and ad hosts natively; the web build asks before the player page is redirected and cannot block popup tabs.

---

## 5. Videasy moved to videasy.xyz (2026-11-28)

- `player.videasy.to` stopped resolving (DNS fails; iframe shows a browser error page).
- Index 0 now uses the `videasy.xyz` embed API: `https://videasy.xyz/embed/movie/{tmdbId}` and `https://videasy.xyz/embed/tv/{tmdbId}/{s}/{e}` (TMDB IDs only). It wraps `vidspark.to` internally.
- Verified in desktop Chromium through the app: movie 533535 played (16 s in after 20 s), Breaking Bad S1E1 played, 0 popups opened, Back button visible.
- **It sends no MEDIA_DATA / PLAYER_EVENT postMessages**, so Continue Watching does not record progress while Videasy is the active server. Peachify, VidLove and 111Movies still do.

---

## 6. Server cleanup and ad blocking (2026-11-28)

- Removed VidLove and VidSrc 2 (domains don't resolve). 2Embed and Viduki 3 played again, so they were kept.
- Auto-fallback: unreachable host switches by itself; otherwise "Try next server" is offered after 12 s without a player message.
- Do not propose iframe sandboxing again: the owner tested it repeatedly and the players don't work sandboxed.

## 7. Library, seasons, lazy pages (2026-11-29)

- Recently opened and My List on the Watching page (`src/lib/library.ts`); posters from `images.metahub.space/poster/small/<imdb>/img`.
- Episode drawer uses real Cinemeta seasons and titles; falls back to 20 numbered seasons when the catalog has none.
- Routes other than Search are lazy-loaded; main chunk 455 kB.
- Tests: 41 unit, 18 Playwright, all passing.

## 8. Resume, guard, desktop (2026-11-29 afternoon)

- Resume from saved progress everywhere; startAt from a link stays with its episode (e2e test added; 44 unit, 19 Playwright tests).
- Desktop app detection: `isDesktopApp()` (`__TAURI_INTERNALS__`); updates open the release page with `@tauri-apps/plugin-opener`; the server menu warning changes on desktop.

## 2026-12-08: search misses titles

Shared web and Android code: Cinemeta is never reached while IMDbOT `/justwatch` returns anything. Details and the pending plan are in `MEMORY.md` (same date).

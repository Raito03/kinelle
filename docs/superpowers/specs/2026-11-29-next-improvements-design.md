# Next improvements (2026-11-29)

Short design. The owner asked me to keep improving the app on my own and
skip questions, so the calls below are mine; each is a separate commit and
can be reverted on its own.

## Why

The app now looks finished, but a few gaps hurt everyday use:

- **Continue Watching is empty for most people.** Videasy, the default
  server, sends no progress, so nothing is saved unless the user switches
  server.
- **The season picker lies.** It always offers 20 seasons and gives no
  episode names; picking a season that doesn't exist plays nothing.
- **Slow first load on TV.** One 661 kB script loads before anything shows;
  low-end TV boxes feel this most.
- **No way to save something for later.**

## Goals

1. Continue Watching shows what you opened recently, even without progress.
2. The episode drawer shows the real seasons and episode titles.
3. Smaller first download.
4. A "My List" for titles saved from the detail page.

Non-goals: accounts or sync between devices; downloading video.
Anti-goals: anything that sends watch history off the device, or that
breaks the TV remote flow.

## Approaches considered

- **Continue Watching:** (a) estimate progress from time spent on the page;
  (b) keep a local "recently opened" list beside real progress. Picked (b):
  (a) would show made-up percentages and resume at wrong times.
- **Seasons:** (a) TMDB API, which needs a key; (b) Cinemeta series videos,
  keyless and already used by the detail page. Picked (b); fall back to the
  current free picker if Cinemeta has nothing.
- **Load size:** (a) split vendor chunks only; (b) lazy-load the routes that
  aren't the first screen (detail, player, settings, continue). Picked (b),
  plus the MUI vendor split if the first chunk stays over 500 kB.
- **My List:** (a) a fourth bottom tab; (b) a section on the Watching page.
  Picked (b): the TV bottom bar stays at three items.

## Design

- `lib/recent.ts`: last 20 opened titles (id, type, title, poster, season,
  episode, time), written when the player opens. Continue Watching merges
  it with progress entries; items without progress show "Opened <time>"
  instead of a percentage and resume at the saved episode.
- `lib/details.ts` gains `getEpisodes(imdbId)` from Cinemeta `videos`. The
  drawer lists real seasons and, for the chosen season, numbered episode
  titles; selecting one plays it.
- Route-level `React.lazy` with a small themed loading state.
- `lib/watchlist.ts` + an "Add to My List" toggle on the detail page; a
  "My List" row on the Watching page.
- Everything is local to the device; Clear History also clears recent
  items (not My List, which has its own remove buttons).

## Testing

Unit tests for the storage helpers and the Cinemeta episode mapping;
browser tests for each flow; phone and TV emulator runs per the
regression checklist.

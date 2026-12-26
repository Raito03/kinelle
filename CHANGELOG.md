# Changelog

What changed for people using Kinelle. Add to "Unreleased" with each change, and give it a version and date when tagging a release.

## Unreleased

## 1.3.1 - 2026-12-26

### Changed

- Movie and show pages: the poster now sits flat instead of tilting. Its red block shadow steps down in small jumps as you scroll, like a pixel button being pressed, and the glow is softer. With reduce motion on, it stays still.

## 1.3.0 - 2026-12-25

### Changed

- Player: with Auto-play next episode on, the next episode no longer starts the moment one ends. A "Next episode in 5" card names it and has Play now and Cancel.
- Player: when the server scan asks "Is it playing?", the answer "Yes, it's playing" is now the main button. If no server played the title, "Pick a server" opens the list so you can choose one yourself.
- Watching: Clear History no longer asks first. It clears at once and shows "History cleared" with an Undo button for six seconds. Removing a single card works the same way.
- On a computer, search starts after a short pause in typing (about a third of a second) instead of a full second. Phones and TVs are unchanged.

### Added

- The home screen has rows to browse: popular and top-rated movies and series, and a few genres. They come from Stremio's public Cinemeta catalog and show even before you've watched anything.
- The detail screen has a "More like this" row of titles in the same genre.
- Episodes can be marked as watched, one by one or a whole season. They are marked on their own when an episode plays to the end. Clear watch history clears the marks.
- Continue Watching: when you've finished a show's episode, its card shows the next one ("Up next") and opens it. Nothing shows after the last episode.
- Settings > Privacy & data can save your progress, My List and settings to a file and restore them, for a new phone or a reinstall.
- The home screen lists your recent searches (the ones that led to opening a title) to tap again, with a Clear button. Clear watch history clears them too.
- TV: the Watching page opens with the first card selected and Settings with the first setting, and after Clear History or Undo the selection lands on something sensible instead of nowhere.
- The first time the server scan runs, a short note explains what it is doing and that you can skip it. "Got it" hides it for good.
- Voice search in a browser shows the words as you say them. (The microphone-blocked message was already there.)
- Desktop player: press ? to see every keyboard shortcut. The first time the player opens, a short note says so.
- A show's page scrolls to the episode you last watched (on a TV it is selected), so you don't hunt through a long season.
- The Resume button shows how far you are (a thin bar and the time), and a show picks up at the point you left an episode, not from its start.
- Watching: a row of buttons at the top (Continue, Recent, My List) that jump straight to each section.
- Watching: a remove button on each Continue watching and Recently opened card, so one title can go without clearing everything.
- Search results can be narrowed to All, Movies or Shows when they hold both.
- A "May not be available" tag on search results that only the catalog lists, so you know a video server may not have them.

### Fixed

- Search tells you when it can't reach the catalog (with a Retry button) instead of saying the title wasn't found.
- Android: Settings > Privacy & data > Save now really writes the backup file, to the Downloads folder, and says so. On an Android TV, which has no file picker, Restore is switched off with a note instead of doing nothing.
- Undo after Clear History also brings back the watched marks and recent searches it cleared.

## 1.2.1 - 2026-12-25

### Fixed

- A film and a show that share a TMDB number no longer overwrite each other's watch progress (progress is now kept per kind; older saved progress carries over).
- The Previous episode button goes back to the last episode of the season before, from episode 1.
- Auto-play of the next episode only runs when the show's episode list is known, so it can't run past a finale.

- A film or episode you watched to the end starts over when opened again, instead of resuming in the credits (where the player ended at once and skipped to the next episode). Continue Watching also drops a film as soon as it ends.
- Playing with no network no longer cycles through every server blaming each one; the scan waits and says you're offline, and carries on when the connection returns (also on Android, where the phone's own online flag can be wrong).
- A search that failed after a newer one had started no longer clears the newer results.
- Clearing history and then playing the same title again saves progress again.
- Damaged or full browser storage no longer crashes Continue Watching or the player's progress saving.
- Old or mistyped links open the home screen instead of a blank page; a search result with no id no longer opens a broken page.
- A quality setting in the link (q=) is passed to the player once, not twice.

## 1.2.0 - 2026-12-25

### Changed

- The download page is restyled in the pixel theme.
- The notes shown for an update are now written for people (taken from this changelog) instead of GitHub's list of changes.

### Fixed

- Viduki (Multi Embeds): the server's own controls and source menu no longer show under Kinelle's, and a server's title no longer covers the top bar on a phone held upright. (PR #3)
- When Android refuses an update, the message says why (for example a different signing key) instead of showing Android's code.
- Search finds titles that only the Cinemeta catalog has, such as "Le Collège Noir". Every source is now asked at once and the closest title matches come first. A result being listed does not mean a video server has it.
- Results from a search you have already replaced no longer show up.

### Added

- Android: updates download and install inside the app, with a progress bar. Android asks once to allow installs. (PR #3)
- Settings has an Updates section with this version, a check button and the latest releases with their notes. (PR #3)
- Desktop: the same in-app updates. This version has to be installed by hand once; later ones update themselves. (PR #3)
- Search by a title's other names (for example "Lament from Auvergne"), looked up on Wikidata. The search text is sent there only when no result's title matches it.

## 1.1.1 - 2026-12-01

### Changed

- The pixel moon logo in the top bar and on cards with no poster.

## 1.1.0 - 2026-11-30

### Added

- One set of player controls across servers on Android and desktop, with real full screen, and a scan that moves past servers that don't have the video.

### Changed

- Pages restyled in the pixel theme, with new rows on the home screen.

### Fixed

- Every search result opens its own details.
- On TV, Back returns the highlight to the card you opened.

## 1.0.0 - 2026-11-29

First release.

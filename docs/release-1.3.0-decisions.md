# v1.3.0: decisions taken while combining PR #4 and PR #5

Written 2026-12-25 while rebasing, testing and releasing. zeph asked for the
engineering and user-experience calls to be made without asking, and for an
account of each. Entries in the order they were made.

## Order and merge method

- v1.2.1 (PR #6) went first because #4 and #5 both touch the player and
  storage code it changed.
- PR #5 was rebased on top of PR #4, not on `main` alone, so the conflicts
  between the two features are settled once and the PR #5 diff stays small
  after #4 merges.
- Both PRs were merged with a merge commit, not squash: #5 contains #4's
  commits, and a squash of #4 would have made #5 conflict again.
- Branches `claude/features-discover` and `claude/ux-improvements` were force
  pushed (with lease) after rebasing; they are our own branches.

## Conflicts settled by hand

- **v1.2.1 kept in full.** Where #4 or #5 touched the same lines as v1.2.1
  (progress keys per kind, next episode only when the episode list is known,
  "finished titles restart"), v1.2.1's behaviour won and the new feature was
  fitted to it.
- **Remove from Continue Watching (#5) uses the new progress keys.**
  `removePeachifyProgress(tmdbId, type)` now removes the typed key
  (`movie-1`, `tv-1`) and an old plain-id key of the same kind. Without the
  type it would have left the progress behind (v1.2.1 stores progress per kind).
- **The "Next episode in 5" card (#5) only starts when the episode list is
  known** (the v1.2.1 rule), and an episode is still marked watched (#4) before
  the card shows.
- **Undo after Clear History (#5) restores everything that Clear History
  clears.** #4 made Clear History also clear watched marks and recent
  searches, but #5's undo snapshot did not include them, so Undo would have
  lost them. Both keys are now in the snapshot.
- **CHANGELOG.** One "Unreleased" section with Changed, Added and Fixed from
  both PRs, under the 1.2.1 section, then renamed 1.3.0.

## Found by testing on Android 14 phone and TV emulators

- **Backup Save did nothing on Android.** A WebView ignores a download started
  by a page, and the app said "saved". A small native plugin
  (`BackupFilePlugin`) now writes the file to Downloads (the app's own folder
  before Android 10, where public Downloads needs a storage permission) and
  names the place. Restore through the system file picker was checked on the
  phone and works.
- **Restore on Android TV.** The TV image has no file picker (a stub app and the
  photo picker only). Restore is switched off there, with a line saying so,
  instead of a button that does nothing. Save still works, for a device that
  has a file manager.
- **Next episode card had no test.** Added an e2e test (card, Cancel, Play now,
  episode marked watched).
- Checked and fine: TV remote focus on home rows, detail page, episode list
  and watched marks, Watching page (first card selected), Clear History then
  Undo, scan banner (reachable with the remote, note shown once), backup Save.

## Left alone on purpose

- The uncommitted change in `src/hooks/useServerScout.ts` on zeph's PC was not
  touched. (Two e2e spec files also had local edits there; they were not
  touched either. All work for this release was done in a separate worktree.)
- On Android TV the scan banner is reached by moving right through the top
  bar; Down from Back goes into the player. That is how focus already worked
  and fixing it would mean a larger focus change than a release should carry.

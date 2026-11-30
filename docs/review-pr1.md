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

## Findings

_(filled in as the review goes)_

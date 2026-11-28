# StreamFlix — Cinematic Theme Track (The Weeknd Master Prompt)

> Tracks the **visual/theming work** against the master prompt ("The Weeknd Cinematic Streaming App Theme").
> TV build: `MEMORY.md` | Mobile build: `MEMORY_MOBILE.md` | Web/embed servers: `MEMORY_WEB.md`
> This file is the single source of truth for design-token, theme-mode, and screen-styling progress.

## Progress Audit (2026-08-23)

| Track | Progress |
|---|---|
| Functional platform (search/player/persistence/TV/mobile) | ~95% ✅ |
| Cinematic theme vs master prompt | ~52% 🟡 |
| **Overall** | **≈ 55–60%** |

Section scores at audit time: tokens 90% · typography 85% · global components 60% · splash 30% · home 45% · detail 0% · player chrome 35% · search 70% · settings 40% · dynamic modes 5%.

## Locked Design Decisions

1. **8 era modes** (not 5): Trilogy, Kiss Land, BBTM, Starboy, MDM, After Hours (default), Dawn FM, HUT.
2. Toggle icons = album covers in `src/icons/*.jpg` (currently orphaned — zero imports; wired in R2).
3. **Background rule:** MoltenMetal always present (Layout-level, fixed, z −1) but NEVER takes the accent's role — bg stays ≤~30% luminance, hue offset from accent (complementary or desaturated); accent appears in bg only as dim hot-core veins (`color3`). Foreground text always sits on glass-dark surfaces → readability guaranteed in all modes.
4. PlayerPage exempt: pure black behind video iframe.
5. Era avatars (R6): **hand-crafted inline SVG React components** (Red Suit silhouette, bandaged face, radio head, dove wings, XO logo) — no external assets.
6. Accent hexes below are starting points; tune during emulator screenshot pass.

## 8-Mode Palette (locked)

| Mode | Icon | UI Accent | MoltenMetal bg (c1 / c2 / c3 / opacity) |
|---|---|---|---|
| Trilogy | trilogy.jpg | White `#FAFAFA` | `#050505 / #10161c / #33424d` @ .45 (charcoal + cold steel) |
| Kiss Land | kissland.jpg | Neon green `#39FF14` (text-safe `#4AE87A`) | `#060310 / #190b2b / #245c3a` @ .5 (violet-magenta fog) |
| BBTM | bbtm.jpg | Golden yellow `#F2C230` | `#0a0704 / #221405 / #7a5c16` @ .5 (umber-bronze ember) |
| Starboy | starboy.jpg | Neon red `#FF2233` | `#08040d / #1b0a2c / #47102a` @ .5 (synthwave violet haze) |
| MDM | mdm.jpg | Matte burnt orange `#C4622B` | `#05070a / #0d131b / #4e2f14` @ .45 (cold slate rain) |
| After Hours ⭐default | afterhours.jpg | Bright red `#FF1E3C` (+ legacy `--after-red #D72638`) | `#0a0203 / #2a070c / #c11a2e` @ .8 (blood-maroon noir) |
| Dawn FM | dawnfm.jpg | Icy pale blue `#A8E4FF` | `#0a0804 / #211507 / #6b4a12` @ .5 (warm amber tunnel) |
| HUT | HUT.jpg | Cathedral gold `#C9A227` | `#060409 / #130b24 / #8a6d1d` @ .5 (indigo stained glass) |

## Roadmap

### Phase R1 — Foundation Polish ✅ COMPLETE (2026-08-23)
- [x] Global MoltenMetal in Layout (fixed bg, After Hours tint, WebGL2-fallback gradient kept)
- [x] `@fontsource/oswald` installed + imported; PlayerPage numeral weight fixed (800→700)
- [x] Heartbeat glow pulse (4s) on primary buttons; red sweep-fill hover on outlined buttons (theme.ts keyframes)
- [x] Reusable gradient utilities (`.gradient-hero`, `.gradient-after-glow`, `.gradient-dawn-shimmer`, `.gradient-divine-light`, `.gradient-progress`) in `src/styles/cinematic.css`
- [x] VHS scanline overlay (3%) w/ slow tracking band, mounted in Layout
- [x] `npm run build` passes

### Phase R2 — 8-Mode Theme System ✅ COMPLETE (2026-08-23)
- [x] Mode tokens (`--accent`, `--accent-glow`, `--accent-deep`, `--accent-dim`, `--accent-rgb`, `--molten-*`, `--bg-fallback`) applied at runtime via `<html>` style props (single source of truth = `themeModes.ts`; static defaults in theme.ts for first paint)
- [x] `ThemeModeProvider` context + localStorage (`streamflix_theme_mode`) + `data-theme` attribute
- [x] Context → MoltenMetal live uniform updates (Layout reads `mode.molten.*`; `key={mode.id}` remounts shader on switch)
- [x] Settings "Era" section: 8 circular album thumbnails, selected ring glow, DPAD-navigable (ButtonBase)
- [x] Migrate hardcoded `var(--after-red)` → `var(--accent)` across theme.ts, cinematic.css, SearchPage, ContinueWatchingPage, PlayerPage, ServerToggle, PeachifyPlayer
- [ ] Screenshot contrast pass, all 8 modes, emulator *(pending — needs emulator session)*

### Phase R3 — Search/Home Upgrades
- [ ] TV static noise canvas empty-state
- [ ] Blinking red caret on search input
- [ ] Staggered fade-in result cards (0.05s)
- [ ] Neon rim cycling across rows (accent-driven)
- [ ] Hover title slide-up w/ glass backdrop
- [ ] Sticker easter egg (long-press/hover)

### Phase R4 — Detail Screen (new)
- [ ] `/detail/:type/:id` route: blurred backdrop + 70% void overlay
- [ ] 3D perspective poster tilt on scroll
- [ ] Genre-adaptive synopsis glass-card borders
- [ ] Cast avatars w/ neon rings (cast data source TBD)
- [ ] Play / Download / Trailer action row

### Phase R5 — Player Chrome Extras
- [ ] "HURRY UP" flame skip-intro badge
- [ ] Radio-dial arrows (episode drawer); Red Cross motif icons

### Phase R6 — Profile & Splash
- [ ] 5 inline SVG avatar components + selectable profile section
- [ ] Stained-glass animated settings/profile background
- [ ] In-app splash: VHS lines + breathing wordmark + walking suit sticker (+ optional vinyl crackle)

## Key Files

- `src/theme.ts` — MUI theme + `:root` CSS custom properties (all master-prompt tokens present)
- `src/components/MoltenMetal/MoltenMetal.tsx` — WebGL2 shader bg (perf-guarded: IntersectionObserver, visibilitychange, reduced-motion, WebGL2 fallback)
- `src/styles/cinematic.css` — R1 additions (gradients, keyframes, scanlines)
- `src/icons/*.jpg` — 8 album covers (theme toggle tiles, R2)
- `capacitor.config.ts` — native splash (dark #0a0a0a, 1.5s)

## Phase Log

### R1 — Foundation Polish ✅ (2026-08-23)
**Files touched:**
- `src/components/Layout.tsx` — added fixed MoltenMetal background layer (z −1) + `.vhs-scanlines` fixed overlay (z 0) at Layout root; main content wrapper now `position:relative; zIndex:1`. MoltenMetal props = After Hours tint: c1 `#0a0203`, c2 `#2a070c`, c3 `#c11a2e`, opacity .8, speed .35, grain off; reduced-motion → speed 0/detail 1/mouse off. Fallback gradient re-tinted to `#23060b → #050505`.
- `src/pages/SearchPage.tsx` — removed page-local MoltenMetal bg + import + `prefersReducedMotion` const (now global via Layout).
- `src/main.tsx` — added `@fontsource/oswald` 400/500/600/700 imports + `import './styles/cinematic.css'`.
- `src/theme.ts` — `containedPrimary`: `animation: 'heartbeat-pulse 4s ease-in-out infinite'` (glow-only pulse, no transform conflict; reduced-motion disables); `outlined`: red sweep band via `::after` + global `red-sweep` keyframes on hover/focus-visible.
- `src/styles/cinematic.css` (NEW) — gradient utilities (hero/after-glow/dawn-shimmer/divine-light/progress), keyframes: heartbeat-pulse, red-sweep, gold-sweep, breathe-gold, vhs-track; classes: animate-heartbeat, sweep-host, sweep-gold, animate-breathe, vhs-scanlines (+ tracking band ::after). All motion respects prefers-reduced-motion.
- `src/pages/PlayerPage.tsx` — episode numeral fontWeight 800→700 (Oswald static max).

**Verification:** `npm run build` exit 0 (`tsc -b && vite build` ✓ built in 688ms). Oswald latin/cyrillic/vietnamese woff2 present in dist/assets. cinematic.css transformed into CSS bundle. Only pre-existing chunk-size warning remains.

**Notes for next phases:**
- Keyframes referenced by name from theme.ts resolve against globals defined in cinematic.css (imported once in main.tsx before App renders).
- Scanlines sit BELOW content (z0 vs z1) — visible through transparent areas only; cards/papers cover them.
- R2 will replace hardcoded MoltenMetal hexes in Layout with mode-driven values.

### R2 — 8-Mode Theme System ✅ (2026-08-23)
**New files:**
- `src/lib/themeModes.ts` — EraMode interface + ERA_MODES[8] (id/label/icon/accent/accentDeep/accentRgb/molten{c1,c2,c3,opacity,speed}/bgFallback), DEFAULT_MODE_ID='afterhours', load/save (`streamflix_theme_mode`), applyModeToDocument() writes CSS vars + data-theme to `<html>`.
- `src/components/ThemeModeProvider.tsx` — React context; persists + applies on mount/change; exposes {mode, modes, setMode}.

**Files touched:**
- `App.tsx` — wrapped router in `<ThemeModeProvider>` (inside ThemeProvider).
- `theme.ts` — :root gains accent token defaults (After Hours); migrated to var(--accent)/var(--accent-glow)/var(--accent-dim)/rgba(var(--accent-rgb),x): focus-visible rings, containedPrimary gradient+glow, outlined border/sweep/hover, Card hover/focus, BottomNavigationAction selected, LinearProgress bar gradient (accent→dawn-gold), MenuItem/ListItemButton selected states.
- `cinematic.css` — heartbeat-pulse + sweep band + gradient-after-glow/gradient-progress now accent-driven via --accent-rgb/--accent-glow.
- `Layout.tsx` — `useThemeMode()`; bg fallback Box uses mode.bgFallback; MoltenMetal gets mode.molten colors/opacity/speed with key={mode.id}.
- `SearchPage.tsx` / `ContinueWatchingPage.tsx` / `PlayerPage.tsx` / `ServerToggle.tsx` / `PeachifyPlayer.tsx` — all after-red literals/glow vars → accent vars.

**Settings "Era" UI:** new Paper section between server list and About — PaletteIcon header, current-era label, flex-wrap row of 8 ButtonBase tiles (56px xs / 76px tv circular album imgs). Active tile: 2px var(--accent) ring + 18px glow + saturate(1); inactive: subtle border + desaturated. Caption label under each, active in accent color. Buttons → picked up by TV DPAD handler automatically.

**Verification:** `npm run build` exit 0 (✓ built in 692ms). All 8 album jpgs bundled into dist/assets (trilogy/kissland/bbtm/starboy/mdm/afterhours/dawnfm/HUT hashed names present). JS bundle grew ~6KB (606.52 kB).

**Design contract honored:** backgrounds stay dark per-mode (c1/c2 near-black, c3 = dimmed accent veins only); accents vivid on glass surfaces. Contrast screenshot pass on emulator still pending (needs emulator-5554 session + CDP).

## Environment Gotchas (carried from other memory files)

- WebView Chrome 150: `svh/dvh` supported; repo standardized on `vh` anyway — keep.
- Fonts via `@fontsource/*` imports in `main.tsx` (no Google Fonts link — offline-safe).
- Deploy check flow: `npm run build` → copy `dist/*` → `android/app/src/main/assets/public/` → `gradlew assembleDebug` (JAVA_HOME=`C:\Users\Anugraha\.jdks\temurin-21.0.11`) → `adb install -r`.
- Emulator CDP: port 9445 forward, re-detect socket after app restart (see MEMORY.md).
import { Outlet, Link as RouterLink, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useCallback, useRef, useState, useEffect } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import SearchIcon from '@mui/icons-material/Search';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import SettingsIcon from '@mui/icons-material/Settings';
import { isAndroidTV } from '../lib/platform';
import VoiceSearchButton from './VoiceSearchButton';
import MoltenMetal from './MoltenMetal/MoltenMetal';
import { useThemeMode } from './ThemeModeProvider';

// Module-level: matchMedia never changes mid-session for this preference
const prefersReducedMotion = typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Layout() {
  const { mode } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomNavRef = useRef<HTMLDivElement>(null);
  const isTV = isAndroidTV();

  // TV DPAD focus navigation — document-level capture listener
  // Zone-aware: bottom nav LEFT/RIGHT stays within nav, main content uses grid spatial nav
  useEffect(() => {
    if (!isTV) return;

    const FOCUSABLE_SEL = 'button, a, input, [tabindex]:not([tabindex="-1"]), [role="button"], [role="tab"]';

    function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
      return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SEL))
        .filter((el) => !(el as HTMLButtonElement | HTMLInputElement).disabled && el.tabIndex >= 0 && el.offsetWidth > 0);
    }

    /** Group elements into rows: same top or same vertical centre (±12px). */
    function getRows(items: HTMLElement[]): HTMLElement[][] {
      if (items.length === 0) return [];
      const sorted = [...items].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const rows: HTMLElement[][] = [];
      let currentRow: HTMLElement[] = [sorted[0]];
      let rowTop = sorted[0].getBoundingClientRect().top;
      const centre = (el: HTMLElement) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2;
      for (let i = 1; i < sorted.length; i++) {
        const top = sorted[i].getBoundingClientRect().top;
        // Centres match for controls of different heights, such as the app bar's
        if (Math.abs(top - rowTop) < 12 || Math.abs(centre(sorted[i]) - centre(currentRow[0])) < 12) {
          currentRow.push(sorted[i]);
        } else {
          rows.push(currentRow);
          currentRow = [sorted[i]];
          rowTop = top;
        }
      }
      rows.push(currentRow);
      for (const row of rows) row.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      return rows;
    }

    /** Find nearest element in targetRow by horizontal center. */
    function nearestInRow(targetRow: HTMLElement[], refEl: HTMLElement): HTMLElement {
      const refCenter = refEl.getBoundingClientRect().left + refEl.getBoundingClientRect().width / 2;
      let best = targetRow[0];
      let bestDist = Infinity;
      for (const el of targetRow) {
        const center = el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2;
        const dist = Math.abs(center - refCenter);
        if (dist < bestDist) { bestDist = dist; best = el; }
      }
      return best;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;

      // Back (Escape / Android BACK) is handled app-wide in useBackNavigation.

      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;

      const active = document.activeElement as HTMLElement | null;
      const onBody = !active || active === document.body || active === document.documentElement;

      const navEl = bottomNavRef.current;
      const containerEl = containerRef.current;
      if (!navEl || !containerEl) return;

      const navItems = getVisibleFocusables(navEl);
      const allInContainer = getVisibleFocusables(containerEl);
      const mainItems = allInContainer.filter((el) => !navItems.includes(el));

      if (navItems.length === 0 && mainItems.length === 0) return;

      const inNav = navItems.includes(active!);
      const inMain = mainItems.includes(active!);

      // Bootstrap: focus on BODY
      if (onBody) {
        e.preventDefault();
        e.stopPropagation();
        if (key === 'ArrowDown' || key === 'ArrowRight') {
          if (mainItems.length > 0) mainItems[0].focus();
          else if (navItems.length > 0) navItems[0].focus();
        } else {
          if (navItems.length > 0) navItems[0].focus();
        }
        return;
      }

      if (!inNav && !inMain) return;

      e.preventDefault();
      e.stopPropagation();

      // --- Bottom nav: LEFT/RIGHT cycles, UP goes to main ---
      if (inNav) {
        const idx = navItems.indexOf(active!);
        if (key === 'ArrowRight') {
          navItems[(idx + 1) % navItems.length]?.focus();
        } else if (key === 'ArrowLeft') {
          navItems[(idx - 1 + navItems.length) % navItems.length]?.focus();
        } else if (key === 'ArrowUp') {
          if (mainItems.length > 0) mainItems[mainItems.length - 1].focus();
        }
        return;
      }

      // --- Main content: grid spatial navigation ---
      if (inMain) {
        const mainRows = getRows(mainItems);

        // Find which row+col the active element is in
        let activeRow = -1;
        let activeCol = -1;
        for (let r = 0; r < mainRows.length; r++) {
          const c = mainRows[r].indexOf(active!);
          if (c !== -1) { activeRow = r; activeCol = c; break; }
        }
        if (activeRow === -1) return;

        if (key === 'ArrowRight') {
          const row = mainRows[activeRow];
          if (activeCol + 1 < row.length) row[activeCol + 1].focus();
        } else if (key === 'ArrowLeft') {
          const row = mainRows[activeRow];
          if (activeCol > 0) row[activeCol - 1].focus();
        } else if (key === 'ArrowDown') {
          if (activeRow + 1 < mainRows.length) {
            nearestInRow(mainRows[activeRow + 1], active!).focus();
          } else {
            // Last row → nav
            if (navItems.length > 0) navItems[0].focus();
          }
        } else if (key === 'ArrowUp') {
          if (activeRow > 0) {
            nearestInRow(mainRows[activeRow - 1], active!).focus();
          }
          // Row 0: do nothing (at top)
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [isTV, containerRef, bottomNavRef]);
  const [tvInputValue, setTvInputValue] = useState(currentQuery());

  function currentQuery() {
    return searchParams.get('q') || '';
  }

  const getNavValue = useCallback(() => {
    const path = location.pathname;
    if (path === '/') return 0;
    if (path.startsWith('/continue')) return 1;
    if (path.startsWith('/settings')) return 2;
    return 0;
  }, [location.pathname]);

  const doSearch = useCallback((value: string) => {
    if (value.trim()) {
      if (location.pathname !== '/') {
        navigate(`/?q=${encodeURIComponent(value.trim())}`);
      } else {
        setSearchParams({ q: value.trim() });
      }
    } else {
      if (location.pathname === '/') {
        setSearchParams({});
      }
    }
  }, [navigate, location.pathname, setSearchParams]);

  // TV: only update local state, no debounce, no auto-search
  const handleTvSearchChange = useCallback((value: string) => {
    setTvInputValue(value);
  }, []);

  // TV: submit on button click or Enter key
  const handleTvSubmit = useCallback(() => {
    doSearch(tvInputValue);
  }, [doSearch, tvInputValue]);

  // TV: handle Enter/DPAD_CENTER key
  const handleTvKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleTvSubmit();
    }
  }, [handleTvSubmit]);

  // Mobile/web: auto-debounce — wait until user pauses typing before searching
  // 1000ms so it doesn't fire mid-word while typing on a phone keyboard
  const handleMobileSearchChange = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(value);
    }, 1000);
  }, [doSearch]);

  // Voice: show what was heard in the box and search straight away
  const handleVoiceText = useCallback((text: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setTvInputValue(text);
    doSearch(text);
  }, [doSearch]);

  const searchOnChange = isTV
    ? (e: React.ChangeEvent<HTMLInputElement>) => handleTvSearchChange(e.target.value)
    : (e: React.ChangeEvent<HTMLInputElement>) => handleMobileSearchChange(e.target.value);

  return (
    <Box ref={containerRef} sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', position: 'relative' }}>
      {/* Global animated background — always present behind every Layout page.
          WebGL2-fallback gradient keeps the page intentional if canvas fails.
          Colors are era-mode driven (see lib/themeModes.ts): dark base, accent
          only as hot-core veins so it never competes with foreground accents. */}
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          pointerEvents: 'none',
          background: mode.bgFallback,
        }}
      >
        <MoltenMetal
          key={mode.id}
          color1={mode.molten.c1}
          color2={mode.molten.c2}
          color3={mode.molten.c3}
          speed={prefersReducedMotion ? 0 : mode.molten.speed}
          scale={3}
          detail={prefersReducedMotion ? 1 : 3}
          glow={1.6}
          coreSize={0.1}
          swirl={1.4}
          fold={-0.22}
          blackPoint={0.05}
          brightness={1.45}
          opacity={mode.molten.opacity}
          grain={false}
          mouseInteraction={!prefersReducedMotion}
        />
      </Box>

      {/* VHS scanline texture — sits above bg, below content (z 0 vs z 1) */}
      <Box className="vhs-scanlines" sx={{ position: 'fixed', inset: 0, zIndex: 0 }} />

      <AppBar position="sticky" elevation={0} sx={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <Toolbar sx={{ maxWidth: { tv: 1400 }, mx: 'auto', width: '100%' }}>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            sx={{
              textDecoration: 'none',
              fontWeight: 800,
              letterSpacing: '0.02em',
              mr: 2,
              flexShrink: 0,
              fontSize: { xs: '1.1rem', tv: '1.4rem' },
              fontFamily: '"Montserrat", "Inter", sans-serif',
              // Gradient text fill (radio-gold shimmer)
              background: 'linear-gradient(90deg, var(--halo-white), var(--radio-gold) 60%, var(--radio-gold))',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: 'none',
            }}
          >
            StreamFlix
          </Typography>

          <Box sx={{ flex: 1, maxWidth: { xs: 600, tv: 800 }, mx: 'auto', display: 'flex', gap: 1, alignItems: 'center' }}>
            {/* On TV the mic sits before the field: focusing the field opens the
                on-screen keyboard, which takes over the D-pad */}
            {isTV && <VoiceSearchButton onText={handleVoiceText} />}
            <TextField
              fullWidth
              inputRef={inputRef}
              key={location.key}
              defaultValue={isTV ? undefined : currentQuery()}
              value={isTV ? tvInputValue : undefined}
              onChange={searchOnChange}
              onKeyDown={isTV ? handleTvKeyDown : undefined}
              placeholder="Search the night..."
              autoComplete="off"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: 'var(--radio-gold)' }} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                // Blinking caret in the era's accent
                '& input': { caretColor: 'var(--accent)' },
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: 'rgba(10, 10, 10, 0.6)',
                  '& fieldset': { borderColor: 'transparent' },
                  '&:hover fieldset': { borderColor: 'rgba(212, 175, 55, 0.3)' },
                  '&.Mui-focused fieldset': {
                    borderColor: 'var(--radio-gold)',
                    boxShadow: '0 0 20px var(--radio-gold-glow)',
                  },
                },
              }}
            />
            {!isTV && <VoiceSearchButton onText={handleVoiceText} />}
            {isTV && (
              <IconButton
                onClick={handleTvSubmit}
                sx={{
                  bgcolor: 'rgba(10, 10, 10, 0.6)',
                  color: 'var(--radio-gold)',
                  border: '1px solid var(--border-subtle)',
                  '&:hover': { bgcolor: 'rgba(212, 175, 55, 0.12)' },
                  width: 48,
                  height: 48,
                }}
              >
                <SearchIcon />
              </IconButton>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ flex: 1, pb: { xs: 7, sm: 0 }, position: 'relative', zIndex: 1 }}>
        <Outlet />
      </Box>

      <Paper
        ref={bottomNavRef}
        sx={{
          position: 'fixed',
          bottom: 'env(safe-area-inset-bottom, 0px)',
          left: 0,
          right: 0,
          display: 'block',
          zIndex: 1000,
        }}
        elevation={3}
      >
        <BottomNavigation showLabels value={getNavValue()}>
          <BottomNavigationAction
            tabIndex={0}
            label="Search"
            icon={<SearchIcon />}
            component={RouterLink}
            to="/"
          />
          <BottomNavigationAction
            tabIndex={0}
            label="Watching"
            icon={<PlayCircleOutlineIcon />}
            component={RouterLink}
            to="/continue"
          />
          <BottomNavigationAction
            tabIndex={0}
            label="Settings"
            icon={<SettingsIcon />}
            component={RouterLink}
            to="/settings"
          />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}

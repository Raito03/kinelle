import { createTheme, alpha } from '@mui/material/styles';

/**
 * StreamFlix — "The Weeknd Cinematic" dark theme.
 *
 * Aesthetic anchors:
 *  - After Hours: neon-noir Vegas (after-red, neon-crimson)
 *  - Dawn FM: liminal gold radio (dawn-gold, dawn-cream)
 *  - Hurry Up Tomorrow: divine cathedral light (tomorrow-white, tomorrow-gold)
 *
 * Dark-mode only. Every screen should feel nocturnal, luxurious,
 * slightly dangerous, with depth and subtle motion.
 */

const WEEKND = {
  // Core
  voidBlack: '#050505',
  voidElevated: '#0A0A0A',
  // Album accents
  afterRed: '#D72638',
  afterRedGlow: 'rgba(215, 38, 56, 0.4)',
  neonCrimson: '#FF0040',
  starboyPurple: '#B829DD',
  starboyPurpleGlow: 'rgba(184, 41, 221, 0.3)',
  dawnGold: '#D4AF37',
  dawnGoldGlow: 'rgba(212, 175, 55, 0.3)',
  dawnCream: '#F5F5DC',
  tomorrowWhite: '#FAFAFA',
  tomorrowGold: '#C9A227',
  tomorrowGoldGlow: 'rgba(201, 162, 39, 0.25)',
  flameOrange: '#FF4500',
};

const theme = createTheme({
  cssVariables: true,
  defaultColorScheme: 'dark',
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 900,
      lg: 1200,
      xl: 1536,
      tv: 1920,
    },
  },
  colorSchemes: {
    dark: {
      palette: {
        primary: {
          main: WEEKND.afterRed,
          light: alpha(WEEKND.afterRed, 0.85),
          dark: alpha(WEEKND.afterRed, 0.7),
          contrastText: WEEKND.tomorrowWhite,
        },
        secondary: {
          main: WEEKND.neonCrimson,
          contrastText: WEEKND.tomorrowWhite,
        },
        error: { main: WEEKND.flameOrange },
        warning: { main: WEEKND.dawnGold },
        info: { main: WEEKND.starboyPurple },
        success: { main: WEEKND.tomorrowGold },
        background: {
          default: WEEKND.voidBlack,
          paper: WEEKND.voidElevated,
        },
        text: {
          primary: WEEKND.tomorrowWhite,
          secondary: '#A0A0A0',
          disabled: '#666666',
        },
        divider: 'rgba(255, 255, 255, 0.08)',
      },
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontFamily: '"Montserrat", "Inter", sans-serif',
      fontSize: 'clamp(2.2rem, 6vw, 4rem)',
      fontWeight: 800,
      lineHeight: 1.1,
      letterSpacing: '-0.02em',
      textTransform: 'uppercase',
    },
    h2: {
      fontFamily: '"Montserrat", "Inter", sans-serif',
      fontSize: 'clamp(1.7rem, 4.5vw, 3rem)',
      fontWeight: 800,
      lineHeight: 1.2,
      letterSpacing: '-0.02em',
      textTransform: 'uppercase',
    },
    h3: {
      fontFamily: '"Montserrat", "Inter", sans-serif',
      fontSize: 'clamp(1.4rem, 3.5vw, 2.2rem)',
      fontWeight: 700,
      lineHeight: 1.3,
    },
    h4: {
      fontFamily: '"Montserrat", "Inter", sans-serif',
      fontSize: 'clamp(1.2rem, 3vw, 1.7rem)',
      fontWeight: 700,
    },
    h5: {
      fontFamily: '"Montserrat", "Inter", sans-serif',
      fontSize: 'clamp(1.05rem, 2.4vw, 1.35rem)',
      fontWeight: 600,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
    },
    h6: { fontFamily: '"Montserrat", "Inter", sans-serif', fontSize: '1rem', fontWeight: 600 },
    subtitle1: { fontFamily: '"Inter", sans-serif', fontWeight: 500 },
    subtitle2: { fontFamily: '"Inter", sans-serif', fontWeight: 600 },
    body1: { fontFamily: '"Inter", sans-serif', color: WEEKND.dawnCream, lineHeight: 1.5 },
    body2: { fontFamily: '"Inter", sans-serif', lineHeight: 1.5 },
    button: {
      fontFamily: '"Montserrat", "Inter", sans-serif',
      fontWeight: 600,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
    },
    caption: {
      fontFamily: '"Space Mono", "Courier New", monospace',
      color: '#A0A0A0',
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    },
    overline: {
      fontFamily: '"Space Mono", monospace',
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':root': {
          // Design tokens exposed as CSS custom properties
          '--void-black': WEEKND.voidBlack,
          '--void-elevated': WEEKND.voidElevated,
          '--glass-dark': 'rgba(10, 10, 10, 0.85)',
          '--after-red': WEEKND.afterRed,
          '--after-red-glow': WEEKND.afterRedGlow,
          '--neon-crimson': WEEKND.neonCrimson,
          '--starboy-purple': WEEKND.starboyPurple,
          '--starboy-purple-glow': WEEKND.starboyPurpleGlow,
          '--dawn-gold': WEEKND.dawnGold,
          '--dawn-gold-glow': WEEKND.dawnGoldGlow,
          '--dawn-cream': WEEKND.dawnCream,
          '--tomorrow-white': WEEKND.tomorrowWhite,
          '--tomorrow-gold': WEEKND.tomorrowGold,
          '--tomorrow-gold-glow': WEEKND.tomorrowGoldGlow,
          '--flame-orange': WEEKND.flameOrange,
          '--text-primary': WEEKND.tomorrowWhite,
          '--text-secondary': '#A0A0A0',
          '--text-muted': '#666666',
          '--border-subtle': 'rgba(255, 255, 255, 0.08)',
          '--border-glow': 'rgba(215, 38, 56, 0.3)',
          // Active era-mode accent (overridden at runtime by ThemeModeProvider;
          // defaults = After Hours so first paint is correct before JS runs)
          '--accent': '#FF1E3C',
          '--accent-deep': '#D72638',
          '--accent-rgb': '255, 30, 60',
          '--accent-glow': 'rgba(255, 30, 60, 0.4)',
          '--accent-dim': 'rgba(255, 30, 60, 0.15)',
        },
        'html, body, #root': {
          minHeight: '100vh',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
          backgroundColor: 'transparent',
        },
        body: {
          overflowX: 'hidden',
          color: WEEKND.tomorrowWhite,
          // MoltenMetal provides the animated background; keep body transparent so it shows through
          backgroundColor: 'transparent',
          scrollbarWidth: 'thin',
          scrollbarColor: '#333 #141414',
          '&::-webkit-scrollbar': { width: '8px', height: '8px' },
          '&::-webkit-scrollbar-track': { background: WEEKND.voidBlack },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(212, 175, 55, 0.35)',
            borderRadius: '4px',
            '&:hover': { backgroundColor: WEEKND.dawnGold },
          },
        },
        // Enhanced focus-visible for TV D-pad navigation — accent glow ring
        ':focus-visible': {
          outline: '3px solid var(--accent)',
          outlineOffset: '2px',
          boxShadow: '0 0 12px var(--accent-glow)',
          borderRadius: '4px',
        },
        'a:focus-visible, button:focus-visible, [role="button"]:focus-visible, [tabindex]:focus-visible': {
          outline: '3px solid var(--accent)',
          outlineOffset: '2px',
          boxShadow: '0 0 12px var(--accent-glow)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: '999px',
          minHeight: 44,
          fontWeight: 700,
          letterSpacing: '0.06em',
          padding: '0 24px',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, var(--accent), var(--accent-deep))',
          boxShadow: '0 4px 24px var(--accent-glow)',
          // Heartbeat pulse every 4s (glow-only — never fights hover transform).
          // Keyframes live globally in src/styles/cinematic.css.
          animation: 'heartbeat-pulse 4s ease-in-out infinite',
          '@media (prefers-reduced-motion: reduce)': {
            animation: 'none',
          },
          '&:hover': {
            boxShadow: '0 6px 32px var(--accent-glow)',
            transform: 'translateY(-2px)',
          },
        },
        outlined: {
          borderColor: 'var(--accent)',
          color: WEEKND.tomorrowWhite,
          position: 'relative',
          overflow: 'hidden',
          // Accent sweep band on hover (keyframes in cinematic.css)
          '&::after': {
            content: '""',
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: '45%',
            pointerEvents: 'none',
            background: 'linear-gradient(90deg, transparent, rgba(var(--accent-rgb), 0.28), transparent)',
            transform: 'translateX(-110%) skewX(-12deg)',
          },
          '&:hover::after, &:focus-visible::after': {
            animation: 'red-sweep 0.7s ease forwards',
          },
          '@media (prefers-reduced-motion: reduce)': {
            '&::after': { display: 'none' },
          },
          '&:hover': {
            borderColor: 'var(--accent)',
            backgroundColor: 'rgba(var(--accent-rgb), 0.12)',
          },
        },
        text: {
          color: WEEKND.dawnGold,
          '&:hover': {
            backgroundColor: 'rgba(212, 175, 55, 0.1)',
            color: WEEKND.dawnCream,
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          minWidth: 44,
          minHeight: 44,
          transition: 'all 0.25s ease',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: 'var(--glass-dark)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '16px',
          overflow: 'hidden',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            transform: 'scale(1.04)',
            borderColor: 'var(--accent-glow)',
            boxShadow: '0 8px 40px var(--accent-glow)',
          },
          '&:focus-visible': {
            transform: 'scale(1.04)',
            outline: '3px solid var(--accent)',
            outlineOffset: '2px',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: 'var(--void-elevated)',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(5, 5, 5, 0.7)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundImage: 'none',
          paddingTop: 'env(safe-area-inset-top)',
        },
      },
    },
    MuiBottomNavigation: {
      styleOverrides: {
        root: {
          backgroundColor: 'var(--void-elevated)',
          borderTop: '1px solid var(--border-subtle)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          minHeight: 56,
        },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          minWidth: 44,
          minHeight: 44,
          color: '#666666',
          '&.Mui-selected': {
            color: 'var(--accent)',
            '& .MuiBottomNavigationAction-label': {
              textShadow: '0 0 10px var(--accent-glow)',
            },
          },
          '&.Mui-focusVisible': {
            outline: '3px solid var(--accent)',
            outlineOffset: '-3px',
          },
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          height: 6,
          borderRadius: 3,
          backgroundColor: 'var(--glass-dark)',
        },
        bar: {
          borderRadius: 3,
          background: 'linear-gradient(90deg, var(--accent), var(--dawn-gold))',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(10, 10, 10, 0.85)',
          border: '1px solid var(--border-subtle)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderRadius: '999px',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            backgroundColor: 'rgba(10, 10, 10, 0.6)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderRadius: '12px',
            transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
            '& fieldset': { borderColor: 'var(--border-subtle)' },
            '&:hover fieldset': { borderColor: 'rgba(212, 175, 55, 0.4)' },
            '&.Mui-focused fieldset': {
              borderColor: WEEKND.dawnGold,
              boxShadow: `0 0 20px var(--dawn-gold-glow)`,
            },
          },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 44,
          '&.Mui-selected': {
            backgroundColor: 'var(--accent-dim)',
          },
          '&.Mui-focusVisible': {
            outline: '3px solid var(--accent)',
            outlineOffset: '-3px',
          },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          '&.Mui-selected': {
            backgroundColor: 'var(--accent-dim)',
            borderLeft: '3px solid var(--accent)',
          },
          '&.Mui-focusVisible': {
            outline: '3px solid var(--accent)',
            outlineOffset: '-3px',
          },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: 'var(--void-elevated)',
          borderLeft: '1px solid var(--border-subtle)',
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-subtle)' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(212, 175, 55, 0.4)' },
        },
      },
    },
  },
});

declare module '@mui/material/styles' {
  interface BreakpointOverrides {
    tv: true;
  }
}

export default theme;

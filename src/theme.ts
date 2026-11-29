import { createTheme, alpha } from '@mui/material/styles';
import { pxFrame, PX } from './lib/pixel';

/**
 * Kinelle — "Cinematic Noir", drawn in pixels.
 *
 * Aesthetic anchors:
 *  - Midnight: neon-noir city (noir-red, neon-crimson)
 *  - Daybreak Radio: liminal gold radio (radio-gold, warm-cream)
 *  - Cathedral: divine light (halo-white, halo-gold)
 *
 * Dark-mode only. Every surface is a square pixel frame (notched corners,
 * hard edges); display type is a pixel face, reading text stays Inter.
 * The era accent drives every glow, ring and active state.
 */

const PALETTE = {
  // Core
  voidBlack: '#050505',
  voidElevated: '#0A0A0A',
  // Album accents
  noirRed: '#D72638',
  noirRedGlow: 'rgba(215, 38, 56, 0.4)',
  neonCrimson: '#FF0040',
  synthPurple: '#B829DD',
  synthPurpleGlow: 'rgba(184, 41, 221, 0.3)',
  radioGold: '#D4AF37',
  radioGoldGlow: 'rgba(212, 175, 55, 0.3)',
  warmCream: '#F5F5DC',
  haloWhite: '#FAFAFA',
  haloGold: '#C9A227',
  haloGoldGlow: 'rgba(201, 162, 39, 0.25)',
  flameOrange: '#FF4500',
};

// Digits first from "Kinelle Digits" (Inter, set up in main.tsx): clearer than Pixelify's
const DISPLAY = '"Kinelle Digits", "Pixelify Sans", "Space Mono", monospace';
const BODY = '"Inter", "Helvetica", "Arial", sans-serif';
const MONO = '"Space Mono", "Courier New", monospace';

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
          main: PALETTE.noirRed,
          light: alpha(PALETTE.noirRed, 0.85),
          dark: alpha(PALETTE.noirRed, 0.7),
          contrastText: PALETTE.haloWhite,
        },
        secondary: {
          main: PALETTE.neonCrimson,
          contrastText: PALETTE.haloWhite,
        },
        error: { main: PALETTE.flameOrange },
        warning: { main: PALETTE.radioGold },
        info: { main: PALETTE.synthPurple },
        success: { main: PALETTE.haloGold },
        background: {
          default: PALETTE.voidBlack,
          paper: PALETTE.voidElevated,
        },
        text: {
          primary: PALETTE.haloWhite,
          secondary: '#A8A8A8',
          disabled: '#666666',
        },
        divider: 'rgba(255, 255, 255, 0.08)',
      },
    },
  },
  // Square everything: corners come from the pixel frame instead
  shape: {
    borderRadius: 0,
  },
  typography: {
    fontFamily: BODY,
    h1: { fontFamily: DISPLAY, fontSize: 'clamp(2.2rem, 6vw, 4rem)', fontWeight: 700, lineHeight: 1.05, textTransform: 'uppercase' },
    h2: { fontFamily: DISPLAY, fontSize: 'clamp(1.8rem, 4.8vw, 3.2rem)', fontWeight: 700, lineHeight: 1.1, textTransform: 'uppercase' },
    h3: { fontFamily: DISPLAY, fontSize: 'clamp(1.5rem, 3.5vw, 2.3rem)', fontWeight: 700, lineHeight: 1.2 },
    h4: { fontFamily: DISPLAY, fontSize: 'clamp(1.35rem, 3vw, 1.9rem)', fontWeight: 700, lineHeight: 1.2 },
    h5: { fontFamily: DISPLAY, fontSize: 'clamp(1.15rem, 2.4vw, 1.45rem)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' },
    h6: { fontFamily: DISPLAY, fontSize: '1.1rem', fontWeight: 600, letterSpacing: '0.02em' },
    subtitle1: { fontFamily: BODY, fontWeight: 500 },
    subtitle2: { fontFamily: BODY, fontWeight: 600 },
    body1: { fontFamily: BODY, color: PALETTE.warmCream, lineHeight: 1.55 },
    body2: { fontFamily: BODY, lineHeight: 1.5 },
    button: { fontFamily: DISPLAY, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' },
    caption: { fontFamily: MONO, color: '#A8A8A8', letterSpacing: '0.06em', textTransform: 'uppercase' },
    overline: { fontFamily: DISPLAY, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':root': {
          // Design tokens exposed as CSS custom properties
          '--void-black': PALETTE.voidBlack,
          '--void-elevated': PALETTE.voidElevated,
          '--glass-dark': 'rgba(10, 10, 12, 0.86)',
          '--panel': 'rgba(12, 10, 14, 0.88)',
          '--panel-solid': '#0d0b10',
          '--line': 'rgba(255, 255, 255, 0.14)',
          '--line-strong': 'rgba(255, 255, 255, 0.28)',
          '--px': `${PX}px`,
          // Corner radius of framed elements: square in the pixel look
          '--r': '0px',
          '--font-display': DISPLAY,
          '--font-body': BODY,
          '--font-mono': MONO,
          '--noir-red': PALETTE.noirRed,
          '--noir-red-glow': PALETTE.noirRedGlow,
          '--neon-crimson': PALETTE.neonCrimson,
          '--synth-purple': PALETTE.synthPurple,
          '--synth-purple-glow': PALETTE.synthPurpleGlow,
          '--radio-gold': PALETTE.radioGold,
          '--radio-gold-glow': PALETTE.radioGoldGlow,
          '--warm-cream': PALETTE.warmCream,
          '--halo-white': PALETTE.haloWhite,
          '--halo-gold': PALETTE.haloGold,
          '--halo-gold-glow': PALETTE.haloGoldGlow,
          '--flame-orange': PALETTE.flameOrange,
          '--text-primary': PALETTE.haloWhite,
          '--text-secondary': '#A8A8A8',
          '--text-muted': '#666666',
          '--border-subtle': 'rgba(255, 255, 255, 0.08)',
          '--border-glow': 'rgba(215, 38, 56, 0.3)',
          // Height of the fixed bottom nav (phones and TV), for page padding
          '--nav-h': '0px',
          // Active era-mode accent (overridden at runtime by ThemeModeProvider;
          // defaults = Midnight so first paint is correct before JS runs)
          '--accent': '#FF1E3C',
          '--accent-deep': '#D72638',
          '--button-from': '#D91A33',
          '--on-accent': '#FFFFFF',
          '--accent-rgb': '255, 30, 60',
          '--accent-glow': 'rgba(255, 30, 60, 0.4)',
          '--accent-dim': 'rgba(255, 30, 60, 0.15)',
        },
        // A solid night under the animated background: no white flash while
        // WebGL starts, or where it never does
        // scrollbar-color is inherited: pages, panels and drawers all get it
        // (Windows draws grey bars otherwise)
        html: { backgroundColor: PALETTE.voidBlack, scrollbarColor: 'rgba(212, 175, 55, 0.45) #0a0a0a', scrollbarWidth: 'thin' },
        'html, body, #root': {
          minHeight: '100vh',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        },
        body: {
          overflowX: 'hidden',
          color: PALETTE.haloWhite,
          // MoltenMetal provides the animated background; keep body transparent so it shows through
          backgroundColor: 'transparent',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(212, 175, 55, 0.45) #0a0a0a',
          '&::-webkit-scrollbar': { width: '10px', height: '10px' },
          '&::-webkit-scrollbar-track': { background: PALETTE.voidBlack },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(212, 175, 55, 0.4)',
            border: `${PX}px solid ${PALETTE.voidBlack}`,
            '&:hover': { backgroundColor: PALETTE.radioGold },
          },
        },
        'img.pixelated, .pixelated img': { imageRendering: 'pixelated' },
        // Focus for TV D-pad and keyboard: a pixel ring in the accent
        ':focus-visible': {
          outline: `${PX}px solid var(--accent)`,
          outlineOffset: `${PX}px`,
        },
        'a:focus-visible, button:focus-visible, [role="button"]:focus-visible, [tabindex]:focus-visible': {
          outline: `${PX}px solid var(--accent)`,
          outlineOffset: `${PX}px`,
          boxShadow: '0 0 14px var(--accent-glow)',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { transitionDuration: '0.01ms !important' },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 0,
          minHeight: 44,
          fontWeight: 600,
          letterSpacing: '0.06em',
          padding: '0 20px',
          margin: PX,
          transition: 'transform 0.08s steps(2), background-color 0.15s ease, box-shadow 0.15s ease, color 0.15s ease',
          '&:active': { transform: `translateY(${PX}px)` },
          '&.Mui-disabled': { opacity: 0.45 },
        },
        sizeSmall: { minHeight: 40, padding: '0 14px', fontSize: '0.8rem' },
        sizeLarge: { minHeight: 50, padding: '0 26px', fontSize: '1rem' },
        containedPrimary: {
          background: 'var(--button-from)',
          color: 'var(--on-accent)',
          boxShadow: `${pxFrame('var(--accent-deep)')}, inset 0 -${PX}px 0 0 rgba(0,0,0,0.3), inset 0 ${PX}px 0 0 rgba(255,255,255,0.22)`,
          // Heartbeat glow every 4s (keyframes in cinematic.css); a filter, so
          // it never fights the pixel frame drawn with box-shadow
          animation: 'heartbeat-pulse 4s ease-in-out infinite',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          '&:hover': {
            background: 'var(--accent)',
            boxShadow: `${pxFrame('var(--accent-deep)')}, inset 0 -${PX}px 0 0 rgba(0,0,0,0.3), inset 0 ${PX}px 0 0 rgba(255,255,255,0.3)`,
          },
          '&:active': {
            boxShadow: `${pxFrame('var(--accent-deep)')}, inset 0 ${PX}px 0 0 rgba(0,0,0,0.3)`,
          },
        },
        containedError: {
          background: '#b3261e',
          boxShadow: pxFrame('#7a1712'),
          '&:hover': { background: '#d0352c' },
        },
        outlined: {
          border: 'none',
          backgroundColor: 'rgba(10, 10, 12, 0.7)',
          boxShadow: pxFrame('var(--accent)'),
          color: PALETTE.haloWhite,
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
          '&:hover::after, &:focus-visible::after': { animation: 'red-sweep 0.7s ease forwards' },
          '@media (prefers-reduced-motion: reduce)': { '&::after': { display: 'none' } },
          '&:hover': {
            border: 'none',
            backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
          },
        },
        outlinedError: {
          boxShadow: pxFrame(PALETTE.flameOrange),
          color: '#ffb59c',
          '&:hover': { backgroundColor: 'rgba(255, 69, 0, 0.12)' },
        },
        text: {
          color: PALETTE.radioGold,
          '&:hover': { backgroundColor: 'rgba(212, 175, 55, 0.1)', color: PALETTE.warmCream },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          minWidth: 44,
          minHeight: 44,
          transition: 'background-color 0.15s ease, box-shadow 0.15s ease, transform 0.08s steps(2)',
          '&:active': { transform: `translateY(${PX / 2}px)` },
        },
      },
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: false },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: 'var(--panel)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: 'none',
          borderRadius: 0,
          overflow: 'hidden',
          margin: PX,
          boxShadow: pxFrame('var(--line)'),
          transition: 'transform 0.12s steps(3), box-shadow 0.12s ease',
          '&:hover, &:focus-within': {
            transform: `translate(-${PX}px, -${PX}px)`,
            boxShadow: `${pxFrame('var(--accent)')}, ${PX * 3}px ${PX * 3}px 0 0 rgba(var(--accent-rgb), 0.35)`,
          },
          '@media (hover: none)': { '&:hover': { transform: 'none', boxShadow: pxFrame('var(--line)') } },
        },
      },
    },
    MuiCardActionArea: {
      styleOverrides: {
        root: { borderRadius: 0, '&.Mui-focusVisible': { outline: 'none' } },
        focusHighlight: { background: 'var(--accent)' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: 'var(--panel-solid)',
          borderRadius: 0,
        },
        outlined: { border: 'none', boxShadow: pxFrame('var(--line)') },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: { boxShadow: `${pxFrame('var(--line-strong)')}, 8px 8px 0 0 rgba(0,0,0,0.55)`, marginTop: PX * 2 },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: { boxShadow: `${pxFrame('var(--line-strong)')}, 8px 8px 0 0 rgba(0,0,0,0.55)` },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: 'var(--panel-solid)',
          boxShadow: `${pxFrame('var(--accent)')}, 10px 10px 0 0 rgba(0,0,0,0.6)`,
          margin: 20,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontFamily: DISPLAY, fontWeight: 700, letterSpacing: '0.02em' } },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(6, 5, 8, 0.82)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: 'none',
          boxShadow: `0 ${PX}px 0 0 var(--line)`,
          backgroundImage: 'none',
          paddingTop: 'env(safe-area-inset-top)',
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 6, borderRadius: 0, backgroundColor: 'rgba(255,255,255,0.08)' },
        bar: { borderRadius: 0, background: 'linear-gradient(90deg, var(--accent), var(--radio-gold))' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(10, 10, 12, 0.85)',
          border: 'none',
          boxShadow: pxFrame('var(--line)', 2),
          borderRadius: 0,
          fontFamily: DISPLAY,
          fontWeight: 500,
          letterSpacing: '0.04em',
          margin: 2,
        },
        outlined: { border: 'none' },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            backgroundColor: 'rgba(8, 7, 10, 0.75)',
            borderRadius: 0,
            boxShadow: pxFrame('var(--line)'),
            transition: 'box-shadow 0.2s ease',
            '& fieldset': { border: 'none' },
            '&:hover': { boxShadow: pxFrame('rgba(212, 175, 55, 0.5)') },
            '&.Mui-focused': { boxShadow: `${pxFrame(PALETTE.radioGold)}, 0 0 22px var(--radio-gold-glow)` },
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          backgroundColor: 'rgba(8, 7, 10, 0.75)',
          boxShadow: pxFrame('var(--line)'),
          '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
          '&:hover': { boxShadow: pxFrame('rgba(212, 175, 55, 0.5)') },
          '&.Mui-focused': { boxShadow: pxFrame(PALETTE.radioGold) },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 44,
          '&.Mui-selected': { backgroundColor: 'var(--accent-dim)', boxShadow: `inset ${PX}px 0 0 0 var(--accent)` },
          '&.Mui-focusVisible': { outline: `${PX}px solid var(--accent)`, outlineOffset: -PX },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          '&.Mui-selected': { backgroundColor: 'var(--accent-dim)', boxShadow: `inset ${PX}px 0 0 0 var(--accent)` },
          '&.Mui-focusVisible': { outline: `${PX}px solid var(--accent)`, outlineOffset: -PX },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: 'var(--panel-solid)',
          borderLeft: 'none',
          boxShadow: `-${PX}px 0 0 0 var(--line-strong)`,
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { width: 58, height: 34, padding: 8 },
        switchBase: {
          padding: 9,
          '&.Mui-checked': {
            transform: 'translateX(24px)',
            color: 'var(--on-accent)',
            '& + .MuiSwitch-track': { backgroundColor: 'var(--accent)', opacity: 1 },
          },
        },
        thumb: { width: 16, height: 16, borderRadius: 0, boxShadow: 'none' },
        track: { borderRadius: 0, opacity: 1, backgroundColor: '#2a2830', boxShadow: pxFrame('var(--line)', 2) },
      },
    },
    MuiSlider: {
      styleOverrides: {
        root: { borderRadius: 0, height: 6 },
        rail: { borderRadius: 0, opacity: 1, backgroundColor: 'rgba(255,255,255,0.16)' },
        track: { borderRadius: 0, border: 'none', background: 'var(--accent)' },
        thumb: {
          width: 14,
          height: 14,
          borderRadius: 0,
          backgroundColor: 'var(--halo-white)',
          boxShadow: pxFrame('var(--accent)', 2),
          '&:hover, &.Mui-focusVisible': { boxShadow: `${pxFrame('var(--accent)', 2)}, 0 0 0 6px var(--accent-dim)` },
          '&::before': { display: 'none' },
        },
        valueLabel: { borderRadius: 0, fontFamily: DISPLAY, backgroundColor: 'var(--panel-solid)', boxShadow: pxFrame('var(--accent)', 2) },
        mark: { width: 2, height: 6, borderRadius: 0 },
      },
    },
    MuiTooltip: {
      // Touch: a long press would leave the tip stuck on screen after the tap
      defaultProps: { disableTouchListener: true, enterDelay: 500 },
      styleOverrides: {
        tooltip: { borderRadius: 0, fontFamily: DISPLAY, fontSize: '0.8rem', backgroundColor: 'var(--panel-solid)', boxShadow: pxFrame('var(--line-strong)', 2) },
      },
    },
    MuiSkeleton: {
      styleOverrides: { root: { borderRadius: 0, backgroundColor: 'rgba(255,255,255,0.07)' } },
    },
    MuiDivider: {
      styleOverrides: { root: { borderColor: 'rgba(255,255,255,0.08)' } },
    },
  },
});

declare module '@mui/material/styles' {
  interface BreakpointOverrides {
    tv: true;
  }
}

export default theme;

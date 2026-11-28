/**
 * StreamFlix — Era theme modes (The Weeknd master prompt §7)
 *
 * 8 modes, one per album. Each mode remaps the UI accent family and the
 * MoltenMetal background uniforms. Single source of truth: the provider
 * writes these to CSS custom properties on <html> AND feeds MoltenMetal
 * props directly (the shader needs real hex values, not var()).
 *
 * Background contract (see MEMORY_THEME.md): backgrounds stay dark
 * (≤~30% luminance) and hue-offset from the accent; the vivid accent
 * only appears in the shader as thin hot-core veins (c3).
 */

import trilogyIcon from '../icons/trilogy.svg';
import kisslandIcon from '../icons/kissland.svg';
import bbtmIcon from '../icons/bbtm.svg';
import starboyIcon from '../icons/starboy.svg';
import mdmIcon from '../icons/mdm.svg';
import afterhoursIcon from '../icons/afterhours.svg';
import dawnfmIcon from '../icons/dawnfm.svg';
import hutIcon from '../icons/hut.svg';

export interface EraMode {
  id: string;
  label: string;
  /** Album cover used as the toggle tile */
  icon: string;
  /** Main UI accent (buttons, glows, borders, focus rings) */
  accent: string;
  /** Darker accent shade — gradient partner for primary buttons */
  accentDeep: string;
  /** "r, g, b" triplet — enables rgba(var(--accent-rgb), x) anywhere */
  accentRgb: string;
  /** MoltenMetal background uniforms */
  molten: {
    c1: string;
    c2: string;
    c3: string;
    opacity: number;
    speed: number;
  };
  /** Static CSS background shown if WebGL2 is unavailable */
  bgFallback: string;
}

export const ERA_MODES: EraMode[] = [
  {
    id: 'trilogy',
    label: 'Trilogy',
    icon: trilogyIcon,
    accent: '#FAFAFA',
    accentDeep: '#B8BCC0',
    accentRgb: '250, 250, 250',
    molten: { c1: '#050505', c2: '#232e3a', c3: '#d7e5f0', opacity: 0.6, speed: 0.3 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #10161c 0%, #050505 70%)',
  },
  {
    id: 'kissland',
    label: 'Kiss Land',
    icon: kisslandIcon,
    accent: '#39FF14',
    accentDeep: '#17A038',
    accentRgb: '57, 255, 20',
    molten: { c1: '#060310', c2: '#2a1445', c3: '#a9ffc4', opacity: 0.6, speed: 0.32 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #150a26 0%, #050505 70%)',
  },
  {
    id: 'bbtm',
    label: 'Beauty Behind the Madness',
    icon: bbtmIcon,
    accent: '#F2C230',
    accentDeep: '#C79A10',
    accentRgb: '242, 194, 48',
    molten: { c1: '#0a0704', c2: '#452a10', c3: '#ffe1a0', opacity: 0.6, speed: 0.35 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #1d1106 0%, #050505 70%)',
  },
  {
    id: 'starboy',
    label: 'Starboy',
    icon: starboyIcon,
    accent: '#FF2233',
    accentDeep: '#C40E1E',
    accentRgb: '255, 34, 51',
    molten: { c1: '#08040d', c2: '#331752', c3: '#ffb8d1', opacity: 0.6, speed: 0.38 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #170a29 0%, #050505 70%)',
  },
  {
    id: 'mdm',
    label: 'My Dear Melancholy',
    icon: mdmIcon,
    accent: '#C4622B',
    accentDeep: '#9A4A1E',
    accentRgb: '196, 98, 43',
    molten: { c1: '#05070a', c2: '#1c2836', c3: '#ffd9ae', opacity: 0.55, speed: 0.28 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #0c121a 0%, #050505 70%)',
  },
  {
    id: 'afterhours',
    label: 'After Hours',
    icon: afterhoursIcon,
    accent: '#FF1E3C',
    accentDeep: '#D72638',
    accentRgb: '255, 30, 60',
    molten: { c1: '#0a0203', c2: '#551019', c3: '#ffb3c0', opacity: 0.85, speed: 0.35 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #23060b 0%, #050505 70%)',
  },
  {
    id: 'dawnfm',
    label: 'Dawn FM',
    icon: dawnfmIcon,
    accent: '#A8E4FF',
    accentDeep: '#6FB6DC',
    accentRgb: '168, 228, 255',
    molten: { c1: '#0a0804', c2: '#42290e', c3: '#ffe2a8', opacity: 0.6, speed: 0.33 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #1d1307 0%, #050505 70%)',
  },
  {
    id: 'hut',
    label: 'Hurry Up Tomorrow',
    icon: hutIcon,
    accent: '#C9A227',
    accentDeep: '#9A7A18',
    accentRgb: '201, 162, 39',
    molten: { c1: '#060409', c2: '#2a1a4a', c3: '#ffedb0', opacity: 0.6, speed: 0.32 },
    bgFallback: 'radial-gradient(ellipse at 50% 40%, #120a22 0%, #050505 70%)',
  },
];

export const DEFAULT_MODE_ID = 'afterhours';

const STORAGE_KEY = 'streamflix_theme_mode';

export function getModeById(id: string | null): EraMode {
  return ERA_MODES.find((m) => m.id === id) ?? ERA_MODES.find((m) => m.id === DEFAULT_MODE_ID)!;
}

export function loadModeId(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_MODE_ID;
  } catch {
    return DEFAULT_MODE_ID;
  }
}

export function saveModeId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // private mode / storage disabled — mode just won't persist
  }
}

/** Write a mode's tokens to <html> as CSS custom properties + data-theme. */
export function applyModeToDocument(mode: EraMode): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode.id);
  root.style.setProperty('--accent', mode.accent);
  root.style.setProperty('--accent-deep', mode.accentDeep);
  root.style.setProperty('--accent-rgb', mode.accentRgb);
  root.style.setProperty('--accent-glow', `rgba(${mode.accentRgb}, 0.4)`);
  root.style.setProperty('--accent-dim', `rgba(${mode.accentRgb}, 0.15)`);
  root.style.setProperty('--molten-c1', mode.molten.c1);
  root.style.setProperty('--molten-c2', mode.molten.c2);
  root.style.setProperty('--molten-c3', mode.molten.c3);
  root.style.setProperty('--molten-opacity', String(mode.molten.opacity));
  root.style.setProperty('--molten-speed', String(mode.molten.speed));
  root.style.setProperty('--bg-fallback', mode.bgFallback);
}
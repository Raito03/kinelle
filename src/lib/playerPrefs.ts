/** Player settings that persist between titles. */

export interface SubtitleStyle {
  /** Percent of the player's own size */
  size: number;
  color: string;
  /** Background opacity, 0 to 1 */
  bg: number;
  /** Line position, percent from the top (90 = near the bottom) */
  line: number;
}

export interface PlayerPrefs {
  /** Seconds per skip back / forward */
  skip: number;
  speed: number;
  volume: number;
  autoNext: boolean;
  subtitle: SubtitleStyle;
  /** Show the provider's own player controls instead of Kinelle's */
  nativeControls: boolean;
  /** Preferred picture height (1080, 720...); 0 = the player's automatic choice */
  quality: number;
}

export type PanelTab = 'speed' | 'subtitles' | 'audio' | 'picture' | 'tools';

export interface Picture {
  fit: '' | 'contain' | 'cover' | 'fill';
  zoom: number;
  brightness: number;
  contrast: number;
  saturate: number;
}

export const DEFAULT_PICTURE: Picture = { fit: '', zoom: 1, brightness: 1, contrast: 1, saturate: 1 };

export type SleepTimer = { kind: 'off' } | { kind: 'at'; at: number } | { kind: 'episode' };

/** "1080p", "4K" */
export function qualityLabel(height: number): string {
  if (height >= 2000) return '4K';
  if (height >= 1400) return '1440p';
  return `${height}p`;
}

export const DEFAULT_PREFS: PlayerPrefs = {
  skip: 10,
  speed: 1,
  volume: 1,
  autoNext: true,
  subtitle: { size: 100, color: '#FFFFFF', bg: 0.5, line: 88 },
  nativeControls: false,
  quality: 0,
};

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
export const SKIPS = [5, 10, 15, 30, 60];
export const SUB_COLORS = ['#FFFFFF', '#FFE45C', '#7DF9FF', '#9CFF8A', '#FF9ECF'];
export const SUB_COLOR_NAMES: Record<string, string> = { '#FFFFFF': 'white', '#FFE45C': 'yellow', '#7DF9FF': 'cyan', '#9CFF8A': 'green', '#FF9ECF': 'pink' };

const KEY = 'kinelle_player_prefs';

export function loadPrefs(): PlayerPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<PlayerPrefs>;
    return { ...DEFAULT_PREFS, ...saved, subtitle: { ...DEFAULT_PREFS.subtitle, ...(saved.subtitle ?? {}) } };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: PlayerPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // not saved; the defaults come back next time
  }
}

/** The next speed up or down the list (VLC's [ and ]). */
export function stepSpeed(current: number, dir: 1 | -1): number {
  if (dir > 0) return SPEEDS.find((s) => s > current + 0.001) ?? SPEEDS[SPEEDS.length - 1];
  return [...SPEEDS].reverse().find((s) => s < current - 0.001) ?? SPEEDS[0];
}

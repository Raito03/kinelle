/**
 * On-device lists of titles: recently opened (newest first, capped) and
 * My List (saved from the detail page). Nothing leaves the device.
 */

export interface SavedTitle {
  /** Path id used by the player and detail routes (TMDB id, or IMDb id as fallback) */
  id: string;
  type: 'movie' | 'tv';
  title: string;
  imdb?: string;
  tmdb?: string;
  season?: number;
  episode?: number;
  /** ms since epoch */
  at: number;
}

const RECENT_KEY = 'kinelle_recent';
const LIST_KEY = 'kinelle_my_list';
const RECENT_MAX = 20;
export const LIBRARY_CHANGED = 'kinelle-library-changed';

function read(key: string): SavedTitle[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value.filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string') : [];
  } catch {
    return [];
  }
}

function write(key: string, items: SavedTitle[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event(LIBRARY_CHANGED));
  } catch {
    // storage blocked: the list just isn't kept
  }
}

const sameTitle = (a: Pick<SavedTitle, 'id' | 'type'>, b: Pick<SavedTitle, 'id' | 'type'>) => a.id === b.id && a.type === b.type;

export const getRecent = (): SavedTitle[] => read(RECENT_KEY);

/** Move a title to the front of Recently opened, remembering the episode. */
export function addRecent(item: Omit<SavedTitle, 'at'>, now = Date.now()): void {
  const rest = getRecent().filter((t) => !sameTitle(t, item));
  write(RECENT_KEY, [{ ...item, at: now }, ...rest].slice(0, RECENT_MAX));
}

/** Take one title out of Recently opened. */
export function removeRecent(item: Pick<SavedTitle, 'id' | 'type'>): void {
  write(RECENT_KEY, getRecent().filter((t) => !sameTitle(t, item)));
}

/** Watch history lives under these keys (see storage.ts); a snapshot lets a removal be undone. */
const HISTORY_KEYS = [RECENT_KEY, 'kinelle_watch_history', 'peachifyProgress', 'kinelle_watched', 'kinelle_recent_searches'] as const;

export type HistorySnapshot = Record<string, string | null>;

export function snapshotHistory(): HistorySnapshot {
  const snap: HistorySnapshot = {};
  for (const key of HISTORY_KEYS) {
    try {
      snap[key] = localStorage.getItem(key);
    } catch {
      snap[key] = null;
    }
  }
  return snap;
}

export function restoreHistory(snap: HistorySnapshot): void {
  try {
    for (const key of HISTORY_KEYS) {
      if (snap[key] == null) localStorage.removeItem(key);
      else localStorage.setItem(key, snap[key]);
    }
  } catch {
    // storage blocked: nothing was removed either
  }
  window.dispatchEvent(new Event(LIBRARY_CHANGED));
}

export function clearRecent(): void {
  write(RECENT_KEY, []);
}

export const getMyList = (): SavedTitle[] => read(LIST_KEY);

export const isInMyList = (item: Pick<SavedTitle, 'id' | 'type'>): boolean => getMyList().some((t) => sameTitle(t, item));

/** Add or remove; returns whether the title is now in My List. */
export function toggleMyList(item: Omit<SavedTitle, 'at'>, now = Date.now()): boolean {
  const list = getMyList();
  if (list.some((t) => sameTitle(t, item))) {
    write(LIST_KEY, list.filter((t) => !sameTitle(t, item)));
    return false;
  }
  write(LIST_KEY, [{ ...item, at: now }, ...list]);
  return true;
}

/** Poster by IMDb id from Cinemeta's image host, or '' when there is no IMDb id. */
export function posterFor(imdb?: string): string {
  return imdb && /^tt\d+$/.test(imdb) ? `https://images.metahub.space/poster/small/${imdb}/img` : '';
}

/** "just now", "5 min ago", "3 h ago", "2 days ago" */
export function timeAgo(at: number, now = Date.now()): string {
  const min = Math.floor((now - at) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

/** Player/detail query string for a saved title. */
export function titleQuery(t: SavedTitle): string {
  const p = new URLSearchParams({ title: t.title });
  if (t.imdb) p.set('imdb', t.imdb);
  if (t.tmdb) p.set('tmdb', t.tmdb);
  if (t.type === 'tv' && t.season) p.set('season', String(t.season));
  if (t.type === 'tv' && t.episode) p.set('episode', String(t.episode));
  return p.toString();
}

/**
 * Episodes marked as watched, kept on the device. Marked automatically when an
 * episode plays to its end (or past 90%), and by hand from the detail screen.
 */
const KEY = 'kinelle_watched';

type Store = Record<string, string[]>;

function read(): Store {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

function write(store: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // storage blocked: marks just aren't kept
  }
}

/** One id per show, whichever of the ids the page happens to have. */
export const watchedKey = (imdb: string | null | undefined, tmdb: string | null | undefined, mediaId?: string): string =>
  imdb || tmdb || mediaId || '';

const tag = (season: number, episode: number) => `${season}:${episode}`;

export function getWatched(key: string): Set<string> {
  return new Set(key ? read()[key] ?? [] : []);
}

export const isWatched = (key: string, season: number, episode: number): boolean => getWatched(key).has(tag(season, episode));

export function markWatched(key: string, season: number, episode: number): void {
  if (!key) return;
  const store = read();
  const list = new Set(store[key] ?? []);
  if (list.has(tag(season, episode))) return;
  list.add(tag(season, episode));
  write({ ...store, [key]: [...list] });
}

/** Flip one episode; returns whether it is now marked. */
export function toggleWatched(key: string, season: number, episode: number): boolean {
  if (!key) return false;
  const store = read();
  const list = new Set(store[key] ?? []);
  const t = tag(season, episode);
  const now = !list.delete(t);
  if (now) list.add(t);
  const next = { ...store, [key]: [...list] };
  if (!list.size) delete next[key];
  write(next);
  return now;
}

/** Mark a whole list of episodes at once, or clear them. */
export function setSeasonWatched(key: string, season: number, episodes: number[], on: boolean): void {
  if (!key) return;
  const store = read();
  const list = new Set(store[key] ?? []);
  for (const e of episodes) {
    if (on) list.add(tag(season, e));
    else list.delete(tag(season, e));
  }
  const next = { ...store, [key]: [...list] };
  if (!list.size) delete next[key];
  write(next);
}

export function clearWatched(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}

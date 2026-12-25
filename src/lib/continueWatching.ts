import { FINISHED_SHARE, getPeachifyProgress } from './storage';
import { getRecent, type SavedTitle } from './library';
import { nextEpisodeOf, type SeasonMap } from './details';

export interface ContinueEntry {
  tmdbId: string;
  type: 'movie' | 'tv';
  title: string;
  /** Poster or backdrop URL, if known */
  image: string;
  season?: number;
  episode?: number;
  watched: number;
  duration: number;
  percent: number;
  updated: number;
  /** Set when the saved episode is finished and this entry points at the one after it */
  upNext?: boolean;
}

/** Past this a show's episode counts as finished */
export const FINISHED_AT = 90;

function imageOf(path?: string, size = 'w500'): string {
  if (!path) return '';
  return /^https?:/.test(path) ? path : `https://image.tmdb.org/t/p/${size}${path}`;
}

/** Titles with real progress (from players or the bridge), newest first; finished ones left out. */
export function getContinueEntries(): ContinueEntry[] {
  return Object.entries(getPeachifyProgress())
    .filter(([, e]) => e && e.progress && Number(e.progress.duration) > 0 && Number.isFinite(Number(e.progress.watched)))
    .map(([key, e]) => {
      // The TMDB id: the entry's own, else the key without its kind ("tv-278")
      const tmdbId = Number.isFinite(Number(e.id)) && Number(e.id) > 0 ? String(e.id) : key.replace(/^(movie|tv)-/, '');
      const season = e.type === 'tv' ? Number(e.season ?? e.last_season_watched) || undefined : undefined;
      const episode = e.type === 'tv' ? Number(e.episode ?? e.last_episode_watched) || undefined : undefined;
      const percent = Math.min(100, Math.max(0, (e.progress.watched / e.progress.duration) * 100));
      return {
        tmdbId,
        type: e.type,
        title: e.title || 'Untitled',
        image: imageOf(e.poster_path) || imageOf(e.backdrop_path, 'w780'),
        season,
        episode,
        watched: e.progress.watched,
        duration: e.progress.duration,
        percent,
        updated: e.last_updated || 0,
      };
    })
    .filter((e) => e.percent < 97 || e.type === 'tv')
    .sort((a, b) => b.updated - a.updated)
    // An older plain-id key and its typed key can both hold one title: keep the newest
    .filter((e, i, all) => all.findIndex((o) => o.type === e.type && o.tmdbId === e.tmdbId) === i);
}

/** Player link that resumes the entry (episode and time). */
export function continueLink(e: ContinueEntry, imdb?: string): string {
  const p = new URLSearchParams();
  p.set('title', e.title);
  if (imdb) p.set('imdb', imdb);
  p.set('tmdb', e.tmdbId);
  if (e.season) p.set('season', String(e.season));
  if (e.episode) p.set('episode', String(e.episode));
  if (e.watched > 0 && e.percent < FINISHED_SHARE * 100) p.set('startAt', String(Math.floor(e.watched)));
  return `/watch/${e.type}/${e.tmdbId}?${p.toString()}`;
}

/** The IMDb id for a TMDB id, from Recently opened (progress entries don't carry it). */
export function imdbFor(tmdbId: string, recent: SavedTitle[] = getRecent()): string | undefined {
  return recent.find((t) => (t.tmdb ?? t.id) === tmdbId)?.imdb;
}

/** Where to pick a show back up: the last episode opened, from Recently opened. */
export function lastEpisodeOf(id: string, recent: SavedTitle[] = getRecent()): { season: number; episode: number } | null {
  const t = recent.find((r) => r.type === 'tv' && (r.id === id || r.tmdb === id) && r.episode);
  return t?.episode ? { season: t.season ?? 1, episode: t.episode } : null;
}

/** Show entries whose episode is finished, as the next episode (or dropped after the finale). */
export function withUpNext(entries: ContinueEntry[], seasonsOf: (tmdbId: string) => SeasonMap | null | undefined): ContinueEntry[] {
  const out: ContinueEntry[] = [];
  for (const e of entries) {
    if (e.type !== 'tv' || !e.episode || e.percent < FINISHED_AT) {
      out.push(e);
      continue;
    }
    const season = e.season ?? 1;
    const seasons = seasonsOf(e.tmdbId);
    const next = seasons ? nextEpisodeOf(seasons, season, e.episode) : { season, episode: e.episode + 1 };
    // A finished final episode has nothing to continue
    if (next) out.push({ ...e, season: next.season, episode: next.episode, watched: 0, percent: 0, upNext: true });
  }
  return out;
}

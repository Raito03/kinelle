/**
 * Browse rows for the home screen, from Stremio's keyless Cinemeta catalogs:
 * what's popular, what's top rated, and a few genres. Nothing is sent about the
 * viewer; the lists are the same for everyone.
 */
import type { SearchResult } from '../types/api';
import { corsFetch } from './fetcher';
import { toSearchResult, type CinemetaMeta } from './cinemeta';

const BASE_URL = 'https://v3-cinemeta.strem.io';

export type DiscoverKind = 'movie' | 'series';
export type DiscoverSort = 'top' | 'imdbRating';

export interface DiscoverRow {
  id: string;
  heading: string;
  kind: DiscoverKind;
  sort: DiscoverSort;
  genre?: string;
}

/** Rows loaded straight away */
export const MAIN_ROWS: DiscoverRow[] = [
  { id: 'popular-movie', heading: 'Popular movies', kind: 'movie', sort: 'top' },
  { id: 'popular-series', heading: 'Popular series', kind: 'series', sort: 'top' },
  { id: 'rated-movie', heading: 'Top rated movies', kind: 'movie', sort: 'imdbRating' },
  { id: 'rated-series', heading: 'Top rated series', kind: 'series', sort: 'imdbRating' },
];

/** Rows loaded once scrolled near */
export const GENRE_ROWS: DiscoverRow[] = [
  ['Action', 'movie'],
  ['Comedy', 'movie'],
  ['Horror', 'movie'],
  ['Sci-Fi', 'movie'],
  ['Animation', 'movie'],
  ['Drama', 'series'],
  ['Crime', 'series'],
].map(([genre, kind]) => ({
  id: `genre-${kind}-${genre}`,
  heading: `${genre} ${kind === 'movie' ? 'movies' : 'series'}`,
  kind: kind as DiscoverKind,
  sort: 'top' as DiscoverSort,
  genre,
}));

export function catalogUrl(row: Pick<DiscoverRow, 'kind' | 'sort' | 'genre'>): string {
  const extra = row.genre ? `/genre=${encodeURIComponent(row.genre)}` : '';
  return `${BASE_URL}/catalog/${row.kind}/${row.sort}${extra}.json`;
}

export function toRowResults(metas: CinemetaMeta[], kind: DiscoverKind, max = 20): SearchResult[] {
  const seen = new Set<string>();
  const out: SearchResult[] = [];
  for (const m of metas) {
    const r = toSearchResult(m, kind);
    if (!r.imdbId || !r.poster || seen.has(r.imdbId)) continue;
    seen.add(r.imdbId);
    out.push(r);
    if (out.length >= max) break;
  }
  return out;
}

const cache = new Map<string, Promise<SearchResult[]>>();

/** One row's titles; an empty list when the catalog can't be reached. Kept for the session. */
export function loadRow(row: DiscoverRow): Promise<SearchResult[]> {
  const hit = cache.get(row.id);
  if (hit) return hit;
  const p = (async () => {
    try {
      const res = await corsFetch(catalogUrl(row));
      const data: { metas?: CinemetaMeta[] } = await res.json();
      return toRowResults(data.metas ?? [], row.kind);
    } catch {
      return [];
    }
  })();
  cache.set(row.id, p);
  // A failure shouldn't stick: try again next visit
  void p.then((r) => { if (!r.length) cache.delete(row.id); });
  return p;
}

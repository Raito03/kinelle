/**
 * Keyless search source (Stremio's public Cinemeta catalog), asked alongside
 * IMDbOT. Search results carry IMDb ids and media type; the TMDB id the players
 * need comes from the per-title meta lookup.
 */
import type { SearchResult } from '../types/api';
import { corsFetch } from './fetcher';

const BASE_URL = 'https://v3-cinemeta.strem.io';

type CinemetaType = 'movie' | 'series';

export interface CinemetaMeta {
  imdb_id?: string;
  id?: string;
  name?: string;
  releaseInfo?: string;
  poster?: string;
  moviedb_id?: number | string;
}

export function toSearchResult(meta: CinemetaMeta, type: CinemetaType): SearchResult {
  const imdbId = meta.imdb_id || meta.id || '';
  return {
    title: meta.name || 'Unknown Title',
    year: meta.releaseInfo?.slice(0, 4) || null,
    imdbId,
    poster: meta.poster || '',
    actors: '',
    rank: 0,
    url: '',
    mediaType: type === 'series' ? 'tv' : 'movie',
  };
}

/** Interleave two ranked lists so the best movie and best series both rank high. */
export function interleave<T>(a: T[], b: T[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
}

async function searchCatalog(type: CinemetaType, query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const res = await corsFetch(
    `${BASE_URL}/catalog/${type}/top/search=${encodeURIComponent(query)}.json`,
    signal ? { signal } : undefined
  );
  const data: { metas?: CinemetaMeta[] } = await res.json();
  return (data.metas ?? []).slice(0, 12).map((m) => toSearchResult(m, type)).filter((r) => r.imdbId);
}

export async function searchCinemeta(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const [movies, series] = await Promise.allSettled([
    searchCatalog('movie', query, signal),
    searchCatalog('series', query, signal),
  ]);
  // Both failing is a network problem the caller should hear about
  if (movies.status === 'rejected' && series.status === 'rejected') throw movies.reason;
  return interleave(movies.status === 'fulfilled' ? movies.value : [], series.status === 'fulfilled' ? series.value : []);
}

async function getMeta(type: CinemetaType, imdbId: string, signal?: AbortSignal): Promise<CinemetaMeta | null> {
  try {
    const res = await corsFetch(
      `${BASE_URL}/meta/${type}/${encodeURIComponent(imdbId)}.json`,
      signal ? { signal } : undefined
    );
    const data: { meta?: CinemetaMeta } = await res.json();
    return data.meta?.name ? data.meta : null;
  } catch {
    return null;
  }
}

/**
 * The card for an IMDb id whose kind is unknown. Cinemeta answers a series id
 * asked as a movie with a bare stub, so the one with a TMDB id wins.
 */
export async function getCinemetaResult(imdbId: string, signal?: AbortSignal): Promise<SearchResult | null> {
  const [series, movie] = await Promise.all([getMeta('series', imdbId, signal), getMeta('movie', imdbId, signal)]);
  if (series && (series.moviedb_id || !movie?.moviedb_id)) return toSearchResult(series, 'series');
  return movie ? toSearchResult(movie, 'movie') : null;
}

/** TMDB id for an IMDb id, or '' if unknown. */
export async function getTmdbIdFromCinemeta(imdbId: string, mediaType: 'movie' | 'tv'): Promise<string> {
  try {
    const type: CinemetaType = mediaType === 'tv' ? 'series' : 'movie';
    const res = await corsFetch(`${BASE_URL}/meta/${type}/${encodeURIComponent(imdbId)}.json`);
    const data: { meta?: CinemetaMeta } = await res.json();
    return data.meta?.moviedb_id ? String(data.meta.moviedb_id) : '';
  } catch {
    return '';
  }
}

/** The detail-screen route for a title, with the ids the player needs. */
export function detailPath(t: { title: string; imdbId: string; tmdb?: string; mediaType: 'movie' | 'tv' }): string {
  const params = new URLSearchParams({ title: t.title });
  if (t.imdbId) params.set('imdb', t.imdbId);
  if (t.tmdb) params.set('tmdb', t.tmdb);
  return `/detail/${t.mediaType}/${t.tmdb || t.imdbId}?${params.toString()}`;
}

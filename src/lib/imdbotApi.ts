import type { IMDbSearchResponse, JustWatchResponse, SearchResult } from '../types/api';
import { corsFetch } from './fetcher';
import { searchCinemeta } from './cinemeta';
import { matchScore, mergeResults } from './searchMerge';
import { searchWikidata } from './wikidata';

const BASE_URL = 'https://imdb.iamidiotareyoutoo.com';

const SOURCE_TIMEOUT_MS = 8000;

/** A source that is slow or fails counts as having found nothing. */
function withinTimeout(source: Promise<SearchResult[]>): Promise<SearchResult[]> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve([]), SOURCE_TIMEOUT_MS);
    source
      .catch((): SearchResult[] => [])
      .then((results) => {
        clearTimeout(timer);
        resolve(results);
      });
  });
}

/**
 * Every source at once, merged. None is complete on its own: /justwatch always
 * returns something, even when the title wanted is not in it.
 */
export async function searchTitles(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  if (!query.trim()) return [];

  const lists = await Promise.all([
    withinTimeout(searchViaImdb(query, signal)),
    withinTimeout(searchViaJustWatch(query, signal)),
    withinTimeout(searchCinemeta(query, signal)),
  ]);
  const results = mergeResults(lists, query);

  // Nothing fits the query: it may be a name the sources don't know
  if (signal?.aborted || query.trim().length < 3 || results.some((r) => matchScore(r.title, query) < 3)) {
    return results;
  }
  const byOtherName = await withinTimeout(searchWikidata(query, signal));
  // First, since their Wikidata names matched even though the shown titles differ
  return byOtherName.length ? mergeResults([[...byOtherName, ...results]], query) : results;
}

async function searchViaImdb(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const res = await corsFetch(
    `${BASE_URL}/search?q=${encodeURIComponent(query)}`,
    signal ? { signal } : undefined
  );

  const data: IMDbSearchResponse = await res.json();
  if (!data.ok || !data.description) return [];

  return data.description.map((item) => ({
    title: item['#TITLE'] || 'Unknown Title',
    year: item['#YEAR'] ?? null,
    imdbId: item['#IMDB_ID'] || '',
    poster: item['#IMG_POSTER'] || getPosterUrl(item['#IMDB_ID']),
    actors: item['#ACTORS'] || '',
    rank: item['#RANK'] || 0,
    url: item['#IMDB_URL'] || '',
  }));
}

async function searchViaJustWatch(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  try {
    const res = await corsFetch(
      `${BASE_URL}/justwatch?q=${encodeURIComponent(query)}`,
      signal ? { signal } : undefined
    );

    const data: JustWatchResponse = await res.json();

    if (!data.ok || !data.description) {
      return [];
    }

    return data.description.map((item) => ({
      title: item.title || 'Unknown Title',
      year: item.year ?? null,
      imdbId: item.imdbId || '',
      poster: item.photo_url?.[0] || '',
      actors: '',
      rank: 0,
      url: item.url || '',
      mediaType: item.type === 'SHOW' ? ('tv' as const) : ('movie' as const),
    }));
  } catch {
    return [];
  }
}

export async function getStreamingInfo(title: string): Promise<JustWatchResponse> {
  // Don't pass &L= — the locale filter causes the API to exclude newer/unreleased titles
  // that haven't been assigned streaming regions yet
  const res = await corsFetch(
    `${BASE_URL}/justwatch?q=${encodeURIComponent(title)}`
  );
  return res.json();
}

export function getPosterUrl(imdbId: string, width?: number, height?: number): string {
  const params = new URLSearchParams();
  if (width) params.set('w', String(width));
  if (height) params.set('h', String(height));
  const qs = params.toString();
  return `${BASE_URL}/photo/${imdbId}${qs ? '?' + qs : ''}`;
}

export function getTrailerUrl(imdbId: string): string {
  return `${BASE_URL}/media/${imdbId}`;
}

export async function searchByImdbId(imdbId: string): Promise<SearchResult | null> {
  const res = await corsFetch(`${BASE_URL}/search?tt=${imdbId}`);
  const data: IMDbSearchResponse = await res.json();

  if (!data.ok || !data.description || data.description.length === 0) {
    return null;
  }

  const item = data.description[0];
  return {
    title: item['#TITLE'] || 'Unknown Title',
    year: item['#YEAR'] ?? null,
    imdbId: item['#IMDB_ID'] || imdbId,
    poster: item['#IMG_POSTER'] || getPosterUrl(imdbId),
    actors: item['#ACTORS'] || '',
    rank: item['#RANK'] || 0,
    url: item['#IMDB_URL'] || '',
  };
}

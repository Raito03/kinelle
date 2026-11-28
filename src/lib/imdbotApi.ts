import type { IMDbSearchResponse, JustWatchResponse, SearchResult } from '../types/api';
import { corsFetch } from './fetcher';
import { searchCinemeta } from './cinemeta';

const BASE_URL = 'https://imdb.iamidiotareyoutoo.com';

export async function searchTitles(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  if (!query.trim()) return [];

  try {
    const res = await corsFetch(
      `${BASE_URL}/search?q=${encodeURIComponent(query)}`,
      signal ? { signal } : undefined
    );

    const data: IMDbSearchResponse = await res.json();

    if (data.ok && data.description && data.description.length > 0) {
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
  } catch {
    // /search API failed, fall through to /justwatch
  }

  // Fallback: use /justwatch API
  const viaJustWatch = await searchViaJustWatch(query, signal);
  if (viaJustWatch.length > 0 || signal?.aborted) return viaJustWatch;

  // Backup source on a different service, for when IMDbOT is down
  return searchCinemeta(query, signal);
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

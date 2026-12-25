/** Title details for the detail screen, from the keyless Cinemeta catalog. */
import { corsFetch } from './fetcher';

export interface TitleDetails {
  description: string;
  genres: string[];
  cast: string[];
  director: string[];
  runtime: string;
  rating: string;
  year: string;
  poster: string;
  backdrop: string;
  /** YouTube video id of the first trailer, or '' */
  trailerId: string;
}

interface Meta {
  name?: string;
  description?: string;
  genres?: string[];
  genre?: string[];
  cast?: string[];
  director?: string[] | null;
  runtime?: string;
  imdbRating?: string;
  releaseInfo?: string;
  poster?: string;
  background?: string;
  trailers?: { source?: string; type?: string }[];
}

const YOUTUBE_ID = /^[\w-]{11}$/;

export function toDetails(meta: Meta): TitleDetails {
  const trailer = meta.trailers?.find((t) => t.source && YOUTUBE_ID.test(t.source));
  return {
    description: meta.description ?? '',
    genres: (meta.genres ?? meta.genre ?? []).slice(0, 4),
    cast: (meta.cast ?? []).slice(0, 8),
    director: (meta.director ?? []).slice(0, 2),
    runtime: meta.runtime ?? '',
    rating: meta.imdbRating ?? '',
    year: meta.releaseInfo ?? '',
    poster: meta.poster ?? '',
    backdrop: meta.background ?? '',
    trailerId: trailer?.source ?? '',
  };
}

export async function getTitleDetails(imdbId: string, mediaType: 'movie' | 'tv'): Promise<TitleDetails | null> {
  if (!/^tt\d+$/.test(imdbId)) return null;
  try {
    const type = mediaType === 'tv' ? 'series' : 'movie';
    const res = await corsFetch(`https://v3-cinemeta.strem.io/meta/${type}/${imdbId}.json`);
    const data: { meta?: Meta } = await res.json();
    return data.meta?.name ? toDetails(data.meta) : null;
  } catch {
    return null;
  }
}

/** Synopsis card border colour, by the first genre we have a mood for. */
const GENRE_COLOURS: [RegExp, string][] = [
  [/horror|thriller|crime/i, '#c1121f'],
  [/sci-?fi|science/i, '#3fd0ff'],
  [/fantasy|mystery/i, '#a855f7'],
  [/comedy|family|animation/i, '#f2c230'],
  [/romance/i, '#ff5c8a'],
  [/action|adventure|war|western/i, '#ff7a29'],
  [/drama|biography|history|documentary/i, '#c9a227'],
];

export function genreColour(genres: string[]): string {
  for (const genre of genres) {
    const hit = GENRE_COLOURS.find(([pattern]) => pattern.test(genre));
    if (hit) return hit[1];
  }
  return 'rgba(255, 255, 255, 0.25)';
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

export interface EpisodeInfo {
  episode: number;
  name: string;
}

/** Season number → its episodes in order. Specials (season 0) are left out. */
export type SeasonMap = Map<number, EpisodeInfo[]>;

export function toSeasons(videos: { season?: number; episode?: number; number?: number; name?: string; title?: string }[]): SeasonMap {
  const seasons: SeasonMap = new Map();
  for (const v of videos) {
    const season = Number(v.season);
    const episode = Number(v.episode ?? v.number);
    if (!Number.isInteger(season) || season < 1 || !Number.isInteger(episode) || episode < 1) continue;
    const list = seasons.get(season) ?? [];
    if (!list.some((e) => e.episode === episode)) list.push({ episode, name: (v.name ?? v.title ?? '').trim() });
    seasons.set(season, list);
  }
  for (const list of seasons.values()) list.sort((a, b) => a.episode - b.episode);
  return new Map([...seasons.entries()].sort(([a], [b]) => a - b));
}

/** Real seasons and episode titles for a series, or null when unknown. */
export async function getSeasons(imdbId: string): Promise<SeasonMap | null> {
  if (!/^tt\d+$/.test(imdbId)) return null;
  try {
    const res = await corsFetch(`https://v3-cinemeta.strem.io/meta/series/${imdbId}.json`);
    const data: { meta?: { videos?: Parameters<typeof toSeasons>[0] } } = await res.json();
    const seasons = toSeasons(data.meta?.videos ?? []);
    return seasons.size ? seasons : null;
  } catch {
    return null;
  }
}

/** The episode after this one, rolling into the next season; null after the last one. */
export function nextEpisodeOf(seasons: SeasonMap, season: number, episode: number): { season: number; episode: number } | null {
  const list = seasons.get(season);
  const later = list?.find((e) => e.episode > episode);
  if (later) return { season, episode: later.episode };
  for (const [n, eps] of seasons) {
    if (n > season && eps.length) return { season: n, episode: eps[0].episode };
  }
  return null;
}

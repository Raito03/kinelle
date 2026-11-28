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

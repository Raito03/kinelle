import type { MediaDataPayload, PlayerEventPayload } from '../types/api';
import { savePeachifyProgress } from './storage';

/**
 * Unified progress-message normalizer.
 *
 * Different embed providers send watch-progress postMessage events in
 * slightly different formats. This module detects and normalizes them all
 * into the app's internal MediaDataPayload shape, then persists to
 * localStorage (which drives the Continue Watching page).
 *
 * Known provider protocols:
 *  - Peachify (peachify.top):      object, data keyed by tmdbId
 *  - Viduki (www.viduki.net):      object, data keyed by tmdbId (same as Peachify)
 *  - Videasy (player.videasy.to):  JSON-STRING payload, keyed by "{mediaType}-{tmdbId}"
 */

export interface ProgressParseResult {
  type: 'MEDIA_DATA' | 'PLAYER_EVENT' | null;
  mediaData?: MediaDataPayload;
  playerEvent?: PlayerEventPayload;
}

function parseStringPayload(raw: string): Record<string, unknown> | null {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Strip the TMDB image base from a full URL so the stored value is a path-only.
 * e.g. "https://image.tmdb.org/t/p/w300/abc.jpg" -> "/abc.jpg"
 * Leaves other inputs (already path-only, non-TMDB URLs) untouched.
 */
function stripTmdbBase(url: string): string {
  const m = url.match(/^https?:\/\/image\.tmdb\.org\/t\/p\/[^/]+(.*)$/);
  return m ? m[1] : url;
}

/**
 * Parse a single inbound postMessage event into a normalized result.
 * Returns null if the message is not a progress message.
 */
export function parseProgressMessage(rawData: unknown): ProgressParseResult | null {
  // --- Step 1: unwrap JSON-string payloads (Videasy sends strings) ---
  let msg: Record<string, unknown> | null = null;
  if (typeof rawData === 'string') {
    msg = parseStringPayload(rawData);
  } else if (typeof rawData === 'object' && rawData !== null) {
    msg = rawData as Record<string, unknown>;
  }
  if (!msg || typeof msg !== 'object') return null;

  const type = msg.type;
  if (type !== 'MEDIA_DATA' && type !== 'PLAYER_EVENT') return null;

  // --- Step 2: normalize the data payload ---
  let data = msg.data;

  // Videasy: MEDIA_DATA data is itself a JSON string
  if (typeof data === 'string') {
    const parsed = parseStringPayload(data);
    if (parsed) data = parsed;
  }

  if (type === 'MEDIA_DATA') {
    const mediaData = normalizeMediaData(data);
    if (mediaData) return { type: 'MEDIA_DATA', mediaData };
    return null;
  }

  if (type === 'PLAYER_EVENT') {
    const playerEvent = normalizePlayerEvent(data);
    if (playerEvent) return { type: 'PLAYER_EVENT', playerEvent };
    return null;
  }

  return null;
}

function normalizeMediaData(data: unknown): MediaDataPayload | null {
  if (!data || typeof data !== 'object') return null;

  // Case A: map keyed by tmdbId (Peachify / VidLove)
  //   { "550": { id, type, title, poster_path, progress, ... } }
  const map = data as Record<string, unknown>;
  const keys = Object.keys(map);

  // Case B: single-entry object (VidLove)
  //   { id, type, title, poster_path, progress, ... }
  const looksLikeEntry =
    map.id !== undefined &&
    typeof map.id === 'number' &&
    map.type !== undefined;

  if (looksLikeEntry) {
    const kind = map.type === 'tv' || map.mediaType === 'tv' ? 'tv' : map.type === 'movie' ? 'movie' : null;
    return { [kind ? `${kind}-${map.id}` : String(map.id)]: map as MediaDataPayload[string] };
  }

  // Case A: iterate the map, converting keys that use "{mediaType}-{tmdbId}"
  // (Videasy) into "{kind}-{tmdbId}" keys.
  const result: MediaDataPayload = {};
  for (const rawKey of keys) {
    const entry = map[rawKey];
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;

    // Normalize key: "movie-278" -> "278", or "tv-123" -> "123"
    let key = rawKey;
    const hyphenMatch = rawKey.match(/^(?:movie|tv|anime)-(\d+)$/);
    if (hyphenMatch) key = hyphenMatch[1];

    // Prefer the numeric id if present
    if (typeof e.id === 'number') key = String(e.id);
    // Keyed by kind too: a film and a show can share a TMDB id
    const kind = e.type === 'tv' || e.mediaType === 'tv' ? 'tv' : e.type === 'movie' || e.mediaType === 'movie' ? 'movie' : null;
    if (kind) key = `${kind}-${key.replace(/^(movie|tv|anime)-/, '')}`;

    // Videasy uses "mediaType"; Peachify/VidLove use "type". Normalize.
    if (e.mediaType && !e.type) {
      (e as MediaDataPayload[string]).type = e.mediaType as 'movie' | 'tv';
    }

    // Videasy sends "poster" and "background" but type expects "poster_path" and "backdrop_path"
    // Videasy also sends FULL TMDB URLs while poster_path/backdrop_path convention is path-only.
    // Strip the TMDB base so the page can prepend the size it wants (w500, w780, original).
    if (e.poster && !e.poster_path) {
      (e as MediaDataPayload[string]).poster_path = stripTmdbBase(e.poster as string);
    }
    if (e.background && !e.backdrop_path) {
      (e as MediaDataPayload[string]).backdrop_path = stripTmdbBase(e.background as string);
    }

    // Videasy TV sends last_season_watched/last_episode_watched but code expects season/episode.
    if (e.type === 'tv' || e.mediaType === 'tv') {
      if (e.last_season_watched && !e.season) {
        (e as MediaDataPayload[string]).season = e.last_season_watched as number;
      }
      if (e.last_episode_watched && !e.episode) {
        (e as MediaDataPayload[string]).episode = e.last_episode_watched as number;
      }
    }

    result[key] = e as MediaDataPayload[string];
  }
  return result;
}

function normalizePlayerEvent(data: unknown): PlayerEventPayload | null {
  if (!data || typeof data !== 'object') return null;
  const e = data as Record<string, unknown>;

  const event = e.event as PlayerEventPayload['event'] | undefined;
  if (!event) return null;

  const payload: PlayerEventPayload = {
    event,
    // Videasy uses "timestamp"; Peachify/VidLove use "currentTime"
    currentTime: (e.currentTime as number) ?? (e.timestamp as number) ?? 0,
    duration: (e.duration as number) ?? 0,
    tmdbId: (e.tmdbId as number) ?? (e.mtmdbId as number) ?? (e.id as number) ?? 0,
    mediaType: (e.mediaType as 'movie' | 'tv') ?? (e.type as 'movie' | 'tv'),
    season: e.season as number | undefined,
    episode: e.episode as number | undefined,
  };

  return payload;
}

/**
 * Handle an inbound message event: parse it, and if it's a MEDIA_DATA
 * payload, persist it to localStorage.
 */
// Dedup cache: skip localStorage write if data unchanged since last save
let lastSavedJson = '';

export function handleProgressMessage(rawData: unknown): boolean {
  const result = parseProgressMessage(rawData);
  if (!result) return false;

  if (result.type === 'MEDIA_DATA' && result.mediaData) {
    // Skip if identical to last save (player broadcasts MEDIA_DATA every ~1-2s)
    const json = JSON.stringify(result.mediaData);
    // (not when the saved progress was cleared since: Clear History, then the same message)
    if (json === lastSavedJson && localStorage.getItem('peachifyProgress') !== null) return true;
    lastSavedJson = json;
    savePeachifyProgress(result.mediaData);
    return true;
  }
  return false;
}

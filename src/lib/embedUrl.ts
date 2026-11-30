import { buildPlayerUrl, EMBED_SERVERS } from './peachify';

/**
 * The iframe address for a title on a server: the right id for the server
 * (some take IMDb ids), plus player options passed through from the page's
 * own query string, in the order the players expect.
 */
const PEACHIFY_QUERY_KEY_ORDER = [
  // Spec order
  'dub',
  'audio',
  'sub',
  'subtitle',
  'quality',
  'q',
  'server',
  'api',
  'startAt',
  'progress',
  't',
  'autoNext',
  'showNextBtn',
  'showAutoNextButton',
  'nextEpisodeButton',
  'accent',
  'autoPlay',
  // Hide UI controls
  'pip',
  'cast',
  'fullscreen',
  'volume',
  'servers',
  'captions',
  'play',
  'rewind',
  'forwa',
  'settings',
] as const;

const PEACHIFY_ALLOWED_QUERY_KEYS = new Set<string>([
  ...PEACHIFY_QUERY_KEY_ORDER,
  // Aliases mentioned in spec
  'hide',
  'hideUi',
]);

export function buildPeachifyIframeSrc(args: {
  baseUrl: string;
  startAt?: number;
}): string {
  const url = new URL(args.baseUrl, window.location.origin);

  // Collect from current page URL
  const pageParams = new URLSearchParams(window.location.search);

  // Only append allowed keys, with deterministic key order (per spec)
  const orderedPairs: Array<[string, string]> = [];
  for (const key of PEACHIFY_QUERY_KEY_ORDER) {
    if (!PEACHIFY_ALLOWED_QUERY_KEYS.has(key)) continue;
    // The resume point comes from the player page, never from the address bar
    if (key === 'startAt') {
      if (args.startAt && args.startAt > 0) orderedPairs.push(['startAt', String(args.startAt)]);
      continue;
    }
    const value = pageParams.get(key);
    if (value !== null) orderedPairs.push([key, value]);
    // also accept common alias spellings
    if (key === 'quality' && pageParams.has('q')) {
      const qv = pageParams.get('q');
      if (qv !== null) orderedPairs.push(['q', qv]);
    }
  }

  // Additionally include `hide` (boolean-like) if present.
  const hideValue = pageParams.get('hide');
  if (hideValue !== null) orderedPairs.push(['hide', hideValue]);

  const appendParams = orderedPairs
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

  if (!appendParams) return args.baseUrl;

  const joinChar = url.search ? '&' : '?';
  return `${args.baseUrl}${joinChar}${appendParams}`;
}


/** Servers that accept IMDb ids (tt...); the rest need TMDB ids */
const IMDB_SERVERS = ['peachify', '111movies', '2embed'];

export function embedUrl(args: {
  serverIndex: number;
  mediaId: string;
  tmdbId?: string;
  imdbId?: string;
  mediaType: 'movie' | 'tv';
  season: number;
  episode: number;
  startAt: number;
}): string {
  const server = EMBED_SERVERS[args.serverIndex] ?? EMBED_SERVERS[0];
  const id = IMDB_SERVERS.includes(server.id) && args.imdbId ? args.imdbId : args.tmdbId || args.mediaId;
  const baseUrl = buildPlayerUrl(id, args.mediaType, args.serverIndex, args.season, args.episode);
  return buildPeachifyIframeSrc({ baseUrl, startAt: args.startAt });
}

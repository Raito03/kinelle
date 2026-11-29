export interface EmbedServer {
  id: string;
  label: string;
  buildMovieUrl: (id: string | number) => string;
  buildTvUrl: (id: string | number, season: number, episode: number) => string;
  origin: string;
  /**
   * Its video requests (manifests, segments) are recognisable, checked on the
   * Android emulator, so the app can tell a stuck player and switch by itself.
   */
  videoSignal?: boolean;
  /** Ads seen in the longer ad test on the Android emulator; absent = not tested */
  ads?: AdLevel;
}

/**
 * From the 2-minute ad test on the Android phone emulator (10 taps on the
 * player, 2026-11-29): ad requests the app blocked. low: 5 or fewer;
 * some: 6 to 30; heavy: more than 30, or any popup or redirect attempt.
 */
export type AdLevel = 'low' | 'some' | 'heavy';

export const AD_LABELS: Record<AdLevel, string> = { low: 'Few ads', some: 'Some ads', heavy: 'Many ads' };

// Order = menu order, and auto-fallback walks it top to bottom. Last checked in
// desktop Chrome on 2026-11-28:
//   played:            Videasy, Viduki 1-4, VidSrc, 2Embed (opens many ad tabs)
//   did not play:      111Movies (stuck fetching), Peachify (refused to connect)
//   removed, DNS dead: VidLove, VidSrc 2
// Watch progress for Continue Watching comes from Viduki 1-2's MEDIA_DATA;
// Videasy sends none.
export const EMBED_SERVERS: EmbedServer[] = [
  {
    id: 'videasy',
    label: 'Videasy',
    // videasy.xyz embed API (TMDB IDs only). The old player.videasy.to host
    // stopped resolving in Nov 2026. This host does not send watch-progress
    // postMessages, so Continue Watching only records progress from
    // Peachify / VidLove / 111Movies.
    origin: 'https://videasy.xyz',
    buildMovieUrl: (id) => `https://videasy.xyz/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://videasy.xyz/embed/tv/${id}/${s}/${e}`,
    ads: 'heavy',
    videoSignal: true,
  },
  {
    id: 'viduki-1',
    label: 'Viduki (Multi Server)',
    origin: 'https://viduki.net',
    // Supports TMDB IDs and IMDB IDs; multiple backend servers
    buildMovieUrl: (id) => `https://viduki.net/1/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/1/tv/${id}/${s}/${e}`,
    ads: 'low',
  },
  {
    id: 'viduki-2',
    label: 'Viduki (Multi Language)',
    origin: 'https://viduki.net',
    // Multi-language variant
    buildMovieUrl: (id) => `https://viduki.net/2/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/2/tv/${id}/${s}/${e}`,
    ads: 'low',
  },
  {
    id: 'vidsrc-embed',
    label: 'VidSrc',
    origin: 'https://vsembed.ru',
    buildMovieUrl: (id) => `https://vsembed.ru/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://vsembed.ru/embed/tv/${id}/${s}/${e}`,
    ads: 'some',
  },
  {
    id: 'viduki-3',
    label: 'Viduki (Multi Embeds)',
    origin: 'https://viduki.net',
    // Multi-embeds variant
    buildMovieUrl: (id) => `https://viduki.net/3/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/3/tv/${id}/${s}/${e}`,
    ads: 'some',
    videoSignal: true,
  },
  {
    id: 'viduki-4',
    label: 'Viduki (Premium)',
    origin: 'https://viduki.net',
    // Premium variant
    buildMovieUrl: (id) => `https://viduki.net/4/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/4/tv/${id}/${s}/${e}`,
    ads: 'low',
    videoSignal: true,
  },
  {
    id: '2embed',
    label: '2Embed',
    origin: 'https://www.2embed.cc',
    buildMovieUrl: (id) => `https://www.2embed.cc/embed/${id}`,
    buildTvUrl: (id, s, e) => `https://www.2embed.cc/embedtv/${id}?s=${s}&e=${e}`,
  },
  {
    id: '111movies',
    label: '111Movies',
    origin: 'https://111movies.net',
    // Accepts both TMDB IDs and IMDb IDs (tt prefix)
    buildMovieUrl: (id) => `https://111movies.net/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://111movies.net/tv/${id}/${s}/${e}`,
    ads: 'some',
  },
  {
    id: 'peachify',
    label: 'Peachify',
    origin: 'https://peachify.top',
    buildMovieUrl: (id) => `https://peachify.top/embed/movie/${id}?autoplay=1`,
    buildTvUrl: (id, s, e) => `https://peachify.top/embed/tv/${id}/${s}/${e}?autoplay=1`,
  },
];

export function buildPlayerUrl(
  mediaId: string | number,
  mediaType: 'movie' | 'tv',
  serverIndex: number,
  season = 1,
  episode = 1
): string {
  const server = EMBED_SERVERS[serverIndex] ?? EMBED_SERVERS[0];
  if (mediaType === 'movie') {
    return server.buildMovieUrl(mediaId);
  }
  return server.buildTvUrl(mediaId, season, episode);
}

export function getServerByIndex(index: number): EmbedServer {
  return EMBED_SERVERS[index] ?? EMBED_SERVERS[0];
}

export const ALLOWED_ORIGINS = EMBED_SERVERS.map((s) => s.origin);

// Origins whose watch-progress messages are trusted.
export const PROGRESS_ORIGINS = [
  ...ALLOWED_ORIGINS,
  // Viduki's player posts from the www host
  'https://www.viduki.net',
  // Videasy's older hosts
  'https://player.videasy.to',
  'https://player.videasy.net',
];

/** Server order before 2026-11-28, when the preference was saved as a list position. */
const LEGACY_ORDER = [
  'videasy', 'peachify', 'vidlove', '111movies', 'vidsrc-embed', '2embed',
  'vidsrc-embed-2', 'viduki-1', 'viduki-2', 'viduki-3', 'viduki-4',
];

/** Saved preference (a server id, or a legacy position) to an index in EMBED_SERVERS. */
export function resolveServerIndex(saved: string | null): number {
  if (saved === null) return 0;
  const id = /^\d+$/.test(saved) ? LEGACY_ORDER[Number(saved)] : saved;
  return Math.max(0, EMBED_SERVERS.findIndex((s) => s.id === id));
}

/** The next server not tried yet, wrapping around; null when all have been tried. */
export function nextServerIndex(current: number, tried: ReadonlySet<number>): number | null {
  for (let step = 1; step < EMBED_SERVERS.length; step++) {
    const i = (current + step) % EMBED_SERVERS.length;
    if (!tried.has(i)) return i;
  }
  return null;
}

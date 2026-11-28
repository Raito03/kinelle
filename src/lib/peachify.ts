export interface EmbedServer {
  id: string;
  label: string;
  buildMovieUrl: (id: string | number) => string;
  buildTvUrl: (id: string | number, season: number, episode: number) => string;
  origin: string;
}

// Server order note: Continue-Watching-supported servers (ones that emit
// MEDIA_DATA/PLAYER_EVENT progress) are listed first so the default server
// (index 0) saves progress. Unsupported servers come after.
//   Supported:   Peachify, VidLove, 111Movies (Videasy is index 0 for playback
//                reliability but its videasy.xyz host sends no progress events)
//   Unsupported: VidSrc, 2Embed, VidSrc 2, Viduki 1-4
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
  },
  {
    id: 'peachify',
    label: 'Peachify',
    origin: 'https://peachify.top',
    buildMovieUrl: (id) => `https://peachify.top/embed/movie/${id}?autoplay=1`,
    buildTvUrl: (id, s, e) => `https://peachify.top/embed/tv/${id}/${s}/${e}?autoplay=1`,
  },
  {
    id: 'vidlove',
    label: 'VidLove',
    origin: 'https://player.vidlove.cc',
    buildMovieUrl: (id) => `https://player.vidlove.cc/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://player.vidlove.cc/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: '111movies',
    label: '111Movies',
    origin: 'https://111movies.net',
    // Accepts both TMDB IDs and IMDb IDs (tt prefix)
    buildMovieUrl: (id) => `https://111movies.net/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://111movies.net/tv/${id}/${s}/${e}`,
  },
  {
    id: 'vidsrc-embed',
    label: 'VidSrc',
    origin: 'https://vsembed.ru',
    buildMovieUrl: (id) => `https://vsembed.ru/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://vsembed.ru/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: '2embed',
    label: '2Embed',
    origin: 'https://www.2embed.cc',
    buildMovieUrl: (id) => `https://www.2embed.cc/embed/${id}`,
    buildTvUrl: (id, s, e) => `https://www.2embed.cc/embedtv/${id}?s=${s}&e=${e}`,
  },
  {
    id: 'vidsrc-embed-2',
    label: 'VidSrc 2',
    origin: 'https://vidsrc.sbs',
    // VidSrc 2 only supports TMDB IDs
    buildMovieUrl: (id) => `https://vidsrc.sbs/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://vidsrc.sbs/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'viduki-1',
    label: 'Viduki (Multi Server)',
    origin: 'https://viduki.net',
    // Supports TMDB IDs and IMDB IDs; multiple backend servers
    buildMovieUrl: (id) => `https://viduki.net/1/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/1/tv/${id}/${s}/${e}`,
  },
  {
    id: 'viduki-2',
    label: 'Viduki (Multi Language)',
    origin: 'https://viduki.net',
    // Multi-language variant
    buildMovieUrl: (id) => `https://viduki.net/2/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/2/tv/${id}/${s}/${e}`,
  },
  {
    id: 'viduki-3',
    label: 'Viduki (Multi Embeds)',
    origin: 'https://viduki.net',
    // Multi-embeds variant
    buildMovieUrl: (id) => `https://viduki.net/3/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/3/tv/${id}/${s}/${e}`,
  },
  {
    id: 'viduki-4',
    label: 'Viduki (Premium)',
    origin: 'https://viduki.net',
    // Premium variant
    buildMovieUrl: (id) => `https://viduki.net/4/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://viduki.net/4/tv/${id}/${s}/${e}`,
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

// Origins that emit watch-progress postMessage events (MEDIA_DATA/PLAYER_EVENT),
// including player sub-domains/mirrors that resolve from the primary embeds.
export const PROGRESS_ORIGINS = [
  ...ALLOWED_ORIGINS,
  // Videasy resolves to .to from .net
  'https://player.videasy.to',
  'https://player.videasy.net',
  // VidLove mirrors
  'https://player.vidlove.cc',
];
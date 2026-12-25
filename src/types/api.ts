export interface IMDbSearchResult {
  '#TITLE': string;
  '#YEAR': number | string | null;
  '#IMDB_ID': string;
  '#RANK': number;
  '#ACTORS': string;
  '#AKA': string;
  '#IMDB_URL': string;
  '#IMDB_IV': string;
  '#IMG_POSTER': string;
  photo_width?: number;
  photo_height?: number;
}

export interface IMDbSearchResponse {
  ok: boolean;
  description: IMDbSearchResult[];
  error_code?: number;
}

export interface IMDbErrorResponse {
  ok: false;
  error_code: number;
  description: string;
}

export interface JustWatchOffer {
  type: string;
  name: string;
  url: string;
}

export interface JustWatchTitle {
  id: string;
  type: 'MOVIE' | 'SHOW';
  url: string;
  title: string;
  year: number;
  runtime?: number;
  photo_url?: string[];
  backdrops?: string[];
  tmdbId?: string;
  imdbId?: string;
  jwRating?: number;
  tomatoMeter?: number;
  tomatoCertifiedFresh?: boolean;
  offers?: JustWatchOffer[];
}

export interface JustWatchResponse {
  ok: boolean;
  error_code?: number;
  description?: JustWatchTitle[];
}

export interface WatchHistoryEntry {
  id: string;
  tmdb_id: string;
  imdb_id: string;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  watched_seconds: number;
  duration_seconds: number;
  season?: number | null;
  episode?: number | null;
  updated_at: number;
}

export interface PlayerEventPayload {
  event: 'play' | 'pause' | 'seeked' | 'ended' | 'timeupdate';
  currentTime: number;
  duration: number;
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  season?: number;
  episode?: number;
}

export interface MediaDataPayload {
  [id: string]: {
    id: number;
    type: 'movie' | 'tv';
    title: string;
    poster_path?: string;
    backdrop_path?: string;
    progress: {
      watched: number;
      duration: number;
    };
    season?: number;
    episode?: number;
    last_season_watched?: string;
    last_episode_watched?: string;
    show_progress?: {
      [key: string]: {
        season: string;
        episode: string;
        progress: {
          watched: number;
          duration: number;
        };
      };
    };
    last_updated?: number;
  };
}

export interface SearchResult {
  title: string;
  year: number | string | null;
  imdbId: string;
  poster: string;
  actors: string;
  rank: number;
  url: string;
  /** Known up front for some sources (backup search) */
  mediaType?: 'movie' | 'tv';
  /** Only the Cinemeta catalog listed it, so a video server may not have it */
  catalogOnly?: boolean;
}

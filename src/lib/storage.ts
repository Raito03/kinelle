import type { WatchHistoryEntry, MediaDataPayload } from '../types/api';
import { EMBED_SERVERS, resolveServerIndex } from './peachify';

const STORAGE_KEYS = {
  WATCH_HISTORY: 'kinelle_watch_history',
  SERVER_PREFERENCE: 'kinelle_server_preference',
  PEACHIFY_PROGRESS: 'peachifyProgress',
};

export function getWatchHistory(): WatchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WATCH_HISTORY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWatchHistory(entry: Omit<WatchHistoryEntry, 'id' | 'updated_at'>): WatchHistoryEntry {
  const history = getWatchHistory();
  const existingIndex = history.findIndex(
    (h) => h.tmdb_id === entry.tmdb_id && h.media_type === entry.media_type
      && h.season === entry.season && h.episode === entry.episode
  );

  const now = Date.now();
  const fullEntry: WatchHistoryEntry = {
    ...entry,
    id: existingIndex >= 0 ? history[existingIndex].id : `${entry.tmdb_id}_${now}`,
    updated_at: now,
  };

  if (existingIndex >= 0) {
    history[existingIndex] = fullEntry;
  } else {
    history.unshift(fullEntry);
  }

  const sorted = history.sort((a, b) => b.updated_at - a.updated_at);
  localStorage.setItem(STORAGE_KEYS.WATCH_HISTORY, JSON.stringify(sorted));
  return fullEntry;
}

export function getWatchProgress(tmdbId: string, mediaType: 'movie' | 'tv', season?: number, episode?: number): number {
  const peachifyProgress = getPeachifyProgress();
  const entry = peachifyProgress[tmdbId];
  if (!entry) return 0;

  if (mediaType === 'tv' && season !== undefined && episode !== undefined) {
    const key = `s${season}e${episode}`;
    return entry.show_progress?.[key]?.progress?.watched || 0;
  }

  return entry.progress?.watched || 0;
}

export function clearWatchHistory(): void {
  localStorage.removeItem(STORAGE_KEYS.WATCH_HISTORY);
  localStorage.removeItem(STORAGE_KEYS.PEACHIFY_PROGRESS);
}

export function deleteWatchHistoryEntry(id: string): void {
  const history = getWatchHistory();
  const filtered = history.filter((h) => h.id !== id);
  localStorage.setItem(STORAGE_KEYS.WATCH_HISTORY, JSON.stringify(filtered));
}

export function getServerPreference(): number {
  return resolveServerIndex(localStorage.getItem(STORAGE_KEYS.SERVER_PREFERENCE));
}

export function setServerPreference(index: number): void {
  const id = EMBED_SERVERS[index]?.id;
  if (id) localStorage.setItem(STORAGE_KEYS.SERVER_PREFERENCE, id);
}

export function getPeachifyProgress(): MediaDataPayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PEACHIFY_PROGRESS);
    const parsed = raw ? JSON.parse(raw) : {};
    // Anything but a plain object (null, a list) would crash every reader
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function savePeachifyProgress(data: MediaDataPayload): void {
  const existing = getPeachifyProgress();
  // Deep-merge: for each tmdbId in incoming data, merge it into existing
  // instead of overwriting (preserves TV episode progress, timestamps, etc.)
  const merged = { ...existing };
  for (const key of Object.keys(data)) {
    if (existing[key]) {
      // Deep-merge the entry (preserves show_progress for TV, poster, etc.)
      merged[key] = { ...existing[key], ...data[key] };
      // Also deep-merge show_progress if both have it
      if (data[key].show_progress && existing[key].show_progress) {
        merged[key].show_progress = { ...existing[key].show_progress, ...data[key].show_progress };
      }
    } else {
      merged[key] = { ...data[key] };
    }
  }
  try {
    localStorage.setItem(STORAGE_KEYS.PEACHIFY_PROGRESS, JSON.stringify(merged));
  } catch {
    // Storage full or blocked: progress isn't kept, but playback goes on
  }
}

/** Past this share of the runtime a title counts as finished: watching again starts over. */
export const FINISHED_SHARE = 0.95;

export function isFinished(progress?: { watched?: number; duration?: number }): boolean {
  return !!progress && Number(progress.duration) > 0 && Number(progress.watched) / Number(progress.duration) >= FINISHED_SHARE;
}

export function getResumeTimestamp(tmdbId: string | number, season?: number, episode?: number): number {
  const progress = getPeachifyProgress();
  const key = String(tmdbId);
  const entry = progress[key];

  if (!entry) return 0;

  const saved =
    entry.type === 'tv' && season !== undefined && episode !== undefined
      ? entry.show_progress?.[`s${season}e${episode}`]?.progress
      : entry.progress;
  // A finished episode or film restarts, instead of resuming in its credits
  // (where the player would end at once and move on to the next episode)
  if (isFinished(saved)) return 0;
  return saved?.watched || 0;
}

/**
 * Where playback should start. A `startAt` from the link (Continue Watching)
 * belongs to the episode the link opened; any other episode, or a link without
 * one, resumes from saved progress, if any.
 */
export function pickResumeTime(
  linkStartAt: string | null | undefined,
  opened: { season: number; episode: number },
  current: { season: number; episode: number },
  saved: () => number,
): number {
  const sameEpisode = opened.season === current.season && opened.episode === current.episode;
  const fromLink = Number(linkStartAt);
  if (sameEpisode && Number.isFinite(fromLink) && fromLink > 0) return Math.floor(fromLink);
  const fromSaved = saved();
  return fromSaved > 0 ? Math.floor(fromSaved) : 0;
}

export function formatWatchTime(seconds: number): string {
  if (seconds <= 0) return '0:00';

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return remainingMins > 0 ? `${hrs}h ${remainingMins}m` : `${hrs}h`;
}

/**
 * Progress seen through the player bridge, saved in the same shape players'
 * MEDIA_DATA uses, so Continue Watching works with every server in the app.
 */
export function saveBridgeProgress(args: {
  tmdbId: string;
  type: 'movie' | 'tv';
  title: string;
  poster?: string;
  season?: number;
  episode?: number;
  watched: number;
  duration: number;
}): void {
  const { tmdbId, type, title, poster, season, episode, watched, duration } = args;
  if (!tmdbId || !(duration > 0)) return;
  const id = Number(tmdbId);
  const progress = { watched: Math.floor(watched), duration: Math.floor(duration) };
  const existing = getPeachifyProgress()[tmdbId];
  const entry: MediaDataPayload[string] = {
    ...(existing ?? {}),
    id: Number.isFinite(id) ? id : 0,
    type,
    title: existing?.title || title,
    progress,
    last_updated: Date.now(),
  };
  if (poster && !existing?.poster_path) entry.poster_path = poster;
  if (type === 'tv' && season && episode) {
    entry.season = season;
    entry.episode = episode;
    entry.last_season_watched = String(season);
    entry.last_episode_watched = String(episode);
    entry.show_progress = { [`s${season}e${episode}`]: { season: String(season), episode: String(episode), progress } };
  }
  savePeachifyProgress({ [tmdbId]: entry });
}

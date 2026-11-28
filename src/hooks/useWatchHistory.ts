import { useState, useCallback, useEffect } from 'react';
import type { WatchHistoryEntry } from '../types/api';
import {
  getWatchHistory,
  saveWatchHistory,
  clearWatchHistory,
  deleteWatchHistoryEntry,
  getWatchProgress,
} from '../lib/storage';

export function useWatchHistory() {
  const [history, setHistory] = useState<WatchHistoryEntry[]>([]);
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    const data = getWatchHistory();
    setHistory(data);
    setCount(data.length);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveProgress = useCallback((
    entry: Omit<WatchHistoryEntry, 'id' | 'updated_at'>
  ) => {
    const saved = saveWatchHistory(entry);
    refresh();
    return saved;
  }, [refresh]);

  const getResumeTime = useCallback((
    tmdbId: string,
    mediaType: 'movie' | 'tv',
    season?: number,
    episode?: number
  ) => {
    return getWatchProgress(tmdbId, mediaType, season, episode);
  }, []);

  const clearAll = useCallback(() => {
    clearWatchHistory();
    refresh();
  }, [refresh]);

  const deleteEntry = useCallback((id: string) => {
    deleteWatchHistoryEntry(id);
    refresh();
  }, [refresh]);

  return {
    history,
    count,
    saveProgress,
    getResumeTime,
    clearAll,
    deleteEntry,
    refresh,
  };
}

import { useState, useCallback } from 'react';
import type { JustWatchTitle, JustWatchResponse } from '../types/api';
import { getStreamingInfo } from '../lib/imdbotApi';

export function useJustWatch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTitle, setCurrentTitle] = useState<JustWatchTitle | null>(null);

  const fetchStreamingInfo = useCallback(
    async (title: string, imdbId?: string): Promise<JustWatchTitle | null> => {
      if (!title.trim()) return null;

      setLoading(true);
      setError(null);

      try {
        const data: JustWatchResponse = await getStreamingInfo(title);

        if (!data.ok || !data.description || data.description.length === 0) {
          setError('No streaming info found');
          setCurrentTitle(null);
          return null;
        }

        let selected: JustWatchTitle | undefined;

        // 1) Most reliable: match by IMDb ID (unique, never ambiguous)
        if (imdbId) {
          selected = data.description.find(
            (item) => item.imdbId?.toLowerCase() === imdbId.toLowerCase()
          );
        }

        // 2) Fallback: match by title (case-insensitive)
        if (!selected) {
          const normalizedQuery = title.trim().toLowerCase();
          selected = data.description.find(
            (item) => item.title.trim().toLowerCase() === normalizedQuery
          );
        }

        // 3) Last resort: first item
        if (!selected) {
          selected = data.description[0];
        }

        setCurrentTitle(selected);
        return selected;
      } catch (err) {
        setError('Failed to fetch streaming info');
        setCurrentTitle(null);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getTmdbId = useCallback(async (title: string, imdbId?: string): Promise<string | null> => {
    const info = await fetchStreamingInfo(title, imdbId);
    return info?.tmdbId || null;
  }, [fetchStreamingInfo]);

  const getStreamingOffers = useCallback((title: JustWatchTitle | null) => {
    if (!title || !title.offers) return { subscription: [], rent: [], buy: [] };

    return {
      subscription: title.offers.filter((o) => o.type.includes('FLATRATE')),
      rent: title.offers.filter((o) => o.type.includes('RENT')),
      buy: title.offers.filter((o) => o.type.includes('BUY')),
    };
  }, []);

  return {
    loading,
    error,
    currentTitle,
    fetchStreamingInfo,
    getTmdbId,
    getStreamingOffers,
  };
}

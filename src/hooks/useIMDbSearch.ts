import { useState, useEffect, useRef, useCallback } from 'react';
import type { SearchResult } from '../types/api';
import { searchTitles } from '../lib/imdbotApi';

export function useIMDbSearch(debounceMs = 200) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await searchTitles(searchQuery, controller.signal);
      // A newer search has taken over (Android requests can't be cancelled, so
      // an older one may well answer last)
      if (controller.signal.aborted) return;
      setResults(data);
    } catch (err) {
      // A replaced search that fails late must not wipe the newer one's results
      if (controller.signal.aborted) return;
      if (err instanceof Error && err.name !== 'AbortError') {
        setError('Failed to search. Please try again.');
        setResults([]);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      search(query);
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [query, debounceMs, search]);

  const clear = useCallback(() => {
    setQuery('');
    setResults([]);
    setLoading(false);
    setError(null);
  }, []);

  return {
    query,
    setQuery,
    results,
    loading,
    error,
    clear,
    search,
  };
}

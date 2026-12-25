import { beforeEach, describe, expect, it } from 'vitest';
import { addRecentSearch, clearRecentSearches, getRecentSearches } from '../../src/lib/searchHistory';

describe('recent searches', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) },
      configurable: true,
    });
  });
  it('keeps newest first, without case duplicates, capped at 8', () => {
    for (const q of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']) addRecentSearch(q);
    addRecentSearch('SIX');
    const list = getRecentSearches();
    expect(list).toHaveLength(8);
    expect(list.slice(0, 2)).toEqual(['SIX', 'nine']);
    expect(list).not.toContain('one');
  });
  it('ignores one-letter searches and clears', () => {
    addRecentSearch('a');
    addRecentSearch(' ok ');
    expect(getRecentSearches()).toEqual(['ok']);
    clearRecentSearches();
    expect(getRecentSearches()).toEqual([]);
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { clearWatched, getWatched, isWatched, markWatched, setSeasonWatched, toggleWatched, watchedKey } from '../../src/lib/watched';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe('watched episodes', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage(), configurable: true });
  });
  it('prefers the IMDb id for the key', () => {
    expect(watchedKey('tt1', '9', 'x')).toBe('tt1');
    expect(watchedKey('', null, 'x')).toBe('x');
  });
  it('marks, toggles and clears', () => {
    markWatched('tt1', 1, 2);
    markWatched('tt1', 1, 2);
    expect(isWatched('tt1', 1, 2)).toBe(true);
    expect(getWatched('tt1').size).toBe(1);
    expect(toggleWatched('tt1', 1, 2)).toBe(false);
    expect(toggleWatched('tt1', 1, 3)).toBe(true);
    clearWatched();
    expect(getWatched('tt1').size).toBe(0);
  });
  it('marks and unmarks a season', () => {
    setSeasonWatched('tt1', 2, [1, 2, 3], true);
    expect(isWatched('tt1', 2, 3)).toBe(true);
    setSeasonWatched('tt1', 2, [1, 2, 3], false);
    expect(isWatched('tt1', 2, 1)).toBe(false);
  });
  it('ignores an empty key', () => {
    markWatched('', 1, 1);
    expect(toggleWatched('', 1, 1)).toBe(false);
  });
});

import { withUpNext, type ContinueEntry } from '../../src/lib/continueWatching';
import { nextEpisodeOf, toSeasons } from '../../src/lib/details';

const entry = (o: Partial<ContinueEntry>): ContinueEntry => ({ tmdbId: '1', type: 'tv', title: 'T', image: '', season: 1, episode: 2, watched: 95, duration: 100, percent: 95, updated: 1, ...o });

describe('up next', () => {
  const seasons = toSeasons([
    { season: 1, episode: 1 }, { season: 1, episode: 2 }, { season: 2, episode: 1 },
  ]);
  it('finds the next episode and rolls over seasons', () => {
    expect(nextEpisodeOf(seasons, 1, 1)).toEqual({ season: 1, episode: 2 });
    expect(nextEpisodeOf(seasons, 1, 2)).toEqual({ season: 2, episode: 1 });
    expect(nextEpisodeOf(seasons, 2, 1)).toBeNull();
  });
  it('turns a finished episode into the next one and drops a finished finale', () => {
    const [a] = withUpNext([entry({})], () => seasons);
    expect(a).toMatchObject({ season: 2, episode: 1, watched: 0, percent: 0, upNext: true });
    expect(withUpNext([entry({ season: 2, episode: 1 })], () => seasons)).toEqual([]);
  });
  it('guesses the next episode when the season list is unknown, and leaves unfinished ones alone', () => {
    expect(withUpNext([entry({})], () => null)[0]).toMatchObject({ season: 1, episode: 3, upNext: true });
    const half = entry({ percent: 40, watched: 40 });
    expect(withUpNext([half], () => seasons)).toEqual([half]);
  });
});

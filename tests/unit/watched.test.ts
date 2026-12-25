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

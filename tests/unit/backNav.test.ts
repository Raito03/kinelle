import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { detailReturnPath, playerReturnPath, rememberListPath } from '../../src/lib/backNav';

/** A bare sessionStorage, as the app's Back handling only needs get/set. */
function fakeSession() {
  const store = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
}

describe('Back from the player', () => {
  beforeEach(fakeSession);
  afterEach(() => vi.unstubAllGlobals());

  it('returns to the detail page the player was opened from', () => {
    rememberListPath('/?q=dark');
    rememberListPath('/detail/tv/1396?title=Dark&imdb=tt5753856');
    rememberListPath('/watch/tv/1396?season=1&episode=2');
    expect(playerReturnPath()).toBe('/detail/tv/1396?title=Dark&imdb=tt5753856');
  });

  it('then Back from that detail page goes to the search it came from', () => {
    rememberListPath('/?q=dark');
    rememberListPath('/detail/tv/1396?title=Dark');
    rememberListPath('/watch/tv/1396');
    expect(detailReturnPath()).toBe('/?q=dark');
  });

  it('falls back to home when nothing was visited', () => {
    expect(playerReturnPath()).toBe('/');
  });
});

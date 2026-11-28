import { beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ name: 'web' }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => platform.name, isNativePlatform: () => platform.name !== 'web' },
  CapacitorHttp: {},
  registerPlugin: () => ({}),
}));

import { handleProgressMessage, parseProgressMessage } from '../../src/lib/progress';
import { isAndroidTV } from '../../src/lib/platform';
import {
  EMBED_SERVERS, PROGRESS_ORIGINS, buildPlayerUrl, nextServerIndex, resolveServerIndex,
} from '../../src/lib/peachify';
import { getPeachifyProgress, getServerPreference, setServerPreference } from '../../src/lib/storage';
import { playerReturnPath, rememberListPath } from '../../src/lib/backNav';
import { interleave, toSearchResult } from '../../src/lib/cinemeta';
import { voiceErrorMessage } from '../../src/lib/voice';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  };
}

beforeEach(() => {
  platform.name = 'web';
  vi.stubGlobal('localStorage', memoryStorage());
  vi.stubGlobal('sessionStorage', memoryStorage());
});

const mediaData = (watched: number) => ({
  type: 'MEDIA_DATA',
  data: { '102899': { id: '102899', type: 'movie', title: 'Ant-Man', progress: { watched, duration: 7026 } } },
});

describe('progress messages', () => {
  it('saves Viduki-style MEDIA_DATA and keeps the latest position', () => {
    expect(handleProgressMessage(mediaData(10))).toBe(true);
    handleProgressMessage(mediaData(42));
    expect(getPeachifyProgress()['102899'].progress.watched).toBe(42);
  });

  it('skips writing an identical repeat', () => {
    handleProgressMessage(mediaData(99));
    const write = vi.spyOn(localStorage, 'setItem');
    handleProgressMessage(mediaData(99));
    expect(write).not.toHaveBeenCalled();
  });

  it('normalizes JSON-string payloads with prefixed keys and full image URLs', () => {
    const parsed = parseProgressMessage(JSON.stringify({
      type: 'MEDIA_DATA',
      data: JSON.stringify({
        'movie-278': {
          mediaType: 'movie', poster: 'https://image.tmdb.org/t/p/w300/a.jpg', progress: { watched: 1, duration: 2 },
        },
      }),
    }));
    expect(parsed?.mediaData?.['278']).toMatchObject({ type: 'movie', poster_path: '/a.jpg' });
  });

  it('ignores unrelated and broken messages', () => {
    expect(parseProgressMessage('not json')).toBeNull();
    expect(parseProgressMessage({ type: 'PLAYER_UI', visible: true })).toBeNull();
    expect(handleProgressMessage(null)).toBe(false);
  });

  it('trusts the host Viduki posts from', () => {
    expect(PROGRESS_ORIGINS).toContain('https://www.viduki.net');
  });
});

describe('TV detection', () => {
  const cases: [string, string, boolean][] = [
    ['android', 'Mozilla/5.0 (Linux; Android 13; AOSP TV on x86) Chrome/150 Mobile Safari', true],
    ['android', 'Mozilla/5.0 (Linux; Android 14; sdk_gphone64_x86_64) Chrome/113 Mobile Safari', false],
    ['web', 'Mozilla/5.0 (Linux; Android 13; Android TV)', false],
  ];
  it.each(cases)('%s %s', (name, userAgent, expected) => {
    platform.name = name;
    vi.stubGlobal('navigator', { userAgent });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    expect(isAndroidTV()).toBe(expected);
  });
});

describe('embed servers', () => {
  const index = (id: string) => EMBED_SERVERS.findIndex((s) => s.id === id);

  it('keeps Videasy as the default with working URL shapes', () => {
    expect(buildPlayerUrl(102899, 'movie', 0)).toBe('https://videasy.xyz/embed/movie/102899');
    expect(buildPlayerUrl(1396, 'tv', 0, 2, 3)).toBe('https://videasy.xyz/embed/tv/1396/2/3');
  });

  it('every URL stays on its declared origin', () => {
    for (const s of EMBED_SERVERS) {
      expect(new URL(s.buildMovieUrl(1)).origin).toBe(s.origin);
      expect(new URL(s.buildTvUrl(1, 1, 1)).origin).toBe(s.origin);
    }
  });

  it('migrates saved list positions, including removed servers', () => {
    expect(resolveServerIndex(null)).toBe(0);
    expect(resolveServerIndex('1')).toBe(index('peachify'));
    expect(resolveServerIndex('7')).toBe(index('viduki-1'));
    expect(resolveServerIndex('2')).toBe(0); // VidLove was removed
    expect(resolveServerIndex('viduki-3')).toBe(index('viduki-3'));
    expect(resolveServerIndex('nonsense')).toBe(0);
  });

  it('saves the preference by id', () => {
    setServerPreference(index('viduki-2'));
    expect(localStorage.getItem('streamflix_server_preference')).toBe('viduki-2');
    expect(getServerPreference()).toBe(index('viduki-2'));
  });

  it('falls back through untried servers once each', () => {
    const tried = new Set<number>();
    let current = EMBED_SERVERS.length - 2;
    const seen = [current];
    for (;;) {
      tried.add(current);
      const next = nextServerIndex(current, tried);
      if (next === null) break;
      seen.push((current = next));
    }
    expect(new Set(seen).size).toBe(EMBED_SERVERS.length);
  });
});

describe('player Back target', () => {
  it('returns to the last search, never to a player page', () => {
    expect(playerReturnPath()).toBe('/');
    rememberListPath('/?q=ant-man');
    rememberListPath('/watch/movie/1');
    expect(playerReturnPath()).toBe('/?q=ant-man');
  });
});

describe('backup search', () => {
  it('maps catalog entries and interleaves movies with series', () => {
    expect(toSearchResult({ imdb_id: 'tt1', name: 'Show', releaseInfo: '2008–2013' }, 'series'))
      .toMatchObject({ imdbId: 'tt1', year: '2008', mediaType: 'tv' });
    expect(interleave([1, 3, 5], [2])).toEqual([1, 2, 3, 5]);
  });
});

describe('voice search errors', () => {
  it('stays quiet on cancel and explains everything else politely', () => {
    expect(voiceErrorMessage('aborted')).toBeNull();
    expect(voiceErrorMessage('no-speech')).toMatch(/try again/);
    expect(voiceErrorMessage('not-allowed')).toMatch(/Microphone access is blocked/);
    expect(voiceErrorMessage('something-new')).toMatch(/type instead/);
  });
});

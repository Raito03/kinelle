import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web', isNativePlatform: () => false, isPluginAvailable: () => false },
  registerPlugin: () => ({}),
}));

import { getPeachifyProgress, getResumeTimestamp, getWatchHistory, isFinished, saveBridgeProgress, savePeachifyProgress } from '../../src/lib/storage';
import { continueLink, getContinueEntries } from '../../src/lib/continueWatching';
import { handleProgressMessage } from '../../src/lib/progress';
import { clearWatchHistory } from '../../src/lib/storage';
import { embedUrl } from '../../src/lib/embedUrl';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.stubGlobal('window', { location: { origin: 'http://localhost', search: '' }, dispatchEvent: () => true });
});

describe('finished titles start over', () => {
  it('isFinished from 95% of the runtime', () => {
    expect(isFinished({ watched: 94, duration: 100 })).toBe(false);
    expect(isFinished({ watched: 95, duration: 100 })).toBe(true);
    expect(isFinished(undefined)).toBe(false);
    expect(isFinished({ watched: 5, duration: 0 })).toBe(false);
  });

  it('a movie seen to its credits resumes from 0, one halfway resumes where it was', () => {
    saveBridgeProgress({ tmdbId: '1', type: 'movie', title: 'A', watched: 5800, duration: 6000 });
    saveBridgeProgress({ tmdbId: '2', type: 'movie', title: 'B', watched: 3000, duration: 6000 });
    expect(getResumeTimestamp('1', 'movie')).toBe(0);
    expect(getResumeTimestamp('2', 'movie')).toBe(3000);
  });

  it('a finished episode restarts but its neighbour keeps its place', () => {
    saveBridgeProgress({ tmdbId: '9', type: 'tv', title: 'S', season: 1, episode: 1, watched: 2700, duration: 2800 });
    saveBridgeProgress({ tmdbId: '9', type: 'tv', title: 'S', season: 1, episode: 2, watched: 600, duration: 2800 });
    expect(getResumeTimestamp('9', 'tv', 1, 1)).toBe(0);
    expect(getResumeTimestamp('9', 'tv', 1, 2)).toBe(600);
  });

  it('the Continue Watching link of a finished episode has no startAt', () => {
    saveBridgeProgress({ tmdbId: '9', type: 'tv', title: 'S', season: 1, episode: 1, watched: 2800, duration: 2800 });
    const [entry] = getContinueEntries();
    expect(continueLink(entry)).not.toContain('startAt');
    saveBridgeProgress({ tmdbId: '9', type: 'tv', title: 'S', season: 1, episode: 1, watched: 900, duration: 2800 });
    expect(continueLink(getContinueEntries()[0])).toContain('startAt=900');
  });

  it('a film that was seen to the end leaves Continue Watching', () => {
    saveBridgeProgress({ tmdbId: '1', type: 'movie', title: 'A', watched: 5700, duration: 6000 });
    expect(getContinueEntries()).toHaveLength(1);
    saveBridgeProgress({ tmdbId: '1', type: 'movie', title: 'A', watched: 6000, duration: 6000 });
    expect(getContinueEntries()).toHaveLength(0);
  });
});

describe('damaged saved data never crashes a reader', () => {
  it('progress saved as null, a list or text reads as empty', () => {
    for (const bad of ['null', '[]', '42', '"x"', '{oops']) {
      localStorage.setItem('peachifyProgress', bad);
      expect(getPeachifyProgress()).toEqual({});
      expect(getContinueEntries()).toEqual([]);
    }
  });

  it('watch history saved as something other than a list reads as empty', () => {
    localStorage.setItem('kinelle_watch_history', 'null');
    expect(getWatchHistory()).toEqual([]);
    localStorage.setItem('kinelle_watch_history', '{"a":1}');
    expect(getWatchHistory()).toEqual([]);
  });

  it('a full storage does not throw out of the progress save', () => {
    vi.stubGlobal('localStorage', { ...memoryStorage(), setItem: () => { throw new DOMException('full', 'QuotaExceededError'); } });
    expect(() => savePeachifyProgress({ '1': { id: 1, type: 'movie', title: 'A', progress: { watched: 1, duration: 2 } } as never })).not.toThrow();
  });

  it('entries without usable numbers or title are skipped or named', () => {
    localStorage.setItem('peachifyProgress', JSON.stringify({
      '1': { id: 1, type: 'tv', progress: { watched: 'x', duration: 100 } },
      '2': { id: 2, type: 'tv', progress: { watched: 10, duration: 100 } },
      '3': null,
    }));
    const entries = getContinueEntries();
    expect(entries.map((e) => e.tmdbId)).toEqual(['2']);
    expect(entries[0].title).toBe('Untitled');
  });
});

describe('player progress messages', () => {
  const message = (watched: number) => ({
    type: 'MEDIA_DATA',
    data: { '550': { id: 550, type: 'movie', title: 'Fight', progress: { watched, duration: 100 } } },
  });

  it('the same message is saved again after the history was cleared', () => {
    expect(handleProgressMessage(message(40))).toBe(true);
    clearWatchHistory();
    expect(getPeachifyProgress()).toEqual({});
    handleProgressMessage(message(40));
    expect(getPeachifyProgress()['movie-550']?.progress.watched).toBe(40);
  });
});

describe('player address', () => {
  it('passes q on once, not twice', () => {
    vi.stubGlobal('window', { location: { origin: 'http://localhost', search: '?q=720' } });
    const url = embedUrl({ serverIndex: 0, mediaId: '1', tmdbId: '1', mediaType: 'movie', season: 1, episode: 1, startAt: 0 });
    expect(url.match(/[?&]q=/g)).toHaveLength(1);
  });
});

describe('a film and a show with the same TMDB id', () => {
  it('keep separate progress', () => {
    saveBridgeProgress({ tmdbId: '278', type: 'movie', title: 'Film', watched: 100, duration: 6000 });
    saveBridgeProgress({ tmdbId: '278', type: 'tv', title: 'Show', season: 1, episode: 2, watched: 50, duration: 2000 });
    expect(getResumeTimestamp('278', 'movie')).toBe(100);
    expect(getResumeTimestamp('278', 'tv', 1, 2)).toBe(50);
    const entries = getContinueEntries();
    expect(entries.map((e) => `${e.type}:${e.title}`).sort()).toEqual(['movie:Film', 'tv:Show']);
  });

  it('player messages keyed movie-278 and tv-278 stay apart', () => {
    handleProgressMessage({ type: 'MEDIA_DATA', data: JSON.stringify({
      'movie-278': { id: 278, mediaType: 'movie', title: 'Film', progress: { watched: 1, duration: 9 } },
      'tv-278': { id: 278, mediaType: 'tv', title: 'Show', progress: { watched: 2, duration: 9 } },
    }) });
    expect(Object.keys(getPeachifyProgress()).sort()).toEqual(['movie-278', 'tv-278']);
  });

  it('older plain-id progress is still found, and moves to a typed key on the next save', () => {
    localStorage.setItem('peachifyProgress', JSON.stringify({ '278': { id: 278, type: 'tv', title: 'Old', progress: { watched: 30, duration: 90 }, show_progress: { s1e1: { season: '1', episode: '1', progress: { watched: 30, duration: 90 } } } } }));
    expect(getResumeTimestamp('278', 'tv', 1, 1)).toBe(30);
    expect(getResumeTimestamp('278', 'movie')).toBe(0);
    saveBridgeProgress({ tmdbId: '278', type: 'tv', title: 'Old', season: 1, episode: 2, watched: 5, duration: 90 });
    expect(Object.keys(getPeachifyProgress())).toEqual(['tv-278']);
    expect(getResumeTimestamp('278', 'tv', 1, 1)).toBe(30);
  });
});

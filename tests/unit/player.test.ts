import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web', isNativePlatform: () => false, isPluginAvailable: () => false },
  registerPlugin: () => ({}),
}));

import { ASK_AFTER_MS, LOADING_TIMEOUT_MS, PRESS_GRACE_MS, SCOUT_TIMEOUT_MS, getAutoScan, rememberServer, rememberedServer, scanStart, scoutVerdict, setAutoScan, type ScoutSignals } from '../../src/lib/serverScout';
import { languageFromName, parseSubtitles } from '../../src/lib/subtitles';
import { formatTime, isTitleVideo, parseBridgeMessage, parseTime, videoScore, type BridgeVideo } from '../../src/lib/playerBridge';
import { DEFAULT_PREFS, loadPrefs, qualityLabel, savePrefs, stepSpeed } from '../../src/lib/playerPrefs';
import { saveBridgeProgress } from '../../src/lib/storage';
import { continueLink, getContinueEntries, lastEpisodeOf } from '../../src/lib/continueWatching';
import { EMBED_SERVERS } from '../../src/lib/peachify';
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

const signals = (s: Partial<ScoutSignals>): ScoutSignals => ({
  elapsedMs: 0,
  bridge: true,
  unreachable: false,
  titleVideo: false,
  videoPresent: false,
  progressMessage: false,
  mediaRequests: false,
  httpError: false,
  notFound: false,
  sincePressMs: null,
  ...s,
});

describe('server scan', () => {
  it('stops on a feature-length video, or on a player that reports progress', () => {
    expect(scoutVerdict(signals({ titleVideo: true })).verdict).toBe('found');
    expect(scoutVerdict(signals({ bridge: false, progressMessage: true })).verdict).toBe('found');
  });

  it('moves on from clear failures straight away', () => {
    expect(scoutVerdict(signals({ unreachable: true }))).toEqual({ verdict: 'missing', reason: "can't be reached" });
    expect(scoutVerdict(signals({ httpError: true }))).toEqual({ verdict: 'missing', reason: 'is down' });
    expect(scoutVerdict(signals({ notFound: true }))).toEqual({ verdict: 'missing', reason: "doesn't have it" });
  });

  it('gives a page with no video a short wait, and a loading player a long one', () => {
    expect(scoutVerdict(signals({ elapsedMs: SCOUT_TIMEOUT_MS - 1 })).verdict).toBe('waiting');
    expect(scoutVerdict(signals({ elapsedMs: SCOUT_TIMEOUT_MS })).verdict).toBe('missing');
    // Videasy on a phone: the <video> shows up at 9 s, plays at 22 s
    expect(scoutVerdict(signals({ elapsedMs: 25000, videoPresent: true })).verdict).toBe('waiting');
    expect(scoutVerdict(signals({ elapsedMs: LOADING_TIMEOUT_MS, videoPresent: true })).verdict).toBe('missing');
  });

  it('never moves on while the viewer is busy in the player; asks instead', () => {
    expect(scoutVerdict(signals({ elapsedMs: 60000, sincePressMs: 1000 })).verdict).toBe('waiting');
    expect(scoutVerdict(signals({ elapsedMs: 90000, sincePressMs: PRESS_GRACE_MS })).verdict).toBe('unsure');
  });

  it('without the bridge it asks rather than guessing', () => {
    expect(scoutVerdict(signals({ bridge: false, elapsedMs: ASK_AFTER_MS - 1 })).verdict).toBe('waiting');
    expect(scoutVerdict(signals({ bridge: false, elapsedMs: ASK_AFTER_MS })).verdict).toBe('unsure');
    expect(scoutVerdict(signals({ bridge: false, mediaRequests: true })).verdict).toBe('found');
  });

  it('remembers which server had a title and starts there next time', () => {
    expect(scanStart('movie:1', 0)).toBe(0);
    rememberServer('movie:1', 3);
    expect(rememberedServer('movie:1')).toBe(3);
    expect(scanStart('movie:1', 0)).toBe(3);
    expect(scanStart('movie:2', 1)).toBe(1);
  });

  it('can be switched off', () => {
    expect(getAutoScan()).toBe(true);
    setAutoScan(false);
    expect(getAutoScan()).toBe(false);
  });
});

describe('subtitle files', () => {
  it('reads SRT, with tags and BOM', () => {
    const cues = parseSubtitles('﻿1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>Hello</i>\r\nthere\r\n\r\n2\r\n00:01:02,000 --> 00:01:04,250\r\n{\\an8}Up top\r\n');
    expect(cues).toEqual([
      [1.5, 3, '<i>Hello</i>\nthere'],
      [62, 64.25, 'Up top'],
    ]);
  });

  it('reads WebVTT with hours, cue ids and settings; skips broken blocks', () => {
    const cues = parseSubtitles('WEBVTT\n\nNOTE hi\n\nintro\n01:00:00.000 --> 01:00:02.500 line:90%\nLate line\n\n00:00:05.000 --> 00:00:04.000\nbackwards\n');
    expect(cues).toEqual([[3600, 3602.5, 'Late line']]);
  });

  it('guesses the language from the file name', () => {
    expect(languageFromName('Movie.2014.en.srt')).toBe('en');
    expect(languageFromName('movie.srt')).toBe('');
  });
});

describe('player helpers', () => {
  it('formats and reads times', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(75)).toBe('1:15');
    expect(formatTime(3725)).toBe('1:02:05');
    expect(parseTime('1:02:05')).toBe(3725);
    expect(parseTime('42:10')).toBe(2530);
    expect(parseTime('90')).toBe(90);
    expect(parseTime('1h2m')).toBe(3720);
    expect(parseTime('soon')).toBeNull();
  });

  it('steps speed like VLC, within 0.25x to 3x', () => {
    expect(stepSpeed(1, 1)).toBe(1.25);
    expect(stepSpeed(1, -1)).toBe(0.75);
    expect(stepSpeed(3, 1)).toBe(3);
    expect(stepSpeed(0.25, -1)).toBe(0.25);
    expect(stepSpeed(1.1, 1)).toBe(1.25);
  });

  it('keeps preferences, filling in new ones', () => {
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
    savePrefs({ ...DEFAULT_PREFS, speed: 1.5, subtitle: { ...DEFAULT_PREFS.subtitle, size: 140 } });
    localStorage.setItem('kinelle_player_prefs', JSON.stringify({ speed: 1.5, subtitle: { size: 140 } }));
    const p = loadPrefs();
    expect(p.speed).toBe(1.5);
    expect(p.subtitle.size).toBe(140);
    expect(p.subtitle.color).toBe(DEFAULT_PREFS.subtitle.color);
    expect(p.nativeControls).toBe(false);
  });

  it('labels quality', () => {
    expect(qualityLabel(1080)).toBe('1080p');
    expect(qualityLabel(2160)).toBe('4K');
  });

  it('picks the film over an ad clip', () => {
    const v = (duration: number, area: number) => ({ duration, area, ready: 1 }) as BridgeVideo;
    expect(videoScore(v(7000, 1000))).toBeGreaterThan(videoScore(v(30, 900000)));
    expect(isTitleVideo(v(7000, 1))).toBe(true);
    expect(isTitleVideo(v(30, 1))).toBe(false);
  });

  it('only accepts bridge messages with the token', () => {
    expect(parseBridgeMessage({ ns: 'kinelle-bridge', token: 't', t: 'state', fid: 'a' }, 't')).not.toBeNull();
    expect(parseBridgeMessage({ ns: 'kinelle-bridge', token: 'x', t: 'state', fid: 'a' }, 't')).toBeNull();
    expect(parseBridgeMessage('MEDIA_DATA', 't')).toBeNull();
  });

  it('builds the right id per server', () => {
    const base = { mediaId: '102899', tmdbId: '102899', imdbId: 'tt0478970', mediaType: 'movie' as const, season: 1, episode: 1, startAt: 0 };
    const videasy = EMBED_SERVERS.findIndex((s) => s.id === 'videasy');
    const twoEmbed = EMBED_SERVERS.findIndex((s) => s.id === '2embed');
    expect(embedUrl({ ...base, serverIndex: videasy })).toBe('https://videasy.xyz/embed/movie/102899');
    expect(embedUrl({ ...base, serverIndex: twoEmbed })).toBe('https://www.2embed.cc/embed/tt0478970');
    expect(embedUrl({ ...base, serverIndex: videasy, startAt: 120 })).toBe('https://videasy.xyz/embed/movie/102899?startAt=120');
  });
});

describe('progress from the bridge', () => {
  it('shows up in Continue watching and resumes the episode', () => {
    saveBridgeProgress({ tmdbId: '1396', type: 'tv', title: 'Breaking Bad', season: 2, episode: 3, watched: 600, duration: 2800, poster: 'https://img/p.jpg' });
    const [e] = getContinueEntries();
    expect(e).toMatchObject({ tmdbId: '1396', type: 'tv', season: 2, episode: 3, image: 'https://img/p.jpg' });
    expect(Math.round(e.percent)).toBe(21);
    expect(continueLink(e, 'tt0903747')).toBe('/watch/tv/1396?title=Breaking+Bad&imdb=tt0903747&tmdb=1396&season=2&episode=3&startAt=600');
  });

  it('leaves out films that are finished', () => {
    saveBridgeProgress({ tmdbId: '1', type: 'movie', title: 'Done', watched: 990, duration: 1000 });
    expect(getContinueEntries()).toEqual([]);
  });

  it('finds the last episode opened', () => {
    const recent = [{ id: '1396', type: 'tv' as const, title: 'Breaking Bad', season: 4, episode: 2, at: 1 }];
    expect(lastEpisodeOf('1396', recent)).toEqual({ season: 4, episode: 2 });
    expect(lastEpisodeOf('9', recent)).toBeNull();
  });
});

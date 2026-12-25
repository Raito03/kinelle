import { afterEach, describe, expect, it, vi } from 'vitest';
import { matchScore, mergeResults } from '../../src/lib/searchMerge';
import { searchTitles } from '../../src/lib/imdbotApi';
import type { SearchResult } from '../../src/types/api';

const r = (title: string, imdbId: string, extra: Partial<SearchResult> = {}): SearchResult =>
  ({ title, imdbId, year: null, poster: '', actors: '', rank: 0, url: '', ...extra });

describe('matchScore', () => {
  it('ignores accents, case, punctuation and a leading article', () => {
    expect(matchScore('Le Collège Noir', 'college noir')).toBe(0);
    expect(matchScore('Le Collège Noir', 'LE COLLÈGE NOIR')).toBe(0);
    expect(matchScore('The Matrix', 'matrix')).toBe(0);
  });

  it('ranks starts-with above contains-every-word above the rest', () => {
    expect(matchScore('Le Collège Noir', 'collège no')).toBe(1);
    expect(matchScore('Le Collège Noir - Lament from Auvergne', 'lament auvergne')).toBe(2);
    expect(matchScore('Spider-Noir', 'collège noir')).toBe(3);
  });
});

describe('mergeResults', () => {
  it('puts the matching title first, whichever source had it', () => {
    const justWatch = [r('Spider-Noir', 'tt30460310'), r('The Boys', 'tt1190634')];
    const cinemeta = [r('Kidnap Syndicate', 'tt0072786'), r('Le Collège Noir', 'tt32109806')];
    expect(mergeResults([[], justWatch, cinemeta], 'Collège Noir')[0].imdbId).toBe('tt32109806');
  });

  it('shows a title found by two sources once, filling in what the first lacked', () => {
    const merged = mergeResults(
      [[r('Inception', 'tt1375666')], [r('Inception', 'TT1375666', { mediaType: 'movie', poster: 'p', year: 2010 })]],
      'inception',
    );
    expect(merged).toEqual([r('Inception', 'tt1375666', { mediaType: 'movie', poster: 'p', year: 2010 })]);
  });

  it('keeps different titles that have no IMDb id apart', () => {
    expect(mergeResults([[r('Black Jack', '', { year: 2004 }), r('Black Jack', '', { year: 1996 })]], 'black jack')).toHaveLength(2);
  });

  it('takes turns between sources among equally good matches and stops at 24', () => {
    const list = (p: string) => Array.from({ length: 20 }, (_, i) => r(`${p}${i}`, `tt${p}${i}`));
    const merged = mergeResults([list('a'), list('b')], 'zzz');
    expect(merged.slice(0, 4).map((x) => x.title)).toEqual(['a0', 'b0', 'a1', 'b1']);
    expect(merged).toHaveLength(24);
  });
});

/** The services as they answered on 2026-12-08, cut down. */
function fakeServices(over: Record<string, unknown> = {}) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (input: string) => {
    const url = decodeURIComponent(String(input));
    calls.push(url);
    const hit = Object.entries(over).find(([part]) => url.includes(part));
    if (hit) return hit[1] === 'hang' ? new Promise(() => {}) : new Response(JSON.stringify(hit[1]));
    if (url.includes('/search?q=')) return new Response('{"ok":false,"error_message":"SERVER_FAILURE_25"}', { status: 400 });
    if (url.includes('/justwatch')) {
      return new Response(JSON.stringify({ ok: true, description: [{ title: 'Spider-Noir', year: 2026, imdbId: 'tt30460310', type: 'SHOW' }] }));
    }
    if (url.includes('/catalog/series/') && /coll[eè]ge noir/i.test(url)) {
      return new Response(JSON.stringify({ metas: [{ imdb_id: 'tt32109806', name: 'Le Collège Noir', releaseInfo: '2023–' }] }));
    }
    return new Response('{"metas":[]}');
  });
  return calls;
}

describe('searchTitles', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('finds a title only Cinemeta has, while the loose lookup returns others', async () => {
    const calls = fakeServices();
    const results = await searchTitles('Collège Noir');
    expect(results[0]).toMatchObject({ imdbId: 'tt32109806', mediaType: 'tv' });
    expect(results.map((x) => x.title)).toContain('Spider-Noir');
    // A title matched, so Wikidata is not asked
    expect(calls.some((u) => u.includes('wikidata'))).toBe(false);
  });

  it('does not wait for a source that never answers', async () => {
    vi.useFakeTimers();
    fakeServices({ '/justwatch': 'hang' });
    const search = searchTitles('Collège Noir');
    await vi.advanceTimersByTimeAsync(8000);
    expect((await search).map((x) => x.imdbId)).toEqual(['tt32109806']);
  });

  it('throws when every source is unreachable, rather than reporting no results', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(searchTitles('Inception')).rejects.toThrow();
  });

  it('marks a title only the Cinemeta catalog has', async () => {
    fakeServices();
    const results = await searchTitles('Collège Noir');
    expect(results.find((x) => x.imdbId === 'tt32109806')?.catalogOnly).toBe(true);
    expect(results.find((x) => x.imdbId === 'tt30460310')?.catalogOnly).toBeUndefined();
  });

  const wikidata = {
    'list=search': { query: { search: [{ title: 'Q124322312' }] } },
    'action=wbgetentities': {
      entities: {
        Q124322312: {
          labels: { en: { value: 'Le Collège Noir - Lament from Auvergne' } },
          aliases: {},
          claims: { P345: [{ mainsnak: { datavalue: { value: 'tt32109806' } } }] },
        },
      },
    },
    // Cinemeta answers a series id under "movie" with a bare stub
    '/meta/movie/tt32109806': { meta: { id: 'tt32109806', name: 'Le Collège Noir' } },
    '/meta/series/tt32109806': { meta: { imdb_id: 'tt32109806', name: 'Le Collège Noir', moviedb_id: 238438, releaseInfo: '2023–', poster: 'p' } },
  };

  it('finds a title by another name through Wikidata when nothing matches', async () => {
    fakeServices(wikidata);
    const results = await searchTitles('Lament from Auvergne');
    expect(results[0]).toMatchObject({ title: 'Le Collège Noir', imdbId: 'tt32109806', mediaType: 'tv', poster: 'p' });
    expect(results.map((x) => x.title)).toContain('Spider-Noir');
  });

  it('ignores a Wikidata hit whose names do not contain the query', async () => {
    fakeServices(wikidata);
    const results = await searchTitles('completely different words');
    expect(results.map((x) => x.imdbId)).toEqual(['tt30460310']);
  });

  it('keeps the other results when Wikidata is down', async () => {
    fakeServices({ 'wikidata.org': { error: 'down' } });
    expect((await searchTitles('Lament from Auvergne')).map((x) => x.imdbId)).toEqual(['tt30460310']);
  });
});

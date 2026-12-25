import { describe, expect, it } from 'vitest';
import { catalogUrl, toRowResults } from '../../src/lib/discover';

describe('discover rows', () => {
  it('builds catalog urls with and without a genre', () => {
    expect(catalogUrl({ kind: 'movie', sort: 'top' })).toBe('https://v3-cinemeta.strem.io/catalog/movie/top.json');
    expect(catalogUrl({ kind: 'series', sort: 'top', genre: 'Sci-Fi' })).toBe('https://v3-cinemeta.strem.io/catalog/series/top/genre=Sci-Fi.json');
  });
  it('drops duplicates and titles without a poster, and caps the list', () => {
    const metas = [
      { imdb_id: 'tt1', name: 'A', poster: 'p', releaseInfo: '2020' },
      { imdb_id: 'tt1', name: 'A again', poster: 'p' },
      { imdb_id: 'tt2', name: 'No poster' },
      { imdb_id: 'tt3', name: 'C', poster: 'p' },
    ];
    expect(toRowResults(metas, 'movie').map((r) => r.imdbId)).toEqual(['tt1', 'tt3']);
    expect(toRowResults(metas, 'series', 1)).toHaveLength(1);
    expect(toRowResults(metas, 'series')[0].mediaType).toBe('tv');
  });
});

import { detailPath } from '../../src/lib/cinemeta';
describe('detailPath', () => {
  it('prefers the tmdb id in the route and carries both ids', () => {
    expect(detailPath({ title: 'A & B', imdbId: 'tt1', tmdb: '9', mediaType: 'tv' })).toBe('/detail/tv/9?title=A+%26+B&imdb=tt1&tmdb=9');
    expect(detailPath({ title: 'X', imdbId: 'tt1', mediaType: 'movie' })).toBe('/detail/movie/tt1?title=X&imdb=tt1');
  });
});

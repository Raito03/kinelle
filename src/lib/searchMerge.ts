/** One result list out of several search sources, closest title matches first. */
import type { SearchResult } from '../types/api';
import { normalizeTitle } from './justwatchMatch';

const ARTICLE = /^(the|a|an|le|la|les|l) (?=.)/;
const MAX_RESULTS = 24;

/** 0 same title, 1 starts with the query, 2 has every word of it, 3 none of these */
export function matchScore(title: string, query: string): number {
  const t = normalizeTitle(title).replace(ARTICLE, '');
  const q = normalizeTitle(query).replace(ARTICLE, '');
  if (!q) return 3;
  if (t === q) return 0;
  if (t.startsWith(q)) return 1;
  const words = normalizeTitle(title).split(' ');
  return normalizeTitle(query).split(' ').every((part) => words.some((word) => word.startsWith(part))) ? 2 : 3;
}

function keyOf(r: SearchResult): string {
  return r.imdbId ? r.imdbId.toLowerCase() : `${normalizeTitle(r.title)}|${r.year ?? ''}|${r.mediaType ?? ''}`;
}

/**
 * Merge the lists (most trusted source first). A title two sources share shows
 * once. Among equally good matches the sources take turns, in their own order.
 */
export function mergeResults(lists: SearchResult[][], query: string): SearchResult[] {
  const found = new Map<string, { result: SearchResult; score: number; place: number }>();
  const longest = Math.max(0, ...lists.map((list) => list.length));
  let place = 0;
  for (let i = 0; i < longest; i++) {
    for (let source = 0; source < lists.length; source++) {
      const next = lists[source][i];
      if (!next) continue;
      const key = keyOf(next);
      const score = matchScore(next.title, query);
      const seen = found.get(key);
      if (!seen) {
        found.set(key, { result: next, score, place: place++ });
        continue;
      }
      // Fill what is missing; show the name that fits the query best
      const have = seen.result;
      seen.result = {
        ...have,
        title: score < seen.score ? next.title : have.title,
        year: have.year ?? next.year,
        poster: have.poster || next.poster,
        mediaType: have.mediaType ?? next.mediaType,
      };
      seen.score = Math.min(seen.score, score);
    }
  }
  return [...found.values()]
    .sort((a, b) => a.score - b.score || a.place - b.place)
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.result);
}

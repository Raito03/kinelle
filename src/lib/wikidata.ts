/**
 * Titles by their other names ("Lament from Auvergne"). Wikidata (keyless) maps
 * a name in any language to an IMDb id; Cinemeta then gives the card.
 */
import type { SearchResult } from '../types/api';
import { getCinemetaResult } from './cinemeta';
import { corsFetch } from './fetcher';
import { matchScore } from './searchMerge';

// origin=* lets a browser read the answer
const API = 'https://www.wikidata.org/w/api.php?format=json&origin=*';

interface Entity {
  labels?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  claims?: { P345?: { mainsnak?: { datavalue?: { value?: string } } }[] };
}

export async function searchWikidata(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const options = signal ? { signal } : undefined;
  try {
    // haswbstatement:P345 = only things that have an IMDb id
    const found = await corsFetch(
      `${API}&action=query&list=search&srlimit=5&srsearch=${encodeURIComponent(`${query} haswbstatement:P345`)}`,
      options,
    );
    const ids: string[] = ((await found.json()).query?.search ?? []).map((hit: { title: string }) => hit.title);
    if (!ids.length) return [];

    const res = await corsFetch(`${API}&action=wbgetentities&props=labels|aliases|claims&ids=${ids.join('|')}`, options);
    const entities: Record<string, Entity> = (await res.json()).entities ?? {};

    const imdbIds = ids.flatMap((id) => {
      const entity = entities[id];
      const names = [
        ...Object.values(entity?.labels ?? {}),
        ...Object.values(entity?.aliases ?? {}).flat(),
      ];
      // Its search also matches descriptions, so check that a name really fits
      if (!names.some((name) => matchScore(name.value, query) < 3)) return [];
      const imdbId = entity.claims?.P345?.[0]?.mainsnak?.datavalue?.value;
      // "tt" is a title; people and companies have other prefixes
      return imdbId?.startsWith('tt') ? [imdbId] : [];
    });

    const results = await Promise.all(imdbIds.map((imdbId) => getCinemetaResult(imdbId, signal)));
    return results.filter((result) => result !== null);
  } catch {
    return [];
  }
}

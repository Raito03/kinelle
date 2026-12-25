import { useEffect, useState } from 'react';
import { LIBRARY_CHANGED, getMyList, getRecent, type SavedTitle } from '../lib/library';
import { FINISHED_AT, getContinueEntries, imdbFor, withUpNext, type ContinueEntry } from '../lib/continueWatching';
import { getSeasons, type SeasonMap } from '../lib/details';

export interface Library {
  continuing: ContinueEntry[];
  recent: SavedTitle[];
  myList: SavedTitle[];
}

const read = (): Library => ({ continuing: getContinueEntries(), recent: getRecent(), myList: getMyList() });

/** Continue watching, Recently opened and My List, kept current as they change. */
export function useLibrary(): Library {
  const [lib, setLib] = useState(read);
  // Season lists for shows whose saved episode is finished, to find what's next
  const [seasons, setSeasons] = useState<Record<string, SeasonMap | null>>({});
  const finishedKey = lib.continuing
    .filter((e) => e.type === 'tv' && e.episode && e.percent >= FINISHED_AT)
    .map((e) => e.tmdbId)
    .join(',');
  useEffect(() => {
    let alive = true;
    for (const tmdbId of finishedKey ? finishedKey.split(',') : []) {
      const imdb = imdbFor(tmdbId, lib.recent);
      if (!imdb || tmdbId in seasons) continue;
      void getSeasons(imdb).then((m) => alive && setSeasons((prev) => ({ ...prev, [tmdbId]: m })));
    }
    return () => { alive = false; };
    // seasons is read only to skip shows already looked up
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishedKey]);
  useEffect(() => {
    const refresh = () => {
      const next = read();
      setLib((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'peachifyProgress' || e.key.startsWith('kinelle_')) refresh();
    };
    window.addEventListener(LIBRARY_CHANGED, refresh);
    window.addEventListener('storage', onStorage);
    // Same-tab progress writes fire no event; a slow poll catches them
    const id = setInterval(refresh, 4000);
    return () => {
      window.removeEventListener(LIBRARY_CHANGED, refresh);
      window.removeEventListener('storage', onStorage);
      clearInterval(id);
    };
  }, []);
  return { ...lib, continuing: withUpNext(lib.continuing, (id) => seasons[id]) };
}

import { useEffect, useState } from 'react';
import { LIBRARY_CHANGED, getMyList, getRecent, type SavedTitle } from '../lib/library';
import { getContinueEntries, type ContinueEntry } from '../lib/continueWatching';

export interface Library {
  continuing: ContinueEntry[];
  recent: SavedTitle[];
  myList: SavedTitle[];
}

const read = (): Library => ({ continuing: getContinueEntries(), recent: getRecent(), myList: getMyList() });

/** Continue watching, Recently opened and My List, kept current as they change. */
export function useLibrary(): Library {
  const [lib, setLib] = useState(read);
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
  return lib;
}

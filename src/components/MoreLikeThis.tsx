import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PosterCard from './PosterCard';
import { Rail, RailItem } from './TitleRow';
import { loadRow, type DiscoverKind } from '../lib/discover';
import { detailPath, getTmdbIdFromCinemeta } from '../lib/cinemeta';
import type { SearchResult } from '../types/api';

interface Props {
  imdbId: string;
  mediaType: 'movie' | 'tv';
  genres: string[];
}

/** Other titles in the same first genre, from Cinemeta's catalog; hidden when there are none. */
export default function MoreLikeThis({ imdbId, mediaType, genres }: Props) {
  const navigate = useNavigate();
  const genre = genres[0];
  const kind: DiscoverKind = mediaType === 'tv' ? 'series' : 'movie';
  const [items, setItems] = useState<{ key: string; list: SearchResult[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const key = `${kind}:${genre}:${imdbId}`;

  useEffect(() => {
    if (!genre) return;
    let alive = true;
    void loadRow({ id: `like-${kind}-${genre}`, heading: '', kind, sort: 'top', genre }).then((list) => alive && setItems({ key, list }));
    return () => { alive = false; };
  }, [genre, kind, key]);

  const list = items?.key === key ? items.list.filter((r) => r.imdbId !== imdbId).slice(0, 18) : [];
  if (!list.length) return null;

  const open = async (r: SearchResult) => {
    setBusy(r.imdbId);
    try {
      const tmdb = await getTmdbIdFromCinemeta(r.imdbId, mediaType);
      navigate(detailPath({ title: r.title, imdbId: r.imdbId, tmdb, mediaType }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Rail heading="More like this">
      {list.map((r, i) => (
        <RailItem key={r.imdbId}>
          <PosterCard index={i} title={r.title} image={r.poster} busy={busy === r.imdbId} caption={r.year ?? ''} onOpen={() => void open(r)} />
        </RailItem>
      ))}
    </Rail>
  );
}

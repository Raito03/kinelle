import { useEffect, useRef, useState } from 'react';
import PosterCard from './PosterCard';
import { Rail, RailItem } from './TitleRow';
import { GENRE_ROWS, MAIN_ROWS, loadRow, type DiscoverRow } from '../lib/discover';
import type { SearchResult } from '../types/api';

interface Props {
  onOpen: (r: SearchResult) => void;
  busyId: string | null;
  onLoaded?: (any: boolean) => void;
}

function useRow(row: DiscoverRow, enabled: boolean): SearchResult[] {
  const [items, setItems] = useState<SearchResult[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void loadRow(row).then((r) => alive && setItems(r));
    return () => { alive = false; };
  }, [row, enabled]);
  return items;
}

function RowView({ row, enabled, onOpen, busyId, report }: { row: DiscoverRow; enabled: boolean; onOpen: Props['onOpen']; busyId: string | null; report?: (n: number) => void }) {
  const items = useRow(row, enabled);
  useEffect(() => { report?.(items.length); }, [items.length, report]);
  if (!items.length) return null;
  return (
    <Rail heading={row.heading}>
      {items.map((r, i) => (
        <RailItem key={r.imdbId}>
          <PosterCard
            index={i}
            title={r.title}
            image={r.poster}
            busy={busyId === r.imdbId}
            caption={[r.year, r.mediaType === 'tv' ? 'Series' : 'Movie'].filter(Boolean).join(' · ')}
            onOpen={() => onOpen(r)}
          />
        </RailItem>
      ))}
    </Rail>
  );
}

/** A genre row that waits until it is near the screen before asking for its titles. */
function LazyRow(props: { row: DiscoverRow; onOpen: Props['onOpen']; busyId: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <div ref={ref} style={{ minHeight: 1 }}>
      <RowView row={props.row} enabled={near} onOpen={props.onOpen} busyId={props.busyId} />
    </div>
  );
}

/** Popular, top-rated and genre rows for the home screen. */
export default function DiscoverRows({ onOpen, busyId, onLoaded }: Props) {
  const counts = useRef<Record<string, number>>({});
  const makeReport = (id: string) => (n: number) => {
    counts.current[id] = n;
    onLoaded?.(Object.values(counts.current).some((c) => c > 0));
  };
  const reports = useRef<Record<string, (n: number) => void>>({});
  const reportFor = (id: string) => (reports.current[id] ??= makeReport(id));
  return (
    <>
      {MAIN_ROWS.map((row) => (
        <RowView key={row.id} row={row} enabled onOpen={onOpen} busyId={busyId} report={reportFor(row.id)} />
      ))}
      {GENRE_ROWS.map((row) => (
        <LazyRow key={row.id} row={row} onOpen={onOpen} busyId={busyId} />
      ))}
    </>
  );
}

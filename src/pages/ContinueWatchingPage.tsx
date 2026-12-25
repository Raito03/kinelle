import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Chip from '@mui/material/Chip';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import StaticNoise from '../components/StaticNoise';
import PixelIcon from '../components/PixelIcons';
import PosterCard from '../components/PosterCard';
import { useInitialTvFocus } from '../hooks/useInitialTvFocus';
import { useWatchHistory } from '../hooks/useWatchHistory';
import { useLibrary } from '../hooks/useLibrary';
import { continueLink, imdbFor } from '../lib/continueWatching';
import { clearRecentSearches } from '../lib/searchHistory';
import { clearWatched } from '../lib/watched';
import { removePeachifyProgress } from '../lib/storage';
import { LIBRARY_CHANGED, clearRecent, removeRecent, restoreHistory, snapshotHistory, type HistorySnapshot, posterFor, timeAgo, titleQuery, toggleMyList, type SavedTitle } from '../lib/library';

const GRID = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(156px, 1fr))', lg: 'repeat(auto-fill, minmax(172px, 1fr))' },
  gap: { xs: 1.5, sm: 2.25 },
} as const;

function Section({ id, heading, count, children }: { id: string; heading: string; count: number; children: ReactNode }) {
  return (
    <Box component="section" id={id} aria-label={heading} sx={{ scrollMarginTop: 72, mb: { xs: 4, sm: 5 } }}>
      <Typography variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        <Box component="span" aria-hidden sx={{ width: 9, height: 9, bgcolor: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)' }} />
        {heading}
        <Typography component="span" variant="caption" sx={{ ml: 0.5 }}>{count}</Typography>
      </Typography>
      <Box sx={GRID}>{children}</Box>
    </Box>
  );
}

export default function ContinueWatchingPage() {
  const navigate = useNavigate();
  const { clearAll } = useWatchHistory();
  const { continuing, recent: allRecent, myList } = useLibrary();
  // What was just removed, kept for a few seconds so it can be put back
  const [undo, setUndo] = useState<{ message: string; snap: HistorySnapshot } | null>(null);
  const forget = (message: string, remove: () => void) => {
    const snap = snapshotHistory();
    remove();
    setUndo({ message, snap });
  };

  // Recently opened, minus titles already shown with real progress
  const withProgress = new Set(continuing.map((e) => e.tmdbId));
  const recent = allRecent.filter((t) => !withProgress.has(t.tmdb ?? t.id));
  const openTitle = (t: SavedTitle) => navigate(`/watch/${t.type}/${t.id}?${titleQuery(t)}`);
  const openDetail = (t: SavedTitle) => navigate(`/detail/${t.type}/${t.id}?${titleQuery(t)}`);

  // Drop a title from Continue watching: its progress, and its Recently opened
  // line (which would otherwise reappear there)
  const removeContinue = (tmdbId: string, type: 'movie' | 'tv') => {
    removePeachifyProgress(tmdbId, type);
    for (const t of allRecent) if ((t.tmdb ?? t.id) === tmdbId) removeRecent(t);
    window.dispatchEvent(new Event(LIBRARY_CHANGED));
  };

  const handleClear = () =>
    forget('History cleared', () => {
      clearAll();
      clearRecent();
      clearWatched();
      clearRecentSearches();
    });

  const isEmpty = continuing.length === 0 && recent.length === 0 && myList.length === 0;
  // TV: start on the first card; after Clear History (or Undo) the page changes shape, so land again
  useInitialTvFocus('[data-tv-initial], .MuiCardActionArea-root', isEmpty);

  const jumps = [
    { id: 'continue', label: 'Continue', count: continuing.length },
    { id: 'recent', label: 'Recent', count: recent.length },
    { id: 'my-list', label: 'My List', count: myList.length },
  ].filter((j) => j.count > 0);

  const snackbar = (
    <Snackbar
      open={undo !== null}
      autoHideDuration={6000}
      onClose={(_, reason) => {
        if (reason !== 'clickaway') setUndo(null);
      }}
      message={undo ? `${undo.message}` : ''}
      action={
        <Button
          color="inherit"
          size="small"
          onClick={() => {
            if (undo) restoreHistory(undo.snap);
            setUndo(null);
          }}
        >
          Undo
        </Button>
      }
    />
  );

  if (isEmpty) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '62vh', p: 3, textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <StaticNoise />
        <Box sx={{ color: 'var(--accent)', filter: 'drop-shadow(0 0 18px var(--accent-glow))', mb: 2.5, lineHeight: 0 }}>
          <PixelIcon name="watching" size={64} />
        </Box>
        <Typography variant="h5" component="h1" gutterBottom>
          No watch history
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 420, fontFamily: 'var(--font-mono)' }}>
          Start watching something and your progress will be saved here for quick resume.
        </Typography>
        <Button variant="contained" data-tv-initial="" onClick={() => navigate('/')}>
          Search for something to watch
        </Button>
        {snackbar}
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1600, mx: 'auto', px: { xs: 2, sm: 3 }, pt: { xs: 2.5, sm: 3.5 } }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Typography variant="h4" component="h1" className="px-cursor" sx={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Watching
        </Typography>
        {(continuing.length > 0 || recent.length > 0) && (
          <Button variant="outlined" color="error" size="small" startIcon={<DeleteSweepIcon />} onClick={handleClear}>
            Clear History
          </Button>
        )}
      </Box>

      {jumps.length > 1 && (
        <Box component="nav" aria-label="Jump to a section" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
          {jumps.map((j) => (
            <Chip
              key={j.id}
              label={`${j.label} · ${j.count}`}
              clickable
              variant="outlined"
              onClick={() => document.getElementById(j.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            />
          ))}
        </Box>
      )}

      {continuing.length > 0 && (
        <Section id="continue" heading="Continue watching" count={continuing.length}>
          {continuing.map((e, i) => (
            <PosterCard
              key={e.tmdbId}
              index={i}
              title={e.title}
              image={e.image || posterFor(imdbFor(e.tmdbId))}
              progress={e.percent}
              playable
              caption={e.upNext ? `Up next · S${e.season ?? 1}:E${e.episode}` : e.type === 'tv' && e.episode ? `S${e.season ?? 1}:E${e.episode} · ${Math.round(e.percent)}%` : `${Math.round(e.percent)}% watched`}
              onOpen={() => navigate(continueLink(e, imdbFor(e.tmdbId)))}
              onRemove={() => forget(`Removed ${e.title}`, () => removeContinue(e.tmdbId, e.type))}
            />
          ))}
        </Section>
      )}

      {recent.length > 0 && (
        <Section id="recent" heading="Recently opened" count={recent.length}>
          {recent.map((t, i) => (
            <PosterCard
              key={`${t.type}:${t.id}`}
              index={i}
              title={t.title}
              image={posterFor(t.imdb)}
              playable
              caption={`${t.type === 'tv' && t.episode ? `S${t.season ?? 1}:E${t.episode} · ` : ''}${timeAgo(t.at)}`}
              onOpen={() => openTitle(t)}
              onRemove={() => forget(`Removed ${t.title}`, () => removeRecent(t))}
            />
          ))}
        </Section>
      )}

      {myList.length > 0 && (
        <Section id="my-list" heading="My List" count={myList.length}>
          {myList.map((t, i) => (
            <PosterCard
              key={`${t.type}:${t.id}`}
              index={i}
              title={t.title}
              image={posterFor(t.imdb)}
              caption={t.type === 'tv' ? 'Series' : 'Movie'}
              onOpen={() => openDetail(t)}
              onRemove={() => toggleMyList(t)}
            />
          ))}
        </Section>
      )}

      {snackbar}
    </Box>
  );
}

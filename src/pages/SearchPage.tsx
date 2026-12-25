import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import StaticNoise from '../components/StaticNoise';
import StickerEgg from '../components/StickerEgg';
import PixelIcon from '../components/PixelIcons';
import PosterCard, { PosterTag } from '../components/PosterCard';
import DiscoverRows from '../components/DiscoverRows';
import { Rail, RailItem } from '../components/TitleRow';
import { useIMDbSearch } from '../hooks/useIMDbSearch';
import { useJustWatch } from '../hooks/useJustWatch';
import { useLibrary } from '../hooks/useLibrary';
import { getTmdbIdFromCinemeta } from '../lib/cinemeta';
import { continueLink, imdbFor } from '../lib/continueWatching';
import { posterFor, titleQuery, type SavedTitle } from '../lib/library';
import { pxFrame } from '../lib/pixel';
import { addRecentSearch, clearRecentSearches, getRecentSearches } from '../lib/searchHistory';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import type { SearchResult, JustWatchTitle } from '../types/api';

const GRID = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(160px, 1fr))', lg: 'repeat(auto-fill, minmax(176px, 1fr))' },
  gap: { xs: 1.5, sm: 2.25 },
} as const;

/** MOVIE / SHOW for a card: from the search source, else from its JustWatch match */
function kindOf(result: SearchResult, info?: JustWatchTitle): 'MOVIE' | 'SHOW' | null {
  if (result.mediaType) return result.mediaType === 'tv' ? 'SHOW' : 'MOVIE';
  return info?.type ?? null;
}

function Rating({ info }: { info?: JustWatchTitle }) {
  if (!info?.tomatoMeter) return null;
  return (
    <Box
      component="span"
      title="Rotten Tomatoes"
      sx={{
        px: 0.5, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.72rem', lineHeight: '16px', color: '#000',
        bgcolor: info.tomatoCertifiedFresh ? '#fa320a' : '#ffd000', borderRadius: 'var(--r)', boxShadow: pxFrame('rgba(0,0,0,0.5)', 1),
      }}
    >
      {info.tomatoMeter}%
    </Box>
  );
}

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setQuery, results, loading, error, search } = useIMDbSearch();
  const { fetchStreamingInfo } = useJustWatch();
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [streamingInfo, setStreamingInfo] = useState<Map<string, JustWatchTitle>>(new Map());
  const { continuing, recent, myList } = useLibrary();
<<<<<<< HEAD
  const [hasDiscover, setHasDiscover] = useState(false);
  const [searches, setSearches] = useState(getRecentSearches);
=======
  // The filter belongs to one search; a new query starts at All
  const [picked, setKindFilter] = useState<{ query: string; kind: 'ALL' | 'MOVIE' | 'SHOW' }>({ query: '', kind: 'ALL' });
>>>>>>> b877c6d (Search: All / Movies / Shows filter chips)

  const urlQuery = searchParams.get('q') || '';

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery, setQuery]);

  useEffect(() => {
    results.forEach(async (result) => {
      if (!streamingInfo.has(result.imdbId)) {
        try {
          const info = await fetchStreamingInfo(result.title, result.imdbId, { year: result.year, mediaType: result.mediaType });
          if (info) {
            setStreamingInfo((prev) => new Map(prev).set(result.imdbId, info));
          }
        } catch {
          // fetchStreamingInfo handles its own errors internally, this catches any unexpected failure
        }
      }
    });
  // streamingInfo is only read to skip lookups already done; depending on it would re-run per result
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, fetchStreamingInfo]);

  const handleCardClick = async (result: SearchResult) => {
    setResolvingId(result.imdbId);
    if (urlQuery) addRecentSearch(urlQuery);
    try {
      const info = streamingInfo.get(result.imdbId);
      // The kind the search source gave, else JustWatch's (only ever the same title)
      const isTv = result.mediaType ? result.mediaType === 'tv' : info?.type === 'SHOW';
      // Pass both IDs so the player can pick the right one for the active server;
      // the result's own IMDb id comes first
      const imdbId = result.imdbId || info?.imdbId || '';
      // Most players need a TMDB id; look it up if JustWatch didn't provide one.
      const tmdbId = info?.tmdbId || (imdbId ? await getTmdbIdFromCinemeta(imdbId, isTv ? 'tv' : 'movie') : '');
      // Neither id: there is nothing a detail or player route could open
      if (!tmdbId && !imdbId) return;
      const params = new URLSearchParams();
      params.set('title', result.title);
      if (imdbId) params.set('imdb', imdbId);
      if (tmdbId) params.set('tmdb', tmdbId);
      // The detail screen first; its Play button opens the player with the same ids
      navigate(`/detail/${isTv ? 'tv' : 'movie'}/${tmdbId || imdbId}?${params.toString()}`);
    } finally {
      setResolvingId(null);
    }
  };

  const kindFilter = picked.query === urlQuery ? picked.kind : 'ALL';
  const kindCounts = { MOVIE: 0, SHOW: 0 };
  for (const r of results) {
    const k = kindOf(r, streamingInfo.get(r.imdbId));
    if (k) kindCounts[k]++;
  }
  const filtered = kindFilter === 'ALL' ? results : results.filter((r) => kindOf(r, streamingInfo.get(r.imdbId)) === kindFilter);
  // Only worth offering when the results hold both kinds
  const showChips = kindCounts.MOVIE > 0 && kindCounts.SHOW > 0;

  const openDetail = (t: SavedTitle) => navigate(`/detail/${t.type}/${t.id}?${titleQuery(t)}`);

  if (!urlQuery) {
    const hasLibrary = continuing.length > 0 || recent.length > 0 || myList.length > 0 || hasDiscover || searches.length > 0;
    return (
      <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 1600, mx: 'auto', px: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            minHeight: hasLibrary ? { xs: '34vh', md: '38vh' } : '64vh',
            py: { xs: 4, md: 6 },
            // A phone on its side: a slim hero, so the rows show without scrolling
            '@media (max-height: 500px)': { minHeight: 'auto', py: 2.5, '& .hero-icon': { display: 'none' }, '& h1': { fontSize: '1.6rem' } },
          }}
        >
          <StickerEgg>
            <Box className="hero-icon" sx={{ color: 'var(--accent)', filter: 'drop-shadow(0 0 18px var(--accent-glow))', mb: 2.5, lineHeight: 0 }}>
              <PixelIcon name="search" size={64} />
            </Box>
          </StickerEgg>
          <Typography
            variant="h2"
            component="h1"
            className="px-cursor"
            sx={{
              mb: 1.5,
              maxWidth: 900,
              background: 'linear-gradient(135deg, var(--halo-white), var(--radio-gold) 70%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 0 40px var(--accent-glow)',
              '&::after': { WebkitTextFillColor: 'initial' },
            }}
          >
            What do you want to watch?
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 520, fontSize: { xs: '1rem', sm: '1.1rem' }, fontFamily: 'var(--font-mono)', letterSpacing: '0.03em' }}>
            Dial in... find any movie or TV show and start streaming instantly
          </Typography>
        </Box>

        {searches.length > 0 && (
          <Box component="section" aria-label="Recent searches" sx={{ mb: { xs: 3, sm: 4 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 1.25 }}>
              <Typography variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 1, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                <Box component="span" aria-hidden sx={{ width: 9, height: 9, bgcolor: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)' }} />
                Recent searches
              </Typography>
              <Button size="small" onClick={() => { clearRecentSearches(); setSearches([]); }}>Clear</Button>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, px: '3px', pb: '3px' }}>
              {searches.map((q) => (
                <Chip
                  key={q}
                  label={q}
                  clickable
                  onClick={() => navigate(`/?q=${encodeURIComponent(q)}`)}
                  sx={{ borderRadius: 'var(--r)', boxShadow: pxFrame('var(--line)', 2), height: 40, fontSize: '0.95rem', maxWidth: '100%' }}
                />
              ))}
            </Box>
          </Box>
        )}
        {continuing.length > 0 && (
          <Rail heading="Continue watching">
            {continuing.slice(0, 20).map((e, i) => (
              <RailItem key={e.tmdbId}>
                <PosterCard
                  index={i}
                  title={e.title}
                  image={e.image || posterFor(imdbFor(e.tmdbId))}
                  progress={e.percent}
                  playable
                  caption={e.upNext ? `Up next · S${e.season ?? 1}:E${e.episode}` : e.type === 'tv' && e.episode ? `S${e.season ?? 1}:E${e.episode} · ${Math.round(e.percent)}%` : `${Math.round(e.percent)}% watched`}
                  onOpen={() => navigate(continueLink(e, imdbFor(e.tmdbId)))}
                />
              </RailItem>
            ))}
          </Rail>
        )}
        {recent.length > 0 && (
          <Rail heading="Recently opened">
            {recent.map((t, i) => (
              <RailItem key={`${t.type}:${t.id}`}>
                <PosterCard
                  index={i}
                  title={t.title}
                  image={posterFor(t.imdb)}
                  caption={t.type === 'tv' && t.episode ? `S${t.season ?? 1}:E${t.episode}` : t.type === 'tv' ? 'Series' : 'Movie'}
                  onOpen={() => openDetail(t)}
                />
              </RailItem>
            ))}
          </Rail>
        )}
        {myList.length > 0 && (
          <Rail heading="My List">
            {myList.map((t, i) => (
              <RailItem key={`${t.type}:${t.id}`}>
                <PosterCard index={i} title={t.title} image={posterFor(t.imdb)} caption={t.type === 'tv' ? 'Series' : 'Movie'} onOpen={() => openDetail(t)} />
              </RailItem>
            ))}
          </Rail>
        )}
        <DiscoverRows onOpen={handleCardClick} busyId={resolvingId} onLoaded={setHasDiscover} />
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 1600, mx: 'auto', px: { xs: 2, sm: 3 }, pt: { xs: 2.5, sm: 3.5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
        <Typography variant="h5" component="h1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {loading ? 'Searching' : 'Results'}
          <Box component="span" sx={{ color: 'var(--radio-gold)' }}> · “{urlQuery}”</Box>
        </Typography>
        {!loading && results.length > 0 && (
          <Typography variant="caption">{filtered.length} found</Typography>
        )}
      </Box>

      {showChips && (
        <Box role="group" aria-label="Filter results" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2.5 }}>
          {([['ALL', 'All'], ['MOVIE', 'Movies'], ['SHOW', 'Shows']] as const).map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              clickable
              aria-pressed={kindFilter === value}
              color={kindFilter === value ? 'primary' : 'default'}
              variant={kindFilter === value ? 'filled' : 'outlined'}
              onClick={() => setKindFilter({ query: urlQuery, kind: value })}
            />
          ))}
        </Box>
      )}

      {!loading && error && (
        <Box role="alert" sx={{ textAlign: 'center', position: 'relative', py: 8, overflow: 'hidden' }}>
          <StaticNoise />
          <Typography variant="h6" sx={{ color: 'var(--radio-gold)' }}>
            Can't reach the catalog
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2, fontFamily: 'var(--font-mono)' }}>
            Check your connection, then try again
          </Typography>
          <Button variant="contained" onClick={() => search(urlQuery)}>
            Retry
          </Button>
        </Box>
      )}

      {!loading && !error && results.length === 0 && (
        <Box sx={{ textAlign: 'center', position: 'relative', py: 8, overflow: 'hidden' }}>
          <StaticNoise />
          <Typography variant="h6" sx={{ color: 'var(--radio-gold)', overflowWrap: 'anywhere' }}>
            No signal found for "{urlQuery}"...
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontFamily: 'var(--font-mono)' }}>
            Tune the dial and try again
          </Typography>
        </Box>
      )}

      <Box sx={GRID}>
        {filtered.map((result, index) => {
          const info = streamingInfo.get(result.imdbId);
          return (
            <PosterCard
              key={result.imdbId || `${result.title}-${result.year}-${result.mediaType}`}
              index={index}
              title={result.title}
              image={result.poster}
              busy={resolvingId === result.imdbId}
              tag={
                kindOf(result, info) || result.catalogOnly ? (
                  <>
                    {kindOf(result, info) && <PosterTag>{kindOf(result, info)}</PosterTag>}
                    {result.catalogOnly && (
                      <Box component="span" title="Only the catalog lists this title; a video server may not have it">
                        <PosterTag>May not be available</PosterTag>
                      </Box>
                    )}
                  </>
                ) : undefined
              }
              caption={
                <>
                  {result.year && <span>{result.year}</span>}
                  <Rating info={info} />
                </>
              }
              onOpen={() => handleCardClick(result)}
            />
          );
        })}
        {loading &&
          Array.from({ length: 12 }).map((_, i) => (
            <Card key={`skeleton-${i}`} aria-hidden>
              <Skeleton variant="rectangular" sx={{ aspectRatio: '2/3', height: 'auto' }} />
              <Box sx={{ p: 1.25 }}>
                <Skeleton variant="text" width="85%" height={18} />
                <Skeleton variant="text" width="40%" height={14} />
              </Box>
            </Card>
          ))}
      </Box>
    </Box>
  );
}

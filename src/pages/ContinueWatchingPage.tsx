import { useMemo, useEffect, useState } from 'react';
import { useWatchHistory } from '../hooks/useWatchHistory';
import StaticNoise from '../components/StaticNoise';
import { useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import CardContent from '@mui/material/CardContent';
import CardActionArea from '@mui/material/CardActionArea';
import LinearProgress from '@mui/material/LinearProgress';
import Button from '@mui/material/Button';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import { getPeachifyProgress } from '../lib/storage';
import TitleRow from '../components/TitleRow';
import { LIBRARY_CHANGED, clearRecent, getMyList, getRecent, timeAgo, titleQuery, toggleMyList, type SavedTitle } from '../lib/library';

export default function ContinueWatchingPage() {
  const navigate = useNavigate();
  const { clearAll } = useWatchHistory();
  // The value is unused: bumping it re-renders, which re-reads localStorage
  const [, setTick] = useState(0);

  // Re-read localStorage when peachifyProgress changes (from another tab or iframe message)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'peachifyProgress') {
        setTick((t) => t + 1);
      }
    };
    const bump = () => setTick((t) => t + 1);
    window.addEventListener('storage', handleStorage);
    window.addEventListener(LIBRARY_CHANGED, bump);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(LIBRARY_CHANGED, bump);
    };
  }, []);

  // Also re-read periodically while on this page to catch in-tab updates
  // (storage events only fire cross-tab, not for same-tab localStorage writes)
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 2000);
    return () => clearInterval(interval);
  }, []);

  const watchProgress = getPeachifyProgress();

  const entries = useMemo(() => {
    const data = Object.entries(watchProgress)
      .filter(([, entry]) => entry.progress && entry.progress.duration > 0)
      .map(([tmdbId, entry]) => ({
        tmdbId,
        ...entry,
        progressPercent: Math.min(
          100,
          Math.max(0, (entry.progress.watched / entry.progress.duration) * 100)
        ),
      }))
      .sort((a, b) => (b.last_updated || 0) - (a.last_updated || 0));

    return data;
  }, [watchProgress]);

  const handleCardClick = (entry: (typeof entries)[0]) => {
    const startAt = entry.progress?.watched || 0;
    // For TV shows, read season/episode from either normalized fields or legacy fields
    const season = entry.type === 'tv' ? (entry.season ?? entry.last_season_watched) : undefined;
    const episode = entry.type === 'tv' ? (entry.episode ?? entry.last_episode_watched) : undefined;
    const seasonParam = season ? `&season=${season}` : '';
    const episodeParam = episode ? `&episode=${episode}` : '';
    navigate(
      `/watch/${entry.type}/${entry.tmdbId}?title=${encodeURIComponent(entry.title)}&tmdb=${entry.tmdbId}${seasonParam}${episodeParam}${startAt > 0 ? `&startAt=${startAt}` : ''}`
    );
  };

  const handleClear = () => {
    if (window.confirm('Delete all watch history? This cannot be undone.')) {
      clearAll();
      clearRecent();
    }
  };

  // Recently opened, minus titles already shown with real progress
  const withProgress = new Set(entries.map((e) => String(e.tmdbId)));
  const recent = getRecent().filter((t) => !withProgress.has(t.tmdb ?? t.id));
  const myList = getMyList();
  const openTitle = (t: SavedTitle) => navigate(`/watch/${t.type}/${t.id}?${titleQuery(t)}`);
  const openDetail = (t: SavedTitle) => navigate(`/detail/${t.type}/${t.id}?${titleQuery(t)}`);
  const recentCaption = (t: SavedTitle) => `${t.type === 'tv' && t.episode ? `S${t.season ?? 1}:E${t.episode} · ` : ''}${timeAgo(t.at)}`;

  if (entries.length === 0 && recent.length === 0 && myList.length === 0) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          p: 3,
          textAlign: 'center',
          position: 'relative',
        }}
      >
        <StaticNoise />
        <PlayCircleOutlineIcon sx={{ fontSize: 64, color: 'var(--accent)', mb: 2, filter: 'drop-shadow(0 0 20px var(--accent-glow))' }} />
        <Typography variant="h5" fontWeight={700} gutterBottom sx={{ fontFamily: '"Montserrat", sans-serif' }}>
          No watch history
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 400, fontFamily: '"Space Mono", monospace' }}>
          Start watching something and your progress will be saved here for quick resume.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')}>
          Search for something to watch
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" fontWeight={600}>
          Watching
        </Typography>
        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteSweepIcon />}
          onClick={handleClear}
        >
          Clear History
        </Button>
      </Box>

      {entries.length > 0 && (
      <Box component="section" aria-label="Continue watching" sx={{ mb: 4 }}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Continue watching</Typography>
      <Grid container spacing={2}>
        {entries.map((entry) => (
          <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2, tv: 2 }} key={entry.tmdbId}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea
                onClick={() => handleCardClick(entry)}
                onKeyDown={(e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick(entry);
                  }
                }}
              >
                <Box sx={{ position: 'relative', aspectRatio: '16/9' }}>
                  {entry.poster_path ? (
                    <CardMedia
                      component="img"
                      image={`https://image.tmdb.org/t/p/w500${entry.poster_path}`}
                      alt={entry.title}
                      sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : entry.backdrop_path ? (
                    <CardMedia
                      component="img"
                      image={`https://image.tmdb.org/t/p/w780${entry.backdrop_path}`}
                      alt={entry.title}
                      sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Box
                      sx={{
                        width: '100%',
                        height: '100%',
                        bgcolor: 'grey.800',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <PlayCircleOutlineIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                    </Box>
                  )}
                  <PlayCircleOutlineIcon
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      fontSize: { xs: 48, tv: 64 },
                      color: '#fff',
                      opacity: 0,
                      transition: 'opacity 0.2s',
                      '.MuiCardActionArea-root:hover &, .MuiCardActionArea-root:focus-visible &': { opacity: 1 },
                    }}
                  />
                  <LinearProgress
                    variant="determinate"
                    value={entry.progressPercent}
                    sx={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: 4,
                      bgcolor: 'transparent',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: 'primary.main',
                      },
                    }}
                  />
                </Box>
                <CardContent sx={{ py: 1.5, px: 1.5 }}>
                  <Typography variant="subtitle2" fontWeight={600} noWrap>
                    {entry.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {Math.round(entry.progressPercent)}% watched
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
      </Box>
      )}

      <TitleRow heading="Recently opened" items={recent} caption={recentCaption} onOpen={openTitle} />
      <TitleRow
        heading="My List"
        items={myList}
        caption={(t) => (t.type === 'tv' ? 'Series' : 'Movie')}
        onOpen={openDetail}
        onRemove={(t) => toggleMyList(t)}
      />
    </Box>
  );
}

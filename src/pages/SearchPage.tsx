import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import CardContent from '@mui/material/CardContent';
import CardActionArea from '@mui/material/CardActionArea';
import Skeleton from '@mui/material/Skeleton';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import StaticNoise from '../components/StaticNoise';
import StickerEgg from '../components/StickerEgg';
import MovieIcon from '@mui/icons-material/Movie';
import TvIcon from '@mui/icons-material/Tv';
import { useIMDbSearch } from '../hooks/useIMDbSearch';
import { useJustWatch } from '../hooks/useJustWatch';
import { getTmdbIdFromCinemeta } from '../lib/cinemeta';
import type { SearchResult, JustWatchTitle } from '../types/api';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setQuery, results, loading } = useIMDbSearch();
  const { fetchStreamingInfo } = useJustWatch();
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [streamingInfo, setStreamingInfo] = useState<Map<string, JustWatchTitle>>(new Map());

  const urlQuery = searchParams.get('q') || '';

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery, setQuery]);

  useEffect(() => {
    results.forEach(async (result) => {
      if (!streamingInfo.has(result.imdbId)) {
        try {
          const info = await fetchStreamingInfo(result.title, result.imdbId);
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

    try {
      const info = streamingInfo.get(result.imdbId);

      // Determine media type primarily from JustWatch, else from the search source.
      const isTv = info ? info.type === 'SHOW' : result.mediaType === 'tv';

      // Pass both IDs so the player can pick the right one for the active server
      const imdbId = info?.imdbId ?? result.imdbId;
      // Most players need a TMDB id; look it up if JustWatch didn't provide one.
      const tmdbId = info?.tmdbId || (await getTmdbIdFromCinemeta(imdbId, isTv ? 'tv' : 'movie'));

      // Use TMDB ID as primary path param (works for most servers)
      // Pass IMDb ID as query param for servers that need it (Peachify, EmbedSU, 2Embed)
      const params = new URLSearchParams();
      params.set('title', result.title);
      if (imdbId) params.set('imdb', imdbId);
      if (tmdbId) params.set('tmdb', tmdbId);

      // The detail screen first; its Play button opens the player with the same ids
      const navUrl = `/detail/${isTv ? 'tv' : 'movie'}/${tmdbId || imdbId}?${params.toString()}`;

      navigate(navUrl);
    } finally {
      setResolvingId(null);
    }
  };

  const sortedResults = useMemo(() => {
    return [...results].sort((a, b) => (b.rank || 0) - (a.rank || 0));
  }, [results]);

  const showHero = !urlQuery;

  return (
    <Box sx={{ position: 'relative', minHeight: '100%' }}>
      {/* Animated background now lives globally in Layout (MoltenMetal + VHS scanlines) */}

      {/* Content layer */}
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        {showHero ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '70vh',
              p: 3,
              textAlign: 'center',
            }}
          >
              <StickerEgg>
              <SearchOutlinedIcon
                sx={{
                  fontSize: { xs: 64, tv: 120 },
                  color: 'var(--accent)',
                  mb: 3,
                  opacity: 0.85,
                  filter: 'drop-shadow(0 0 20px var(--accent-glow))',
                }}
              />
              </StickerEgg>
            <Typography
              variant="h2"
              sx={{
                mb: 1.5,
                fontWeight: 800,
                fontSize: { xs: undefined, tv: '3.5rem' },
                // Gradient text fill (halo-white → radio-gold)
                background: 'linear-gradient(135deg, var(--halo-white), var(--radio-gold) 70%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 0 40px var(--accent-glow)',
              }}
            >
              What do you want to watch?
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 480, fontSize: { xs: '1.1rem', tv: '1.4rem' }, fontFamily: '"Space Mono", monospace', letterSpacing: '0.04em' }}>
              Dial in... find any movie or TV show and start streaming instantly
            </Typography>
          </Box>
        ) : (
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            {urlQuery && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
                  {loading ? 'Searching...' : `Results for "${urlQuery}"`}
                </Typography>
              </Box>
            )}

            {!loading && sortedResults.length === 0 && urlQuery && (
              <Box sx={{ textAlign: 'center', position: 'relative', py: 8 }}>
                <StaticNoise />
                <Typography
                  variant="h6"
                  color="text.secondary"
                  sx={{ fontFamily: '"Space Mono", monospace', color: 'var(--radio-gold)' }}
                >
                  No signal found for "{urlQuery}"...
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontFamily: '"Space Mono", monospace' }}>
                  Tune the dial and try again
                </Typography>
              </Box>
            )}

            <Grid container spacing={2}>
              {sortedResults.map((result, index) => {
                const info = streamingInfo.get(result.imdbId);
                const isResolvingThis = resolvingId === result.imdbId;

                return (
                  <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2, tv: 2 }} key={result.imdbId}>
                    <Card
                      className="result-card"
                      style={{
                        // 0.05s apart on arrival, capped so long lists don't crawl
                        animationDelay: `${Math.min(index, 14) * 0.05}s`,
                        ['--rim-delay' as string]: `${(index % 12) * 0.45}s`,
                      }}
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        opacity: isResolvingThis ? 0.7 : 1,
                      }}
                    >
                      <CardActionArea
                        onClick={() => handleCardClick(result)}
                        onKeyDown={(e: React.KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleCardClick(result);
                          }
                        }}
                        sx={{ height: '100%' }}
                      >
                        <Box sx={{ position: 'relative', aspectRatio: '2/3', overflow: 'hidden' }}>
                          <CardMedia
                            component="img"
                            image={result.poster}
                            alt={result.title}
                            sx={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              // Slight desaturation at rest, full color on hover
                              filter: 'saturate(0.85)',
                              transition: 'filter 0.3s ease, transform 0.3s cubic-bezier(0.4,0,0.2,1)',
                              '.MuiCardActionArea-root:hover &': {
                                filter: 'saturate(1)',
                                transform: 'scale(1.06)',
                              },
                            }}
                            loading="lazy"
                          />
                          <span className="poster-title" aria-hidden="true">{result.title}</span>
                          {isResolvingThis && (
                            <Box
                              sx={{
                                position: 'absolute',
                                inset: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: 'rgba(5, 5, 5, 0.6)',
                              }}
                            >
                              <CircularProgress size={36} sx={{ color: 'var(--radio-gold)' }} />
                            </Box>
                          )}
                          {info && (
                            <Chip
                              size="small"
                              icon={info.type === 'MOVIE' ? <MovieIcon /> : <TvIcon />}
                              label={info.type}
                              sx={{
                                position: 'absolute',
                                top: 8,
                                left: 8,
                                bgcolor: 'rgba(5, 5, 5, 0.8)',
                                color: 'var(--radio-gold)',
                                border: '1px solid var(--border-subtle)',
                                backdropFilter: 'blur(8px)',
                                fontSize: { xs: '0.65rem', tv: '0.85rem' },
                                '& .MuiChip-icon': { fontSize: { xs: 13, tv: 16 }, color: 'var(--radio-gold)' },
                              }}
                            />
                          )}
                        </Box>
                        <CardContent sx={{ py: 1.5, px: 1.5 }}>
                          <Typography
                            variant="subtitle2"
                            fontWeight={600}
                            noWrap
                            title={result.title}
                          >
                            {result.title}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                            {result.year && (
                              <Typography variant="caption" color="text.secondary">
                                {result.year}
                              </Typography>
                            )}
                            {info?.tomatoMeter !== undefined && info.tomatoMeter > 0 && (
                              <Chip
                                size="small"
                                label={`${info.tomatoMeter}%`}
                                sx={{
                                  height: { xs: 17, tv: 22 },
                                  fontSize: { xs: '0.6rem', tv: '0.75rem' },
                                  fontWeight: 700,
                                  bgcolor: info.tomatoCertifiedFresh ? '#fa320a' : '#ffd000',
                                  color: '#000',
                                }}
                              />
                            )}
                          </Box>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}

              {loading &&
                Array.from({ length: 12 }).map((_, i) => (
                  <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2, tv: 2 }} key={`skeleton-${i}`}>
                    <Card>
                      <Skeleton variant="rectangular" sx={{ aspectRatio: '2/3' }} />
                      <CardContent sx={{ py: 1.5, px: 1.5 }}>
                        <Skeleton variant="text" width="85%" height={18} />
                        <Skeleton variant="text" width="40%" height={14} />
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
            </Grid>
          </Box>
        )}
      </Box>
    </Box>
  );
}

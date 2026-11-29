import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import MovieIcon from '@mui/icons-material/Movie';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { isInMyList, toggleMyList, type SavedTitle } from '../lib/library';
import BookmarkAddIcon from '@mui/icons-material/BookmarkAddOutlined';
import BookmarkAddedIcon from '@mui/icons-material/BookmarkAdded';
import { genreColour, getTitleDetails, initials, type TitleDetails } from '../lib/details';
import { useGoBack } from '../hooks/useBackNavigation';
import { isAndroidTV } from '../lib/platform';

const MAX_TILT = 16;

export default function DetailPage() {
  const { type, mediaId } = useParams<{ type: 'movie' | 'tv'; mediaId: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const mediaType = type === 'tv' ? 'tv' : 'movie';
  const imdbId = params.get('imdb') ?? '';
  const title = params.get('title') || 'Untitled';

  // Keyed by title, so a result for the previous one is never shown
  const [loaded, setLoaded] = useState<{ key: string; details: TitleDetails | null } | null>(null);
  const key = `${mediaType}:${imdbId}`;
  const loading = loaded?.key !== key;
  const details = loading ? null : loaded.details;

  const [trailerOpen, setTrailerOpen] = useState(false);
  const saved: Omit<SavedTitle, 'at'> = { id: mediaId ?? '', type: mediaType, title, imdb: imdbId || undefined, tmdb: params.get('tmdb') || undefined };
  const [inList, setInList] = useState(() => isInMyList(saved));
  const posterRef = useRef<HTMLDivElement>(null);
  // Which poster has finished loading, so the next title starts from the placeholder again
  const [readyPoster, setReadyPoster] = useState('');
  const posterReady = !!details?.poster && readyPoster === details.poster;
  const setPosterReady = (ok: boolean) => setReadyPoster(ok && details?.poster ? details.poster : '');

  useEffect(() => {
    let current = true;
    getTitleDetails(imdbId, mediaType).then((d) => current && setLoaded({ key, details: d }));
    return () => {
      current = false;
    };
  }, [imdbId, mediaType, key]);

  // The poster leans back in 3D as the page scrolls
  useEffect(() => {
    window.scrollTo(0, 0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tilt = () => {
      const progress = Math.min(1, window.scrollY / 320);
      posterRef.current?.style.setProperty(
        'transform',
        `perspective(900px) rotateX(${progress * MAX_TILT}deg) rotateY(${-8 + progress * 8}deg)`,
      );
    };
    tilt();
    window.addEventListener('scroll', tilt, { passive: true });
    return () => window.removeEventListener('scroll', tilt);
  }, [key]);

  const play = () => navigate(`/watch/${mediaType}/${mediaId}?${params.toString()}`);
  const border = genreColour(details?.genres ?? []);
  const facts = [details?.year, details?.runtime, details?.rating && `IMDb ${details.rating}`].filter(Boolean);

  return (
    <Box sx={{ position: 'relative', minHeight: '85vh', pb: 12 }}>
      {/* Blurred backdrop under a 70% void overlay */}
      <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: -1 }}>
        {details?.backdrop && (
          <Box
            sx={{
              position: 'absolute', inset: -24,
              backgroundImage: `url("${details.backdrop}")`,
              backgroundSize: 'cover', backgroundPosition: 'center top',
              filter: 'blur(14px)',
            }}
          />
        )}
        <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(5, 5, 5, 0.7)' }} />
      </Box>

      <Box sx={{ maxWidth: { xs: 1000, tv: 1400 }, mx: 'auto', p: { xs: 2, sm: 3 } }}>
        <IconButton aria-label="Back" onClick={goBack} sx={{ mb: 1, color: 'var(--halo-white)', bgcolor: 'var(--glass-dark)' }}>
          <ArrowBackIcon />
        </IconButton>

        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2, sm: 4 }, alignItems: { xs: 'center', sm: 'flex-start' } }}>
          <Box
            ref={posterRef}
            sx={{
              flexShrink: 0, width: { xs: 180, sm: 230, tv: 300 }, aspectRatio: '2/3',
              borderRadius: 3, overflow: 'hidden', bgcolor: 'var(--void-elevated)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.6), 0 0 28px var(--accent-glow)',
              transformOrigin: 'center bottom', transition: 'transform 0.12s linear',
            }}
          >
            {loading || details?.poster ? (
              <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
                {!posterReady && <Skeleton variant="rectangular" animation="wave" sx={{ position: 'absolute', inset: 0, height: '100%' }} />}
                {details?.poster && (
                  <Box
                    component="img"
                    src={details.poster}
                    alt={`${title} poster`}
                    onLoad={() => setPosterReady(true)}
                    sx={{ position: 'relative', width: '100%', height: '100%', objectFit: 'cover', opacity: posterReady ? 1 : 0, transition: 'opacity 0.35s ease' }}
                  />
                )}
              </Box>
            ) : (
              <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}>
                <MovieIcon sx={{ fontSize: 64, color: 'var(--accent)' }} />
              </Box>
            )}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, width: '100%', textAlign: { xs: 'center', sm: 'left' } }}>
            <Typography variant="h4" component="h1" fontWeight={800} sx={{ fontFamily: '"Montserrat", sans-serif' }}>
              {title}
            </Typography>
            {facts.length > 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {facts.join(' · ')}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5, justifyContent: { xs: 'center', sm: 'flex-start' } }}>
              {details?.genres.map((g) => <Chip key={g} label={g} size="small" variant="outlined" sx={{ borderColor: border }} />)}
            </Box>

            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 2.5, justifyContent: { xs: 'center', sm: 'flex-start' } }}>
              <Button variant="contained" size="large" startIcon={<PlayArrowIcon />} onClick={play} autoFocus={isAndroidTV()}>
                Play
              </Button>
              <Button
                variant="outlined"
                size="large"
                aria-pressed={inList}
                startIcon={inList ? <BookmarkAddedIcon /> : <BookmarkAddIcon />}
                onClick={() => setInList(toggleMyList(saved))}
              >
                {inList ? 'In My List' : 'My List'}
              </Button>
              {details?.trailerId && (
                <Button variant="outlined" size="large" startIcon={<MovieIcon />} onClick={() => setTrailerOpen(true)}>
                  Trailer
                </Button>
              )}
            </Box>

            <Paper sx={{ mt: 2.5, p: 2, textAlign: 'left', border: '1px solid', borderColor: border, boxShadow: `0 0 18px -6px ${border}`, '&:hover': { transform: 'none' } }}>
              {loading ? (
                <>
                  <Skeleton variant="text" />
                  <Skeleton variant="text" />
                  <Skeleton variant="text" width="60%" />
                </>
              ) : (
                <Typography variant="body1">
                  {details?.description || "Details for this title aren't available right now. You can still play it."}
                </Typography>
              )}
              {details && details.director.length > 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Directed by {details.director.join(', ')}
                </Typography>
              )}
            </Paper>
          </Box>
        </Box>

        {details && details.cast.length > 0 && (
          <Box component="section" aria-label="Cast" sx={{ mt: 4 }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>Cast</Typography>
            <Box component="ul" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, listStyle: 'none', p: 0, m: 0 }}>
              {details.cast.map((name) => (
                <Box component="li" key={name} sx={{ width: 96, textAlign: 'center' }}>
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 64, height: 64, mx: 'auto', borderRadius: '50%', display: 'grid', placeItems: 'center',
                      fontFamily: '"Oswald", sans-serif', fontSize: '1.25rem', bgcolor: 'var(--glass-dark)',
                      border: '2px solid var(--accent)', boxShadow: '0 0 14px var(--accent-glow), inset 0 0 10px var(--accent-dim)',
                    }}
                  >
                    {initials(name)}
                  </Box>
                  <Typography variant="body2" sx={{ mt: 0.75 }}>{name}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </Box>

      <Dialog open={trailerOpen} onClose={() => setTrailerOpen(false)} fullWidth maxWidth="md" aria-label={`${title} trailer`}>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', bgcolor: '#000' }}>
          <IconButton aria-label="Close trailer" onClick={() => setTrailerOpen(false)} sx={{ color: '#fff' }}>
            <CloseIcon />
          </IconButton>
        </Box>
        {trailerOpen && details?.trailerId && (
          <Box
            component="iframe"
            src={`https://www.youtube-nocookie.com/embed/${details.trailerId}?autoplay=1&rel=0`}
            title={`${title} trailer`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sx={{ width: '100%', aspectRatio: '16/9', border: 0, bgcolor: '#000' }}
          />
        )}
      </Dialog>
    </Box>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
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
import ReplayIcon from '@mui/icons-material/Replay';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import BookmarkAddIcon from '@mui/icons-material/BookmarkAddOutlined';
import BookmarkAddedIcon from '@mui/icons-material/BookmarkAdded';
import { isInMyList, toggleMyList, type SavedTitle } from '../lib/library';
import { genreColour, getSeasons, getTitleDetails, initials, type SeasonMap, type TitleDetails } from '../lib/details';
import { getWatched, setSeasonWatched, toggleWatched, watchedKey } from '../lib/watched';
import { getPeachifyProgress, lookupProgress } from '../lib/storage';
import { lastEpisodeOf } from '../lib/continueWatching';
import { formatTime } from '../lib/playerBridge';
import { pxFrame, pxIconButton } from '../lib/pixel';
import MoreLikeThis from '../components/MoreLikeThis';
import { useGoBack } from '../hooks/useBackNavigation';
import { isAndroidTV } from '../lib/platform';


/** Where this title was left: a show's episode and time in it, a film's time. */
function resumePoint(tmdb: string, id: string, type: 'movie' | 'tv') {
  const entry = lookupProgress(getPeachifyProgress(), type, tmdb);
  if (type === 'tv') {
    const s = Number(entry?.season ?? entry?.last_season_watched) || 0;
    const e = Number(entry?.episode ?? entry?.last_episode_watched) || 0;
    const fromRecent = lastEpisodeOf(id) ?? lastEpisodeOf(tmdb);
    const at = s && e ? { season: s, episode: e } : fromRecent;
    if (!at) return null;
    // That episode's own progress; the title-level one only counts when it is the same episode
    const own = entry?.show_progress?.[`s${at.season}e${at.episode}`]?.progress ?? (s === at.season && e === at.episode ? entry?.progress : undefined);
    const watched = own?.watched ?? 0;
    const duration = own?.duration ?? 0;
    // A finished episode starts over; the list shows it as last watched
    const time = watched > 30 && (!duration || watched < duration * 0.97) ? watched : 0;
    return { ...at, time, duration: time ? duration : 0 };
  }
  const watched = entry?.progress?.watched ?? 0;
  const duration = entry?.progress?.duration ?? 0;
  return watched > 30 && (!duration || watched < duration * 0.97) ? { season: 0, episode: 0, time: watched, duration } : null;
}

/** Remounts per title, so one title's state (episode pick, saved mark) never leaks into the next. */
export default function DetailPage() {
  const { type, mediaId } = useParams();
  const [params] = useSearchParams();
  return <DetailScreen key={`${type}:${mediaId}:${params.get('imdb') ?? ''}`} />;
}

function DetailScreen() {
  const { type, mediaId } = useParams<{ type: 'movie' | 'tv'; mediaId: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const mediaType = type === 'tv' ? 'tv' : 'movie';
  const imdbId = params.get('imdb') ?? '';
  const tmdbId = params.get('tmdb') ?? mediaId ?? '';
  const title = params.get('title') || 'Untitled';

  // Keyed by title, so a result for the previous one is never shown
  const [loaded, setLoaded] = useState<{ key: string; details: TitleDetails | null } | null>(null);
  const key = `${mediaType}:${imdbId}`;
  const loading = loaded?.key !== key;
  const details = loading ? null : loaded.details;
  const [seasons, setSeasons] = useState<{ key: string; map: SeasonMap | null } | null>(null);
  const seasonMap = seasons?.key === key ? seasons.map : null;

  const [trailerOpen, setTrailerOpen] = useState(false);
  const saved: Omit<SavedTitle, 'at'> = { id: mediaId ?? '', type: mediaType, title, imdb: imdbId || undefined, tmdb: params.get('tmdb') || undefined };
  const [inList, setInList] = useState(() => isInMyList(saved));
  const [resume] = useState(() => resumePoint(tmdbId, mediaId ?? '', mediaType));
  const wKey = watchedKey(imdbId, params.get('tmdb'), mediaId);
  const [watchedSet, setWatchedSet] = useState(() => getWatched(wKey));
  const [pickSeason, setPickSeason] = useState<number | null>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const lastWatchedRef = useRef<HTMLButtonElement | null>(null);
  // The jump to the last-watched episode happens once per title
  const jumped = useRef('');
  // Which poster has finished loading, so the next title starts from the placeholder again
  const [readyPoster, setReadyPoster] = useState('');
  const posterReady = !!details?.poster && readyPoster === details.poster;
  const setPosterReady = (ok: boolean) => setReadyPoster(ok && details?.poster ? details.poster : '');

  useEffect(() => {
    let current = true;
    getTitleDetails(imdbId, mediaType).then((d) => current && setLoaded({ key, details: d }));
    if (mediaType === 'tv' && imdbId) getSeasons(imdbId).then((m) => current && setSeasons({ key, map: m }));
    return () => {
      current = false;
    };
  }, [imdbId, mediaType, key]);

  // The poster stays flat; its hard shadow steps down in 2px jumps as the page scrolls (pixel button press)
  useEffect(() => {
    window.scrollTo(0, 0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const press = () => {
      const progress = Math.min(1, window.scrollY / 320);
      const offset = 10 - Math.round(progress * 5) * 2;
      posterRef.current?.style.setProperty('--poster-offset', `${offset}px`);
    };
    press();
    window.addEventListener('scroll', press, { passive: true });
    return () => window.removeEventListener('scroll', press);
  }, [key]);

  const playAt = (season?: number, episode?: number, startOver = false, startAt = 0) => {
    const p = new URLSearchParams(params);
    if (season && episode) {
      p.set('season', String(season));
      p.set('episode', String(episode));
    }
    if (startOver) p.set('startAt', '1');
    else if (startAt > 0) p.set('startAt', String(Math.floor(startAt)));
    navigate(`/watch/${mediaType}/${mediaId}?${p.toString()}`);
  };
  const border = genreColour(details?.genres ?? []);
  const facts = [details?.year, details?.runtime, details?.rating && `IMDb ${details.rating}`].filter(Boolean);
  const seasonNumbers = seasonMap ? [...seasonMap.keys()] : [];
  const shownSeason = pickSeason ?? (resume?.season && seasonMap?.has(resume.season) ? resume.season : seasonNumbers[0]);
  const episodes = (shownSeason && seasonMap?.get(shownSeason)) || [];

  // Once the episodes are up, bring the last-watched one into view (TV: focus it)
  const lastWatchedShown = mediaType === 'tv' && !!resume && resume.season === shownSeason && episodes.some((e) => e.episode === resume.episode);
  useEffect(() => {
    const row = lastWatchedRef.current;
    if (!lastWatchedShown || !row || jumped.current === key || pickSeason !== null) return;
    jumped.current = key;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    const active = document.activeElement;
    if (isAndroidTV() && (!active || active === document.body || active.closest('[data-resume]'))) row.focus({ preventScroll: true });
  }, [lastWatchedShown, key, pickSeason]);

  return (
    <Box sx={{ position: 'relative', minHeight: '85vh', overflow: 'hidden' }}>
      {/* Blurred backdrop under a 70% void overlay */}
      <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: -1 }}>
        {details?.backdrop && (
          <Box sx={{ position: 'absolute', inset: -24, backgroundImage: `url("${details.backdrop}")`, backgroundSize: 'cover', backgroundPosition: 'center top', filter: 'blur(14px)' }} />
        )}
        <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,5,5,0.62), rgba(5,5,5,0.88) 70%, rgba(5,5,5,0.96))' }} />
      </Box>

      <Box sx={{ maxWidth: { xs: 1100, tv: 1400 }, mx: 'auto', px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 } }}>
        <IconButton aria-label="Back" onClick={goBack} sx={{ ...pxIconButton, mb: 2 }}>
          <ArrowBackIcon />
        </IconButton>

        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2.5, sm: 4 }, alignItems: { xs: 'center', sm: 'flex-start' } }}>
          <Box
            ref={posterRef}
            sx={{
              flexShrink: 0, width: { xs: 170, sm: 230, tv: 300 }, aspectRatio: '2/3', m: '3px',
              overflow: 'hidden', bgcolor: 'var(--void-elevated)',
              borderRadius: 'var(--r)', boxShadow: `${pxFrame('var(--line-strong)')}, var(--poster-offset, 10px) var(--poster-offset, 10px) 0 0 rgba(var(--accent-rgb), 0.45), 0 0 20px rgba(var(--accent-rgb), 0.25)`,
              transition: 'box-shadow 0.12s linear',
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
            <Typography variant="h3" component="h1" sx={{ overflowWrap: 'anywhere', textShadow: '0 3px 0 rgba(0,0,0,0.6)' }}>
              {title}
            </Typography>
            {facts.length > 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, fontFamily: 'var(--font-mono)' }}>
                {facts.join(' · ')}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5, justifyContent: { xs: 'center', sm: 'flex-start' } }}>
              {details?.genres.map((g) => <Chip key={g} label={g} size="small" sx={{ borderRadius: 'var(--r)', boxShadow: pxFrame(border, 2) }} />)}
            </Box>

            <Box
              sx={{
                // Phones: Play across the top, the rest share one row
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1.25,
                mt: 2.5,
                justifyContent: { xs: 'center', sm: 'flex-start' },
                '& .MuiButton-root': { whiteSpace: 'nowrap', flex: { xs: '1 1 0', sm: '0 0 auto' }, minWidth: 0, px: { xs: 1.5, sm: 2.5 } },
                '& > :first-of-type': { flexBasis: { xs: '100%', sm: 'auto' } },
                '& > :not(:first-of-type) .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } },
              }}
            >
              {resume ? (
                <Button variant="contained" size="large" startIcon={<PlayArrowIcon />} onClick={() => playAt(resume.season || undefined, resume.episode || undefined, false, resume.time)} autoFocus={isAndroidTV()} data-resume="" sx={{ position: 'relative', overflow: 'hidden' }}>
                  {mediaType === 'tv' ? `Resume S${resume.season}:E${resume.episode}${resume.time ? ` · ${formatTime(resume.time)}` : ''}` : `Resume ${formatTime(resume.time)}`}
                  {resume.time > 0 && resume.duration > 0 && (
                    <Box
                      role="progressbar"
                      aria-label="Watched so far"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round((resume.time / resume.duration) * 100)}
                      sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, bgcolor: 'rgba(0,0,0,0.45)' }}
                    >
                      <Box sx={{ height: '100%', width: `${Math.min(100, Math.max(4, (resume.time / resume.duration) * 100))}%`, bgcolor: 'var(--radio-gold)' }} />
                    </Box>
                  )}
                </Button>
              ) : (
                <Button variant="contained" size="large" startIcon={<PlayArrowIcon />} onClick={() => playAt()} autoFocus={isAndroidTV()}>
                  Play
                </Button>
              )}
              {resume && mediaType === 'movie' && (
                <Button variant="outlined" size="large" startIcon={<ReplayIcon />} onClick={() => playAt(undefined, undefined, true)}>
                  Restart
                </Button>
              )}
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

            <Paper sx={{ mt: 3, mx: '3px', mb: '3px', p: { xs: 2, sm: 2.5 }, textAlign: 'left', bgcolor: 'var(--panel)', borderRadius: 'var(--r)', boxShadow: `${pxFrame(border)}, 0 0 24px -8px ${border}` }}>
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

        {mediaType === 'tv' && seasonMap && seasonNumbers.length > 0 && (
          <Box component="section" aria-label="Episodes" sx={{ mt: { xs: 4, sm: 5 } }}>
            <Typography variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              <Box component="span" aria-hidden sx={{ width: 9, height: 9, bgcolor: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)' }} />
              Episodes
            </Typography>
            <Box role="tablist" aria-label="Seasons" sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1.5, px: '3px', pt: '3px', mb: 1 }}>
              {seasonNumbers.map((n) => (
                <ButtonBase
                  key={n}
                  role="tab"
                  aria-selected={n === shownSeason}
                  onClick={() => setPickSeason(n)}
                  sx={{
                    flexShrink: 0, height: 44, px: 1.5, m: '3px', fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '0.04em',
                    color: n === shownSeason ? 'var(--on-accent)' : 'var(--halo-white)',
                    bgcolor: n === shownSeason ? 'var(--button-from)' : 'rgba(10,10,12,0.75)',
                    borderRadius: 'var(--r)', boxShadow: pxFrame(n === shownSeason ? 'var(--accent-deep)' : 'var(--line)', 2),
                    '&.Mui-focusVisible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
                  }}
                >
                  Season {n}
                </ButtonBase>
              ))}
            </Box>
            {episodes.length > 0 && shownSeason && (
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
                {(() => {
                  const all = episodes.every((e) => watchedSet.has(`${shownSeason}:${e.episode}`));
                  return (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={all ? <CheckCircleIcon /> : <CheckCircleOutlineIcon />}
                      onClick={() => {
                        setSeasonWatched(wKey, shownSeason, episodes.map((e) => e.episode), !all);
                        setWatchedSet(getWatched(wKey));
                      }}
                    >
                      {all ? 'Mark season unwatched' : 'Mark season watched'}
                    </Button>
                  );
                })()}
              </Box>
            )}
            <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1 }}>
              {episodes.map((e) => {
                const here = resume?.season === shownSeason && resume?.episode === e.episode;
                const seen = watchedSet.has(`${shownSeason}:${e.episode}`);
                return (
                  <Box component="li" key={e.episode} sx={{ position: 'relative' }}>
                    <ButtonBase
                      ref={here ? lastWatchedRef : undefined}
                      onClick={() => playAt(shownSeason, e.episode)}
                      aria-label={`Play season ${shownSeason} episode ${e.episode}${e.name ? `: ${e.name}` : ''}`}
                      sx={{
                        width: 'calc(100% - 6px)', m: '3px', justifyContent: 'flex-start', gap: 1.5, pl: 1.5, pr: 7, py: 1.25, textAlign: 'left', opacity: seen ? 0.7 : 1,
                        bgcolor: here ? 'var(--accent-dim)' : 'rgba(10,10,12,0.7)',
                        borderRadius: 'var(--r)', boxShadow: pxFrame(here ? 'var(--accent)' : 'var(--line)', 2),
                        '&:hover, &.Mui-focusVisible': { bgcolor: 'rgba(var(--accent-rgb), 0.16)', borderRadius: 'var(--r)', boxShadow: pxFrame('var(--accent)', 2) },
                        '&.Mui-focusVisible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
                      }}
                    >
                      <Box component="span" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--radio-gold)', minWidth: 30, fontSize: '1.05rem' }}>
                        {String(e.episode).padStart(2, '0')}
                      </Box>
                      <Typography component="span" variant="body2" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {e.name || `Episode ${e.episode}`}
                      </Typography>
                      {here && <Typography component="span" variant="caption" sx={{ color: 'var(--accent)' }}>Last watched</Typography>}
                      <PlayArrowIcon sx={{ fontSize: 20, color: 'var(--text-secondary)' }} />
                    </ButtonBase>
                    <IconButton
                      aria-label={`${seen ? 'Mark unwatched' : 'Mark watched'}: season ${shownSeason} episode ${e.episode}`}
                      aria-pressed={seen}
                      onClick={() => {
                        toggleWatched(wKey, shownSeason, e.episode);
                        setWatchedSet(getWatched(wKey));
                      }}
                      sx={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: seen ? 'var(--accent)' : 'var(--text-secondary)' }}
                    >
                      {seen ? <CheckCircleIcon fontSize="small" /> : <CheckCircleOutlineIcon fontSize="small" />}
                    </IconButton>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}

        {details && details.cast.length > 0 && (
          <Box component="section" aria-label="Cast" sx={{ mt: { xs: 4, sm: 5 } }}>
            <Typography variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              <Box component="span" aria-hidden sx={{ width: 9, height: 9, bgcolor: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)' }} />
              Cast
            </Typography>
            <Box component="ul" className="px-rail" sx={{ gridAutoColumns: '104px', listStyle: 'none' }}>
              {details.cast.map((name) => (
                <Box component="li" key={name} sx={{ textAlign: 'center' }}>
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 68, height: 68, mx: 'auto', display: 'grid', placeItems: 'center',
                      fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.35rem', bgcolor: 'var(--panel)',
                      borderRadius: 'var(--r)', boxShadow: `${pxFrame('var(--accent)')}, 0 0 14px var(--accent-glow)`,
                    }}
                  >
                    {initials(name)}
                  </Box>
                  <Typography variant="body2" sx={{ mt: 1, lineHeight: 1.25 }}>{name}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        )}

        {details && imdbId && (
          <Box sx={{ mt: { xs: 4, sm: 5 } }}>
            <MoreLikeThis imdbId={imdbId} mediaType={mediaType} genres={details.genres} />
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

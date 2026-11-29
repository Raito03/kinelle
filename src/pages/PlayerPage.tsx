import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Divider from '@mui/material/Divider';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PlaylistPlayIcon from '@mui/icons-material/PlaylistPlay';
import EpisodeDial from '../components/EpisodeDial';
import EpisodeList from '../components/EpisodeList';
import { getSeasons, type SeasonMap } from '../lib/details';
import PixelArt from '../components/PixelArt';
import PeachifyPlayer from '../components/player/PeachifyPlayer';
import type { PlayerEventPayload } from '../types/api';
import { useOverlayAutoHide } from '../hooks/useOverlayAutoHide';
import { isAndroidTV } from '../lib/platform';
import { useGoBack } from '../hooks/useBackNavigation';
import { addRecent } from '../lib/library';
import { openModal } from '../lib/backNav';
import { useRedirectGuard } from '../hooks/useRedirectGuard';
import { Capacitor } from '@capacitor/core';
import { getResumeTimestamp, pickResumeTime } from '../lib/storage';
import { shouldReturnToPlayer } from '../lib/tvFocus';

const MOTIF = [
  '....#....', '....#....', '#..###..#', '.#..#..#.', '..#####..', '....#....', '....#....', '....#....', '....#....',
];

export default function PlayerPage() {
  const { type, mediaId } = useParams<{ type: 'movie' | 'tv'; mediaId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const title = searchParams.get('title') || 'Now Playing';
  const imdbId = searchParams.get('imdb') || undefined;
  const tmdbId = searchParams.get('tmdb') || mediaId;
  const initialSeason = Math.max(1, parseInt(searchParams.get('season') || '1', 10) || 1);
  const initialEpisode = Math.max(1, parseInt(searchParams.get('episode') || '1', 10) || 1);
  // Read once: the link's startAt only ever applies to the episode it opened
  const [linkStartAt] = useState(() => searchParams.get('startAt'));

  const [season, setSeason] = useState(initialSeason);
  const [episode, setEpisode] = useState(initialEpisode);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [seasons, setSeasons] = useState<SeasonMap | null>(null);
  // Fixed per episode, so progress saved while watching never reloads the player
  const [resume, setResume] = useState<{ key: string; at: number } | null>(null);
  const resumeKey = `${tmdbId}:${season}:${episode}`;
  let resumeAt = resume?.key === resumeKey ? resume.at : null;
  if (resumeAt === null) {
    resumeAt = pickResumeTime(
      linkStartAt,
      { season: initialSeason, episode: initialEpisode },
      { season, episode },
      () => getResumeTimestamp(tmdbId ?? '', type === 'tv' ? season : undefined, type === 'tv' ? episode : undefined),
    );
    setResume({ key: resumeKey, at: resumeAt });
  }

  // Real seasons and episode names, when the catalog knows the show
  useEffect(() => {
    if (type !== 'tv' || !imdbId) return;
    let current = true;
    getSeasons(imdbId).then((s) => current && setSeasons(s));
    return () => {
      current = false;
    };
  }, [type, imdbId]);
  const seasonNumbers = seasons ? [...seasons.keys()] : Array.from({ length: 20 }, (_, i) => i + 1);
  const episodes = seasons?.get(season) ?? null;
  const lastEpisode = episodes ? episodes[episodes.length - 1].episode : Infinity;
  const backBtnRef = useRef<HTMLButtonElement>(null);
  const tv = isAndroidTV();
  const { visible: overlayVisible, show: showOverlay } = useOverlayAutoHide({ enabled: tv });
  const goBack = useGoBack();

  useEffect(() => {
    // On TV, focus the back button when page loads
    if (tv && backBtnRef.current) {
      backBtnRef.current.focus();
    }
  }, [tv]);

  // TV remote on the player:
  //  - OK while the controls are hidden only brings them back (otherwise it
  //    would press the still-focused, invisible Back button)
  //  - Down moves focus into the player, so OK reaches its play button
  //  - Up reaches "Try next server"; Left/Right move between buttons
  useEffect(() => {
    if (!tv) return;
    const onKey = (e: KeyboardEvent) => {
      if (openModal()) return;
      if (e.key === 'Enter' && !overlayVisible) {
        e.preventDefault();
        e.stopPropagation();
        showOverlay();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        document.querySelector('iframe')?.focus();
      } else if (e.key === 'ArrowUp') {
        // The "Try next server" prompt, when showing. Down stays reserved for the player.
        const prompt = document.querySelector<HTMLElement>('[data-testid="try-next-server"]');
        if (!prompt) return;
        e.preventDefault();
        prompt.focus();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        // Move between the on-screen buttons (Back, server, episodes), left to right
        const buttons = [...document.querySelectorAll<HTMLElement>('button')]
          .filter((b) => b.offsetWidth > 0)
          .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
        const from = buttons.indexOf(document.activeElement as HTMLElement);
        if (from < 0) return;
        e.preventDefault();
        buttons[(from + (e.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length].focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [tv, overlayVisible, showOverlay]);

  // TV remote: keep Down, Left and Right inside the player (see lib/tvFocus.ts)
  useEffect(() => {
    if (!tv) return;
    let leftPlayerAt: number | null = null;
    // The app window gets focus back the moment the remote leaves the player,
    // while the player is still the focused element (checked on the TV emulator)
    const onWindowFocus = () => {
      if (document.activeElement?.tagName === 'IFRAME') leftPlayerAt = Date.now();
    };
    // Focus can leave before the keydown (it then reaches the app) or only by
    // the keyup; either way it goes back. Window capture runs before the
    // button-hopping handler above, which must not see this press.
    const onKey = (e: KeyboardEvent) => {
      if (!shouldReturnToPlayer(e.key, leftPlayerAt, Date.now())) return;
      if (e.type === 'keyup') leftPlayerAt = null;
      e.preventDefault();
      e.stopImmediatePropagation();
      document.querySelector('iframe')?.focus();
    };
    window.addEventListener('focus', onWindowFocus);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    return () => {
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
    };
  }, [tv]);

  // Browser only: players run unsandboxed, so one can try to send the whole page
  // to an ad. This makes the browser ask first. It cannot stop popup tabs; the
  // Android app handles both natively (see MainActivity).
  useRedirectGuard(!Capacitor.isNativePlatform());

  useEffect(() => {
    if (type !== 'tv') return;
    const params = new URLSearchParams();
    params.set('title', title);
    if (imdbId) params.set('imdb', imdbId);
    if (tmdbId) params.set('tmdb', tmdbId);
    params.set('season', String(season));
    params.set('episode', String(episode));
    navigate(`/watch/${type}/${mediaId}?${params.toString()}`, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, episode, type, title, imdbId, tmdbId, mediaId]);

  // Recently opened works with every server, including ones that report no progress
  useEffect(() => {
    if (!type || !mediaId) return;
    addRecent({
      id: mediaId, type, title, imdb: imdbId, tmdb: tmdbId,
      ...(type === 'tv' ? { season, episode } : {}),
    });
  }, [type, mediaId, title, imdbId, tmdbId, season, episode]);


  // Always return to the page the user came from, not the embed iframe's history
  const handleBack = goBack;

  const handleSeasonChange = (newSeason: number) => {
    setSeason(newSeason);
    setEpisode(1);
  };

  const handlePrevEpisode = () => {
    if (episode > 1) setEpisode((prev) => prev - 1);
  };

  const handleNextEpisode = () => {
    if (episode < lastEpisode) {
      setEpisode((prev) => prev + 1);
    } else if (seasons && seasonNumbers.includes(season + 1)) {
      // Past the season finale: on to the next season
      setSeason(season + 1);
      setEpisode(1);
    }
  };

  // Auto-advance when a player reports the episode ended (respects season ends)
  const handlePlayerEvent = (data: PlayerEventPayload) => {
    if (data.event === 'ended' && type === 'tv') handleNextEpisode();
  };

  if (!type || !mediaId) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Typography color="text.secondary">Invalid media</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', bgcolor: '#000', minHeight: '100vh' }}>
      {/* Overlay controls — on TV wrapped in auto-hide container, on web rendered directly */}
      <Box
        sx={{
          position: 'absolute',
          top: { xs: 'calc(12px + env(safe-area-inset-top, 0px))', tv: 20 },
          left: { xs: 'calc(12px + env(safe-area-inset-left, 0px))', tv: 20 },
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          ...(tv ? { opacity: overlayVisible ? 1 : 0, pointerEvents: overlayVisible ? 'auto' : 'none', transition: 'opacity 0.3s ease-in-out' } : {}),
        }}
      >
        <IconButton
          ref={backBtnRef}
        aria-label="Back"
          onClick={handleBack}
          sx={{
            bgcolor: 'var(--glass-dark)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid var(--border-subtle)',
            '&:hover': { bgcolor: 'rgba(var(--accent-rgb), 0.2)', borderColor: 'var(--accent-glow)' },
            '&:focus-visible': { bgcolor: 'rgba(var(--accent-rgb), 0.2)', outline: '3px solid var(--accent)', outlineOffset: '2px', boxShadow: '0 0 12px var(--accent-glow)' },
          }}
        >
          <ArrowBackIcon sx={{ color: 'var(--halo-white)', fontSize: { xs: 20, tv: 28 } }} />
        </IconButton>
        <Box
          sx={{
            bgcolor: 'var(--glass-dark)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 2,
            px: 1.5,
            py: 0.5,
            maxWidth: { xs: 240, tv: 400 },
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: 'var(--halo-white)',
              fontWeight: 500,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontSize: { xs: '0.875rem', tv: '1.1rem' },
            }}
          >
            {title}
            {type === 'tv' && (
              <Typography component="span" variant="caption" sx={{ color: 'var(--radio-gold)', ml: 1, fontSize: { xs: '0.75rem', tv: '0.9rem' } }}>
                S{season}:E{episode}
              </Typography>
            )}
          </Typography>
        </Box>
      </Box>

      {type === 'tv' && (
        <IconButton
          aria-label="Episodes"
          onClick={() => setDrawerOpen(true)}
          sx={{
            position: 'absolute',
            top: { xs: 'calc(12px + env(safe-area-inset-top, 0px))', tv: 20 },
            right: { xs: 'calc(12px + env(safe-area-inset-right, 0px))', tv: 20 },
            zIndex: 50,
            pointerEvents: 'auto',
            bgcolor: 'var(--glass-dark)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid var(--border-subtle)',
            '&:hover': { bgcolor: 'rgba(var(--accent-rgb), 0.2)', borderColor: 'var(--accent-glow)' },
            '&:focus-visible': { bgcolor: 'rgba(var(--accent-rgb), 0.2)', outline: '3px solid var(--accent)', outlineOffset: '2px', boxShadow: '0 0 12px var(--accent-glow)' },
            ...(tv ? { opacity: overlayVisible ? 1 : 0, pointerEvents: overlayVisible ? 'auto' : 'none', transition: 'opacity 0.3s ease-in-out' } : {}),
          }}
        >
          <PlaylistPlayIcon sx={{ color: 'var(--halo-white)', fontSize: { xs: 20, tv: 28 } }} />
        </IconButton>
      )}

      {tv && !overlayVisible && (
        <Box
          aria-hidden
          onPointerMove={showOverlay}
          onPointerDown={showOverlay}
          sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 88, zIndex: 45 }}
        />
      )}

      <PeachifyPlayer
        mediaId={mediaId}
        tmdbId={tmdbId}
        imdbId={imdbId}
        mediaType={type}
        season={season}
        episode={episode}
        startAt={resumeAt}
        onPlayerEvent={handlePlayerEvent}
      />

      {type === 'tv' && (
        <Drawer
          anchor="right"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          PaperProps={{
            sx: { width: { xs: 280, tv: 360 }, bgcolor: 'background.paper' },
          }}
        >
          <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.25 }}>
            {/* Pixel version of the Voltage era's cross-and-spark motif */}
            <PixelArt rows={MOTIF} palette={{ '#': 'var(--accent)' }} size={22} />
            <Typography variant="h6" fontWeight={600} sx={{ fontSize: { xs: '1rem', tv: '1.25rem' } }}>
              Episodes
            </Typography>
          </Box>
          <Divider />

          {/* Season Selector */}
          <Box sx={{ p: 2 }}>
            <FormControl fullWidth size="medium">
              <InputLabel>Season</InputLabel>
              <Select
                value={season}
                label="Season"
                onChange={(e) => handleSeasonChange(Number(e.target.value))}
              >
                {seasonNumbers.map((n) => (
                  <MenuItem key={n} value={n}>
                    Season {n}{seasons ? ` · ${seasons.get(n)?.length ?? 0} episodes` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Divider />

          {/* Episode Stepper */}
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: { xs: '0.8rem', tv: '0.9rem' } }}>
              Episode
            </Typography>
            <EpisodeDial episode={episode} onPrevious={handlePrevEpisode} onNext={handleNextEpisode} />
          </Box>
          {episodes && (
            <EpisodeList
              episodes={episodes}
              current={episode}
              onPick={(n) => {
                setEpisode(n);
                setDrawerOpen(false);
              }}
            />
          )}
        </Drawer>
      )}
    </Box>
  );
}

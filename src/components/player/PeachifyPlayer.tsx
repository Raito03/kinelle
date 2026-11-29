import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import Box from '@mui/material/Box';
import type { MediaDataPayload, PlayerEventPayload } from '../../types/api';
import { buildPlayerUrl, PROGRESS_ORIGINS, EMBED_SERVERS } from '../../lib/peachify';
import { getServerPreference, setServerPreference } from '../../lib/storage';
import { handleProgressMessage, parseProgressMessage } from '../../lib/progress';
import ServerToggle from './ServerToggle';
import ServerFallback from './ServerFallback';
import { useServerFallback } from '../../hooks/useServerFallback';

interface PeachifyPlayerProps {
  mediaId: string | number;
  tmdbId?: string;
  imdbId?: string;
  mediaType: 'movie' | 'tv';
  season?: number;
  episode?: number;
  /** Seconds to start from; 0 = from the beginning */
  startAt?: number;
  onProgress?: (data: MediaDataPayload) => void;
  onPlayerEvent?: (data: PlayerEventPayload) => void;
}

const PEACHIFY_QUERY_KEY_ORDER = [
  // Spec order
  'dub',
  'audio',
  'sub',
  'subtitle',
  'quality',
  'q',
  'server',
  'api',
  'startAt',
  'progress',
  't',
  'autoNext',
  'showNextBtn',
  'showAutoNextButton',
  'nextEpisodeButton',
  'accent',
  'autoPlay',
  // Hide UI controls
  'pip',
  'cast',
  'fullscreen',
  'volume',
  'servers',
  'captions',
  'play',
  'rewind',
  'forwa',
  'settings',
] as const;

const PEACHIFY_ALLOWED_QUERY_KEYS = new Set<string>([
  ...PEACHIFY_QUERY_KEY_ORDER,
  // Aliases mentioned in spec
  'hide',
  'hideUi',
]);

function buildPeachifyIframeSrc(args: {
  baseUrl: string;
  startAt?: number;
}): string {
  const url = new URL(args.baseUrl, window.location.origin);

  // Collect from current page URL
  const pageParams = new URLSearchParams(window.location.search);

  // Only append allowed keys, with deterministic key order (per spec)
  const orderedPairs: Array<[string, string]> = [];
  for (const key of PEACHIFY_QUERY_KEY_ORDER) {
    if (!PEACHIFY_ALLOWED_QUERY_KEYS.has(key)) continue;
    // The resume point comes from the player page, never from the address bar
    if (key === 'startAt') {
      if (args.startAt && args.startAt > 0) orderedPairs.push(['startAt', String(args.startAt)]);
      continue;
    }
    const value = pageParams.get(key);
    if (value !== null) orderedPairs.push([key, value]);
    // also accept common alias spellings
    if (key === 'quality' && pageParams.has('q')) {
      const qv = pageParams.get('q');
      if (qv !== null) orderedPairs.push(['q', qv]);
    }
  }

  // Additionally include `hide` (boolean-like) if present.
  const hideValue = pageParams.get('hide');
  if (hideValue !== null) orderedPairs.push(['hide', hideValue]);

  const appendParams = orderedPairs
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

  if (!appendParams) return args.baseUrl;

  const joinChar = url.search ? '&' : '?';
  return `${args.baseUrl}${joinChar}${appendParams}`;
}

export default function PeachifyPlayer({
  mediaId,
  tmdbId,
  imdbId,
  mediaType,
  season = 1,
  episode = 1,
  startAt = 0,
  onProgress,
  onPlayerEvent,
}: PeachifyPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [serverIndex, setServerIndex] = useState<number>(() => getServerPreference());

  const fallback = useServerFallback(serverIndex, setServerIndex, `${mediaType}:${tmdbId ?? mediaId}:${season}:${episode}`);
  const { markPlaying } = fallback;

  const src = useMemo(() => {
    const server = EMBED_SERVERS[serverIndex] ?? EMBED_SERVERS[0];

    // Pick the right ID based on which server is active
    // Servers that support IMDb ID (with "tt" prefix)
    const serversAcceptingImdb = ['peachify', '111movies', '2embed'];
    // Note: videasy, vidsrc-embed and viduki require TMDB IDs
    const useImdb = serversAcceptingImdb.includes(server.id) && imdbId;

    const effectiveId = useImdb ? imdbId : (tmdbId || mediaId);

    const baseUrl = buildPlayerUrl(effectiveId, mediaType, serverIndex, season, episode);
    return buildPeachifyIframeSrc({ baseUrl, startAt });
  }, [mediaId, tmdbId, imdbId, mediaType, serverIndex, season, episode, startAt]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!PROGRESS_ORIGINS.includes(event.origin)) return;
      if (!event.data) return;

      // Parse and persist MEDIA_DATA (drives Continue Watching)
      handleProgressMessage(event.data);

      // Also forward the parsed event to callbacks if provided
      const result = parseProgressMessage(event.data);
      if (!result) return;
      markPlaying();
      if (result.type === 'PLAYER_EVENT' && result.playerEvent) {
        onPlayerEvent?.(result.playerEvent);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onProgress, onPlayerEvent, markPlaying]);

  const handleServerChange = useCallback((index: number) => {
    setServerIndex(index);
    setServerPreference(index);
  }, []);

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        bgcolor: 'var(--void-black)',
        overflow: 'hidden',
        // Subtle accent glow vignette around the player (era-mode driven)
        background: 'radial-gradient(ellipse 80% 50% at 50% 50%, rgba(var(--accent-rgb), 0.06), transparent 70%)',
      }}
    >
      <ServerToggle
        serverIndex={serverIndex}
        serverLabel={EMBED_SERVERS[serverIndex]?.label ?? 'Server'}
        onSelect={handleServerChange}
      />
      <ServerFallback {...fallback} />
      {import.meta.env.MODE === 'demo' ? (
        <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', textAlign: 'center', p: 3 }}>
          <Box>
            <Box sx={{ fontFamily: '"Oswald", sans-serif', fontSize: { xs: '1.6rem', md: '2.4rem' }, color: 'var(--accent)' }}>
              Playback disabled in demo
            </Box>
            <Box sx={{ mt: 1, color: 'text.secondary', fontFamily: '"Space Mono", monospace' }}>
              In the app, the {EMBED_SERVERS[serverIndex]?.label} player loads here.
            </Box>
          </Box>
        </Box>
      ) : (
      <iframe
        ref={iframeRef}
        key={`${src}`}
        src={src}
        tabIndex={0}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
        }}
        allow="autoplay; encrypted-media; picture-in-picture; web-share; screen-wake-lock; gamepad; controller"
        allowFullScreen
        referrerPolicy="no-referrer"
        title="Stream Player"
      />
      )}
    </Box>
  );
}

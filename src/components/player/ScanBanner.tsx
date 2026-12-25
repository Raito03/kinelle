import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { EMBED_SERVERS } from '../../lib/peachify';
import { pxFrame } from '../../lib/pixel';
import { OPEN_SERVER_MENU } from './ServerToggle';
import type { ServerScout } from '../../hooks/useServerScout';

/**
 * What the server scan is doing, under the top bar: tuning (with a way to
 * stop), asking whether this one plays, or saying none did. Kept off the
 * middle of the player, where its own play button usually is.
 */
interface ScanBannerProps {
  scout: ServerScout;
  serverIndex: number;
  /** The top bar is drawn over the video, so float below it */
  underBar: boolean;
  /** A strip in the page's flow (browser: never over the provider's player) */
  inline?: boolean;
  /** Out of the way while a panel is open */
  hidden?: boolean;
}

export default function ScanBanner({ scout, serverIndex, underBar, inline, hidden }: ScanBannerProps) {
  const { mode, notice, attempts } = scout;
  const label = EMBED_SERVERS[serverIndex]?.label ?? 'this server';
  const tried = attempts.filter((a) => a.result === 'missing' || a.result === 'skipped').length;

  let body: React.ReactNode = null;
  if (mode === 'scanning') {
    body = (
      <>
        <Box className="px-tune" aria-hidden sx={{ display: 'inline-flex', alignItems: 'flex-end', height: 18 }}>
          <span /><span /><span /><span />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.2 }}>Tuning in · {label}</Typography>
          <Typography variant="caption" sx={{ display: 'block', textTransform: 'none', letterSpacing: 0 }}>
            {notice ?? 'Looking for a server that has this title'}
            {tried > 0 ? ` · ${tried} of ${EMBED_SERVERS.length} tried` : ''}
          </Typography>
        </Box>
        <Button size="small" variant="text" onClick={scout.stay}>Stay here</Button>
        <Button size="small" variant="outlined" onClick={scout.tryNext}>Skip</Button>
      </>
    );
  } else if (mode === 'asking') {
    body = (
      <>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.2 }}>Is it playing?</Typography>
          <Typography variant="caption" sx={{ display: 'block', textTransform: 'none', letterSpacing: 0 }}>
            {notice ?? `Press play in the player. If ${label} won't play it, try the next one.`}
          </Typography>
        </Box>
        <Button size="small" variant="contained" onClick={scout.confirm} data-testid="confirm-server">Yes, it's playing</Button>
        <Button size="small" variant="outlined" onClick={scout.tryNext} data-testid="try-next-server">
          Next server
        </Button>
      </>
    );
  } else if (mode === 'exhausted') {
    body = (
      <>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: 'var(--font-display)', fontWeight: 600, lineHeight: 1.2 }}>No signal</Typography>
          <Typography variant="caption" sx={{ display: 'block', textTransform: 'none', letterSpacing: 0 }}>
            {notice ?? 'None of the servers played it right now.'}
          </Typography>
        </Box>
        <Button size="small" variant="contained" onClick={scout.rescan}>Scan again</Button>
        <Button size="small" variant="outlined" onClick={() => window.dispatchEvent(new Event(OPEN_SERVER_MENU))} data-testid="pick-server">
          Pick a server
        </Button>
      </>
    );
  } else if (notice) {
    body = (
      <Typography role="status" sx={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}>
        {notice}
      </Typography>
    );
  }

  if (!body || hidden) return null;
  if (inline) {
    return (
      <Box
        role={mode === 'found' || mode === 'manual' ? undefined : 'status'}
        aria-live="polite"
        sx={{
          display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.25, px: 2, py: 0.75,
          bgcolor: 'rgba(10, 9, 13, 0.96)', boxShadow: `inset 3px 0 0 0 ${mode === 'asking' || mode === 'exhausted' ? 'var(--radio-gold)' : 'var(--accent)'}`,
          '& .MuiButton-root': { flexShrink: 0 },
        }}
      >
        {body}
      </Box>
    );
  }
  return (
    <Box
      role={mode === 'found' || mode === 'manual' ? undefined : 'status'}
      aria-live="polite"
      sx={{
        position: 'absolute',
        top: underBar ? 'calc(70px + env(safe-area-inset-top, 0px))' : 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 60,
        width: 'max-content',
        maxWidth: 'calc(100% - 24px)',
        display: 'flex',
        alignItems: 'center',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        gap: 1.25,
        px: 1.75,
        py: 1,
        bgcolor: 'rgba(10, 9, 13, 0.94)',
        borderRadius: 'var(--r)', boxShadow: `${pxFrame(mode === 'asking' || mode === 'exhausted' ? 'var(--radio-gold)' : 'var(--accent)')}, 6px 6px 0 0 rgba(0,0,0,0.5)`,
        '& .MuiButton-root': { flexShrink: 0 },
      }}
    >
      {body}
    </Box>
  );
}

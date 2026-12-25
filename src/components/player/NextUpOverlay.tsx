import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { pxFrame } from '../../lib/pixel';

/** Seconds the viewer has to cancel before the next episode starts */
export const NEXT_UP_SECONDS = 5;

interface NextUpOverlayProps {
  /** "S1:E2 · Name" */
  label: string;
  onPlayNow: () => void;
  onCancel: () => void;
  /** TV: the highlight starts on Play now */
  autoFocus?: boolean;
}

/** "Next episode in 5 · Cancel": shown when an episode ends and auto-next is on. */
export default function NextUpOverlay({ label, onPlayNow, onCancel, autoFocus }: NextUpOverlayProps) {
  const [left, setLeft] = useState(NEXT_UP_SECONDS);

  useEffect(() => {
    if (left <= 0) {
      onPlayNow();
      return;
    }
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left, onPlayNow]);

  return (
    <Box
      role="alertdialog"
      aria-label="Next episode"
      sx={{
        position: 'absolute', right: { xs: 12, sm: 24 }, bottom: { xs: 76, sm: 96 }, zIndex: 75, maxWidth: 'calc(100% - 24px)', width: 340,
        p: 1.75, bgcolor: 'rgba(10, 9, 13, 0.96)', borderRadius: 'var(--r)', boxShadow: `${pxFrame('var(--accent)')}, 6px 6px 0 0 rgba(0,0,0,0.5)`,
      }}
    >
      <Typography sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, lineHeight: 1.2 }}>
        Next episode in {left}
      </Typography>
      <Typography variant="caption" sx={{ display: 'block', mt: 0.25, mb: 1.25, textTransform: 'none', letterSpacing: 0, overflowWrap: 'anywhere' }}>
        {label}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button size="small" variant="contained" onClick={onPlayNow} autoFocus={autoFocus} sx={{ flex: 1 }}>
          Play now
        </Button>
        <Button size="small" variant="outlined" onClick={onCancel} sx={{ flex: 1 }}>
          Cancel
        </Button>
      </Box>
    </Box>
  );
}

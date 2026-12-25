import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { playerShortcuts } from '../../lib/shortcuts';

interface ShortcutsOverlayProps {
  open: boolean;
  onClose: () => void;
  skipSeconds: number;
  /** Where the dialog renders; the player root, so it shows in full screen */
  container?: HTMLElement | null;
}

/** The "?" list of keyboard shortcuts. */
export default function ShortcutsOverlay({ open, onClose, skipSeconds, container }: ShortcutsOverlayProps) {
  return (
    <Dialog open={open} onClose={onClose} container={container} aria-labelledby="shortcuts-title" maxWidth="xs" fullWidth>
      <DialogTitle id="shortcuts-title">Keyboard shortcuts</DialogTitle>
      <DialogContent>
        <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2.5, rowGap: 0.75, m: 0, '& dt': { fontFamily: 'var(--font-display)', color: 'var(--radio-gold)' }, '& dd': { m: 0, color: 'text.secondary' } }}>
          {playerShortcuts(skipSeconds).map(([k, d]) => (
            <Box key={k} sx={{ display: 'contents' }}>
              <dt>{k}</dt>
              <dd>{d}</dd>
            </Box>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}

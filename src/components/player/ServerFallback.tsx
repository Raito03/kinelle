import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

interface ServerFallbackProps {
  offer: boolean;
  notice: string | null;
  tryNext: () => void;
}

/** Small bottom-centre prompt: what was switched, and "Try next server". */
export default function ServerFallback({ offer, notice, tryNext }: ServerFallbackProps) {
  if (!offer && !notice) return null;
  return (
    <Box
      sx={{
        position: 'absolute',
        bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1.5,
        py: 0.75,
        borderRadius: 2,
        bgcolor: 'var(--glass-dark)',
        border: '1px solid var(--border-subtle)',
        whiteSpace: 'nowrap',
      }}
    >
      {notice && <Typography variant="body2" role="status">{notice}</Typography>}
      {offer && (
        <Button size="small" variant="outlined" onClick={tryNext} data-testid="try-next-server">
          Not playing? Try next server
        </Button>
      )}
    </Box>
  );
}

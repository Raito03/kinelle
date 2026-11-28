import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import PixelArt from './PixelArt';

const LEFT_ARROW = ['....#', '...##', '..###', '.####', '#####', '.####', '..###', '...##', '....#'];
const RIGHT_ARROW = LEFT_ARROW.map((row) => [...row].reverse().join(''));
const AMBER = { '#': 'var(--radio-gold)' };
const SPAN = 4;

interface EpisodeDialProps {
  episode: number;
  onPrevious: () => void;
  onNext: () => void;
}

/** Episode stepper styled as a radio tuner: the needle stays put, the scale moves. */
export default function EpisodeDial({ episode, onPrevious, onNext }: EpisodeDialProps) {
  const marks = Array.from({ length: SPAN * 2 + 1 }, (_, i) => episode - SPAN + i);
  const arrow = {
    width: { xs: 48, tv: 56 }, height: { xs: 48, tv: 56 },
    border: '1px solid var(--border-subtle)', bgcolor: 'rgba(10, 10, 10, 0.6)',
    '&:hover': { borderColor: 'var(--accent-glow)', bgcolor: 'rgba(var(--accent-rgb), 0.2)' },
    '&:focus-visible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
    '&.Mui-disabled': { opacity: 0.3 },
  };

  return (
    <Box>
      <Box
        aria-hidden="true"
        sx={{
          position: 'relative', height: 56, mb: 1.5, borderRadius: 2, overflow: 'hidden', display: 'flex',
          border: '1px solid var(--radio-gold-glow)', bgcolor: '#0d0a04',
          boxShadow: 'inset 0 0 18px var(--radio-gold-glow)',
        }}
      >
        {marks.map((n) => (
          <Box key={n} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 0.5, opacity: n < 1 ? 0 : 1 - Math.abs(n - episode) * 0.16 }}>
            <Box sx={{ width: 2, height: n % 5 === 0 ? 20 : 12, bgcolor: 'var(--radio-gold)' }} />
            <Typography sx={{ mt: 'auto', mb: 0.5, fontFamily: '"Space Mono", monospace', fontSize: '0.7rem', color: 'var(--warm-cream)' }}>
              {n}
            </Typography>
          </Box>
        ))}
        <Box sx={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, ml: '-1px', bgcolor: 'var(--accent)', boxShadow: '0 0 8px var(--accent)' }} />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <IconButton aria-label="Previous episode" onClick={onPrevious} disabled={episode <= 1} sx={arrow}>
          <PixelArt rows={LEFT_ARROW} palette={AMBER} size={22} />
        </IconButton>
        <Typography
          variant="h4"
          fontWeight={700}
          aria-live="polite"
          aria-label={`Episode ${episode}`}
          sx={{ color: 'var(--radio-gold)', minWidth: 60, textAlign: 'center', fontFamily: '"Oswald", "Montserrat", sans-serif', fontSize: { xs: '1.75rem', tv: '2.25rem' }, textShadow: '0 0 20px var(--radio-gold-glow)' }}
        >
          {episode}
        </Typography>
        <IconButton aria-label="Next episode" onClick={onNext} sx={arrow}>
          <PixelArt rows={RIGHT_ARROW} palette={AMBER} size={22} />
        </IconButton>
      </Box>
    </Box>
  );
}

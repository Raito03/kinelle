import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import type { EpisodeInfo } from '../lib/details';

/** Episode titles for the chosen season; the playing one is marked and scrolled into view. */
export default function EpisodeList({ episodes, current, onPick }: { episodes: EpisodeInfo[]; current: number; onPick: (n: number) => void }) {
  const playing = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    playing.current?.scrollIntoView({ block: 'nearest' });
  }, [current, episodes]);

  return (
    <Box component="ol" aria-label="Episodes in this season" sx={{ listStyle: 'none', m: 0, px: 1.5, pb: 3, display: 'grid', gap: 0.5 }}>
      {episodes.map((e) => {
        const active = e.episode === current;
        return (
          <li key={e.episode}>
            <ButtonBase
              ref={active ? playing : undefined}
              onClick={() => onPick(e.episode)}
              aria-current={active ? 'true' : undefined}
              sx={{
                width: '100%', justifyContent: 'flex-start', gap: 1.5, px: 1.5, py: 1, borderRadius: 1.5, textAlign: 'left',
                bgcolor: active ? 'var(--accent-dim)' : 'transparent',
                borderLeft: '3px solid', borderColor: active ? 'var(--accent)' : 'transparent',
                '&:hover, &.Mui-focusVisible': { bgcolor: 'rgba(var(--accent-rgb), 0.18)' },
                '&.Mui-focusVisible': { outline: '2px solid var(--accent)' },
              }}
            >
              <Typography component="span" sx={{ fontFamily: '"Oswald", sans-serif', color: 'var(--radio-gold)', minWidth: 28 }}>{e.episode}</Typography>
              <Typography component="span" variant="body2" sx={{ fontWeight: active ? 600 : 400 }}>{e.name || `Episode ${e.episode}`}</Typography>
            </ButtonBase>
          </li>
        );
      })}
    </Box>
  );
}

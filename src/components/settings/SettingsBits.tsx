import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import PixelArt from '../PixelArt';
import { pxFrame, PX } from '../../lib/pixel';

/** 9×9 pixel glyphs for the section headers, drawn in currentColor. */
const GLYPHS = {
  playback: ['#........', '###......', '#####....', '#######..', '#########', '#######..', '#####....', '###......', '#........'],
  look: ['..#####..', '.#.....#.', '#.##..#.#', '#.##....#', '#......##', '#..##...#', '#..##.##.', '.#....#..', '..####...'],
  privacy: ['...###...', '.#######.', '##.....##', '##..#..##', '##.###.##', '##..#..##', '.##...##.', '..##.##..', '....#....'],
  updates: ['....#....', '....#....', '....#....', '.#..#..#.', '..#.#.#..', '...###...', '....#....', '#.......#', '#########'],
  about: ['..#####..', '.#.....#.', '#...#...#', '#.......#', '#...#...#', '#...#...#', '#...#...#', '.#.....#.', '..#####..'],
} as const;

export type GlyphName = keyof typeof GLYPHS;

export function Glyph({ name, size = 18 }: { name: GlyphName; size?: number }) {
  return <PixelArt rows={GLYPHS[name]} palette={{ '#': 'currentColor' }} size={size} />;
}

interface SectionProps {
  id: string;
  glyph: GlyphName;
  title: string;
  description: string;
  children: ReactNode;
}

/** A settings group: a pixel panel with a gold overline header. */
export function SettingsSection({ id, glyph, title, description, children }: SectionProps) {
  return (
    <Box
      component="section"
      id={id}
      aria-labelledby={`${id}-title`}
      sx={{
        scrollMarginTop: { xs: 84, sm: 96 },
        bgcolor: 'var(--panel)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderRadius: 'var(--r)', boxShadow: `${pxFrame('var(--line)')}, ${PX * 2}px ${PX * 2}px 0 0 rgba(0,0,0,0.45)`,
        m: `${PX}px`,
        mb: 3.5,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: { xs: 2, sm: 2.5 },
          py: 1.75,
          boxShadow: 'inset 0 -3px 0 0 var(--line)',
          background: 'linear-gradient(90deg, rgba(var(--accent-rgb), 0.12), transparent 60%)',
        }}
      >
        <Box
          aria-hidden
          sx={{
            flexShrink: 0,
            width: 36,
            height: 36,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--accent)',
            bgcolor: 'rgba(0,0,0,0.45)',
            borderRadius: 'var(--r)', boxShadow: pxFrame('var(--accent)', 2),
            m: '2px',
          }}
        >
          <Glyph name={glyph} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography id={`${id}-title`} component="h2" variant="overline" sx={{ display: 'block', color: 'var(--radio-gold)', fontSize: { xs: '0.95rem', tv: '1.1rem' }, lineHeight: 1.3 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.35 }}>
            {description}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 1 }}>{children}</Box>
    </Box>
  );
}

interface RowProps {
  label: ReactNode;
  description?: ReactNode;
  /** The control: a switch, select, button group... */
  control?: ReactNode;
  /** Put the control under the text on every width (wide controls) */
  stacked?: boolean;
  /** id for the label, so a control can point at it with aria-labelledby */
  labelId?: string;
  children?: ReactNode;
}

/**
 * One setting: text on the left, control on the right. On narrow screens
 * the control wraps under the text instead of covering it.
 */
export function SettingRow({ label, description, control, stacked, labelId, children }: RowProps) {
  return (
    <Box sx={{ py: 1.75, '& + &': { boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.07)' } }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2,
          rowGap: 1.25,
        }}
      >
        <Box sx={{ flex: stacked ? '1 1 100%' : '1 1 220px', minWidth: 0 }}>
          <Typography id={labelId} sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', tv: '1.05rem' }, color: 'var(--halo-white)' }}>
            {label}
          </Typography>
          {description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {description}
            </Typography>
          )}
        </Box>
        {control && <Box sx={{ flex: stacked ? '1 1 100%' : '0 0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', maxWidth: '100%' }}>{control}</Box>}
      </Box>
      {children}
    </Box>
  );
}

/** A square option button; `on` marks the chosen one (aria-pressed). */
export function Choice({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      sx={{
        minWidth: 52,
        height: 44,
        px: 1.25,
        m: '3px',
        fontFamily: 'var(--font-display)',
        fontWeight: 600,
        fontSize: '0.92rem',
        color: on ? 'var(--on-accent)' : 'var(--halo-white)',
        bgcolor: on ? 'var(--button-from)' : 'rgba(255,255,255,0.04)',
        borderRadius: 'var(--r)', boxShadow: pxFrame(on ? 'var(--accent-deep)' : 'var(--line)', 2),
        '&:hover': { bgcolor: on ? 'var(--accent)' : 'rgba(var(--accent-rgb), 0.16)' },
        '&.Mui-focusVisible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
      }}
    >
      {children}
    </ButtonBase>
  );
}

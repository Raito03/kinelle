/**
 * Pixel-frame helpers. A frame is four hard box-shadows, one per side, which
 * leaves the corners notched like a sprite's (the NES.css trick). It sits
 * outside the box, so give framed things `PX` of room.
 */

/**
 * Corners: framed things use `borderRadius: 'var(--r)'` (0 here, set in
 * theme.ts), so a theme with rounded corners only changes the token.
 */

/** One "pixel" of the frame, in CSS px */
export const PX = 3;

/** box-shadow value for a notched frame of `color`, `width` px thick */
export function pxFrame(color = 'var(--line)', width: number = PX): string {
  return `0 -${width}px 0 0 ${color}, 0 ${width}px 0 0 ${color}, -${width}px 0 0 0 ${color}, ${width}px 0 0 0 ${color}`;
}

/** A dark glass panel in a pixel frame */
export const pxPanel = {
  bgcolor: 'var(--panel)',
  borderRadius: 'var(--r)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  boxShadow: pxFrame('var(--line)'),
  m: `${PX}px`,
} as const;

/** Square glass button used over video and in bars */
export const pxIconButton = {
  bgcolor: 'rgba(8, 7, 10, 0.72)',
  borderRadius: 'var(--r)',
  color: 'var(--halo-white)',
  boxShadow: pxFrame('var(--line)', 2),
  m: '2px',
  '&:hover': { bgcolor: 'rgba(var(--accent-rgb), 0.22)', boxShadow: pxFrame('var(--accent)', 2) },
  '&.Mui-focusVisible, &:focus-visible': { outline: `${PX}px solid var(--accent)`, outlineOffset: '2px' },
  '&.Mui-disabled': { opacity: 0.35, color: 'var(--halo-white)' },
} as const;

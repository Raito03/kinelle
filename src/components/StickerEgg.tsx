import { useRef, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import mark from '../icons/mark.svg';

const HOLD_MS = 900;

/** Easter egg: press and hold (or rest the pointer on) its child to pop the pixel sticker. */
export default function StickerEgg({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  const hold = () => {
    cancel();
    timer.current = setTimeout(() => setShown(true), HOLD_MS);
  };
  const leave = () => {
    cancel();
    setShown(false);
  };

  return (
    <Box
      onPointerEnter={hold}
      onPointerDown={hold}
      onPointerUp={cancel}
      onPointerCancel={leave}
      onPointerLeave={leave}
      onContextMenu={(e) => e.preventDefault()}
      sx={{ position: 'relative', display: 'inline-block', userSelect: 'none', touchAction: 'manipulation' }}
    >
      {children}
      {shown && (
        <Box
          component="img"
          src={mark}
          alt=""
          data-testid="sticker"
          className="sticker-pop"
          sx={{
            position: 'absolute',
            top: -18,
            right: -44,
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: '3px solid #fff',
            imageRendering: 'pixelated',
            pointerEvents: 'none',
          }}
        />
      )}
    </Box>
  );
}

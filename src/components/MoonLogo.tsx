import Box from '@mui/material/Box';
import moon from '../icons/moon.svg';

/** The Kinelle logo: the pixel moon of the app icon, in its own colours on every era. */
export default function MoonLogo({ size }: { size: number }) {
  return <Box component="img" src={moon} alt="" width={size} height={size} sx={{ display: 'block', flexShrink: 0, imageRendering: 'pixelated', mx: 'auto' }} />;
}

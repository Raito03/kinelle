/**
 * Five original pixel-art avatars. Generic figures and shapes only: no
 * artist likeness, logos or anything taken from album artwork.
 */
import PixelArt from '../PixelArt';
import { AVATARS } from './avatarData';

export default function Avatar({ id, size = 56 }: { id: string; size?: number | string }) {
  const avatar = AVATARS.find((a) => a.id === id) ?? AVATARS[0];
  return <PixelArt rows={avatar.rows} palette={avatar.palette} size={size} />;
}

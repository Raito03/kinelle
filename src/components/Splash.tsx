import { useEffect, useState } from 'react';
import Avatar from './avatars/avatars';
import { loadAvatarId } from './avatars/avatarData';

const DURATION_MS = 1900;
const SEEN_KEY = 'streamflix_splash_seen';

function shouldShow(): boolean {
  try {
    if (window.location.pathname.startsWith('/watch/')) return false;
    return sessionStorage.getItem(SEEN_KEY) === null;
  } catch {
    return false;
  }
}

/**
 * Short launch animation, once per session: VHS lines, a breathing wordmark
 * and the chosen pixel avatar walking past. It never blocks input.
 */
export default function Splash() {
  const [visible, setVisible] = useState(shouldShow);
  const [avatar] = useState(loadAvatarId);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(SEEN_KEY, '1');
      } catch {
        // shown again next time
      }
      setVisible(false);
    }, DURATION_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="splash" aria-hidden="true" data-testid="splash">
      <div className="splash-wordmark">StreamFlix</div>
      <div className="splash-track">
        <div className="splash-walker">
          <div className="splash-step">
            <Avatar id={avatar} size={64} />
          </div>
        </div>
      </div>
      <div className="vhs-scanlines" />
    </div>
  );
}

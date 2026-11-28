import { useState, useEffect, useCallback, useRef } from 'react';

interface UseOverlayAutoHideOptions {
  hideDelay?: number;
  enabled?: boolean;
}

export function useOverlayAutoHide({ hideDelay = 4000, enabled = true }: UseOverlayAutoHideOptions = {}) {
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(() => {
    setVisible(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (enabled && hideDelay > 0) {
      timerRef.current = setTimeout(() => setVisible(false), hideDelay);
    }
  }, [enabled, hideDelay]);

  const hide = useCallback(() => {
    setVisible(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    // Starts visible; hide after the first idle period
    timerRef.current = setTimeout(() => setVisible(false), hideDelay);

    // Keys only reach us while the app (not the player iframe) has focus, so also
    // show the controls on pointer/touch activity and when focus moves into the iframe.
    const handleActivity = () => show();
    const events = ['keydown', 'pointermove', 'pointerdown', 'touchstart', 'blur', 'focus'] as const;
    events.forEach((ev) => window.addEventListener(ev, handleActivity));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled, hideDelay, show]);

  return { visible: enabled ? visible : true, show, hide };
}

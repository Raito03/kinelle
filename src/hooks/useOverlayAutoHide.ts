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
    if (!enabled) {
      setVisible(true);
      return;
    }

    show();

    const handleKey = () => show();
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled, show]);

  return { visible, show, hide };
}

import { useEffect } from 'react';
import { isAndroidTV } from '../lib/platform';

/**
 * TV: put the highlight on the first thing worth pressing when a page opens
 * (and again when `again` changes, e.g. the page swaps to its empty state), so
 * the remote doesn't start on nothing. Leaves alone a highlight that is
 * already on something real.
 */
export function useInitialTvFocus(selector: string, again?: unknown) {
  useEffect(() => {
    if (!isAndroidTV()) return;
    const id = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && active.isConnected) return;
      document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [selector, again]);
}

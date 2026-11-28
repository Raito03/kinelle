import { useEffect } from 'react';

/**
 * While mounted, the browser asks "Leave site?" before the page is unloaded,
 * which includes an embedded player redirecting the top page to an ad.
 * In-app navigation (React Router, including our Back) does not trigger it.
 */
export function useRedirectGuard(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const ask = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [enabled]);
}

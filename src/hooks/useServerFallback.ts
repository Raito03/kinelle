import { useCallback, useEffect, useRef, useState } from 'react';
import { EMBED_SERVERS, nextServerIndex } from '../lib/peachify';

const OFFER_AFTER_MS = 12000;
const OFFER_FOR_MS = 20000;

/**
 * Auto-fallback between embed servers.
 *
 * A cross-origin player can't be inspected, so only one failure can be detected
 * for sure: the host is unreachable (dead domain, no network route). Then we
 * switch automatically, without changing the saved default. For players that
 * load but don't play, we offer "Try next server" for a while.
 */
export function useServerFallback(serverIndex: number, setServerIndex: (i: number) => void) {
  const tried = useRef(new Set<number>());
  const playing = useRef(false);
  const [offer, setOffer] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const tryNext = useCallback(() => {
    tried.current.add(serverIndex);
    const next = nextServerIndex(serverIndex, tried.current);
    setOffer(false);
    if (next === null) {
      setNotice('No other server to try');
      return;
    }
    setNotice(`Switched to ${EMBED_SERVERS[next].label}`);
    setServerIndex(next);
  }, [serverIndex, setServerIndex]);

  const markPlaying = useCallback(() => {
    playing.current = true;
    setOffer(false);
  }, []);

  useEffect(() => {
    playing.current = false;
    let cancelled = false;
    // An opaque (no-cors) request only rejects on network-level failures
    fetch(EMBED_SERVERS[serverIndex].origin, { mode: 'no-cors', cache: 'no-store' }).catch(() => {
      if (!cancelled && navigator.onLine) tryNext();
    });
    const show = setTimeout(() => {
      if (!playing.current) setOffer(true);
    }, OFFER_AFTER_MS);
    const hide = setTimeout(() => {
      setOffer(false);
      setNotice(null);
    }, OFFER_AFTER_MS + OFFER_FOR_MS);
    return () => {
      cancelled = true;
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [serverIndex, tryNext]);

  return { offer, notice, tryNext, markPlaying };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { EMBED_SERVERS, nextServerIndex } from '../lib/peachify';
import { getGuardStatus, hasPlayerGuard, resetGuard, stallVerdict } from '../lib/guard';

const OFFER_AFTER_MS = 12000;
const OFFER_FOR_MS = 20000;
/** No video request this long after play was pressed (Android app only) = the player is stuck */
export const STALL_AFTER_MS = 20000;
const POLL_MS = 2000;

/**
 * Auto-fallback between embed servers.
 *
 * A cross-origin player can't be inspected, so two failures are detected:
 *  - the host is unreachable (dead domain, no network route), everywhere;
 *  - in the Android app, play was pressed inside the player but it requested
 *    no video (manifest or segment), for servers whose video requests we can
 *    recognise. Pressing inside the cross-origin player shows up here only as
 *    the app window losing focus to it.
 * Either one switches to the next server, without changing the saved default.
 * Otherwise "Try next server" is offered for a while.
 */
export function useServerFallback(serverIndex: number, setServerIndex: (i: number) => void, loadKey = '') {
  const tried = useRef(new Set<number>());
  const playing = useRef(false);
  const [offer, setOffer] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const switchFrom = useCallback(
    (reason: (from: string, to: string) => string) => {
      tried.current.add(serverIndex);
      const next = nextServerIndex(serverIndex, tried.current);
      setOffer(false);
      if (next === null) {
        setNotice('No other server to try');
        return;
      }
      setNotice(reason(EMBED_SERVERS[serverIndex].label, EMBED_SERVERS[next].label));
      setServerIndex(next);
    },
    [serverIndex, setServerIndex],
  );

  const tryNext = useCallback(() => switchFrom((_, to) => `Switched to ${to}`), [switchFrom]);

  const markPlaying = useCallback(() => {
    playing.current = true;
    setOffer(false);
  }, []);

  // A new episode or title starts the list of tried servers again
  useEffect(() => {
    tried.current = new Set();
  }, [loadKey]);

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

    // Android app: watch for the player's video requests
    let poll: ReturnType<typeof setInterval> | undefined;
    let onPress: (() => void) | undefined;
    if (hasPlayerGuard() && EMBED_SERVERS[serverIndex].videoSignal) {
      let pressedAt: number | null = null;
      onPress = () => {
        if (document.activeElement?.tagName === 'IFRAME') pressedAt ??= Date.now();
      };
      window.addEventListener('blur', onPress);
      resetGuard();
      poll = setInterval(async () => {
        const verdict = stallVerdict(await getGuardStatus(), pressedAt === null ? null : Date.now() - pressedAt, STALL_AFTER_MS);
        if (cancelled || verdict === 'waiting') return;
        clearInterval(poll);
        if (verdict === 'playing') markPlaying();
        else if (!playing.current && navigator.onLine) switchFrom((from, to) => `${from} didn't start. Switched to ${to}`);
      }, POLL_MS);
    }
    return () => {
      cancelled = true;
      clearTimeout(show);
      clearTimeout(hide);
      if (poll) clearInterval(poll);
      if (onPress) window.removeEventListener('blur', onPress);
    };
  }, [serverIndex, loadKey, tryNext, switchFrom, markPlaying]);

  return { offer, notice, tryNext, markPlaying };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { EMBED_SERVERS, nextServerIndex } from '../lib/peachify';
import { getGuardStatus, hasPlayerGuard, resetGuard } from '../lib/guard';
import { isTitleVideo } from '../lib/playerBridge';
import { PROBE_AT_MS, rememberServer, scoutVerdict } from '../lib/serverScout';
import type { PlayerBridge } from './usePlayerBridge';
import { useLatest } from './useLatest';

export type ScoutMode = 'scanning' | 'asking' | 'found' | 'manual' | 'exhausted';

export interface ScoutAttempt {
  index: number;
  result: 'trying' | 'found' | 'missing' | 'skipped';
  reason?: string;
}

export interface ServerScout {
  mode: ScoutMode;
  attempts: ScoutAttempt[];
  /** Short line for the viewer: what just happened */
  notice: string | null;
  /** Move on to the next server not tried yet */
  tryNext: () => void;
  /** Stop scanning and stay on this server */
  stay: () => void;
  /** "Yes, it's playing" */
  confirm: () => void;
  /** Start again from the next server */
  rescan: () => void;
  /** The viewer picked a server from the menu */
  pick: (index: number) => void;
  /** A player progress message arrived */
  markProgress: () => void;
}

interface Options {
  serverIndex: number;
  setServerIndex: (i: number) => void;
  /** Changes per title and episode */
  loadKey: string;
  /** Per title, for remembering the server that had it */
  titleKey: string;
  bridge: PlayerBridge;
  autoScan: boolean;
  /** Seconds to resume from, handed to the player once found */
  startAt: number;
}

const TICK_MS = 1000;
const PROBE_URLS = ['https://www.gstatic.com/generate_204', 'https://www.cloudflare.com/cdn-cgi/trace', 'https://www.google.com/generate_204'];
const OFFLINE_NOTICE = "You're offline. Waiting for a connection…";

export function useServerScout({ serverIndex, setServerIndex, loadKey, titleKey, bridge, autoScan, startAt }: Options): ServerScout {
  const [mode, setMode] = useState<ScoutMode>(autoScan ? 'scanning' : 'manual');
  const [attempts, setAttempts] = useState<ScoutAttempt[]>([{ index: serverIndex, result: 'trying' }]);
  const [notice, setNotice] = useState<string | null>(null);

  // Signals for the server now loading
  const startedAt = useRef(0);
  const unreachable = useRef(false);
  const progress = useRef(false);
  const mediaRequests = useRef(false);
  const offline = useRef(false);
  // navigator.onLine can stay true in an Android WebView with no network, so also
  // probe a few reliable hosts: two rounds of failures in a row mean we're offline.
  const netDown = useRef(false);
  const netUp = useRef(false); // the probe has succeeded at least once
  const tried = useRef(new Set<number>());
  const modeRef = useLatest(mode);
  const bridgeRef = useLatest(bridge);
  const startAtRef = useLatest(startAt);

  const setAttempt = useCallback((index: number, result: ScoutAttempt['result'], reason?: string) => {
    setAttempts((prev) => {
      const rest = prev.filter((a) => a.index !== index);
      return [...rest, { index, result, reason }];
    });
  }, []);

  const goTo = useCallback(
    (from: number, why: string | null) => {
      tried.current.add(from);
      const next = nextServerIndex(from, tried.current);
      if (next === null) {
        setMode('exhausted');
        setNotice(why ? `${EMBED_SERVERS[from].label} ${why}. No servers left to try` : 'No servers left to try');
        return;
      }
      setNotice(why ? `${EMBED_SERVERS[from].label} ${why}. Trying ${EMBED_SERVERS[next].label}…` : `Trying ${EMBED_SERVERS[next].label}…`);
      setAttempt(next, 'trying');
      setServerIndex(next);
    },
    [setServerIndex, setAttempt],
  );

  // "Playing on X" and similar lines go away by themselves once settled
  useEffect(() => {
    if (!notice || (mode !== 'found' && mode !== 'manual')) return;
    const id = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(id);
  }, [notice, mode]);

  // A new title or episode: start over
  const [scannedKey, setScannedKey] = useState(loadKey);
  if (scannedKey !== loadKey) {
    setScannedKey(loadKey);
    setAttempts([{ index: serverIndex, result: 'trying' }]);
    setMode(autoScan ? 'scanning' : 'manual');
    setNotice(null);
  }
  useEffect(() => {
    tried.current = new Set();
  }, [loadKey]);

  // Each server load: fresh signals, a reachability check, probes, guard counts
  useEffect(() => {
    startedAt.current = Date.now();
    unreachable.current = false;
    progress.current = false;
    mediaRequests.current = false;
    let cancelled = false;

    // An opaque (no-cors) request only rejects on network-level failures
    fetch(EMBED_SERVERS[serverIndex].origin, { mode: 'no-cors', cache: 'no-store' }).catch(() => {
      if (!cancelled && navigator.onLine && !netDown.current) unreachable.current = true;
    });

    const timers = PROBE_AT_MS.map((ms) =>
      setTimeout(() => {
        const m = modeRef.current;
        if (m === 'scanning' && bridgeRef.current.available && !isTitleVideo(bridgeRef.current.video)) bridgeRef.current.probe();
      }, ms),
    );

    let poll: ReturnType<typeof setInterval> | undefined;
    if (hasPlayerGuard() && !bridgeRef.current.available) {
      resetGuard();
      poll = setInterval(async () => {
        const s = await getGuardStatus();
        if (!cancelled && s && s.mediaRequests > 0) mediaRequests.current = true;
      }, 2000);
    }
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      if (poll) clearInterval(poll);
    };
  }, [serverIndex, loadKey, modeRef, bridgeRef]);

  // Connectivity probe (see netDown)
  useEffect(() => {
    let cancelled = false;
    let misses = 0;
    // Offline only if every probe host fails, so one blocked host can't hold the scan
    const check = () => {
      Promise.any(PROBE_URLS.map((u) => fetch(u, { mode: 'no-cors', cache: 'no-store' }))).then(
        () => {
          misses = 0;
          if (!cancelled) {
            netDown.current = false;
            netUp.current = true;
          }
        },
        () => {
          misses += 1;
          if (!cancelled && misses >= 2) netDown.current = true;
        },
      );
    };
    check();
    const id = setInterval(check, 3000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // Decide once a second
  useEffect(() => {
    const id = setInterval(() => {
      const m = modeRef.current;
      if (m === 'found' || m === 'exhausted') return;
      // No network: that's not the server's fault. Hold the clock instead of
      // walking through every server and blaming each one.
      if (netDown.current || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        startedAt.current = Date.now();
        offline.current = true;
        setNotice(OFFLINE_NOTICE);
        return;
      }
      if (offline.current) {
        offline.current = false;
        setNotice((n) => (n === OFFLINE_NOTICE ? null : n));
      }
      const b = bridgeRef.current;
      const depthOne = b.pages.filter((p) => p.depth === 1);
      const v = scoutVerdict({
        elapsedMs: Date.now() - startedAt.current,
        bridge: b.available,
        // Only blame the server once the network itself is known to work
        unreachable: unreachable.current && netUp.current,
        titleVideo: isTitleVideo(b.video),
        videoPresent: !!b.video || b.pages.some((p) => p.hasVideo),
        progressMessage: progress.current,
        mediaRequests: mediaRequests.current,
        httpError: depthOne.length > 0 && depthOne.every((p) => p.status >= 400),
        notFound: b.pages.some((p) => p.notFound && p.depth <= 3),
        sincePressMs: b.pressedAt === null ? null : Date.now() - b.pressedAt,
      });
      if (v.verdict === 'found') {
        setMode('found');
        setAttempt(serverIndex, 'found');
        setNotice(m === 'scanning' || m === 'asking' ? `Playing on ${EMBED_SERVERS[serverIndex].label}` : null);
        rememberServer(titleKey, serverIndex);
        if (b.available) b.send('found', { startAt: startAtRef.current });
      } else if (v.verdict === 'missing') {
        setAttempt(serverIndex, 'missing', v.reason);
        if (m === 'scanning') goTo(serverIndex, v.reason);
        else if (m === 'manual') {
          setNotice(`${EMBED_SERVERS[serverIndex].label} ${v.reason}`);
          setMode('asking');
        }
      } else if (v.verdict === 'unsure' && m === 'scanning') {
        setMode('asking');
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [serverIndex, titleKey, goTo, setAttempt, modeRef, bridgeRef, startAtRef]);

  const tryNext = useCallback(() => {
    setAttempt(serverIndex, 'skipped');
    setMode('scanning');
    goTo(serverIndex, null);
  }, [serverIndex, goTo, setAttempt]);

  const stay = useCallback(() => {
    setMode('manual');
    setNotice(null);
    // A scan probe may have muted the player; staying means listening to it
    bridgeRef.current.send('unprobe');
  }, [bridgeRef]);

  const confirm = useCallback(() => {
    bridgeRef.current.send('unprobe');
    setMode('found');
    setAttempt(serverIndex, 'found');
    rememberServer(titleKey, serverIndex);
    setNotice(null);
  }, [serverIndex, titleKey, setAttempt, bridgeRef]);

  const rescan = useCallback(() => {
    tried.current = new Set();
    setAttempts([]);
    setMode('scanning');
    goTo(serverIndex, null);
  }, [serverIndex, goTo]);

  const pick = useCallback(
    (index: number) => {
      tried.current.add(serverIndex);
      setMode('manual');
      setNotice(null);
      setAttempt(index, 'trying');
      setServerIndex(index);
    },
    [serverIndex, setServerIndex, setAttempt],
  );

  const markProgress = useCallback(() => {
    progress.current = true;
  }, []);

  return { mode, attempts, notice, tryNext, stay, confirm, rescan, pick, markProgress };
}

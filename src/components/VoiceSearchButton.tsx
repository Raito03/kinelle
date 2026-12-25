import { pxFrame } from '../lib/pixel';
import { useCallback, useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Typography from '@mui/material/Typography';
import MicIcon from '@mui/icons-material/Mic';
import { isVoiceAvailable, startVoiceSession, voiceErrorMessage, type VoiceSession } from '../lib/voice';

const MESSAGE_MS = 5000;

/** Mic button beside the search bar. Renders nothing where speech isn't available. */
export default function VoiceSearchButton({ onText }: { onText: (text: string) => void }) {
  const [available, setAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // The words heard so far while the mic is open
  const [heard, setHeard] = useState('');
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const session = useRef<VoiceSession | null>(null);
  // The latest callback: the page may have changed while the user was speaking
  const deliver = useRef(onText);
  useEffect(() => {
    deliver.current = onText;
  }, [onText]);

  useEffect(() => {
    let mounted = true;
    isVoiceAvailable().then((ok) => mounted && setAvailable(ok));
    return () => {
      mounted = false;
      session.current?.cancel();
      session.current = null;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  const toggle = useCallback(async () => {
    if (session.current) {
      session.current.cancel();
      return;
    }
    const button = document.activeElement;
    setMessage(null);
    setHeard('');
    setListening(true);
    const current = startVoiceSession((partial) => {
      if (session.current === current) setHeard(partial);
    });
    session.current = current;
    try {
      const text = await current.result;
      if (session.current === current) deliver.current(text);
    } catch (e) {
      if (session.current === current) setMessage(voiceErrorMessage((e as Error).message));
    } finally {
      if (session.current === current) {
        session.current = null;
        setListening(false);
        setHeard('');
        // The system dialog drops focus; give it back so a TV remote keeps its place
        if (document.activeElement === document.body && button instanceof HTMLElement && button.isConnected) {
          button.focus();
        }
      }
    }
  }, []);

  if (!available) return null;
  const status = listening ? (heard ? `Heard: “${heard}”` : 'Listening… say a movie or TV show') : message;

  return (
    <>
      <IconButton
        ref={setAnchor}
        onClick={toggle}
        aria-label={listening ? 'Stop voice search' : 'Search by voice'}
        aria-pressed={listening}
        sx={{
          flexShrink: 0,
          width: 44,
          height: 44,
          m: '3px',
          bgcolor: listening ? 'rgba(var(--accent-rgb), 0.25)' : 'rgba(8, 7, 10, 0.75)',
          color: listening ? 'var(--accent)' : 'var(--radio-gold)',
          borderRadius: 'var(--r)', boxShadow: pxFrame(listening ? 'var(--accent)' : 'var(--line)'),
          animation: listening ? 'heartbeat-pulse 1.4s ease-in-out infinite' : 'none',
          '&:hover': { bgcolor: 'rgba(212, 175, 55, 0.12)' },
          '&:focus-visible': { outline: '3px solid var(--accent)', outlineOffset: '2px' },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        <MicIcon />
      </IconButton>
      <Popper open={Boolean(status)} anchorEl={anchor} placement="bottom-end" sx={{ zIndex: 1300 }}>
        <Paper sx={{ mt: 1.5, px: 2, py: 1, maxWidth: 'min(320px, 90vw)', borderRadius: 'var(--r)', boxShadow: pxFrame('var(--line-strong)') }}>
          <Box role="status" aria-live="polite">
            <Typography variant="body2">{status}</Typography>
          </Box>
        </Paper>
      </Popper>
    </>
  );
}

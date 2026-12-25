/**
 * Voice search engines: the browser's Web Speech API on the web, and the
 * native VoiceSearch plugin (system speech dialog) in the Android app.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

interface VoiceSearchPlugin {
  available(): Promise<{ available: boolean }>;
  listen(): Promise<{ text: string }>;
}

const NativeVoice = registerPlugin<VoiceSearchPlugin>('VoiceSearch');

/** The part of the Web Speech API we use (not in TypeScript's DOM types). */
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

function webRecognition(): (new () => Recognition) | undefined {
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export async function isVoiceAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return webRecognition() !== undefined;
  try {
    return (await NativeVoice.available()).available;
  } catch {
    return false;
  }
}

/** What to tell the user; null means say nothing (they cancelled). */
export function voiceErrorMessage(code: string): string | null {
  switch (code) {
    case 'aborted':
      return null;
    case 'no-speech':
      return "Didn't catch that. Tap the mic and try again.";
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. You can allow it in your browser settings, or type instead.';
    case 'audio-capture':
      return 'No working microphone found.';
    case 'network':
      return "Couldn't reach the speech service. Check your connection, or type instead.";
    case 'unavailable':
      return "Voice search isn't available on this device.";
    default:
      return "Voice search didn't work. Please type instead.";
  }
}

export interface VoiceSession {
  /** Resolves with the heard text; rejects with an Error whose message is an error code. */
  result: Promise<string>;
  cancel(): void;
}

/** `onHeard` gets the words as they are recognised (web only; the Android dialog shows its own). */
export function startVoiceSession(onHeard?: (partial: string) => void): VoiceSession {
  if (Capacitor.isNativePlatform()) {
    return {
      result: NativeVoice.listen().then(
        ({ text }) => {
          if (!text.trim()) throw new Error('no-speech');
          return text.trim();
        },
        (e: { code?: string }) => {
          throw new Error(e.code ?? 'unknown');
        },
      ),
      cancel: () => {}, // the system dialog has its own cancel
    };
  }

  const Engine = webRecognition();
  if (!Engine) return { result: Promise.reject(new Error('unavailable')), cancel: () => {} };
  const recognition = new Engine();
  recognition.lang = navigator.language || 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  const result = new Promise<string>((resolve, reject) => {
    recognition.onresult = (e) => {
      const first = e.results[0];
      const text = first?.[0]?.transcript.trim().replace(/[.!?]+$/, '');
      if (!text) return;
      // Interim results are what is being said so far; the final one ends the session
      if (first.isFinal === false) onHeard?.(text);
      else resolve(text);
    };
    recognition.onerror = (e) => reject(new Error(e.error));
    // Ending without a result or an error means nothing was heard
    recognition.onend = () => reject(new Error('no-speech'));
    try {
      recognition.start();
    } catch {
      reject(new Error('unknown'));
    }
  });
  return { result, cancel: () => recognition.abort() };
}

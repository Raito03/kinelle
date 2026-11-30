// Must stay the first import: moves data saved under the old app name
import './lib/runMigration';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Fonts — pixel display face, Inter for reading, Space Mono for small print
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-mono/400.css';
// Pixelify's 2 and 5 read as 8 and S at small sizes ("S1:E2", "2.5x"):
// digits in display text come from Inter instead (plain zero, open 2 and 5)
import digitsUrl from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
if (typeof FontFace !== 'undefined') {
  const digits = new FontFace('Kinelle Digits', `url(${digitsUrl}) format('woff2')`, { unicodeRange: 'U+0030-0039', weight: '100 900' });
  document.fonts.add(digits);
  digits.load().catch(() => {});
}

// Cinematic utilities — gradient presets, motion keyframes, VHS texture
import './styles/cinematic.css';

// Initialize Capacitor plugins (safe to import on web — they're no-ops)
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

// Only run StatusBar on native (Android/iOS) — web doesn't implement it
if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark });
  StatusBar.setBackgroundColor({ color: '#0a0a0a' });
}

// Hide splash screen once the app is ready
SplashScreen.hide();

// UI demo build only (npm run build:demo): fake data, no playback
if (import.meta.env.MODE === 'demo') {
  const { installDemo } = await import('./demo/installDemo');
  installDemo();
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

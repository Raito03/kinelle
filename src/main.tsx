import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Fonts — The Weeknd cinematic theme
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/space-mono/400.css';
// Oswald — numeric/tabular accents (episode counters, stats)
import '@fontsource/oswald/400.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
// Roboto as fallback for any un-themed element
import '@fontsource/roboto/400.css';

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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

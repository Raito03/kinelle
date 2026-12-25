import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter, HashRouter, Navigate, Routes, Route } from 'react-router-dom';

// The demo is opened as a single file on any host, so it routes in the URL hash
const Router = import.meta.env.MODE === 'demo' ? HashRouter : BrowserRouter;
import theme from './theme';
import { ThemeModeProvider } from './components/ThemeModeProvider';
import Layout from './components/Layout';
import SearchPage from './pages/SearchPage';
import { Suspense, lazy, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

// Search is the first screen, so it ships in the main bundle; the rest load when opened
const PlayerPage = lazy(() => import('./pages/PlayerPage'));
const ContinueWatchingPage = lazy(() => import('./pages/ContinueWatchingPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const DetailPage = lazy(() => import('./pages/DetailPage'));

function Page({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <Box role="status" aria-label="Loading" sx={{ display: 'grid', placeItems: 'center', minHeight: '50vh' }}>
          <CircularProgress sx={{ color: 'var(--accent)' }} />
        </Box>
      }
    >
      {children}
    </Suspense>
  );
}
import { useBackNavigation } from './hooks/useBackNavigation';
import UpdatePrompt from './components/UpdatePrompt';
import Splash from './components/Splash';

function BackNavigation() {
  useBackNavigation();
  return null;
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ThemeModeProvider>
        <Splash />
        <Router>
          <BackNavigation />
          <UpdatePrompt />
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<SearchPage />} />
              <Route path="continue" element={<Page><ContinueWatchingPage /></Page>} />
              <Route path="settings" element={<Page><SettingsPage /></Page>} />
              <Route path="detail/:type/:mediaId" element={<Page><DetailPage /></Page>} />
              {/* Old or mistyped links land on the home screen, not a blank page */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
            <Route path="/watch/:type/:mediaId" element={<Page><PlayerPage /></Page>} />
          </Routes>
        </Router>
      </ThemeModeProvider>
    </ThemeProvider>
  );
}

export default App;

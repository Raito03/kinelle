import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import theme from './theme';
import { ThemeModeProvider } from './components/ThemeModeProvider';
import Layout from './components/Layout';
import SearchPage from './pages/SearchPage';
import PlayerPage from './pages/PlayerPage';
import ContinueWatchingPage from './pages/ContinueWatchingPage';
import SettingsPage from './pages/SettingsPage';
import DetailPage from './pages/DetailPage';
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
        <BrowserRouter>
          <BackNavigation />
          <UpdatePrompt />
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<SearchPage />} />
              <Route path="continue" element={<ContinueWatchingPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="detail/:type/:mediaId" element={<DetailPage />} />
            </Route>
            <Route path="/watch/:type/:mediaId" element={<PlayerPage />} />
          </Routes>
        </BrowserRouter>
      </ThemeModeProvider>
    </ThemeProvider>
  );
}

export default App;

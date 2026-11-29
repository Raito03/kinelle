import { useState } from 'react';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import DnsIcon from '@mui/icons-material/Dns';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PaletteIcon from '@mui/icons-material/Palette';
import ButtonBase from '@mui/material/ButtonBase';
import { Capacitor } from '@capacitor/core';
import { getServerPreference, setServerPreference, clearWatchHistory } from '../lib/storage';
import { EMBED_SERVERS } from '../lib/peachify';
import ProfileSection from '../components/ProfileSection';
import UpdateCheckRow from '../components/UpdateCheckRow';
import AdBlockRow from '../components/AdBlockRow';
import { APP_VERSION } from '../lib/update';
import { useThemeMode } from '../components/ThemeModeProvider';

export default function SettingsPage() {
  const [serverIndex, setServerIndex] = useState<number>(() => getServerPreference());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { mode, modes, setMode } = useThemeMode();

  const handleServerChange = (index: number) => {
    setServerIndex(index);
    setServerPreference(index);
  };

  const handleClearHistory = () => {
    clearWatchHistory();
    setConfirmOpen(false);
  };

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: { xs: 600, tv: 900 }, mx: 'auto' }}>
      <div className="stained-glass" aria-hidden="true" />
      <Typography
        variant="h5"
        fontWeight={700}
        sx={{
          mb: 3,
          fontSize: { xs: '1.25rem', tv: '1.75rem' },
          fontFamily: '"Montserrat", sans-serif',
          background: 'linear-gradient(90deg, var(--halo-white), var(--radio-gold))',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        Settings
      </Typography>

      <Paper sx={{ mb: 3 }}>
        <List disablePadding>
          <ListItem
            sx={{
              transition: 'transform 0.25s ease, border-color 0.25s ease',
              '&:hover': {
                transform: 'translateX(8px)',
                borderLeft: '3px solid var(--radio-gold)',
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 2 }}>
              <DnsIcon sx={{ color: 'var(--radio-gold)' }} />
            </Box>
            <ListItemText
              primary="Default Streaming Server"
              secondary={EMBED_SERVERS[serverIndex]?.label ?? 'Server 1'}
              primaryTypographyProps={{ sx: { fontSize: { xs: '0.875rem', tv: '1rem' } } }}
            />
            <Select
              value={serverIndex}
              onChange={(e) => handleServerChange(Number(e.target.value))}
              sx={{ minWidth: 130 }}
            >
              {EMBED_SERVERS.map((server, i) => (
                <MenuItem key={server.id} value={i}>
                  {server.label}
                </MenuItem>
              ))}
            </Select>
          </ListItem>
          <AdBlockRow />
          <Divider component="li" />
          <ListItem>
            <ListItemText
              primary="Clear Watch History"
              secondary="Delete all saved progress and history"
              primaryTypographyProps={{ sx: { fontSize: { xs: '0.875rem', tv: '1rem' } } }}
            />
            <ListItemSecondaryAction>
              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteSweepIcon />}
                onClick={() => setConfirmOpen(true)}
              >
                Clear
              </Button>
            </ListItemSecondaryAction>
          </ListItem>
        </List>
      </Paper>

      <ProfileSection />

      {/* Era mode switcher — master prompt §7 */}
      <Paper sx={{ mb: 3, p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <PaletteIcon sx={{ color: 'var(--accent)' }} />
          <Typography variant="h6" sx={{ fontSize: { xs: '1rem', tv: '1.25rem' }, fontFamily: '"Montserrat", sans-serif' }}>
            Era
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: { xs: '0.875rem', tv: '1rem' } }}>
          Shift the whole app's accent world — buttons, glows and background follow.
          Current era: <strong style={{ color: 'var(--accent)' }}>{mode.label}</strong>
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, tv: 2.5 } }}>
          {modes.map((m) => {
            const active = m.id === mode.id;
            return (
              <ButtonBase
                key={m.id}
                onClick={() => setMode(m.id)}
                title={m.label}
                aria-pressed={active}
                sx={{
                  flexDirection: 'column',
                  gap: 0.75,
                  p: 1,
                  borderRadius: 2,
                  transition: 'transform 0.25s ease',
                  '&:hover': { transform: 'translateY(-2px)' },
                  '&.Mui-focusVisible': {
                    outline: '3px solid var(--accent)',
                    outlineOffset: '2px',
                  },
                }}
              >
                <Box
                  component="img"
                  src={m.icon}
                  alt={m.label}
                  sx={{
                    width: { xs: 56, tv: 76 },
                    height: { xs: 56, tv: 76 },
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: active ? '2px solid var(--accent)' : '2px solid var(--border-subtle)',
                    boxShadow: active ? '0 0 18px var(--accent-glow)' : 'none',
                    filter: active ? 'saturate(1)' : 'saturate(0.65)',
                    transition: 'all 0.25s ease',
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    color: active ? 'var(--accent)' : 'text.secondary',
                    fontWeight: active ? 700 : 400,
                    maxWidth: 104,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m.label}
                </Typography>
              </ButtonBase>
            );
          })}
        </Box>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <InfoOutlinedIcon sx={{ color: 'var(--radio-gold)' }} />
          <Typography variant="h6" sx={{ fontSize: { xs: '1rem', tv: '1.25rem' }, fontFamily: '"Montserrat", sans-serif' }}>About</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" paragraph sx={{ fontSize: { xs: '0.875rem', tv: '1rem' } }}>
          StreamFlix is a free streaming platform. All content is provided by third-party
          embed services. If one server doesn't work, try switching servers in the player.
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph sx={{ fontSize: { xs: '0.875rem', tv: '1rem' } }}>
          {Capacitor.isNativePlatform()
            ? 'This app blocks player popups, redirects and known ad hosts (EasyList by The EasyList authors, easylist.to, CC BY-SA 3.0). Some ads inside players may still appear.'
            : "Embedded players may open ad tabs, which a web page can't block. A browser ad blocker such as uBlock Origin helps."}
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph sx={{ fontSize: { xs: '0.875rem', tv: '1rem' } }}>
          Voice search uses your browser's or Android's speech service, which may send audio to its provider.
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph sx={{ fontSize: { xs: '0.875rem', tv: '1rem' } }}>
          Search is powered by IMDbOT, with Cinemeta as backup. Available servers: {EMBED_SERVERS.map((s) => s.label).join(', ')}.
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', tv: '0.875rem' } }}>
          Version {APP_VERSION}
        </Typography>
        <UpdateCheckRow />
      </Paper>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Clear Watch History?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will permanently delete all your watch progress and history.
            This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button onClick={handleClearHistory} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

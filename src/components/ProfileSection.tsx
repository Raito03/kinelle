import { useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Avatar from './avatars/avatars';
import { AVATARS, loadAvatarId, saveAvatarId } from './avatars/avatarData';

/** Pick one of the pixel avatars; it also walks across the splash screen. */
export default function ProfileSection() {
  const [selected, setSelected] = useState(loadAvatarId);
  const choose = (id: string) => {
    setSelected(id);
    saveAvatarId(id);
  };

  return (
    <Paper component="section" aria-label="Profile" sx={{ mb: 3, p: 3, '&:hover': { transform: 'none' } }}>
      <Typography variant="h6" sx={{ mb: 1, fontFamily: '"Montserrat", sans-serif', fontSize: { xs: '1rem', tv: '1.25rem' } }}>
        Profile
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, tv: 2.5 } }}>
        {AVATARS.map((avatar) => {
          const active = avatar.id === selected;
          return (
            <ButtonBase
              key={avatar.id}
              onClick={() => choose(avatar.id)}
              aria-pressed={active}
              sx={{
                flexDirection: 'column', gap: 0.75, p: 1, borderRadius: 2,
                '&.Mui-focusVisible': { outline: '3px solid var(--accent)', outlineOffset: 2 },
              }}
            >
              <Box
                sx={{
                  width: 68, height: 68, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: '#000',
                  border: '2px solid', borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  boxShadow: active ? '0 0 18px var(--accent-glow)' : 'none',
                }}
              >
                <Avatar id={avatar.id} size={48} />
              </Box>
              <Typography variant="caption" sx={{ color: active ? 'var(--accent)' : 'text.secondary' }}>
                {avatar.label}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Paper>
  );
}

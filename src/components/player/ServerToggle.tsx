import { memo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DnsIcon from '@mui/icons-material/Dns';
import CheckIcon from '@mui/icons-material/Check';
import { Capacitor } from '@capacitor/core';
import { AD_LABELS, EMBED_SERVERS } from '../../lib/peachify';
import { isDesktopApp } from '../../lib/platform';

interface ServerToggleProps {
  serverIndex: number;
  serverLabel: string;
  onSelect: (index: number) => void;
}

function ServerToggle({ serverIndex, serverLabel, onSelect }: ServerToggleProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(e.currentTarget);
  };

  const handleClose = () => setAnchorEl(null);

  const handleSelect = (index: number) => {
    onSelect(index);
    handleClose();
  };

  return (
    <Box
      sx={{
        position: 'absolute',
        top: { xs: 'calc(12px + env(safe-area-inset-top, 0px))', sm: 'calc(16px + env(safe-area-inset-top, 0px))', tv: 20 },
        right: { xs: 'calc(56px + env(safe-area-inset-right, 0px))', sm: 'calc(80px + env(safe-area-inset-right, 0px))', tv: 120 },
        zIndex: 50,
      }}
    >
      <Button
        onClick={handleOpen}
        startIcon={<DnsIcon sx={{ fontSize: { xs: 16, tv: 20 }, color: 'var(--radio-gold)' }} />}
        sx={{
          bgcolor: 'var(--glass-dark)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          color: 'var(--radio-gold)',
          fontWeight: 600,
          fontSize: { xs: '0.75rem', tv: '0.9rem' },
          px: 1.5,
          py: 1,
          borderRadius: 2,
          border: '1px solid var(--border-subtle)',
          textTransform: 'none',
          minHeight: { xs: 44, tv: 48 },
          transition: 'all 0.25s ease',
          '&:hover': {
            bgcolor: 'rgba(212, 175, 55, 0.12)',
            borderColor: 'var(--radio-gold-glow)',
          },
          '&:focus-visible': {
            bgcolor: 'rgba(212, 175, 55, 0.12)',
            outline: '3px solid var(--radio-gold)',
            outlineOffset: '2px',
            boxShadow: '0 0 12px var(--radio-gold-glow)',
          },
        }}
      >
        {serverLabel}
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        slotProps={{
          paper: {
            sx: {
              bgcolor: 'var(--void-elevated)',
              border: '1px solid var(--border-subtle)',
              backdropFilter: 'blur(20px)',
              minWidth: 160,
              mt: 0.5,
            },
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Typography
          variant="caption"
          sx={{ px: 2, pt: 1, pb: 0.5, color: 'var(--radio-gold)', display: 'block' }}
        >
          Select Server
        </Typography>
        {!Capacitor.isNativePlatform() && (
          <Typography variant="caption" sx={{ px: 2, pb: 0.5, color: 'text.secondary', display: 'block', maxWidth: 240, whiteSpace: 'normal' }}>
            {isDesktopApp()
              ? 'Ad popups are blocked. Ads inside a player may still show.'
              : "Players may open ad tabs. The web version can't block them; a browser ad blocker helps."}
          </Typography>
        )}
        {EMBED_SERVERS.map((server, index) => (
          <MenuItem
            key={server.id}
            selected={index === serverIndex}
            onClick={() => handleSelect(index)}
            sx={{
              fontSize: { xs: '0.875rem', tv: '1rem' },
              '&.Mui-selected': {
                bgcolor: 'var(--accent-dim)',
                borderLeft: '3px solid var(--accent)',
                '&:hover': { bgcolor: 'rgba(var(--accent-rgb), 0.25)' },
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
              <Typography variant="body2" sx={{ flex: 1, fontWeight: index === serverIndex ? 600 : 400, fontSize: { xs: '0.875rem', tv: '1rem' } }}>
                {server.label}
              </Typography>
              {server.ads && (
                <Typography
                  component="span"
                  variant="caption"
                  sx={{
                    px: 0.75, borderRadius: 1, border: '1px solid',
                    borderColor: server.ads === 'heavy' ? 'var(--accent)' : 'var(--border-subtle)',
                    color: server.ads === 'low' ? 'text.secondary' : 'text.primary',
                  }}
                >
                  {AD_LABELS[server.ads]}
                </Typography>
              )}
              {index === serverIndex && (
                <CheckIcon sx={{ fontSize: { xs: 16, tv: 20 }, color: 'primary.main' }} />
              )}
            </Box>
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}

export default memo(ServerToggle);

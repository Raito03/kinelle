import { memo, useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DnsIcon from '@mui/icons-material/Dns';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Capacitor } from '@capacitor/core';
import { AD_LABELS, EMBED_SERVERS } from '../../lib/peachify';
import { isDesktopApp } from '../../lib/platform';
import { pxFrame, pxIconButton } from '../../lib/pixel';
import type { ScoutAttempt } from '../../hooks/useServerScout';

/** Fired by the scan banner's "Pick a server"; the toggle opens its menu */
export const OPEN_SERVER_MENU = 'kinelle-open-server-menu';

interface ServerToggleProps {
  serverIndex: number;
  onSelect: (index: number) => void;
  /** What the scan found on each server so far */
  attempts: ScoutAttempt[];
  scanning: boolean;
  onRescan: () => void;
  /** Where the menu renders; the player root, so it shows in full screen */
  container?: HTMLElement | null;
  /** Icon only on phones (the name is in the menu) */
  compact?: boolean;
}

function ServerToggle({ serverIndex, onSelect, attempts, scanning, onRescan, container, compact }: ServerToggleProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const open = Boolean(anchorEl);
  useEffect(() => {
    const openMenu = () => setAnchorEl(buttonRef.current);
    window.addEventListener(OPEN_SERVER_MENU, openMenu);
    return () => window.removeEventListener(OPEN_SERVER_MENU, openMenu);
  }, []);
  const label = EMBED_SERVERS[serverIndex]?.label ?? 'Server';
  const close = () => setAnchorEl(null);
  const resultOf = (i: number) => attempts.find((a) => a.index === i);

  return (
    <>
      <ButtonBase
        ref={buttonRef}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Server: ${label}`}
        sx={{
          ...pxIconButton,
          height: 44,
          px: 1.25,
          gap: 0.75,
          maxWidth: { xs: 150, sm: 240 },
          color: 'var(--radio-gold)',
          fontFamily: 'var(--font-display)',
          fontWeight: 600,
          fontSize: { xs: '0.85rem', sm: '0.95rem' },
        }}
      >
        {scanning ? (
          <Box className="px-tune" aria-hidden sx={{ display: 'inline-flex', alignItems: 'flex-end', height: 18, '& span': { width: '3px', mr: '2px' } }}>
            <span /><span /><span />
          </Box>
        ) : (
          <DnsIcon sx={{ fontSize: 18 }} />
        )}
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: compact ? { xs: 'none', sm: 'inline' } : 'inline' }}>{label}</Box>
        <ExpandMoreIcon sx={{ fontSize: 18, ml: -0.25 }} />
      </ButtonBase>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={close}
        container={container}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        slotProps={{ paper: { sx: { bgcolor: 'var(--panel-solid)', minWidth: 250, maxWidth: 'calc(100vw - 24px)', maxHeight: 'calc(100vh - 24px)' } } }}
      >
        <Typography variant="overline" sx={{ px: 2, pt: 1, color: 'var(--radio-gold)', display: 'block' }}>
          Servers · now {label}
        </Typography>
        {!Capacitor.isNativePlatform() && (
          <Typography variant="body2" sx={{ px: 2, pb: 1, color: 'text.secondary', maxWidth: 280, whiteSpace: 'normal', fontSize: '0.8rem' }}>
            {isDesktopApp()
              ? 'Ad popups are blocked. Ads inside a player may still show.'
              : "Players may open ad tabs. The web version can't block them; a browser ad blocker helps."}
          </Typography>
        )}
        {EMBED_SERVERS.map((server, index) => {
          const r = resultOf(index);
          const missing = r?.result === 'missing';
          return (
            <MenuItem
              key={server.id}
              selected={index === serverIndex}
              onClick={() => {
                onSelect(index);
                close();
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: index === serverIndex ? 600 : 400, color: missing ? 'text.secondary' : 'text.primary' }}>
                    {server.label}
                  </Typography>
                  {missing && r.reason && (
                    <Typography variant="caption" sx={{ display: 'block', textTransform: 'none', letterSpacing: 0 }}>
                      {r.reason[0].toUpperCase() + r.reason.slice(1)}
                    </Typography>
                  )}
                </Box>
                {server.ads && (
                  <Typography
                    component="span"
                    variant="caption"
                    sx={{
                      px: 0.75,
                      borderRadius: 'var(--r)', boxShadow: pxFrame(server.ads === 'heavy' ? 'var(--accent)' : 'var(--line)', 1),
                      color: server.ads === 'low' ? 'text.secondary' : 'text.primary',
                      fontSize: '0.65rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {AD_LABELS[server.ads]}
                  </Typography>
                )}
                {r?.result === 'found' && <CheckIcon aria-label="Has it" sx={{ fontSize: 18, color: 'var(--accent)' }} />}
                {missing && <CloseIcon aria-label="Didn't play" sx={{ fontSize: 18, color: 'text.secondary' }} />}
              </Box>
            </MenuItem>
          );
        })}
        <Box sx={{ px: 1.5, pt: 1, pb: 0.5 }}>
          <ButtonBase
            onClick={() => {
              onRescan();
              close();
            }}
            sx={{ width: '100%', height: 40, fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--accent)', borderRadius: 'var(--r)', boxShadow: pxFrame('var(--accent)', 2), '&:hover': { bgcolor: 'var(--accent-dim)' } }}
          >
            Find a working server
          </ButtonBase>
        </Box>
      </Menu>
    </>
  );
}

export default memo(ServerToggle);

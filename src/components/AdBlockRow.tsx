import { useEffect, useState } from 'react';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import { getGuardStatus, hasPlayerGuard, setBlockAds } from '../lib/guard';

/**
 * Settings row for the Android app's ad-request blocking. Popups and redirects
 * away from the app stay blocked either way. Not shown on the web, where the
 * app can't filter another site's player.
 */
export default function AdBlockRow() {
  const [on, setOn] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    getGuardStatus().then((s) => mounted && s && setOn(s.blockAds));
    return () => {
      mounted = false;
    };
  }, []);

  if (!hasPlayerGuard() || on === null) return null;

  const toggle = async () => {
    const saved = await setBlockAds(!on);
    if (saved !== null) setOn(saved);
  };

  return (
    <>
      <Divider component="li" />
      <ListItem>
        <ListItemText
          id="block-ads-label"
          primary="Block ads in players"
          secondary={on
            ? 'Ad requests are refused. Popups and redirects are always blocked.'
            : 'Off: ads can load inside players. Popups and redirects are still blocked.'}
          primaryTypographyProps={{ sx: { fontSize: { xs: '0.875rem', tv: '1rem' } } }}
        />
        <Switch edge="end" checked={on} onChange={toggle} slotProps={{ input: { 'aria-labelledby': 'block-ads-label' } }} />
      </ListItem>
    </>
  );
}

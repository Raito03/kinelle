import { useEffect, useState } from 'react';
import Switch from '@mui/material/Switch';
import { getGuardStatus, hasPlayerGuard, setBlockAds } from '../lib/guard';
import { SettingRow } from './settings/SettingsBits';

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
    <SettingRow
      labelId="block-ads-label"
      label="Block ads in players"
      description={on
        ? 'Ad requests are refused. Popups and redirects are always blocked.'
        : 'Off: ads can load inside players. Popups and redirects are still blocked.'}
      control={<Switch checked={on} onChange={toggle} slotProps={{ input: { 'aria-labelledby': 'block-ads-label' } }} />}
    />
  );
}

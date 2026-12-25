/** The player's keyboard shortcuts, as [keys, what it does] rows. */
export function playerShortcuts(skipSeconds: number): [string, string][] {
  return [
    ['Space / K', 'Play or pause'],
    ['← → / J L', `Back / forward ${skipSeconds}s`],
    ['Shift + ← →', 'Back / forward 1 min'],
    ['↑ ↓', 'Volume'],
    ['[ ] =', 'Slower / faster / normal'],
    ['M', 'Mute'],
    ['F', 'Full screen'],
    ['V', 'Next subtitle track'],
    ['G / H', 'Subtitle delay − / +'],
    ['E', 'Next frame'],
    ['N / P', 'Next / previous episode'],
    ['?', 'Show or hide this list'],
  ];
}

const HINT_KEY = 'kinelle_shortcut_hint_seen';

/** Has the "press ? for shortcuts" hint not been shown yet? */
export function shortcutHintPending(): boolean {
  try {
    return !localStorage.getItem(HINT_KEY);
  } catch {
    return false;
  }
}

export function markShortcutHintSeen(): void {
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {
    // storage blocked: the hint just isn't remembered
  }
}

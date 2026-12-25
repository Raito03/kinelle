/**
 * Backup and restore of everything Kinelle keeps on the device: watch progress,
 * recently opened, My List, watched episodes, settings. A plain JSON file the
 * person keeps; nothing is sent anywhere.
 */
const PREFIX = 'kinelle_';
const EXTRA_KEYS = ['peachifyProgress'];
/** Only meaningful on the device that wrote them */
const SKIP = new Set(['kinelle_last_list_path', 'kinelle_last_page_path', 'kinelle_update_checked_at', 'kinelle_update_snooze', 'kinelle_card_focus', 'kinelle_splash_seen']);

export interface BackupFile {
  app: 'kinelle';
  version: 1;
  exportedAt: string;
  data: Record<string, string>;
}

const wanted = (key: string) => !SKIP.has(key) && (key.startsWith(PREFIX) || EXTRA_KEYS.includes(key));

export function createBackup(storage: Pick<Storage, 'length' | 'key' | 'getItem'> = localStorage, now = new Date()): BackupFile {
  const data: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    const value = key ? storage.getItem(key) : null;
    if (key && value !== null && wanted(key)) data[key] = value;
  }
  return { app: 'kinelle', version: 1, exportedAt: now.toISOString(), data };
}

/** The backup in a file's text, or null when it isn't one of ours. */
export function parseBackup(text: string): BackupFile | null {
  try {
    const v = JSON.parse(text);
    if (!v || v.app !== 'kinelle' || v.version !== 1 || !v.data || typeof v.data !== 'object') return null;
    const data: Record<string, string> = {};
    for (const [k, val] of Object.entries(v.data)) if (wanted(k) && typeof val === 'string') data[k] = val;
    return { app: 'kinelle', version: 1, exportedAt: String(v.exportedAt ?? ''), data };
  } catch {
    return null;
  }
}

/** Replace what's kept with the backup's contents; returns how many items were restored. */
export function applyBackup(b: BackupFile, storage: Pick<Storage, 'setItem' | 'removeItem' | 'length' | 'key'> = localStorage): number {
  const existing: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && wanted(k)) existing.push(k);
  }
  for (const k of existing) storage.removeItem(k);
  const entries = Object.entries(b.data);
  for (const [k, v] of entries) storage.setItem(k, v);
  return entries.length;
}

export const backupFileName = (now = new Date()) => `kinelle-backup-${now.toISOString().slice(0, 10)}.json`;

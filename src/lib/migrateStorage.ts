/**
 * The app was called StreamFlix until 2026-11-29. Saved settings, history and
 * lists used that name in their storage keys; move them to the new keys once,
 * before anything reads them, so nobody loses their data in the rename.
 */
const OLD_PREFIX = 'streamflix_';
const NEW_PREFIX = 'kinelle_';

export function migrateStorage(store: Storage): void {
  const old: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (key?.startsWith(OLD_PREFIX)) old.push(key);
  }
  for (const key of old) {
    const renamed = NEW_PREFIX + key.slice(OLD_PREFIX.length);
    const value = store.getItem(key);
    if (value !== null && store.getItem(renamed) === null) store.setItem(renamed, value);
    store.removeItem(key);
  }
}

export function migrateAllStorage(): void {
  for (const pick of [() => localStorage, () => sessionStorage]) {
    try {
      migrateStorage(pick());
    } catch {
      // Storage disabled: nothing saved to move
    }
  }
}

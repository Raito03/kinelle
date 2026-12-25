import { describe, expect, it } from 'vitest';
import { applyBackup, createBackup, parseBackup } from '../../src/lib/backup';

function store(init: Record<string, string>) {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    raw: m,
  };
}

describe('backup', () => {
  it('keeps Kinelle data and leaves out device-only and foreign keys', () => {
    const s = store({ kinelle_my_list: '[1]', peachifyProgress: '{}', kinelle_last_page_path: '/x', other: 'y' });
    expect(Object.keys(createBackup(s).data).sort()).toEqual(['kinelle_my_list', 'peachifyProgress']);
  });
  it('round-trips and replaces what was there', () => {
    const b = parseBackup(JSON.stringify(createBackup(store({ kinelle_recent: '[2]' }))));
    const target = store({ kinelle_my_list: 'old', other: 'keep' });
    expect(applyBackup(b!, target)).toBe(1);
    expect(target.raw.get('kinelle_recent')).toBe('[2]');
    expect(target.raw.has('kinelle_my_list')).toBe(false);
    expect(target.raw.get('other')).toBe('keep');
  });
  it('rejects files that are not backups and ignores foreign keys inside', () => {
    expect(parseBackup('nope')).toBeNull();
    expect(parseBackup('{"app":"x"}')).toBeNull();
    expect(parseBackup('{"app":"kinelle","version":1,"data":{"evil":"1","kinelle_recent":"[]"}}')!.data).toEqual({ kinelle_recent: '[]' });
  });
});

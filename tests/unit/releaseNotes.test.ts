import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs script
import { releaseNotes } from '../../scripts/release-notes.mjs';
import { plainNotes } from '../../src/lib/update';

const log = `# Changelog

## Unreleased

### Added
- Next thing

## 1.2.0 - 2026-12-26

### Added

- **Bold** and \`code\` and [a link](https://x.y)

## 1.1.1 - 2026-12-01

### Changed

- Old
`;

describe('releaseNotes', () => {
  it('takes only the matching section', () => {
    const n = releaseNotes(log, '1.2.0');
    expect(n).toContain('Bold');
    expect(n).not.toContain('Old');
    expect(n).not.toContain('Next thing');
  });
  it('returns null for a version with no section', () => {
    expect(releaseNotes(log, '9.9.9')).toBeNull();
    expect(releaseNotes(log, '1.2')).toBeNull();
  });
});

describe('plainNotes', () => {
  it('strips Markdown for display', () => {
    expect(plainNotes('### Added\r\n\r\n- **Bold** and `code` and [a link](https://x.y)')).toBe('Added\n\n• Bold and code and a link');
  });
});

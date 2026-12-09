import { describe, expect, it } from 'vitest';
import { installFailureMessage } from '../../src/lib/update';

const PAGE = 'https://github.com/Raito03/kinelle/releases/tag/v1.1.1';

describe('installFailureMessage', () => {
  it('says a different signing key is the reason, and what to do', () => {
    const text = installFailureMessage(
      'INSTALL_FAILED_UPDATE_INCOMPATIBLE: Existing package com.kinelle.app signatures do not match newer version; ignoring!',
      PAGE,
    );
    expect(text).toMatch(/different key/i);
    expect(text).toMatch(/uninstall/i);
    expect(text).toContain(PAGE);
    expect(text).not.toContain('INSTALL_FAILED');
  });

  it('says there is no room when storage ran out', () => {
    expect(installFailureMessage('INSTALL_FAILED_INSUFFICIENT_STORAGE: x', PAGE)).toMatch(/storage|space/i);
  });

  it('says the installed copy is already newer on a downgrade', () => {
    expect(installFailureMessage('INSTALL_FAILED_VERSION_DOWNGRADE: x', PAGE)).toMatch(/newer/i);
  });

  it('keeps an unknown reason, with the release page', () => {
    expect(installFailureMessage('Something odd', PAGE)).toBe(`The update couldn't be installed: Something odd. Visit ${PAGE}`);
    expect(installFailureMessage('', PAGE)).toBe(`The update couldn't be installed. Visit ${PAGE}`);
  });
});

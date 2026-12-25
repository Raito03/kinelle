// Prints the CHANGELOG.md section for one version, for the GitHub release body:
//   node scripts/release-notes.mjs 1.2.0
// Fails if there is no such section, so a release can't go out with empty notes.
import { readFileSync } from 'node:fs';

export function releaseNotes(changelog, version) {
  const lines = changelog.replace(/\r/g, '').split('\n');
  const start = lines.findIndex((l) => new RegExp(`^##\\s+v?${version.replace(/\./g, '\\.')}(\\s|$)`).test(l));
  if (start === -1) return null;
  let end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  if (end === -1) end = lines.length;
  const body = lines.slice(start + 1, end).join('\n').trim();
  return body || null;
}

if (process.argv[1]?.endsWith('release-notes.mjs')) {
  const version = (process.argv[2] ?? '').replace(/^v/, '');
  const notes = releaseNotes(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), version);
  if (!notes) {
    console.error(`CHANGELOG.md has no notes for ${version}`);
    process.exit(1);
  }
  console.log(notes);
}

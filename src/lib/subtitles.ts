/** Subtitle files (.srt, .vtt) → cues the player bridge can add to the video. */

/** [start seconds, end seconds, text] */
export type Cue = [number, number, string];

function toSeconds(stamp: string): number | null {
  const m = stamp.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})$/);
  if (!m) return null;
  const [, h, min, s, ms] = m;
  return Number(h ?? 0) * 3600 + Number(min) * 60 + Number(s) + Number(ms.padEnd(3, '0')) / 1000;
}

/** Tags SRT allows (<i>, <b>, <u>, <font>) and ASS-style {\an8} markers out; VTTCue shows plain text best. */
function clean(text: string): string {
  return text
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/<\/?(font|span|c)[^>]*>/gi, '')
    .trim();
}

/** Parses SRT and WebVTT. Unreadable blocks are skipped. */
export function parseSubtitles(raw: string): Cue[] {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const cues: Cue[] = [];
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    const at = lines.findIndex((l) => l.includes('-->'));
    if (at < 0) continue;
    const [from, rest] = lines[at].split('-->');
    const start = toSeconds(from);
    const end = toSeconds((rest ?? '').trim().split(/\s+/)[0] ?? '');
    const body = clean(lines.slice(at + 1).join('\n'));
    if (start === null || end === null || end <= start || !body) continue;
    cues.push([start, end, body]);
  }
  return cues.sort((a, b) => a[0] - b[0]);
}

/** Language guessed from a file name like "Movie.en.srt" or "movie_spanish.vtt". */
export function languageFromName(name: string): string {
  const m = name.toLowerCase().match(/[._-]([a-z]{2,3})\.(srt|vtt)$/);
  return m ? m[1] : '';
}

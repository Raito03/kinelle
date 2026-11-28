// Generates StreamFlix's original pixel-art icons.
//   node scripts/pixel-icons/build.mjs
// Outputs: src/icons/*.svg (era tiles + XO mark), public/favicon.svg,
// public/icons.svg, Android launcher PNGs and the TV banner.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Grid } from './pixel.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BG = '#000000';
const out = (p, data) => { const f = join(ROOT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };

// ---------- Era tiles (32x32, content kept inside the circular crop) ----------
const eras = {};

eras.monochrome = () => { // three white diamonds
  const g = new Grid(32, 32, BG);
  for (const cx of [7, 16, 25]) g.fill((x, y) => Math.abs(x - cx) + Math.abs(y - 16) <= 3.2, '#f4f4f4');
  return g;
};

eras.neontokyo = () => { // neon katakana sign
  const g = new Grid(32, 32, BG);
  const ki = ['.#....', '.#....', '######', '..#...', '######', '...#..', '...#..'];
  const su = ['#####.', '....#.', '...#..', '..#...', '.##...', '#..#..', '....##'];
  g.stamp(ki, 3, 9, '#5ff2ee', 2);
  g.stamp(su, 17, 9, '#5ff2ee', 2);
  return g;
};

eras.ember = () => { // three hand-drawn yellow strokes
  const g = new Grid(32, 32, BG);
  const c = '#f6e62b';
  g.line(8, 7.5, 9, 24.5, 4.6, c);
  g.line(16.5, 6.5, 15.5, 25.5, 4.6, c);
  g.line(24, 7.5, 23.5, 24.5, 4.6, c);
  return g;
};

eras.voltage = () => { // red cross between two lightning bolts
  const g = new Grid(32, 32, BG);
  const c = '#ff2424';
  g.rect(14, 5, 3, 22, c); g.rect(12, 10, 7, 3, c);
  g.rect(15, 4, 1, 1, c); g.rect(15, 27, 1, 1, c);
  const bolt = ['...##', '..##.', '.##..', '#####', '..##.', '.##..', '##...'];
  g.stamp(bolt, 1, 10, c, 2);
  g.stamp(bolt.map((r) => [...r].reverse().join('')), 21, 10, c, 2);
  return g;
};

eras.rainfall = () => { // golden comma
  const g = new Grid(32, 32, BG);
  const c = '#f5b51f';
  g.circle(16, 12, 6.5, c);
  g.poly([[18, 14], [22.5, 11], [21, 19], [16, 25], [10.5, 27.5], [15.5, 22], [17.5, 17]], c);
  return g;
};

eras.midnight = () => { // arc of red moon phases
  const g = new Grid(32, 32, BG);
  const c = '#ff2020';
  const moons = [[5, 20, 'wax'], [10.5, 14.5, 'gib'], [16, 11.5, 'full'], [21.5, 14.5, 'gibR'], [27, 20, 'wane']];
  for (const [cx, cy, k] of moons) {
    g.circle(cx, cy, 2.6, c);
    if (k === 'wax') g.circle(cx - 1.6, cy, 2.4, BG);
    if (k === 'wane') g.circle(cx + 1.6, cy, 2.4, BG);
    if (k === 'gib') g.circle(cx - 3.6, cy, 2, BG);
    if (k === 'gibR') g.circle(cx + 3.6, cy, 2, BG);
  }
  return g;
};

eras.daybreak = () => { // radio dial: ring with a four-point star
  const g = new Grid(32, 32, BG);
  const c = '#dcecff';
  g.ring(16, 16, 13, 13, 2.4, c);
  g.fill((x, y) => { const dx = Math.abs(x - 16), dy = Math.abs(y - 16); return Math.sqrt(dx) + Math.sqrt(dy) <= Math.sqrt(8); }, c);
  return g;
};

eras.cathedral = () => { // gold oval with a spinning four-arm star
  const g = new Grid(32, 32, BG);
  const c = '#e6ac7e';
  g.ring(16, 16, 14, 9.5, 1.4, '#c98f62');
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 - 0.35;
    const tip = [16 + Math.cos(a) * 11, 16 + Math.sin(a) * 7.5];
    const b1 = [16 + Math.cos(a + 1.1) * 3.2, 16 + Math.sin(a + 1.1) * 3.2];
    const b2 = [16 + Math.cos(a - 0.9) * 3.2, 16 + Math.sin(a - 0.9) * 3.2];
    g.poly([b1, tip, b2], c);
  }
  g.circle(16, 16, 3.6, c);
  g.circle(16, 16, 1.8, BG);
  return g;
};

eras.mark = () => { // StreamFlix signature mark: neon heart held inside a ring ("hug + kiss")
  const g = new Grid(32, 32, BG);
  const c = '#ff1e3c';
  g.ring(16, 16, 13, 13, 2.4, c);
  g.circle(12.5, 13.5, 4, c);
  g.circle(19.5, 13.5, 4, c);
  g.poly([[8.6, 15], [23.4, 15], [16, 23.5]], c);
  g.rect(11, 11, 2, 1, '#ffd6dd'); // shine
  return g;
};

for (const [name, draw] of Object.entries(eras)) out(`src/icons/${name}.svg`, draw().neon(0.3).toSVG());

// ---------- App icon: retro TV with a play button ----------
function appIcon(bg = '#0a0a0a') {
  const g = new Grid(32, 32, bg);
  const body = '#2b2b31', rim = '#45454e', red = '#e3203a', redDark = '#8e0f22';
  g.line(16, 8, 10, 2, 1.2, rim); g.line(16, 8, 22, 2, 1.2, rim); // antennas
  g.circle(10, 2, 1, '#ff1e3c'); g.circle(22, 2, 1, '#ff1e3c');
  g.rect(3, 8, 26, 20, rim);
  g.rect(4, 9, 24, 18, body);
  for (let y = 11; y < 25; y++) g.rect(6, y, 17, 1, y % 2 ? red : redDark); // scanline screen
  g.rect(6, 11, 1, 1, body); g.rect(22, 11, 1, 1, body); g.rect(6, 24, 1, 1, body); g.rect(22, 24, 1, 1, body);
  g.poly([[11.5, 13.5], [18.5, 18], [11.5, 22.5]], '#ffffff'); // play
  g.rect(24, 12, 3, 3, '#7a7a85'); g.rect(24, 17, 3, 3, '#7a7a85'); // knobs
  g.rect(25, 22, 1, 1, '#ff1e3c'); g.rect(25, 24, 1, 1, '#ff1e3c');
  g.rect(7, 28, 3, 2, rim); g.rect(22, 28, 3, 2, rim); // feet
  return g;
}

const icon = appIcon();
out('public/favicon.svg', icon.toSVG());
out('public/icons.svg', icon.toSVG());
out('scripts/pixel-icons/preview/app-icon.png', icon.toPNG(512));

// Android launcher: legacy square/round (48dp) + adaptive foreground (108dp, art in the 66dp safe zone)
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const fg = appIcon(null); // transparent background for the adaptive foreground
for (const [d, k] of Object.entries(dens)) {
  const base = `android/app/src/main/res/mipmap-${d}`;
  out(`${base}/ic_launcher.png`, icon.toPNG(48 * k));
  out(`${base}/ic_launcher_round.png`, roundMask(icon, 48 * k));
  out(`${base}/ic_launcher_foreground.png`, padded(fg, Math.round(108 * k), Math.round(66 * k)));
}

function padded(g, total, inner) {
  // Render art at the largest integer scale fitting `inner`, centered in `total`.
  const s = Math.max(1, Math.floor(inner / g.w));
  const big = new Grid(Math.ceil(total / s), Math.ceil(total / s), null);
  const off = Math.floor((big.w - g.w) / 2);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) big.set(x + off, y + off, g.get(x, y));
  return big.toPNG(total, total);
}

function roundMask(g, size) {
  const c = new Grid(g.w, g.h, null);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if ((x + 0.5 - g.w / 2) ** 2 + (y + 0.5 - g.h / 2) ** 2 <= (g.w / 2) ** 2) c.set(x, y, g.get(x, y));
  }
  return c.toPNG(size);
}

// ---------- Android TV banner (320x180 = 80x45 grid at 4x) ----------
const FONT = {
  S: ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
};
const banner = new Grid(80, 45, '#0a0a0a');
const tv = appIcon('#0a0a0a');
for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) banner.set(x + 5, y + 6, tv.get(x, y));
const word = (w, x0, y0, c) => [...w].forEach((ch, i) => banner.stamp(FONT[ch], x0 + i * 6, y0, c));
word('STREAM', 41, 13, '#f4f4f4');
word('FLIX', 41, 24, '#ff1e3c');
for (let x = 41; x < 76; x += 2) banner.set(x, 34, '#5a0a16'); // VHS tracking dots
out('android/app/src/main/res/drawable-xhdpi/banner.png', banner.toPNG(320, 180));
out('scripts/pixel-icons/preview/tv-banner.png', banner.toPNG(640, 360));

console.log('Pixel icons written.');

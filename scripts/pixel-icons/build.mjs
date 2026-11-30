// Generates Kinelle's original pixel-art icons.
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

eras.mark = () => { // Kinelle signature mark: neon heart held inside a ring ("hug + kiss")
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

// ---------- App icon: a red crescent cradling a play button, under a gold star ----------
// "Kinelle": a night at the cinema. Crescent = the night theme, play = what you
// came for, gold star = the marquee. Reads at 48 px and on a TV launcher row.
function appIcon(bg = '#0a0a0a') {
  const g = new Grid(32, 32, bg);
  if (bg) { // soft red dusk behind the moon
    g.circle(15.5, 16.5, 15, '#10050a');
    g.circle(15.5, 16.5, 12, '#170710');
  }
  const red = '#e3203a', rim = '#ff5a6e', deep = '#8e0f22';
  const inOuter = (x, y) => (x - 14.5) ** 2 + (y - 17) ** 2 <= 12.2 ** 2;
  const inCut = (x, y) => (x - 19.6) ** 2 + (y - 14.2) ** 2 <= 10.2 ** 2;
  g.fill((x, y) => inOuter(x, y) && !inCut(x, y), red);
  // lit outer edge (upper left) and shaded inner edge
  g.fill((x, y) => inOuter(x, y) && !inCut(x, y) && (x - 14.5) ** 2 + (y - 17) ** 2 > 10.6 ** 2 && x + y < 30, rim);
  g.fill((x, y) => inOuter(x, y) && !inCut(x, y) && (x - 19.6) ** 2 + (y - 14.2) ** 2 <= 11.4 ** 2 && x + y > 30, deep);
  // play button resting in the hollow
  g.poly([[15.5, 9.5], [24.5, 15], [15.5, 20.5]], '#f4f4f4');
  g.poly([[15.5, 18.4], [21, 15.1], [24.5, 15], [15.5, 20.5]], '#c9c9d1'); // lower facet shade
  // gold marquee star
  const gold = '#d4af37';
  g.rect(26, 4, 1, 5, gold); g.rect(24, 6, 5, 1, gold); g.rect(26, 6, 1, 1, '#fff3c4');
  g.set(29, 11, '#7a6420'); g.set(5, 5, '#5a0a16'); // faint distant stars
  return g;
}

const icon = appIcon();
out('public/favicon.svg', icon.toSVG());
out('public/icons.svg', icon.toSVG());
out('scripts/pixel-icons/preview/app-icon.png', icon.toPNG(512));

// Android launcher: legacy square/round (48dp) + adaptive foreground (108dp, art in the 66dp safe zone)
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const fg = appIcon(null); // transparent background for the adaptive foreground
out('site/icon.svg', fg.toSVG()); // download page: the moon without its square
out('src/icons/moon.svg', fg.toSVG()); // the logo inside the app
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
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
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
const art = appIcon('#0a0a0a');
for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) banner.set(x + 3, y + 7, art.get(x, y));
const word = (w, x0, y0, c) => [...w].forEach((ch, i) => banner.stamp(FONT[ch], x0 + i * 6, y0, c));
word('KINELLE', 36, 17, '#f4f4f4');
banner.stamp(FONT.K, 36, 17, '#ff1e3c'); // the K takes the moon's red
for (let x = 36; x < 77; x += 2) banner.set(x, 27, '#5a0a16'); // marquee bulbs
for (let x = 37; x < 77; x += 2) banner.set(x, 27, '#2a0610');
banner.set(78, 9, '#d4af37'); banner.set(40, 10, '#3a2a0c'); // stars
out('android/app/src/main/res/drawable-xhdpi/banner.png', banner.toPNG(320, 180));
out('scripts/pixel-icons/preview/tv-banner.png', banner.toPNG(640, 360));

console.log('Pixel icons written.');

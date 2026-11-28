// Tiny pixel-art toolkit: draw on a grid, export crisp SVG and PNG (no deps).
import { deflateSync } from 'node:zlib';

export function hex(c) {
  const n = parseInt(c.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join('');
}

export class Grid {
  constructor(w, h = w, bg = null) {
    this.w = w; this.h = h;
    this.px = Array.from({ length: h }, () => Array(w).fill(bg));
  }
  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y][x] = c;
  }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y][x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  fill(fn, c) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (fn(x + 0.5, y + 0.5)) this.set(x, y, c); }
  poly(pts, c) {
    this.fill((x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }, c);
  }
  circle(cx, cy, r, c) { this.fill((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r, c); }
  ring(cx, cy, rx, ry, t, c) {
    this.fill((x, y) => {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      const d2 = ((x - cx) / (rx - t)) ** 2 + ((y - cy) / (ry - t)) ** 2;
      return d <= 1 && d2 > 1;
    }, c);
  }
  line(x0, y0, x1, y1, thick, c) {
    this.fill((x, y) => {
      const dx = x1 - x0, dy = y1 - y0;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
      return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= (thick / 2) ** 2;
    }, c);
  }
  // Bitmap stamp: rows of chars, '#' = color
  stamp(rows, ox, oy, c, scale = 1) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== ' ' && ch !== '.') this.rect(ox + i * scale, oy + j * scale, scale, scale, c);
    }));
  }
  // Pixel-art shading + neon halo around every lit shape.
  // lit = set of colors to treat as "shape"; others are background.
  neon(glowAlpha = 0.28, bg = '#000000') {
    const src = this.px.map((r) => r.slice());
    const isLit = (x, y) => { const v = src[y]?.[x]; return v && v !== bg; };
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const v = src[y][x];
      if (isLit(x, y)) {
        // top-left highlight, bottom-right shade
        if (!isLit(x - 1, y) || !isLit(x, y - 1)) this.px[y][x] = mix(v, '#ffffff', 0.35);
        else if (!isLit(x + 1, y) || !isLit(x, y + 1)) this.px[y][x] = mix(v, '#000000', 0.3);
        continue;
      }
      // halo: nearest lit neighbour within 1px
      let n = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isLit(x + dx, y + dy)) n = src[y + dy][x + dx];
      if (n) this.px[y][x] = mix(bg, n, glowAlpha);
    }
    return this;
  }
  toSVG() {
    let rects = '';
    for (let y = 0; y < this.h; y++) {
      let x = 0;
      while (x < this.w) {
        const c = this.px[y][x];
        let run = 1;
        while (x + run < this.w && this.px[y][x + run] === c) run++;
        if (c) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${c}"/>`;
        x += run;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" shape-rendering="crispEdges">${rects}</svg>\n`;
  }
  // Render to a W x H PNG: largest integer scale that fits, centered on padColor.
  toPNG(W, H = W, padColor = null) {
    const s = Math.max(1, Math.floor(Math.min(W / this.w, H / this.h)));
    const ox = Math.floor((W - this.w * s) / 2), oy = Math.floor((H - this.h * s) / 2);
    const pad = padColor ? hex(padColor) : [0, 0, 0, 0];
    const raw = Buffer.alloc((W * 4 + 1) * H);
    for (let y = 0; y < H; y++) {
      raw[y * (W * 4 + 1)] = 0;
      for (let x = 0; x < W; x++) {
        const gx = Math.floor((x - ox) / s), gy = Math.floor((y - oy) / s);
        const c = this.get(gx, gy);
        const rgba = c ? hex(c) : pad;
        rgba.forEach((v, k) => { raw[y * (W * 4 + 1) + 1 + x * 4 + k] = v; });
      }
    }
    return encodePNG(W, H, raw);
  }
}

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc32(buf) { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Pixelmålare för butiksgolvet: färgverktyg, en ImageData-baserad penna med
// alfablandning och dithering, samt två pixeltypsnitt (3×5 och 5×7).
import { selout } from './farg.js';
import { textFilter } from './pixfont.js';   // appen: parodinamnen (shops/dator/parodi.js)

export const hex = (s, fb = 0x888888) => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1), 16) : fb);
export const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
export function mul(c, f) {
  const r = Math.min(255, ((c >> 16) & 255) * f) | 0, g = Math.min(255, ((c >> 8) & 255) * f) | 0, b = Math.min(255, (c & 255) * f) | 0;
  return (r << 16) | (g << 8) | b;
}
export function mix(a, b, t) {
  t = Math.max(0, Math.min(1, t));
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  return (((ar + (((b >> 16) & 255) - ar) * t) | 0) << 16) | (((ag + (((b >> 8) & 255) - ag) * t) | 0) << 8) | ((ab + ((b & 255) - ab) * t) | 0);
}
export function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return ((f(0) * 255 | 0) << 16) | ((f(8) * 255 | 0) << 8) | (f(4) * 255 | 0);
}
export function hash(x, y, s = 0) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

export class Pix {
  constructor(w, h, ox = 0, oy = 0) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(w, h);
    this.d = this.img.data;
    this.cl = null;
  }
  clip(x0, y0, x1, y1) { this.cl = x0 === undefined ? null : [x0, y0, x1, y1]; }
  px(x, y, c, a = 1) {
    x = Math.floor(x); y = Math.floor(y);
    const cl = this.cl;
    if (cl && (x < cl[0] || y < cl[1] || x >= cl[2] || y >= cl[3])) return;
    x -= this.ox; y -= this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const d = this.d, i = (y * this.w + x) * 4;
    const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    if (a >= 1 || d[i + 3] === 0) {
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a >= 1 ? 255 : a * 255;
      return;
    }
    const da = d[i + 3] / 255, oa = a + da * (1 - a), k = da * (1 - a);
    d[i] = (r * a + d[i] * k) / oa; d[i + 1] = (g * a + d[i + 1] * k) / oa; d[i + 2] = (b * a + d[i + 2] * k) / oa;
    d[i + 3] = oa * 255;
  }
  get(x, y) {
    x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    const i = (y * this.w + x) * 4, d = this.d;
    return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  }
  rect(x, y, w, h, c, a = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a); }
  hl(x, y, w, c, a = 1) { this.rect(x, y, w, 1, c, a); }
  vl(x, y, h, c, a = 1) { this.rect(x, y, 1, h, c, a); }
  box(x, y, w, h, c, a = 1) { this.hl(x, y, w, c, a); this.hl(x, y + h - 1, w, c, a); this.vl(x, y + 1, h - 2, c, a); this.vl(x + w - 1, y + 1, h - 2, c, a); }
  // bevel: ljus kant uppe/vänster, mörk nere/höger
  bevel(x, y, w, h, hi, lo) { this.hl(x, y, w, hi); this.vl(x, y + 1, h - 1, hi); this.hl(x + 1, y + h - 1, w - 1, lo); this.vl(x + w - 1, y + 1, h - 2, lo); }
  erase(x, y, w, h) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const xx = x + i - this.ox, yy = y + j - this.oy;
      if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h) continue;
      this.d[(yy * this.w + xx) * 4 + 3] = 0;
    }
  }
  // multiplicera befintliga färger (skuggor)
  darken(x, y, w, h, f) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const xx = Math.floor(x + i) - this.ox, yy = Math.floor(y + j) - this.oy;
      if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h) continue;
      const k = (yy * this.w + xx) * 4, d = this.d;
      d[k] *= f; d[k + 1] *= f; d[k + 2] *= f;
    }
  }
  // dithrad rektangel: pixel sätts där bayer < nivå
  dith(x, y, w, h, c, level, a = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bayer(x + i, y + j) < level) this.px(x + i, y + j, c, a);
  }
  // mjuk ellips (ljus eller skugga) med kvantiserad, dithrad avtoning
  ell(cx, cy, rx, ry, c, amax, steps = 5) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (t >= 1) continue;
      const v = (1 - t) * steps + bayer(x, y) - 0.5;
      const q = Math.max(0, Math.min(steps, Math.round(v))) / steps;
      if (q > 0) this.px(x, y, c, amax * q);
    }
  }
  line(x0, y0, x1, y1, c, a = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.px(x0, y0, c, a);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  // ---- omritningen: material i platta toner (ramp = [ljus, bas, skugga, mörk, …] ur core/farg.js) ----
  // block med ljus överkant och vänsterkant, skugga nere och till höger
  block(x, y, w, h, r) { this.rect(x, y, w, h, r[1]); this.hl(x, y, w, r[0]); this.vl(x, y + 1, h - 2, r[0], 0.6); this.hl(x, y + h - 1, w, r[2]); this.vl(x + w - 1, y + 1, h - 1, r[2]); }
  // nedsänkt ruta (skugga överst, ljus nederkant)
  hal(x, y, w, h, r) { this.rect(x, y, w, h, r[2]); this.hl(x, y, w, r[3]); this.vl(x, y, h, r[3]); this.hl(x + 1, y + h - 1, w - 1, r[1]); }
  oval(cx, cy, rx, ry, c, a = 1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.px(x, y, c, a);
  }
  // rund form i tre toner: skuggan först, basen och ljuset förskjutna mot ljuset uppe till vänster
  klot(cx, cy, rx, ry, r) { this.oval(cx, cy, rx, ry, r[2]); this.oval(cx - rx * 0.12, cy - ry * 0.14, rx * 0.84, ry * 0.82, r[1]); this.oval(cx - rx * 0.32, cy - ry * 0.38, rx * 0.38, ry * 0.34, r[0]); }
  // platt, varm markskugga
  skugga(cx, cy, rx, ry, a = 0.26) { this.oval(cx, cy, rx, ry, 0x1e1a14, a); }
  // sel-out: de yttersta pixlarna i formen blir en mörkare ton av sin egen färg (storleken ändras inte)
  kant(minA = 200) {
    const { w, h, d } = this, src = new Uint8ClampedArray(d), tat = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] >= minA;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!tat(x, y) || (tat(x - 1, y) && tat(x + 1, y) && tat(x, y - 1) && tat(x, y + 1))) continue;
      const i = (y * w + x) * 4, c = selout((src[i] << 16) | (src[i + 1] << 8) | src[i + 2]);
      d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255;
    }
    return this;
  }
  flush() { this.ctx.putImageData(this.img, 0, 0); return this.canvas; }
}

// ---------- Typsnitt ----------
// Glyfer: rader uppifrån, '#' = tänd. Rader före versalhöjden (prickar/ring) anges med 'up'.
const g = (rows, up = []) => ({ rows, up, w: rows[0].length });

export const SMALL = {
  h: 5,
  A: g(['.#.', '#.#', '###', '#.#', '#.#']), B: g(['##.', '#.#', '##.', '#.#', '##.']), C: g(['.##', '#..', '#..', '#..', '.##']),
  D: g(['##.', '#.#', '#.#', '#.#', '##.']), E: g(['###', '#..', '##.', '#..', '###']), F: g(['###', '#..', '##.', '#..', '#..']),
  G: g(['.##', '#..', '#.#', '#.#', '.##']), H: g(['#.#', '#.#', '###', '#.#', '#.#']), I: g(['###', '.#.', '.#.', '.#.', '###']),
  J: g(['..#', '..#', '..#', '#.#', '.#.']), K: g(['#.#', '#.#', '##.', '#.#', '#.#']), L: g(['#..', '#..', '#..', '#..', '###']),
  M: g(['#...#', '##.##', '#.#.#', '#...#', '#...#']), N: g(['#..#', '##.#', '#.##', '#..#', '#..#']), O: g(['.#.', '#.#', '#.#', '#.#', '.#.']),
  P: g(['##.', '#.#', '##.', '#..', '#..']), Q: g(['.#.', '#.#', '#.#', '##.', '.##']), R: g(['##.', '#.#', '##.', '#.#', '#.#']),
  S: g(['.##', '#..', '.#.', '..#', '##.']), T: g(['###', '.#.', '.#.', '.#.', '.#.']), U: g(['#.#', '#.#', '#.#', '#.#', '###']),
  V: g(['#.#', '#.#', '#.#', '#.#', '.#.']), W: g(['#...#', '#...#', '#.#.#', '##.##', '#...#']), X: g(['#.#', '#.#', '.#.', '#.#', '#.#']),
  Y: g(['#.#', '#.#', '.#.', '.#.', '.#.']), Z: g(['###', '..#', '.#.', '#..', '###']),
  'Å': g(['.#.', '#.#', '###', '#.#', '#.#'], ['.#.']), 'Ä': g(['.#.', '#.#', '###', '#.#', '#.#'], ['#.#']), 'Ö': g(['.#.', '#.#', '#.#', '#.#', '.#.'], ['#.#']),
  0: g(['###', '#.#', '#.#', '#.#', '###']), 1: g(['.#.', '##.', '.#.', '.#.', '###']), 2: g(['##.', '..#', '.#.', '#..', '###']),
  3: g(['##.', '..#', '.#.', '..#', '##.']), 4: g(['#.#', '#.#', '###', '..#', '..#']), 5: g(['###', '#..', '##.', '..#', '##.']),
  6: g(['.##', '#..', '###', '#.#', '###']), 7: g(['###', '..#', '.#.', '.#.', '.#.']), 8: g(['###', '#.#', '###', '#.#', '###']),
  9: g(['###', '#.#', '###', '..#', '##.']),
  ' ': g(['..', '..', '..', '..', '..']), '-': g(['...', '...', '###', '...', '...']), '+': g(['...', '.#.', '###', '.#.', '...']),
  '!': g(['#', '#', '#', '.', '#']), '.': g(['.', '.', '.', '.', '#']), ':': g(['.', '#', '.', '#', '.']), ',': g(['..', '..', '..', '.#', '#.']),
  '?': g(['##.', '..#', '.#.', '...', '.#.']), '/': g(['..#', '..#', '.#.', '#..', '#..']), '×': g(['...', '#.#', '.#.', '#.#', '...']),
  '%': g(['#.#', '..#', '.#.', '#..', '#.#']), "'": g(['#', '#', '.', '.', '.']), '=': g(['...', '###', '...', '###', '...']),
  // 1.2, fler språk: Ø (danska, norska), parenteser och de spanska upp-och-nedvända tecknen
  'Ø': g(['.##', '#.#', '#.#', '#.#', '##.']), '(': g(['.#', '#.', '#.', '#.', '.#']), ')': g(['#.', '.#', '.#', '.#', '#.']),
  '¿': g(['.#.', '...', '.#.', '#..', '.##']), '¡': g(['#', '.', '#', '#', '#']),
};

export const BIG = {
  h: 7,
  A: g(['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#']), B: g(['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.']),
  C: g(['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.']), D: g(['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.']),
  E: g(['#####', '#....', '#....', '####.', '#....', '#....', '#####']), F: g(['#####', '#....', '#....', '####.', '#....', '#....', '#....']),
  G: g(['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####']), H: g(['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#']),
  I: g(['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###']), J: g(['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..']),
  K: g(['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#']), L: g(['#....', '#....', '#....', '#....', '#....', '#....', '#####']),
  M: g(['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#']), N: g(['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#']),
  O: g(['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.']), P: g(['####.', '#...#', '#...#', '####.', '#....', '#....', '#....']),
  Q: g(['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#']), R: g(['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#']),
  S: g(['.####', '#....', '#....', '.###.', '....#', '....#', '####.']), T: g(['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..']),
  U: g(['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.']), V: g(['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..']),
  W: g(['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#']), X: g(['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#']),
  Y: g(['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..']), Z: g(['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####']),
  'Å': g(['..#..', '.#.#.', '#...#', '#####', '#...#', '#...#', '#...#'], ['..#..', '.#.#.']),
  'Ä': g(['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], ['.#.#.', '.....']),
  'Ö': g(['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], ['.#.#.', '.....']),
  0: g(['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.']), 1: g(['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.']),
  2: g(['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####']), 3: g(['####.', '....#', '....#', '.###.', '....#', '....#', '####.']),
  4: g(['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.']), 5: g(['#####', '#....', '####.', '....#', '....#', '#...#', '.###.']),
  6: g(['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.']), 7: g(['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...']),
  8: g(['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.']), 9: g(['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.']),
  ' ': g(['...', '...', '...', '...', '...', '...', '...']), '-': g(['....', '....', '....', '####', '....', '....', '....']),
  '!': g(['#', '#', '#', '#', '#', '.', '#']), '.': g(['.', '.', '.', '.', '.', '.', '#']), ':': g(['.', '.', '#', '.', '.', '#', '.']),
  '?': g(['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..']), '+': g(['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....']),
  '/': g(['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....']), '%': g(['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##']),
  "'": g(['#', '#', '.', '.', '.', '.', '.']), ',': g(['..', '..', '..', '..', '..', '.#', '#.']), '=': g(['.....', '.....', '#####', '.....', '#####', '.....', '.....']),
  'Ø': g(['.####', '#..##', '#.#.#', '#.#.#', '#.#.#', '##..#', '####.']),
  '(': g(['.#', '#.', '#.', '#.', '#.', '#.', '.#']), ')': g(['#.', '.#', '.#', '.#', '.#', '.#', '#.']),
  '¿': g(['..#..', '.....', '..#..', '.#...', '#....', '#...#', '.###.']), '¡': g(['#', '.', '#', '#', '#', '#', '#']),
};

// Bokstäver med accent (É È Ê Ü Ñ Ş Ő Ấ …) byggs av grundbokstaven och accenten ovanför, ur Unicodes uppdelning (NFD).
// Accenter under bokstaven (Ç Ş Ą Ạ) och vietnamesiskans horn ritas inte: skyltarna är för små.
const rad = (w, ...xs) => { const a = Array(w).fill('.'); for (const x of xs) if (x >= 0 && x < w) a[x] = '#'; return a.join(''); };
const ACCENT = {
  '\u0300': (w, c) => [rad(w, c - 1)],                       // grav
  '\u0301': (w, c) => [rad(w, c + 1)],                       // akut
  '\u0302': (w, c) => [rad(w, c), rad(w, c - 1, c + 1)],     // cirkumflex
  '\u0303': (w, c) => [rad(w, c - 1, c, c + 1)],             // tilde
  '\u0304': (w, c) => [rad(w, c - 1, c, c + 1)],             // makron
  '\u0306': (w, c) => [rad(w, c - 1, c + 1), rad(w, c)],     // breve
  '\u0307': (w, c) => [rad(w, c)],                           // punkt (İ Ż)
  '\u0308': (w, c) => [rad(w, c - 1, c + 1)],                // trema
  '\u030A': (w, c) => [rad(w, c)],                           // ring
  '\u030B': (w, c) => [rad(w, c, c + 1)],                    // dubbel akut
  '\u030C': (w, c) => [rad(w, c - 1, c + 1), rad(w, c)],     // hake (Č Š Ž Ğ)
  '\u0309': (w, c) => [rad(w, c)],                           // krok (vietnamesiska)
};
const EXTRA = new WeakMap();   // typsnitt → Map(tecken → glyf), byggs första gången tecknet ritas
const JAPANSKA = /[\u3000-\u9fff\uff00-\uffef]/;
function byggGlyf(F, ch) {
  const nfd = ch.normalize('NFD'), bas = F[nfd[0]];
  if (bas && nfd.length > 1) {
    const c = bas.w >> 1;
    let up = [...bas.up];
    if (F.h >= 7 && !up.length) up = [rad(bas.w)];   // BIG: en tom rad mellan bokstaven och accenten, som Ä
    for (const m of nfd.slice(1)) if (ACCENT[m]) up = [...ACCENT[m](bas.w, c), ...up];
    return g(bas.rows, up);
  }
  if (JAPANSKA.test(ch)) return rastrera(F, ch);
  return null;
}
// Japanska tecken som inte fick en engelsk skylt (core/i18n.js skylt): ritas med DotGothic16 i cirka 12 punkter (18 px
// gånger size-adjust 66 % i css/style.css), mitt på raden
let RCV = null;
function rastrera(F, ch) {
  if (typeof document === 'undefined') return null;
  const S = 18;
  RCV ||= document.createElement('canvas');
  RCV.width = S + 4; RCV.height = S + 6;
  const x = RCV.getContext('2d', { willReadFrequently: true });
  x.clearRect(0, 0, RCV.width, RCV.height);
  x.font = `${S}px "DotGothic16", sans-serif`; x.textBaseline = 'top'; x.fillStyle = '#000';
  x.fillText(ch, 2, 2);
  const d = x.getImageData(0, 0, RCV.width, RCV.height).data;
  let rows = [];
  for (let y = 0; y < RCV.height; y++) { let r = ''; for (let i = 0; i < RCV.width; i++) r += d[(y * RCV.width + i) * 4 + 3] >= 110 ? '#' : '.'; rows.push(r); }
  while (rows.length && !rows[0].includes('#')) rows.shift();
  while (rows.length && !rows[rows.length - 1].includes('#')) rows.pop();
  if (!rows.length) return null;
  let a = Math.min(...rows.map((r) => (r.indexOf('#') < 0 ? 99 : r.indexOf('#')))), b = Math.max(...rows.map((r) => r.lastIndexOf('#')));
  rows = rows.map((r) => r.slice(a, b + 1));
  const k = Math.max(0, Math.ceil((rows.length - F.h) / 2));
  return { ...g(rows.slice(k), rows.slice(0, k)), tillfallig: !document.fonts?.check?.(`${S}px "DotGothic16"`, ch) };
}
function glyph(F, ch) {
  const f = F[ch] || F[ch.toUpperCase()];
  if (f) return f;
  let m = EXTRA.get(F);
  if (!m) EXTRA.set(F, (m = new Map()));
  let G = m.get(ch);
  if (G === undefined) {
    G = byggGlyf(F, ch);
    if (!G?.tillfallig) m.set(ch, G);   // innan DotGothic16 har laddats byggs tecknet igen nästa gång
  }
  return G || F['?'];
}
export function textW(F, s, scale = 1) {
  let w = 0;
  for (const ch of textFilter(s).toUpperCase()) w += glyph(F, ch).w + 1;
  return Math.max(0, w - 1) * scale;
}
// Ritar text med övre vänstra hörnet av versalhöjden i (x, y). fn(x, y) anropas per tänd pixel.
export function eachTextPixel(F, s, x, y, scale, fn) {
  let cx = Math.round(x);
  for (const ch of textFilter(s).toUpperCase()) {
    const G = glyph(F, ch);
    const rows = [...G.up, ...G.rows], y0 = Math.round(y) - G.up.length * scale;
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#')
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) fn(cx + i * scale + sx, y0 + j * scale + sy);
    });
    cx += (G.w + 1) * scale;
  }
}
export function text(P, F, s, x, y, c, a = 1, scale = 1) { eachTextPixel(F, s, x, y, scale, (px, py) => P.px(px, py, c, a)); }
export function ctxText(ctx, F, s, x, y, color, scale = 1) {
  ctx.fillStyle = color;
  eachTextPixel(F, s, x, y, scale, (px, py) => ctx.fillRect(px, py, 1, 1));
}

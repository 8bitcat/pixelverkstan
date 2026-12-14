// Liten 3×5-pixelfont för skyltar i butiken (versaler, ÅÄÖ, siffror). Andra bokstäver med accent ritas som
// grundbokstaven (É → E), och skyltar med japanska visas på engelska (core/i18n.js skylt).
import { skylt } from './i18n.js';
const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '1000111011101011000110001', N: '10011101101110011001', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', Å: '010010101111101', Ä: '101010101111101', Ö: '101010101101010',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  ' ': '000000000000000', '-': '000000111000000', '!': '010010010000010', ':': '000010000010000', '.': '000000000000010',
  '+': '000010111010000', '?': '110001010000010',
};

const wOf = (g) => g.length / 5;
// Textfilter för allt som ritas med pixeltypsnitten (appen: parodinamnen i shops/dator/parodi.js). Webben: ingenting.
let filter = null;
export function setTextFilter(fn) { filter = typeof fn === 'function' ? fn : null; }
// tools/i18n-test.mjs fångar all pixeltext (globalThis.__i18nPix) för att hitta oöversatt svenska på canvas
const FANGA = typeof globalThis !== 'undefined' && globalThis.__i18nPix instanceof Set ? globalThis.__i18nPix : null;
// bokstäver och tecken som inte finns i något av pixeltypsnitten
const ERSATT = { 'Æ': 'AE', 'æ': 'ae', 'Œ': 'OE', 'œ': 'oe', 'Đ': 'D', 'đ': 'd', 'Ł': 'L', 'ł': 'l', 'ß': 'ss', '’': "'", '‘': "'", '–': '-', '—': '-', '«': '', '»': '', '„': '', '“': '', '”': '', '\u00a0': ' ', '\u202f': ' ' };
const ERSATT_RE = /[ÆæŒœĐđŁłß’‘–—«»„“”\u00a0\u202f]/g;
export const textFilter = (s) => {
  if (FANGA && FANGA.size < 5000) FANGA.add(String(s));
  const t = skylt(String(s));
  return (filter ? filter(t) : t).replace(ERSATT_RE, (c) => ERSATT[c]);
};
// glyfen för ett tecken: É Ü Ş … ritas som grundbokstaven, Ø som O
const gOf = (ch) => G[ch] || G[ch.normalize('NFD')[0]] || (ch === 'Ø' ? G.O : null) || G['?'];
export function textWidth(s, scale = 1) { let w = 0; for (const ch of textFilter(s).toUpperCase()) w += wOf(gOf(ch)) + 1; return (w - 1) * scale; }

export function drawText(ctx, s, x, y, color, scale = 1) {
  ctx.fillStyle = color;
  let cx = Math.round(x);
  for (const ch of textFilter(s).toUpperCase()) {
    const g = gOf(ch);
    const w = wOf(g);
    for (let i = 0; i < g.length; i++) if (g[i] === '1') ctx.fillRect(cx + (i % w) * scale, Math.round(y) + ((i / w) | 0) * scale, scale, scale);
    cx += (w + 1) * scale;
  }
}

// Text som bitmapp (för att stämpla text i texturer): { w, h, on(x, y) }
const BITMAPS = new Map();
export function textBitmap(s) {
  s = textFilter(s);
  let bm = BITMAPS.get(s);
  if (bm) return bm;
  const w = Math.max(1, textWidth(s)), h = 5, data = new Uint8Array(w * h);
  let cx = 0;
  for (const ch of s.toUpperCase()) {
    const g = gOf(ch), gw = wOf(g);
    for (let i = 0; i < g.length; i++) if (g[i] === '1') data[((i / gw) | 0) * w + cx + (i % gw)] = 1;
    cx += gw + 1;
  }
  bm = { w, h, on: (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y | 0) * w + (x | 0)] === 1 };
  BITMAPS.set(s, bm);
  return bm;
}

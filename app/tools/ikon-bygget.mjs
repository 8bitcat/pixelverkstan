// Alternativ appikon «Bygget i närbild» (rapporten p3): en öppen datorlåda med grafikkort, minne och processorfläkt
// och markisen från butiken överst. Ritad i kod med 32 × 32 bildpunkter (samma storlek som
// nuvarande ikon), förstorad ×32 utan utjämning till 1024 × 1024 → app/store/ikon/ikon-bygget-1024.png.
// Tänkt för ett PPO-test av ikonen efter 1.2 (alternativ ikon i bygget), inte för att byta huvudikonen utan testdata.
//   node app/tools/ikon-bygget.mjs
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const UT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'ikon');
fs.mkdirSync(UT, { recursive: true });
const N = 32;
const PAL = {
  bg: '#4a3a60', bg2: '#3a2c4e', bg3: '#5c4a78', k: '#17151a', r: '#d0383e', R: '#9c2224', w: '#f2ebe0', W: '#d8cfc0',
  m: '#8a8f9c', l: '#c9ced8', d: '#4a4d56', e: '#2e3038', g: '#2f8a3e', G: '#1f5a2a', h: '#48b058', c: '#7ee0f0', C: '#2a9ab0',
  p: '#c08af0', P: '#7a4ab8', y: '#f6d03f', Y: '#c48a1c', o: '#f0902c', s: '#fff3b0', b: '#5a9af0', B: '#2c5aa0',
};
const px = Array.from({ length: N }, () => Array(N).fill('bg'));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) px[y][x] = c; };
const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };
const ram = (x, y, w, h, c) => { for (let i = x; i < x + w; i++) { set(i, y, c); set(i, y + h - 1, c); } for (let j = y; j < y + h; j++) { set(x, j, c); set(x + w - 1, j, c); } };

// bakgrund: mörkare i kanterna (vinjett)
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = Math.abs(x - 15.5), dy = Math.abs(y - 17); if (dx + dy > 22) set(x, y, 'bg2'); }
// markisen överst (som nuvarande ikon): ränder 4 breda, skuggkant och tandad underkant
for (let x = 0; x < N; x++) { const rod = Math.floor(x / 4) % 2 === 0; rect(x, 0, 1, 4, rod ? 'r' : 'w'); set(x, 0, rod ? 'R' : 'W'); }
for (let x = 0; x < N; x++) { const rod = Math.floor(x / 4) % 2 === 0; set(x, 4, x % 4 === 1 || x % 4 === 2 ? (rod ? 'R' : 'W') : 'k'); }
for (let x = 0; x < N; x++) set(x, 5, 'k');

// datorlådan: öppen sida, ram i mörkgrått, ljus kant uppe till vänster (centrerad: x 5–26)
rect(5, 8, 22, 22, 'd'); ram(5, 8, 22, 22, 'k');
rect(6, 9, 20, 1, 'm'); rect(6, 9, 1, 20, 'm');
// moderkortet
rect(8, 11, 16, 17, 'G'); rect(8, 11, 16, 1, 'g'); rect(8, 11, 1, 17, 'g');
for (const [x, y] of [[10, 27], [14, 27], [19, 27], [22, 27]]) set(x, y, 'h');   // lödpunkter
// processorfläkten: rund fläkt i en fyrkantig kylare
rect(9, 12, 8, 7, 'e'); ram(9, 12, 8, 7, 'k');
const flakt = (cx, cy) => {   // 5 × 5: mörk ring, grå blad, ljust nav
  for (const [dx, dy] of [[-1, -2], [0, -2], [1, -2], [-1, 2], [0, 2], [1, 2], [-2, -1], [-2, 0], [-2, 1], [2, -1], [2, 0], [2, 1]]) set(cx + dx, cy + dy, 'k');
  for (const [dx, dy] of [[-1, -1], [1, 1]]) set(cx + dx, cy + dy, 'l');
  for (const [dx, dy] of [[1, -1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) set(cx + dx, cy + dy, 'm');
  set(cx, cy, 's');
};
flakt(13, 15);
// minnet: två stickor med ljus (lila och cyan)
rect(18, 12, 2, 7, 'e'); rect(21, 12, 2, 7, 'e');
rect(18, 12, 2, 1, 'p'); rect(21, 12, 2, 1, 'c'); for (let y = 14; y < 19; y += 2) { set(18, y, 'P'); set(21, y, 'C'); }
// grafikkortet: långt, lysande list överst, två runda fläktar
rect(7, 20, 19, 8, 'e'); ram(7, 20, 19, 8, 'k');
rect(8, 21, 17, 1, 'c');
flakt(12, 24); flakt(20, 24);
rect(16, 23, 1, 3, 'd');
rect(25, 22, 1, 4, 'Y');   // strömkontakten
// sken under kortet
rect(8, 28, 17, 1, 'C');
// stjärnor (som nuvarande ikon)
const stjarna = (x, y) => { set(x, y, 's'); set(x - 1, y, 'y'); set(x + 1, y, 'y'); set(x, y - 1, 'y'); set(x, y + 1, 'y'); };
stjarna(2, 12); stjarna(29, 16); set(29, 24, 'bg3'); set(2, 22, 'bg3'); set(28, 9, 'bg3'); set(3, 8, 'bg3');
// markskugga under lådan
rect(6, 30, 21, 1, 'k'); rect(5, 31, 23, 1, 'bg2');

// PNG
function png(w, h, rgb) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const S = 1024 / N, W = 1024, rgb = Buffer.alloc(W * W * 3);
for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const hex = PAL[px[Math.floor(y / S)][Math.floor(x / S)]]; const o = (y * W + x) * 3; rgb[o] = parseInt(hex.slice(1, 3), 16); rgb[o + 1] = parseInt(hex.slice(3, 5), 16); rgb[o + 2] = parseInt(hex.slice(5, 7), 16); }
const fil = path.join(UT, 'ikon-bygget-1024.png');
fs.writeFileSync(fil, png(W, W, rgb));
console.log('→', fil);

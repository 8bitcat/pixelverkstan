// Rummen bakom byggvyn, skrivbordet och startskärmen (omritningen 2026-12-23). Allt ritas i en liten canvas som
// förstoras två gånger (en bildpunkt = 2 × 2 skärmpunkter, som resten av spelet) och sparas tills storleken ändras.
import { Pix, hash, bayer } from './floor-pix.js';
import { M, INK, blanda } from './farg.js';

const SPAR = new Map();
function spara(nyckel, w, h, rita) {
  let c = SPAR.get(nyckel);
  if (!c) { if (SPAR.size > 8) SPAR.clear(); const P = new Pix(w, h); rita(P); c = P.flush(); SPAR.set(nyckel, c); }
  return c;
}
const lagg = (ctx, c, W, H) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, c.width * 2, c.height * 2); };

// ---------- Arbetsbänken (byggvyn): isometriska träplankor, ljusare mitt på där lampan lyser ----------
export function arbetsbank(ctx, W, H) {
  const w = Math.ceil(W / 2), h = Math.ceil(H / 2);
  lagg(ctx, spara(`bank${w}x${h}`, w, h, (P) => {
    const cx = w * 0.5, cy = h * 0.5, B = 30;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = y - (x >> 1) + 2000, rad = Math.floor(a / B), s = a - rad * B;               // tvärs plankan
      const l = x + rad * 71, bit = Math.floor(l / 190), i = l - bit * 190;                  // längs plankan
      const ton = hash(rad, bit, 3), bas = blanda(0xbc8250, 0xd09a62, ton);
      let c = bas;
      const adra = Math.sin(s * 0.9 + Math.sin(l * 0.035 + rad) * 1.8);
      if (adra > 0.86) c = blanda(bas, 0x8a5230, 0.32); else if (adra < -0.93) c = blanda(bas, 0xf0c48c, 0.3);
      if (s === 0) c = 0x7a4a30; else if (s === 1) c = blanda(bas, 0xffe0ac, 0.38);
      if (i === 0 && s > 0) c = 0x7a4a30; else if ((i === 3 || i === 187) && (s === 7 || s === 22)) c = 0x5e3826;
      // lampans ljuskägla i tre steg, mörkare hörn
      const d = Math.hypot((x - cx) / w * 1.7, (y - cy) / h * 1.5) + (bayer(x, y) - 0.5) * 0.05;
      c = d < 0.42 ? blanda(c, 0xffe8b8, 0.16) : d < 0.66 ? c : d < 0.86 ? blanda(c, 0x5a2c38, 0.13) : blanda(c, 0x5a2c38, 0.26);
      P.px(x, y, c);
    }
  }), W, H);
}

// ---------- Rummet bakom skrivbordet: tapet, fönster, hylla och golv, efter årtiondet ----------
const RUM = [
  [1990, { tapet: 0xe0b878, rand: 0xd0a060, monster: 'rand', panel: 'valnot', golv: 0xb0683c, himmel: [0x8cc8e8, 0xd8ecf0] }],
  [2000, { tapet: 0xb4d4c4, rand: 0xa0c4b4, monster: 'romb', panel: 'tra', golv: 0xc08c58, himmel: [0x7cc0ec, 0xdcf0f0] }],
  [2010, { tapet: 0xe8d4b8, rand: 0xdcc4a4, monster: 'slat', panel: 'ek', golv: 0xb07c50, himmel: [0xf4a868, 0xfce0a8] }],
  [9999, { tapet: 0x5c5480, rand: 0x524a74, monster: 'romb', panel: 'valnot', golv: 0x7c5440, himmel: [0x28285c, 0xb06090] }],
];
export function kontorsrum(ctx, W, H, ar, golvY) {
  const w = Math.ceil(W / 2), h = Math.ceil(H / 2), g = Math.round(golvY / 2), R = RUM.find(([a]) => ar < a)[1];
  lagg(ctx, spara(`rum${w}x${h}x${g}x${R.tapet}`, w, h, (P) => {
    const m = M[R.panel], natt = R.tapet < 0x800000;
    P.rect(0, 0, w, g, R.tapet);
    for (let y = 0; y < g; y++) for (let x = 0; x < w; x++) {
      if (R.monster === 'rand' ? x % 16 < 7 : R.monster === 'romb' ? (Math.abs(x % 20 - 10) + Math.abs(y % 20 - 10)) === 9 || (x % 20 === 10 && y % 20 === 10) : false) P.px(x, y, R.rand);
    }
    P.rect(0, 0, w, 3, m[0]); P.hl(0, 3, w, m[2]); P.rect(0, 4, w, 2, blanda(R.tapet, 0x5a2c38, 0.2));
    // bröstpanel och golvlist
    const pan = 26;
    P.rect(0, g - pan, w, pan, m[1]); P.rect(0, g - pan, w, 2, m[0]); P.hl(0, g - pan + 2, w, m[3]);
    for (let x = 6; x < w; x += 34) { P.box(x, g - pan + 6, 28, pan - 13, m[2]); P.hl(x + 1, g - pan + pan - 8, 26, m[0]); P.vl(x + 27, g - pan + 7, pan - 14, m[0]); }
    P.rect(0, g - 4, w, 4, m[2]); P.hl(0, g - 4, w, m[0]); P.hl(0, g - 1, w, m[4]);
    // golvplankor
    for (let y = g; y < h; y++) { const d = y - g, rad = Math.floor(Math.sqrt(d * 5)), ny = Math.floor(Math.sqrt((d + 1) * 5)) !== rad; for (let x = 0; x < w; x++) { const t = hash(rad, Math.floor((x + rad * 53) / 90), 5); let c = blanda(R.golv, 0xf0c088, t * 0.18); if (ny || (x + rad * 53) % 90 === 0) c = blanda(R.golv, 0x4a2430, 0.36); P.px(x, y, d < 3 ? blanda(c, 0x4a2430, 0.25) : c); } }
    // fönstret till höger, med stad och gardiner
    const fw = 76, fh = Math.min(74, g - pan - 20), fx = Math.round(w * 0.78) - 38, fy = 12;
    if (fh > 34) {
      P.rect(fx - 4, fy - 4, fw + 8, fh + 8, m[2]); P.box(fx - 4, fy - 4, fw + 8, fh + 8, m[4]); P.hl(fx - 3, fy - 3, fw + 6, m[0]);
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) P.px(fx + x, fy + y, blanda(R.himmel[0], R.himmel[1], Math.min(1, Math.floor(y / fh * 5 + bayer(x, y)) / 5)));
      if (natt) { for (let i = 0; i < 14; i++) P.px(fx + Math.floor(hash(i, 1) * fw), fy + Math.floor(hash(i, 2) * fh * 0.5), 0xfff0c8); P.oval(fx + 58, fy + 12, 5, 5, 0xfce8b0); }
      else for (const [mx, my] of [[12, 12], [46, 20]]) { P.rect(fx + mx, fy + my, 18, 4, 0xfff8ec); P.rect(fx + mx + 4, fy + my - 3, 9, 3, 0xfff8ec); P.hl(fx + mx, fy + my + 4, 18, 0xdce4e8); }
      for (let x = 0, i = 0; x < fw; i++) { const b = 8 + Math.floor(hash(i, 4) * 9), t = 12 + Math.floor(hash(i, 5) * fh * 0.38), c = natt ? 0x3a3060 : blanda(R.himmel[0], 0x6a5a80, 0.5); P.rect(fx + x, fy + fh - t, Math.min(b, fw - x), t, c); P.vl(fx + x, fy + fh - t, t, blanda(c, 0xfff0d0, 0.2)); for (let yy = fh - t + 3; yy < fh - 2; yy += 4) for (let xx = x + 2; xx < Math.min(x + b, fw) - 2; xx += 3) if (hash(xx, yy, 6) > 0.5) P.rect(fx + xx, fy + yy, 1, 2, natt ? 0xf8cc68 : 0xf8ecd0); x += b; }
      P.rect(fx + fw / 2 - 1, fy, 3, fh, m[1]); P.rect(fx, fy + Math.round(fh * 0.45), fw, 3, m[1]); P.hl(fx, fy + Math.round(fh * 0.45), fw, m[0]);
      P.rect(fx - 7, fy + fh + 3, fw + 14, 4, m[1]); P.hl(fx - 7, fy + fh + 3, fw + 14, m[0]); P.hl(fx - 7, fy + fh + 6, fw + 14, m[4]);
      const G = natt ? M.lila : ar < 1990 ? M.orange : ar < 2000 ? M.rod : M.turkos;
      for (const [x, dir] of [[fx - 8, 1], [fx + fw - 6, -1]]) for (let y = 0; y < fh + 2; y++) { const b = 14 - Math.round(Math.sin(y / fh * Math.PI) * 5); for (let i = 0; i < b; i++) P.px(dir > 0 ? x + i : x + 13 - i, fy - 4 + y, G[i % 5 === 0 ? 3 : i % 5 === 2 ? 0 : i % 5 === 4 ? 2 : 1]); }
      P.rect(fx - 12, fy - 7, fw + 24, 3, M.massing[1]); P.hl(fx - 12, fy - 7, fw + 24, M.massing[0]); P.hl(fx - 12, fy - 5, fw + 24, M.massing[3]);
    }
    // hylla med pärmar, kartonger och en pokal, och en tavla
    const hx = Math.round(w * 0.36), hy = Math.min(44, g - pan - 14);
    if (hy > 24 && w > 230) {
      const L = 66; let x = hx + 3;
      for (let i = 0; x < hx + L - 26; i++) { const b = 4 + Math.floor(hash(i, 8) * 3), t = 12 + Math.floor(hash(i, 9) * 6), r = [M.rod, M.bla, M.gron, M.gul, M.lila, M.turkos][i % 6]; P.rect(x, hy - t, b, t, r[1]); P.vl(x, hy - t, t, r[0]); P.vl(x + b - 1, hy - t, t, r[3]); P.rect(x + 1, hy - t + 3, b - 2, 2, 0xfff8ec); x += b; }
      P.block(hx + L - 22, hy - 12, 18, 12, M.kartong); P.rect(hx + L - 15, hy - 12, 4, 12, M.kartong[0]);
      P.rect(hx, hy, L, 4, m[1]); P.hl(hx, hy, L, m[0]); P.hl(hx, hy + 3, L, m[4]); P.rect(hx + 2, hy + 4, L - 4, 2, blanda(R.tapet, 0x5a2c38, 0.25));
      for (const k of [8, L - 11]) { P.rect(hx + k, hy + 4, 3, 5, m[2]); P.px(hx + k, hy + 4, m[0]); }
    }
  }), W, H);
}

// ---------- Startskärmen: stadens gata i skymningen, butiken lyser ----------
export function kvallsgata(w, h) {
  const P = new Pix(w, h), g = h - 14, topp = 0x3c2450, mitt = 0x8c3c64, lag = 0xf09058;
  for (let y = 0; y < g; y++) for (let x = 0; x < w; x++) {
    const t = Math.min(1, Math.floor(y / g * 9 + bayer(x, y)) / 9);
    P.px(x, y, t < 0.55 ? blanda(topp, mitt, t / 0.55) : blanda(mitt, lag, (t - 0.55) / 0.45));
  }
  for (let i = 0; i < 46; i++) { const x = Math.floor(hash(i, 3) * w), y = Math.floor(hash(i, 7) * g * 0.42); P.px(x, y, hash(i, 9) > 0.5 ? 0xfff0c8 : 0xd8b0d8); }
  // tre rader hus, mörkare och varmare närmast
  for (const [k, hoj, c, ljus] of [[1, 0.5, 0x8a4468, 0.72], [2, 0.36, 0x5e3058, 0.6], [3, 0.24, 0x3c2040, 0.42]]) for (let x = -4, i = 0; x < w; i++) {
    const b = 16 + Math.floor(hash(i, k, 2) * 22), t = Math.round(g * hoj * (0.55 + hash(i, k, 4) * 0.6)), y = g - t;
    P.rect(x, y, b, t, c); P.vl(x, y, t, blanda(c, 0xf09868, 0.35)); P.hl(x, y, b, blanda(c, 0xf09868, 0.45)); P.vl(x + b - 1, y, t, blanda(c, INK, 0.35));
    if (hash(i, k, 6) > 0.6) { P.rect(x + 5, y - 6, 7, 6, blanda(c, INK, 0.15)); P.vl(x + 14, y - 10, 10, blanda(c, INK, 0.3)); }
    for (let yy = y + 4; yy < g - 4; yy += 6) for (let xx = x + 3; xx < x + b - 4; xx += 5) if (hash(xx, yy, k) > ljus) { P.rect(xx, yy, 2, 3, k === 1 ? 0xe09870 : 0xf8c860); if (k === 3) P.hl(xx, yy, 2, 0xfff0b8); }
    x += b;
  }
  P.rect(0, g, w, 14, 0x6a4a58); P.rect(0, g, w, 1, 0xb88880); P.rect(0, g + 2, w, 1, 0x4a3040); for (let x = 0; x < w; x += 18) P.vl(x, g + 1, 13, 0x4a3040);
  return P.flush();
}

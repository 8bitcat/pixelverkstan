// Möbler och montrar för butiksgolvet, ritade pixel för pixel till egna canvasar (omritade 2026-12-23: platta toner,
// varmt ljus uppifrån vänster och sel-out-kontur – paletten ligger i farg.js).
// Varje funktion returnerar { img, x, y } (scenkoordinater för övre vänstra hörnet)
// eller, för montrar, separata lager under/över innehållet.
import { Pix, hex, hash, SMALL, BIG, textW, text } from './floor-pix.js';
import { M, INK, blanda, rampAv } from './farg.js';
import { COUNTER, SOFA, ARMCHAIR, TABLE, ROPE, QUEUE } from './floor-layout.js';
import { $t } from './i18n.js';

const LJUS = 0xfff8ec;
// träyta: platt bas, ljus överkant, mörk underkant och glesa ådringsstreck
function tra(P, x, y, w, h, r, fro = 1) {
  P.rect(x, y, w, h, r[1]); P.hl(x, y, w, r[0]); P.hl(x, y + h - 1, w, r[3]);
  for (let j = 2; j < h - 1; j += 3) for (let i = Math.floor(hash(j, fro, 5) * 14); i < w - 4; i += 17 + Math.floor(hash(i, j + fro, 6) * 18)) P.hl(x + i, y + j, Math.min(w - i - 1, 5 + Math.floor(hash(j, i + fro, 7) * 8)), r[2], 0.75);
}
// skåpsfront med infällda luckor
function luckor(P, x, y, w, h, r, n, beslag = M.massing) {
  P.rect(x, y, w, h, r[1]);
  for (let i = 0; i < n; i++) {
    const a = Math.round(x + i * w / n), b = Math.round(x + (i + 1) * w / n);
    P.vl(a, y, h, r[0]); P.vl(b - 1, y, h, r[3]);
    if (h > 8) { P.rect(a + 3, y + 3, b - a - 6, h - 6, r[2]); P.hl(a + 3, y + 3, b - a - 6, r[3]); P.vl(a + 3, y + 3, h - 6, r[3]); P.hl(a + 4, y + h - 4, b - a - 7, r[0]); P.vl(b - 4, y + 4, h - 7, r[0], 0.7); P.rect(b - 6, y + (h >> 1) - 1, 1, 3, beslag[0]); }
  }
}
function kartong(P, x, y, w, h, tejp = M.papper) {
  const r = M.kartong;
  P.rect(x, y, w, h, r[1]); P.rect(x, y, w, 3, r[0]); P.hl(x, y + 3, w, r[3]); P.vl(x, y, h, r[0]); P.rect(x + w - 2, y + 4, 2, h - 4, r[2]); P.hl(x, y + h - 1, w, r[3]);
  P.rect(x + (w >> 1) - 2, y, 4, 3, tejp[1]); P.rect(x + (w >> 1) - 2, y + 4, 4, 2, tejp[3]);
}
// liten skylt med färgad platta
function skylt(P, F, t, cx, y, r, pad = 5, minW = 0) {
  const tw = textW(F, t), w = Math.max(minW, tw + pad * 2), h = F.h + 4, x = Math.round(cx - w / 2);
  P.rect(x, y, w, h, r[1]); P.box(x, y, w, h, r[3]); P.hl(x + 1, y + 1, w - 2, r[0]); P.hl(x + 1, y + h - 2, w - 2, r[2]);
  const tx = Math.round(cx - tw / 2); text(P, F, t, tx, y + 3, r[3]); text(P, F, t, tx, y + 2, LJUS);
  return { x, w, h };
}

// ---------- Museimonter (bordsmonter med glashuv) ----------
export const VIT = { GH: 16, D: 40, BH: 20, PL: 3 };
VIT.H = VIT.D + VIT.GH + VIT.BH + VIT.PL; // baslinjen = rad H-1
// skylthöjd ovanför huven per båsnivå (0 = kategorihylla utan skylt)
export const HEAD_H = [0, 12, 14, 18];

// brand = { name, color }, level 1–3 ger en skylt ovanför huven (märkeshylla, belyst monter,
// flaggskeppsmonter). Bilderna blir HEAD_H[level] högre; baslinjen ligger fortfarande sist.
export function makeVitrine(W, title, velvet, brand = null, level = 0, look = {}) {
  const HH = brand ? HEAD_H[level] || 0 : 0, H = VIT.H + HH;
  const U0 = new Pix(W, H, 0, -HH), O0 = new Pix(W, H, 0, -HH);
  paintVitrineBody(U0, O0, W, title, velvet, brand, level, look);
  if (brand && HH) paintBoothHead(U0, O0, W, HH, brand, level);
  return { under: U0.flush(), over: O0.flush(), W, H, HH, level, brand };
}

// skylten ovanför huven (ritas i negativa y, ovanför glaset)
function paintBoothHead(U, O, W, HH, brand, level) {
  const c = hex(brand.color, 0x76b900), r = rampAv(c), y0 = -HH, name = String(brand.name).toUpperCase(), lit = level >= 2, w = W - 2, h = HH - 3;
  for (const x of [4, W - 7]) { U.rect(x, y0 + h, 3, 4, M.stal[2]); U.vl(x, y0 + h, 4, M.stal[0]); }
  // panel: tänd i märkets färg eller mörkt trä med märkets rand
  if (lit) { U.rect(1, y0, w, h, r[1]); U.rect(2, y0 + 1, w - 2, 3, r[0]); U.hl(1, y0 + h - 2, w, r[2]); }
  else { U.rect(1, y0, w, h, M.valnot[3]); U.hl(1, y0 + 1, w, M.valnot[1]); U.hl(2, y0 + h - 2, w - 2, r[1]); }
  const k = level >= 3 ? M.massing : lit ? [r[0], r[2], r[2], r[3], r[4]] : M.valnot;
  U.box(1, y0, w, h, k[level >= 3 ? 2 : 3]); if (level >= 3) { U.hl(1, y0, w, k[0]); U.hl(1, y0 + h - 1, w, k[3]); }
  // texten: stor på breda skyltar, liten på smala
  const F = textW(BIG, name) + 8 <= w - (level >= 3 ? 30 : 0) ? BIG : SMALL;
  const tw = textW(F, name), tx = Math.round((W - tw) / 2) - (level >= 3 ? 12 : 0), ty = y0 + Math.round((h - F.h) / 2) + (F === SMALL ? 1 : 0);
  text(U, F, name, tx, ty + 1, lit ? r[3] : M.valnot[4]);
  text(U, F, name, tx, ty, lit ? LJUS : r[0]);
  // nivå 3: liten demoskärm till höger och spotlights i kanten
  if (level >= 3) {
    const sx = W - 27, sy = y0 + 2;
    U.rect(sx, sy, 24, h - 4, M.svart[3]); U.box(sx, sy, 24, h - 4, M.svart[1]);
    for (const lx of [10, W - 14]) { U.rect(lx, y0 - 4, 5, 4, M.massing[2]); U.hl(lx, y0 - 4, 5, M.massing[0]); U.hl(lx, y0, 5, LJUS); }
  }
  if (lit) O.rect(2, 0, W - 4, 2, r[0], 0.3);   // ljuset från skylten på glaset
}

function paintVitrineBody(U, O, W, title, velvet, brand, level, look = {}) {
  const { GH, D, BH, PL } = VIT;
  const style = look.style || 'glass', wood = style === 'wood', metal = style === 'metal', ledS = style === 'led';
  const bc = brand ? hex(brand.color, 0x76b900) : null, kat = look.plate ? hex(look.plate, 0xc89632) : blanda(velvet, 0xfff0d0, 0.3);
  const ton = level >= 2 && bc ? bc : kat;
  // botten: ljus duk i kategorins (eller märkets) färg så att varorna syns, brädor (trä) eller plåt (metall)
  const B = wood ? M.ek : metal ? [0xe6e2e0, 0xccc8cc, 0xb0aab2, 0x8a848e] : [blanda(ton, 0xfff4dc, 0.82), blanda(ton, 0xf4e4cc, 0.68), blanda(ton, 0xdcc4ac, 0.5), blanda(ton, 0x5a3a50, 0.45)];
  const V = wood ? M.tra : metal ? M.stal : [blanda(ton, 0xf0d8c0, 0.3), blanda(ton, 0x8a6478, 0.35), blanda(ton, 0x5a3a58, 0.5), blanda(ton, 0x3a2040, 0.62)];
  // bakre panel
  U.rect(1, 1, W - 2, GH, V[2]); U.rect(1, 1, W - 2, 6, V[1]);
  if (wood) for (let x = 14; x < W - 2; x += 22) { U.vl(x, 1, GH, V[3]); U.vl(x + 1, 1, GH, V[0], 0.6); }
  else if (metal) for (let y = 4; y < GH; y += 4) for (let x = 5 + (y & 4); x < W - 4; x += 8) U.rect(x, y, 2, 1, V[3]);
  else for (let x = 10; x < W - 4; x += 12) { U.vl(x, 2, GH - 2, V[3], 0.45); U.vl(x + 1, 2, GH - 2, V[0], 0.35); }
  U.hl(1, GH, W - 2, V[3]);
  // hyllbotten med ljusfläck i två steg
  U.rect(1, GH + 1, W - 2, D - 1, B[2]);
  for (let y = GH + 1; y < GH + D; y++) for (let x = 1; x < W - 1; x++) {
    const t = Math.hypot((x + 0.5 - W * 0.47) / (W * 0.52), (y - GH - D * 0.4) / (D * 0.72));
    if (t < 0.62) U.px(x, y, B[0]); else if (t < 0.94) U.px(x, y, B[1]);
  }
  if (wood) for (let y = GH + 9; y < GH + D; y += 10) { U.hl(1, y, W - 2, B[3], 0.8); U.hl(1, y + 1, W - 2, B[0], 0.5); U.hl(12 + (y * 7) % 40, y - 4, 16, B[3], 0.4); }
  if (metal) for (let x = 24; x < W - 6; x += 26) { U.vl(x, GH + 1, D - 1, B[3], 0.7); U.vl(x + 1, GH + 1, D - 1, LJUS, 0.6); }
  U.rect(1, GH + 1, W - 2, 2, V[3], 0.35);   // bakkantens skugga
  // ljuset i taket: LED-list, lysrör eller glödlampor
  const led = ledS ? (bc && level >= 2 ? blanda(bc, 0xffffff, 0.5) : 0xa4f0ec) : 0xfff4c8;
  if (wood) for (const x of [Math.round(W * 0.28), Math.round(W * 0.72)]) { U.vl(x, 0, 2, INK); U.rect(x - 1, 2, 3, 3, 0xffe48c); U.px(x - 1, 2, LJUS); U.oval(x + 0.5, 4, 8, 4, 0xffe48c, 0.22); }
  else { U.hl(2, 1, W - 4, led); U.hl(2, 2, W - 4, led, 0.5); }
  // underskåpet: valnöt med mässing (glas), plankor (trä), plåt med nitar (metall), mörk lack med ljuslist (LED)
  const b0 = GH + D, r = wood ? M.tra : metal ? M.stal : ledS ? M.svart : M.valnot, kantR = wood ? M.ek : metal ? M.stal : ledS ? M.svart : M.tra;
  U.rect(0, b0, W, 3, kantR[1]); U.hl(0, b0, W, kantR[0]); U.hl(0, b0 + 2, W, r[3]);
  if (wood) { tra(U, 0, b0 + 3, W, 9, r, 2); tra(U, 0, b0 + 12, W, BH - 12, r, 4); }
  else if (metal) { U.rect(0, b0 + 3, W, BH - 3, r[2]); U.hl(0, b0 + 3, W, r[1]); U.hl(0, b0 + BH - 1, W, r[4]); for (let x = 5; x < W - 3; x += 12) for (const y of [b0 + 6, b0 + BH - 4]) { U.px(x, y, r[0]); U.px(x, y + 1, r[4]); } }
  else if (ledS) { U.rect(0, b0 + 3, W, BH - 3, r[2]); U.hl(0, b0 + 3, W, r[1]); for (let x = 26; x < W - 8; x += 26) { U.vl(x, b0 + 4, BH - 7, r[4]); U.vl(x + 1, b0 + 4, BH - 7, r[1]); } }
  else { luckor(U, 0, b0 + 3, W, BH - 3, r, Math.max(2, Math.round(W / 40))); U.hl(0, b0 + 3, W, M.massing[2]); }
  U.vl(0, b0, BH, kantR[0]); U.vl(W - 1, b0 + 1, BH - 1, r[4]);
  if (ledS) { const s = bc && level >= 2 ? bc : 0x4cbcb4; U.hl(1, b0 + BH - 2, W - 2, blanda(s, LJUS, 0.45)); U.hl(1, b0 + BH - 1, W - 2, s); U.rect(1, b0 + BH - 4, W - 2, 2, s, 0.28); }
  // skylten på underskåpet: kategorifärg, stor text när den får plats
  const pr = rampAv(look.plate ? hex(look.plate, 0xd8b85a) : 0xd8a434), F = textW(BIG, title) + 14 <= W - 6 ? BIG : SMALL;
  const sk = skylt(U, F, title, W / 2, b0 + (F === BIG ? 5 : 7), pr, 6, 44); U.hl(sk.x + 1, b0 + (F === BIG ? 5 : 7) + sk.h, sk.w, r[4], 0.8);
  // sockel
  U.rect(2, b0 + BH, W - 4, PL, M.svart[3]); U.hl(2, b0 + BH, W - 4, M.svart[4]);

  // glaset (över innehållet) – öppna trä- och plåthyllor har inget glas
  if (!wood && !metal) {
    for (let y = 0; y < D + GH; y++) for (let x = 1; x < W - 1; x++) {
      const front = y >= D, s = (x + y + 7) % 74;
      const a = (front ? 0.1 : 0.03) + (s < 7 ? 0.2 : s > 9 && s < 12 ? 0.15 : 0);
      O.px(x, y, 0xf4fcff, a);
    }
    O.hl(1, D, W - 2, 0xffffff, 0.75); O.hl(1, D + 1, W - 2, 0xffffff, 0.25);
    O.hl(1, D + GH - 1, W - 2, INK, 0.3);
  } else { O.hl(1, D, W - 2, kantR[0]); O.hl(1, D + 1, W - 2, kantR[2]); O.hl(1, D + 2, W - 2, INK, 0.25); }
  // ramen: mässing (glas), trä, stål eller mörk lack med ljuslist
  const fr = wood ? M.tra : metal ? M.stal : ledS ? M.svart : M.massing;
  O.hl(0, 0, W, fr[3]); O.hl(1, 0, W - 2, ledS ? 0x4cbcb4 : fr[1]);
  O.vl(0, 0, D + GH, fr[ledS ? 1 : 1]); O.vl(W - 1, 0, D + GH, fr[3]); O.vl(1, 1, D + GH - 1, fr[0], 0.35);
  O.hl(0, D - 1, W, fr[ledS ? 1 : 2]); O.hl(0, D - 1, Math.round(W * 0.4), fr[0]);
  for (const x of [0, W - 2]) { O.rect(x, D - 2, 2, 3, fr[1]); O.px(x, D - 2, fr[0]); }
}

// ---------- Tornmonter (smal, hög glasmonter för de små platserna) ----------
export const TOWER = { W: 40, H: 96, D: 24, SH: 3 };   // tre hyllplan
export function makeTower(title, velvet, brand = null, level = 0, look = {}) {
  const { W, H, D } = TOWER, HH = brand ? 10 : 0;
  const U = new Pix(W, H, 0, 0), O = new Pix(W, H, 0, 0);
  const bc = brand ? hex(brand.color, 0x76b900) : null, kat = look.plate ? hex(look.plate, 0xc89632) : blanda(velvet, 0xfff0d0, 0.3), ton = level >= 2 && bc ? bc : kat;
  const top = HH, glassH = H - top - 14, shelfH = Math.floor(glassH / 3), V = [blanda(ton, 0xfff0d8, 0.72), blanda(ton, 0xf0dcc4, 0.52), blanda(ton, 0x8a6478, 0.35), blanda(ton, 0x3a2040, 0.55)];
  // insida: ljus rygg och tre hyllplan i glas med mässingskant
  for (let i = 0; i < 3; i++) {
    const y = top + i * shelfH;
    U.rect(2, y, W - 4, shelfH, V[1]); U.oval(W / 2 - 2, y + shelfH * 0.55, 15, shelfH * 0.42, V[0]); U.hl(2, y, W - 4, V[3]); U.hl(3, y + 1, W - 6, 0xfff8dc); U.rect(W - 5, y + 1, 3, shelfH - 1, V[2], 0.5);
    U.hl(2, y + shelfH - 2, W - 4, M.massing[0]); U.hl(2, y + shelfH - 1, W - 4, M.massing[2]); U.hl(2, y + shelfH, W - 4, V[3], 0.6);
  }
  U.rect(2, top + shelfH * 3, W - 4, glassH - shelfH * 3, V[3]);
  // sockel med skylt
  const b0 = top + glassH, r = M.valnot;
  U.rect(0, b0, W, 14, r[1]); U.hl(0, b0, W, r[0]); U.hl(0, b0 + 11, W, r[3]); U.rect(1, b0 + 12, W - 2, 2, M.svart[3]); U.vl(0, b0, 12, r[0]); U.vl(W - 1, b0, 12, r[3]);
  const t = String(title).toUpperCase().slice(0, 7);
  skylt(U, SMALL, t, W / 2, b0 + 1, rampAv(look.plate ? hex(look.plate, 0xd8b85a) : 0xd8a434), 3, W - 6);
  // skylt upptill
  if (brand) {
    const lit = level >= 2, name = String(brand.name).toUpperCase(), br = rampAv(bc);
    if (lit) { U.rect(1, 0, W - 2, HH - 1, br[1]); U.hl(1, 1, W - 2, br[0]); U.hl(1, HH - 3, W - 2, br[2]); } else { U.rect(1, 0, W - 2, HH - 1, r[3]); U.hl(1, 1, W - 2, r[1]); }
    U.box(1, 0, W - 2, HH - 1, level >= 3 ? M.massing[1] : lit ? br[3] : r[4]);
    const short = textW(SMALL, name) > W - 6 ? name.slice(0, 6) : name, sx = Math.round((W - textW(SMALL, short)) / 2);
    text(U, SMALL, short, sx, 3, lit ? br[3] : r[4]); text(U, SMALL, short, sx, 2, lit ? LJUS : br[0]);
  }
  // glas och ram
  for (let y = top; y < b0; y++) for (let x = 2; x < W - 2; x++) { const s = (x + y) % 52; O.px(x, y, 0xf4fcff, s < 5 ? 0.26 : s > 7 && s < 10 ? 0.18 : 0.06); }
  const G = M.massing;
  O.vl(0, top, b0 - top, G[3]); O.vl(1, top, b0 - top, G[0]); O.vl(W - 1, top, b0 - top, G[4]); O.vl(W - 2, top, b0 - top, G[2]);
  O.hl(0, top, W, G[1]); O.hl(0, b0 - 1, W, G[3]);
  if (level >= 2 && bc) { O.vl(1, top, b0 - top, blanda(bc, LJUS, 0.35)); O.vl(W - 2, top, b0 - top, bc); }
  return { under: U.flush(), over: O.flush(), W, H, HH, level, brand, tower: true, shelfH, top };
}

// ---------- Automater (kaffe, godis) ----------
export function makeVendor(kind) {
  const W = 34, H = 58, P = new Pix(W, H), kaffe = kind === 'kaffe', r = kaffe ? M.lera : M.rod;
  P.rect(2, 4, W - 4, H - 6, r[2]); P.rect(3, 5, W - 7, H - 9, r[1]); P.hl(3, 5, W - 6, r[0]); P.vl(3, 5, H - 10, r[0]); P.rect(W - 4, 6, 2, H - 9, r[3]);
  P.rect(5, 2, W - 10, 2, r[2]); P.hl(5, 2, W - 10, r[1]);
  if (kaffe) {
    // tänd skylt med en rykande kopp
    P.rect(5, 7, W - 10, 18, M.valnot[4]); P.rect(6, 8, W - 12, 16, M.papper[1]); P.rect(6, 8, W - 12, 7, M.gul[1]); P.hl(6, 8, W - 12, M.gul[0]);
    text(P, SMALL, $t('KAFFE'), Math.round((W - textW(SMALL, $t('KAFFE'))) / 2), 9, M.valnot[3]);
    P.rect(12, 18, 8, 5, M.lera[1]); P.hl(12, 18, 8, M.valnot[3]); P.vl(12, 19, 4, M.lera[0]); P.rect(20, 19, 2, 2, M.lera[2]); P.px(14, 16, M.papper[3]); P.px(17, 16, M.papper[3]); P.px(15, 15, M.papper[3]);
    // knappar
    for (const [y, k] of [[28, M.rod], [33, M.gron], [38, M.bla]]) { P.rect(6, y, 14, 4, k[1]); P.hl(6, y, 14, k[0]); P.hl(6, y + 3, 14, k[3]); }
    P.rect(23, 28, 6, 5, M.svart[2]); P.hl(24, 29, 4, M.turkos[0]); P.rect(25, 35, 2, 4, M.svart[3]); P.rect(24, 41, 4, 2, M.massing[1]);
    // luckan med mugg
    P.rect(8, 44, 16, 10, M.svart[3]); P.hl(8, 44, 16, M.svart[4]); P.rect(13, 47, 6, 6, M.papper[0]); P.vl(18, 47, 6, M.papper[2]); P.hl(13, 49, 6, M.rod[1]); P.hl(8, 54, 16, r[0]);
  } else {
    P.rect(5, 8, 24, 31, M.svart[3]); P.rect(6, 9, 22, 29, 0xdcecec);
    const cols = [M.gul, M.rod, M.gron, M.bla, M.orange, M.lila];
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) { const k = cols[(j * 3 + i) % cols.length], x = 7 + i * 5, y = 10 + j * 7; P.rect(x, y, 4, 5, k[1]); P.vl(x, y, 5, k[0]); P.hl(x, y + 4, 4, k[2]); if ((i + j) % 2) P.hl(x + 1, y + 2, 2, LJUS); }
      P.hl(6, 15 + j * 7, 22, M.stal[2]); P.hl(6, 16 + j * 7, 22, M.stal[0]);
    }
    for (let y = 9; y < 38; y++) { P.hl(Math.max(6, 24 - (y - 9)), y, Math.min(3, 28 - Math.max(6, 24 - (y - 9))), 0xffffff, 0.35); }
    text(P, SMALL, $t('GODIS'), 6, 42, r[3]); text(P, SMALL, $t('GODIS'), 6, 41, LJUS);
    P.rect(27, 41, 2, 4, M.massing[1]); P.px(27, 41, M.massing[0]);
    P.rect(7, 48, 19, 6, M.svart[2]); P.hl(7, 48, 19, M.svart[4]); P.rect(9, 50, 15, 3, M.svart[1]);
  }
  P.rect(4, H - 3, W - 8, 2, M.svart[3]);
  return P.kant().flush();
}

// tidningsställ bredvid soffan (prylen "datortidningar")
export function makeMagRack() {
  const x = 344, base = 304, OX = x - 8, OY = base - 30, P = new Pix(18, 32, OX, OY);
  tra(P, x - 7, base - 29, 14, 29, M.tra);
  [M.bla, M.rod, M.gul, M.gron].forEach((c, i) => { const y = base - 27 + i * 7; P.rect(x - 5, y, 10, 6, M.papper[0]); P.rect(x - 5, y, 10, 3, c[1]); P.hl(x - 5, y, 10, c[0]); P.px(x + 4, y + 1, c[2]); P.hl(x - 4, y + 4, 5, M.papper[3]); P.hl(x - 7, y + 5, 14, M.tra[2]); });
  return { img: P.kant().flush(), x: OX, y: OY, sort: base };
}

// ---------- TV-hörna: TV på en bänk, konsolerna på hyllan under ----------
// CRT före 2006, platt-TV efter. Konsoler och skärmbild ritas dynamiskt (floor.js).
const tjockTv = (P, x0, y0, w, h, r = M.beige) => {
  P.rect(x0, y0, w, h, r[1]); P.hl(x0, y0, w, r[0]); P.vl(x0, y0, h, r[0]); P.rect(x0 + w - 2, y0 + 1, 2, h - 1, r[2]); P.rect(x0, y0 + h - 2, w, 2, r[3]);
};
export function makeTvCorner(W, year) {
  const H = 78, P = new Pix(W, H), flat = year >= 2006, cx = Math.round(W / 2);
  const top = 44, cav0 = 49, cav1 = 70, base = 74, r = M.valnot;
  // bänk med öppet fack
  tra(P, 0, top, W, 5, M.tra, 3); P.rect(0, cav0, W, base - cav0, r[1]); P.vl(0, cav0, base - cav0, r[0]); P.vl(W - 1, cav0, base - cav0, r[3]);
  P.rect(3, cav0, W - 6, cav1 - cav0, r[4]); P.rect(3, cav0, W - 6, 4, INK); P.rect(3, cav1 - 2, W - 6, 2, r[2]); P.hl(3, cav1 - 1, W - 6, r[0]);
  P.rect(2, base, W - 4, 3, M.svart[3]);
  skyltLag(P, $t('TV-HÖRNAN'), W / 2, cav1 - 1);
  let screen;
  if (flat) {
    const w = Math.min(W - 16, 52), h = 26, x0 = cx - (w >> 1), y0 = top - h - 4;
    P.rect(x0 - 2, y0 - 2, w + 4, h + 4, M.svart[2]); P.hl(x0 - 2, y0 - 2, w + 4, M.svart[0]); P.vl(x0 - 2, y0 - 2, h + 4, M.svart[1]); P.rect(x0, y0, w, h, 0x141020);
    P.rect(cx - 3, top - 2, 6, 2, M.svart[1]); P.hl(cx - 10, top - 1, 20, M.svart[2]); P.px(x0 + w - 3, y0 + h, 0x68bc58);
    screen = { x: x0, y: y0, w, h };
  } else {
    const w = 38, h = 30, x0 = cx - (w >> 1), y0 = top - h;
    tjockTv(P, x0, y0, w, h);
    const sx = x0 + 3, sy = y0 + 3, sw = w - 12, sh = h - 7;
    P.rect(sx - 1, sy - 1, sw + 2, sh + 2, M.beige[4]); P.rect(sx, sy, sw, sh, 0x141020);
    // rattar och högtalargaller till höger
    for (const y of [y0 + 4, y0 + 11]) { P.rect(x0 + w - 8, y, 5, 5, M.svart[1]); P.px(x0 + w - 7, y + 1, M.stal[0]); P.px(x0 + w - 6, y + 2, M.massing[1]); }
    for (let y = y0 + 18; y < top - 3; y += 2) P.hl(x0 + w - 8, y, 5, M.beige[3]);
    screen = { x: sx, y: sy, w: sw, h: sh };
  }
  // konsolplatser i facket
  const n = W > 140 ? 4 : 3, cell = (W - 8) / n;
  const spots = Array.from({ length: n }, (_, i) => ({ x: Math.round(4 + cell * i + (cell - 30) / 2), y: cav1 - 2 }));
  return { img: P.kant().flush(), W, H, screen, spots, cav: { x: 3, y: cav0, w: W - 6, h: cav1 - cav0 }, tv: true };
}
// låg mässingsskylt på en framkant
function skyltLag(P, label, cx, y) {
  const w = textW(SMALL, label) + 8, x = Math.round(cx - w / 2), G = M.massing;
  P.rect(x, y - 1, w, 7, G[1]); P.hl(x, y - 1, w, G[0]); P.hl(x, y + 5, w, G[3]); text(P, SMALL, label, x + 4, y, 0x54301f);
}

// ---------- Monter för färdigbyggda datorer: podie med datorerna överst, kartongerna i facket under ----------
// Datorerna och kartongerna ritas dynamiskt (floor.js renderFardig, shops/dator/art-fardig.js).
export function makeFardigMonter(W, year) {
  const H = 80, P = new Pix(W, H), top = 46, cav0 = 52, cav1 = 70, base = 74, r = M.bla;
  // bakvägg i butiksblått med hängspår och en skylt överst
  P.rect(2, 10, W - 4, top - 10, r[2]); P.rect(2, 10, W - 4, 3, r[3]);
  for (let y = 19; y < top; y += 9) { P.hl(2, y, W - 4, r[3]); P.hl(2, y + 1, W - 4, r[1]); }
  P.vl(2, 10, top - 10, r[1]); P.vl(W - 3, 10, top - 10, r[4]);
  P.rect(0, 0, W, 11, M.papper[1]); P.hl(0, 0, W, M.papper[0]); P.rect(0, 9, W, 2, r[1]); P.hl(0, 10, W, r[3]);
  const label = W > 140 ? $t('FÄRDIGA DATORER') : $t('FÄRDIGA'), tw = textW(BIG, label), ok = tw <= W - 18, F = ok ? BIG : SMALL;
  text(P, F, label, Math.round((W - textW(F, label)) / 2), ok ? 1 : 2, r[3]);
  const lj = year >= 2000 ? M.gron : M.gul; for (const x of [3, W - 7]) { P.rect(x, 3, 4, 4, lj[1]); P.hl(x, 3, 4, lj[0]); P.hl(x, 6, 4, lj[2]); }
  // podiet: ljus skiva och front med öppet fack för kartongerna
  P.rect(0, top, W, base - top, M.papper[1]); P.rect(0, top, W, 2, M.papper[0]); P.hl(0, top + 2, W, M.papper[3]); P.hl(1, top + 3, W - 2, r[1]); P.hl(1, top + 4, W - 2, r[2]); P.vl(W - 1, top, base - top, M.papper[3]); P.hl(0, base - 1, W, M.papper[3]);
  P.rect(3, cav0, W - 6, cav1 - cav0, M.valnot[3]); P.rect(3, cav0, W - 6, 4, M.valnot[4]); P.hl(3, cav1 - 1, W - 6, M.valnot[1]);
  P.rect(2, base, W - 4, 3, M.svart[3]);
  const n = W > 140 ? 4 : 3, cell = (W - 8) / n;
  const spots = Array.from({ length: n }, (_, i) => ({ x: Math.round(4 + cell * i + (cell - 30) / 2), y: top + 1 }));
  const boxes = Array.from({ length: n }, (_, i) => ({ x: Math.round(4 + cell * i + (cell - 16) / 2), y: cav1 - 1 }));
  return { img: P.flush(), W, H, spots, boxes, cav: { x: 3, y: cav0, w: W - 6, h: cav1 - cav0 }, fardig: true };
}

// ---------- Spelhylla: gondol med omslag utåt och ryggar i rader ----------
export function makeGameShelf(W) {
  const H = 80, P = new Pix(W, H), boards = [26, 50, 72], r = M.lila;
  // bakstycke i djup lila, ljusare överst i varje fack
  let y0 = 8; for (const by of boards) { P.rect(1, y0, W - 2, by - y0, r[3]); P.rect(1, y0, W - 2, 3, r[4]); P.rect(1, by - 5, W - 2, 5, blanda(r[3], r[2], 0.45)); y0 = by; }
  P.rect(0, 8, 2, 68, M.ek[1]); P.vl(0, 8, 68, M.ek[0]); P.rect(W - 2, 8, 2, 68, M.ek[3]);
  for (const by of boards) { P.rect(0, by, W, 4, M.ek[1]); P.hl(0, by, W, M.ek[0]); P.hl(0, by + 3, W, M.ek[3]); P.rect(2, by + 4, W - 4, 1, INK, 0.4); }
  // toppskylt
  P.rect(0, 0, W, 9, M.bla[1]); P.hl(0, 0, W, M.bla[0]); P.hl(0, 7, W, M.bla[2]); P.hl(0, 8, W, M.bla[4]);
  const label = $t('SPEL'), tx = Math.round((W - textW(BIG, label)) / 2);
  text(P, BIG, label, tx, 1, M.bla[3]); text(P, BIG, label, tx, 0, LJUS);
  for (const x of [5, W - 9]) { P.rect(x, 3, 3, 1, M.gul[1]); P.vl(x + 1, 2, 3, M.gul[1]); P.px(x + 1, 3, LJUS); }
  P.rect(2, 76, W - 4, 3, M.svart[3]);
  // platser: översta = framsidan utåt (12 brett), de andra = ryggar (3 brett) med några framsidor
  const fronts = Math.floor((W - 6) / 14), spines = Math.floor((W - 6) / 4);
  return { img: P.flush(), W, H, boards, fronts, spines, shelf: true };
}

// ---------- Spelbord: skrivbord med skärm, tangentbord och stol ----------
export function makeGameDesk(W, year) {
  const H = 64, P = new Pix(W, H), flat = year >= 2006, top = 38;
  P.rect(6, top + 8, W - 12, 8, INK, 0.2);
  for (const lx of [4, W - 7]) { P.rect(lx, top + 8, 3, 16, M.stal[3]); P.vl(lx, top + 8, 16, M.stal[1]); }
  tra(P, 0, top, W, 6, M.ek, 6); P.rect(0, top + 6, W, 2, M.ek[3]); P.hl(0, top + 7, W, M.ek[4]);
  // datorlåda under bordet
  tjockTv(P, W - 34, top + 9, 16, 14); P.rect(W - 31, top + 12, 10, 2, M.svart[2]); P.hl(W - 31, top + 16, 10, M.beige[3]); P.px(W - 22, top + 19, 0x68bc58);
  // skärm
  const mx = Math.round(W * 0.62), sw = flat ? 34 : 28, sh = flat ? 20 : 22, x0 = mx - (sw >> 1), y0 = top - sh - (flat ? 4 : 1);
  if (flat) { P.rect(x0 - 2, y0 - 2, sw + 4, sh + 4, M.svart[2]); P.hl(x0 - 2, y0 - 2, sw + 4, M.svart[0]); P.rect(mx - 2, top - 2, 4, 2, M.svart[1]); P.hl(mx - 8, top - 1, 16, M.svart[2]); }
  else tjockTv(P, x0 - 4, y0 - 3, sw + 8, top - y0 + 3);
  P.rect(x0 - 1, y0 - 1, sw + 2, sh + 2, M.svart[3]); P.rect(x0, y0, sw, sh, 0x141020);
  // tangentbord och mus
  P.rect(8, top + 1, 30, 4, M.beige[1]); P.hl(8, top + 1, 30, M.beige[0]); P.hl(8, top + 4, 30, M.beige[3]); for (let x = 10; x < 36; x += 3) P.hl(x, top + 3, 2, M.beige[2]);
  P.rect(42, top + 2, 4, 3, M.beige[1]); P.px(42, top + 2, M.beige[0]); P.hl(42, top + 4, 4, M.beige[3]);
  // stol framför bordets vänstra del
  const chx = 22, chy = H - 4, s = M.turkos;
  P.rect(chx - 1, chy - 5, 2, 4, M.stal[3]); P.hl(chx - 6, chy - 1, 12, M.stal[2]); P.px(chx - 6, chy, M.svart[2]); P.px(chx + 5, chy, M.svart[2]);
  P.rect(chx - 8, chy - 22, 16, 12, s[2]); P.rect(chx - 7, chy - 21, 13, 9, s[1]); P.hl(chx - 7, chy - 22, 14, s[0]); P.rect(chx - 9, chy - 10, 18, 5, s[1]); P.hl(chx - 9, chy - 10, 18, s[0]); P.hl(chx - 9, chy - 6, 18, s[3]);
  P.rect(2, H - 2, W - 4, 1, INK, 0.3);
  const label = $t('SPELBORD'), tw = textW(SMALL, label) + 8;
  skyltLag(P, label, W - tw / 2 - 3, top + 9);
  return { img: P.flush(), W, H, screen: { x: x0, y: y0, w: sw, h: sh }, desk: true, seat: { x: chx, y: chy - 6 } };
}

// ---------- Tom plats / stängd plats ----------
// tom plats: streckad ram på golvet med skylt
export function makeEmptySlot(W, D, n) {
  const P = new Pix(W, D + 12), G = M.tra;
  P.rect(1, 1, W - 2, D - 2, 0xfff0c8, 0.16);
  for (let x = 0; x < W; x += 6) for (const y of [0, D - 2]) P.rect(x, y, Math.min(4, W - x), 2, G[2], 0.9);
  for (let y = 0; y < D; y += 6) for (const x of [0, W - 2]) P.rect(x, y, 2, Math.min(4, D - y), G[2], 0.9);
  const label = $t`PLATS ${n}`, tw = textW(SMALL, label) + 10, tx = Math.round((W - tw) / 2), ty = Math.round(D / 2) - 5;
  P.rect(tx + 1, ty + 11, tw, 1, INK, 0.3); P.rect(tx, ty, tw, 11, M.papper[1]); P.hl(tx, ty, tw, M.papper[0]); P.box(tx, ty, tw, 11, G[2]);
  text(P, SMALL, label, tx + 5, ty + 3, G[3]);
  return P.flush();
}
// stängd plats (hör till en större lokal): kartonger under en presenning
export function makeClosedSlot(W, D) {
  const H = D + 34, P = new Pix(W, H), base = H - 1, n = Math.max(2, Math.floor(W / 30)), r = M.stal;
  for (let i = 0; i < n; i++) { const x = Math.round(4 + i * ((W - 8) / n)), w = Math.round(Math.min(28, (W - 8) / n - 3)); kartong(P, x, base - 20, w, 20); if (i % 3 === 0) kartong(P, x + 3, base - 34, w - 6, 14, M.rod); }
  for (let x = 3; x < W - 3; x++) { const y0 = base - 34 + Math.round(Math.sin(x * 0.2) * 2), y1 = base - 9 + Math.round(Math.sin(x * 0.5) * 2); P.rect(x, y0, 1, y1 - y0, r[1]); P.px(x, y0, r[0]); P.px(x, y1 - 1, r[3]); if (x % 13 === 5) P.vl(x, y0 + 3, y1 - y0 - 4, r[2]); if (x % 13 === 6) P.vl(x, y0 + 3, y1 - y0 - 6, r[0]); }
  const label = $t('BYGG UT'), tw = textW(SMALL, label) + 8, tx = Math.round((W - tw) / 2), ty = base - 18;
  P.rect(tx, ty, tw, 11, M.gul[1]); P.box(tx, ty, tw, 11, M.gul[4]); P.hl(tx + 1, ty + 1, tw - 2, M.gul[0]); text(P, SMALL, label, tx + 4, ty + 3, INK);
  return P.flush();
}

// ---------- Stjärnobjektet: podium + glaskub ----------
export const HERO_BOX = { W: 124, H: 150, ax: 62, ay: 146, cube: [20, 39, 104, 103], cubeD: 16, ped: [16, 99, 108, 134] };

export function makeHero(title, sub) {
  const { W, H } = HERO_BOX, U = new Pix(W, H), O = new Pix(W, H), G = M.massing, S = [0x7a6c88, 0x544862, 0x3e344c, 0x2c2438, 0x1e1828];
  // trappsteg i mörk, varm marmor med mässingslist
  const steg = (x0, y0, w, d, h) => {
    for (let y = 0; y < d; y++) { const k = Math.max(0, 5 - y); P0(x0 + k, y0 + y, w - k * 2, y < 2 ? S[0] : S[1]); }
    U.rect(x0, y0 + d, w, h, S[3]); U.hl(x0, y0 + d, w, G[0]); U.hl(x0, y0 + d + 1, w, G[2]); U.hl(x0, y0 + d + h - 1, w, S[4]);
  };
  const P0 = (x, y, w, c) => U.hl(x, y, w, c);
  steg(3, 118, 118, 22, 6);
  for (const [x, y, n] of [[10, 128, 9], [30, 136, 12], [98, 131, 12], [86, 137, 9], [108, 124, 6]]) for (let i = 0; i < n; i++) U.px(x + i, y - (i >> 1) + ((i * 7) % 3 === 0 ? 1 : 0), S[0]);
  // pelare
  const [p0, pt, p1, pb] = HERO_BOX.ped, pw = p1 - p0, cx = (p0 + p1) / 2;
  U.rect(p0, pt, pw, 7, S[1]); U.rect(p0, pt, pw, 2, S[0]);
  U.rect(p0, pt + 7, pw, pb - pt - 7, S[2]); U.rect(p0, pt + 7, 5, pb - pt - 7, S[1]); U.rect(p1 - 6, pt + 7, 6, pb - pt - 7, S[3]);
  U.hl(p0, pt + 7, pw, G[0]); U.hl(p0, pt + 8, pw, G[1]); U.hl(p0, pt + 9, pw, G[3]);
  U.hl(p0, pb - 2, pw, G[1]); U.hl(p0, pb - 1, pw, G[3]);
  const tx = Math.round(cx - textW(BIG, title) / 2);
  text(U, BIG, title, tx, 113, G[4]); text(U, BIG, title, tx, 112, G[0]);
  if (sub) text(U, SMALL, sub, Math.round(cx - textW(SMALL, sub) / 2), 122, 0xf0dcc8);
  // glaskubens insida: djup plommon med ett ljust bakljus i tre toner
  const [c0, ct, c1, cb] = HERO_BOX.cube, D = HERO_BOX.cubeD, GH = cb - ct - D, w = c1 - c0, mid = (c0 + c1) / 2;
  U.rect(c0 + 1, ct + 1, w - 2, GH - 1, 0x3a2a5c);
  for (let y = ct + 1; y < ct + GH; y++) for (let x = c0 + 1; x < c1 - 1; x++) { const d = Math.hypot((x + 0.5 - mid) / (w * 0.5), (y - ct - GH * 0.55) / (GH * 0.62)); if (d < 0.5) U.px(x, y, 0x8878c0); else if (d < 0.78) U.px(x, y, 0x6a58a0); else if (d < 1) U.px(x, y, 0x503f80); }
  U.rect(c0 + 1, ct + GH, w - 2, D, 0x54486c); U.rect(c0 + 1, ct + GH, w - 2, 2, 0x2c2048); U.oval(mid, ct + GH + D * 0.55, w * 0.38, D * 0.36, 0x7a6c98);
  U.hl(c0 + 2, ct + 1, w - 4, 0xfff8dc); U.hl(c0 + 2, ct + 2, w - 4, 0xfff0c0, 0.5);
  // glas + ram (över)
  for (let y = ct; y < cb; y++) for (let x = c0 + 1; x < c1 - 1; x++) { const s = (x + y) % 62; O.px(x, y, 0xf4fcff, (y >= ct + D ? 0.06 : 0.03) + (s < 6 ? 0.17 : s > 8 && s < 11 ? 0.12 : 0)); }
  O.hl(c0, ct + D, w, 0xffffff, 0.75);
  O.vl(c0, ct, cb - ct, M.stal[0]); O.vl(c1 - 1, ct, cb - ct, M.stal[2]);
  O.rect(c0 - 2, ct - 3, w + 4, 3, G[1]); O.hl(c0 - 2, ct - 3, w + 4, G[0]); O.hl(c0 - 2, ct - 1, w + 4, G[3]);
  return { under: U.flush(), over: O.flush() };
}

// ---------- Avspärrning med mässingsstolpar och sammetsrep ----------
export function makeRope(y, posts, withSides = false) {
  const x0 = ROPE.x0 - 4, w = ROPE.x1 - ROPE.x0 + 8, top = y - (withSides ? 90 : 22), G = M.massing, R = M.rod;
  const P = new Pix(w, y - top + 3, x0, top);
  const rope = (ax, bx, ry) => {
    for (let x = ax + 2; x < bx; x++) {
      const sag = Math.round(Math.sin((x - ax) / (bx - ax) * Math.PI) * 6);
      P.px(x, ry + sag, R[(x >> 1) % 3 === 0 ? 0 : 1]); P.px(x, ry + sag + 1, R[2]); P.px(x, ry + sag + 2, R[4]);
    }
  };
  if (withSides) for (const sx of [ROPE.x0, ROPE.x1]) for (let yy = ROPE.back - 16; yy < y - 16; yy++) {
    const b = Math.round(Math.sin((yy - (ROPE.back - 16)) / (y - ROPE.back) * Math.PI) * 5);
    P.px(sx, yy + b, R[1]); P.px(sx + 1, yy + b, R[2]); P.px(sx + 2, yy + b, R[4]);
  }
  for (let i = 0; i + 1 < posts.length; i++) rope(posts[i], posts[i + 1], y - 16);
  for (const px of posts) {
    P.skugga(px + 2, y + 1, 5, 1.8, 0.3);
    P.rect(px - 2, y - 2, 7, 2, G[1]); P.hl(px - 2, y - 2, 7, G[0]); P.hl(px - 3, y, 9, G[3]);
    P.rect(px, y - 17, 3, 15, G[1]); P.vl(px, y - 17, 15, G[0]); P.vl(px + 2, y - 17, 15, G[3]);
    P.rect(px - 1, y - 21, 5, 4, G[1]); P.hl(px, y - 22, 3, G[1]); P.rect(px, y - 21, 2, 1, LJUS); P.hl(px - 1, y - 18, 5, G[3]);
  }
  return { img: P.flush(), x: x0, y: top };
}

// ---------- Beställnings- och utlämningsdisk ----------
export function makeCounter(theme, art = null, year = 1990, items = {}) {
  const OX = 280, OY = 60, P = new Pix(232, 92, OX, OY);
  const r = rampAv(blanda(hex(theme && theme.counter, 0x9e1b22), 0xc8402c, 0.35)), { x0, x1, top, front, base } = COUNTER, w = x1 - x0, sp = COUNTER.split;
  // bänkskiva i ljus ek med rundad framkant
  P.rect(x0, top, w, front - top, M.ek[1]); P.hl(x0, top, w, M.ek[3]); P.hl(x0, top + 1, w, M.ek[2]);
  for (let y = top + 3; y < front - 3; y += 3) for (let x = x0 + 6 + Math.floor(hash(y, 1, 41) * 20); x < x1 - 20; x += 34 + Math.floor(hash(x, y, 42) * 24)) P.hl(x, y, 16, M.ek[2]);
  P.rect(x0, front - 3, w, 2, M.ek[0]); P.hl(x0, front - 1, w, M.ek[3]); P.vl(x0, top, front - top, M.ek[0]);
  // front: lackade speglar med mässingslist
  P.rect(x0, front, w, base - 3 - front, r[1]); P.rect(x0, front, w, 2, r[3]);
  for (let x = x0; x < x1; x += 20) { P.vl(x, front + 1, base - front - 6, r[3]); P.vl(x + 1, front + 2, base - front - 7, r[0]); P.rect(x + 4, front + 4, 13, base - front - 12, r[2]); P.hl(x + 4, front + 4, 13, r[3]); P.hl(x + 5, base - 9, 13, r[0]); }
  P.hl(x0, base - 6, w, M.massing[0]); P.hl(x0, base - 5, w, M.massing[2]); P.hl(x0, base - 4, w, M.massing[4]);
  P.rect(x0 + 1, base - 3, w - 1, 3, M.svart[3]);
  // mellanstolpe
  P.rect(sp - 1, front, 4, base - 3 - front, M.ek[1]); P.vl(sp - 1, front, base - 3 - front, M.ek[0]); P.vl(sp + 2, front, base - 3 - front, M.ek[3]);
  // skyltar
  const plate = (label, cx, k) => {
    const pw = textW(BIG, label) + 12, px = Math.round(cx - pw / 2), py = front + 2;
    P.rect(px, py + 13, pw, 1, r[4]); P.rect(px, py, pw, 13, k[3]); P.box(px, py, pw, 13, M.massing[2]); P.hl(px, py, pw, M.massing[0]); P.hl(px + 1, py + 11, pw - 2, k[1]);
    text(P, BIG, label, px + 6, py + 3, LJUS);
  };
  const flip = QUEUE[0][0] > sp;   // hamburgerbaren: kön till höger, luckan till vänster
  plate($t('BESTÄLL'), flip ? (sp + x1) / 2 : 360, M.orange);
  plate($t('UTLÄMNING'), flip ? 343 : (sp + x1) / 2, M.gron);
  // saker på disken – verksamhetens egna, annars datorbutikens
  if (art?.counterItems) art.counterItems(P, COUNTER, year, items);
  else {
    // kassaskärm mot kunden
    P.rect(303, 123, 15, 3, M.svart[2]); P.hl(303, 123, 15, M.svart[0]); P.rect(309, 117, 3, 6, M.svart[1]);
    P.rect(300, 103, 20, 14, M.svart[2]); P.hl(300, 103, 20, M.svart[0]); P.vl(300, 103, 14, M.svart[1]); P.rect(302, 105, 16, 10, M.bla[2]); P.rect(302, 105, 16, 4, M.bla[1]); P.hl(302, 105, 16, M.bla[0]);
    P.hl(304, 107, 7, LJUS); P.hl(304, 109, 10, M.bla[0]); P.rect(304, 111, 5, 2, M.gron[1]); P.rect(311, 111, 5, 2, M.gul[1]);
    // kortläsare
    P.rect(324, 116, 7, 10, M.svart[2]); P.vl(324, 116, 10, M.svart[0]); P.rect(325, 117, 5, 3, M.gron[0]); for (const y of [121, 123]) for (const x of [325, 327, 329]) P.px(x, y, M.stal[1]);
    // kvittoskrivare
    P.rect(360, 115, 14, 10, M.beige[1]); P.hl(360, 115, 14, M.beige[0]); P.rect(372, 116, 2, 9, M.beige[3]); P.hl(360, 124, 14, M.beige[3]); P.rect(363, 109, 8, 7, LJUS); P.vl(370, 109, 7, M.papper[2]); P.hl(364, 111, 5, M.papper[3]); P.hl(364, 113, 4, M.papper[3]); P.px(370, 120, 0x68bc58);
    // demodator (glassida med fläktar – ljus läggs på dynamiskt)
    P.rect(377, 91, 18, 34, M.svart[2]); P.hl(377, 91, 18, M.svart[0]); P.vl(377, 91, 34, M.svart[1]); P.vl(394, 92, 33, M.svart[4]); P.rect(380, 94, 12, 28, 0x1c1628); P.rect(378, 125, 16, 1, M.ek[4]);
    // succulent
    P.rect(491, 119, 10, 6, M.lera[1]); P.hl(491, 119, 10, M.lera[0]); P.vl(500, 119, 6, M.lera[3]); P.hl(492, 125, 8, M.ek[3]);
    for (const [dx, dy, t] of [[0, -4, 1], [3, -6, 1], [6, -4, 2], [2, -3, 2], [5, -2, 2]]) { P.rect(492 + dx, 119 + dy, 3, 4, M.lov[t]); P.px(492 + dx, 119 + dy, M.lov[0]); }
  }
  // ringklocka
  P.rect(409, 122, 12, 2, M.valnot[2]); P.hl(409, 122, 12, M.valnot[0]); P.rect(411, 117, 8, 5, M.massing[1]); P.hl(412, 116, 6, M.massing[1]); P.rect(412, 117, 2, 2, M.massing[0]); P.vl(418, 118, 4, M.massing[3]); P.hl(411, 121, 8, M.massing[2]); P.rect(414, 114, 2, 2, M.massing[2]);
  return { img: P.flush(), x: OX, y: OY };
}

// Bänk längs väggen bakom disken
export function makeBackCabinet() {
  const OX = 298, OY = 52, P = new Pix(150, 46, OX, OY), x0 = 300, w = 144, top = 76, fr = 84, base = 96;
  tra(P, x0, top, w, fr - top, M.ek, 8); P.hl(x0, fr - 2, w, M.ek[0]);
  luckor(P, x0, fr, w, base - fr, M.valnot, 4); P.hl(x0, fr, w, M.valnot[4]);
  // skrivare
  P.rect(303, 66, 24, 10, M.beige[1]); P.hl(303, 66, 24, M.beige[0]); P.rect(325, 67, 2, 9, M.beige[3]); P.rect(306, 62, 17, 4, M.papper[0]); P.hl(307, 64, 12, M.papper[3]); P.rect(306, 71, 14, 2, M.svart[2]); P.px(323, 69, 0x68bc58); P.hl(303, 76, 24, M.ek[4]);
  kartong(P, 409, 67, 17, 10); kartong(P, 428, 69, 14, 8, M.rod);
  // verktygslåda
  P.rect(383, 67, 21, 9, M.rod[1]); P.hl(383, 67, 21, M.rod[0]); P.hl(383, 71, 21, M.rod[3]); P.hl(383, 75, 21, M.rod[3]); P.rect(389, 64, 9, 1, M.svart[1]); P.vl(389, 64, 3, M.svart[1]); P.vl(397, 64, 3, M.svart[1]); P.rect(392, 70, 3, 3, M.massing[1]); P.hl(383, 76, 21, M.ek[4]);
  // kaffemugg och en rulle kabel
  P.rect(360, 70, 5, 6, M.papper[0]); P.vl(364, 70, 6, M.papper[2]); P.px(365, 72, M.papper[1]); P.px(365, 73, M.papper[1]); P.hl(361, 70, 3, M.valnot[3]); P.hl(360, 73, 5, M.turkos[1]);
  P.oval(344.5, 73, 5.5, 3.4, M.bla[3]); P.oval(344, 72.3, 4.6, 2.6, M.bla[1]); P.oval(344.5, 73, 1.8, 1, M.bla[4]);
  return { img: P.flush(), x: OX, y: OY, sort: base };
}

// ---------- Väntrum ----------
// stoppad dyna: ljus överdel, platt bas, mörk underdel och rundade hörn
function dyna(P, x, y, w, h, r) {
  P.rect(x, y, w, h, r[1]); P.hl(x + 1, y, w - 2, r[0]); P.rect(x + 1, y + 1, Math.max(2, w - 4), 2, blanda(r[0], r[1], 0.5)); P.rect(x, y + h - 2, w, 2, r[2]); P.hl(x, y + h - 1, w, r[3]); P.vl(x, y + 1, h - 2, r[0]); P.vl(x + w - 1, y + 1, h - 2, r[3]);
  for (const cx of [x, x + w - 1]) P.px(cx, y, r[3]);
}
function soffa(P, x0, x1, base, n, r) {
  const a = 9, i0 = x0 + a, iw = x1 - x0 - a * 2;
  P.skugga((x0 + x1) / 2 + 2, base, (x1 - x0) / 2, 2, 0.25);
  for (const lx of [x0 + 3, x1 - 6]) { P.rect(lx, base - 3, 3, 3, M.valnot[2]); P.vl(lx, base - 3, 3, M.valnot[0]); }
  P.rect(x0 + 2, base - 41, x1 - x0 - 4, 36, r[2]); P.hl(x0 + 4, base - 42, x1 - x0 - 8, r[1]);
  for (let i = 0; i < n; i++) {
    const a0 = Math.round(i0 + i * iw / n), b0 = Math.round(i0 + (i + 1) * iw / n);
    dyna(P, a0, base - 40, b0 - a0, 21, r); P.px((a0 + b0) >> 1, base - 30, r[3]); P.px(((a0 + b0) >> 1) - 1, base - 31, r[0]);
    dyna(P, a0, base - 19, b0 - a0, 10, r);
  }
  P.rect(i0, base - 9, iw, 5, r[2]); P.hl(i0, base - 5, iw, r[4]);
  for (const ax of [x0, x1 - a]) { dyna(P, ax, base - 28, a, 24, r); P.rect(ax + 2, base - 24, a - 4, 16, r[2], 0.5); }
}
const kudde = (P, x, y, r) => { P.rect(x, y, 12, 11, r[1]); P.hl(x + 1, y, 10, r[0]); P.vl(x, y + 1, 9, r[0]); P.vl(x + 11, y + 1, 10, r[2]); P.hl(x, y + 10, 12, r[3]); P.rect(x + 4, y + 4, 4, 3, r[0]); };
export function makeSofa() {
  const { x0, x1, base } = SOFA, OX = x0 - 2, OY = base - 48, P = new Pix(x1 - x0 + 4, 50, OX, OY);
  soffa(P, x0, x1, base, 3, M.turkos);
  kudde(P, x0 + 12, base - 31, M.gul); kudde(P, x1 - 26, base - 30, M.orange);
  return { img: P.kant().flush(), x: OX, y: OY, sort: base };
}
export function makeArmchair() {
  const { x0, x1, base } = ARMCHAIR, OX = x0 - 2, OY = base - 44, P = new Pix(x1 - x0 + 4, 46, OX, OY);
  soffa(P, x0, x1, base, 1, M.orange);
  return { img: P.kant().flush(), x: OX, y: OY, sort: base };
}
export function makeTable() {
  const { x0, x1, base } = TABLE, w = x1 - x0, OX = x0 - 2, OY = base - 30, P = new Pix(w + 4, 32, OX, OY);
  P.skugga((x0 + x1) / 2 + 2, base, w / 2, 1.8, 0.25);
  for (const lx of [x0 + 2, x1 - 5]) { P.rect(lx, base - 6, 3, 6, M.tra[2]); P.vl(lx, base - 6, 6, M.tra[0]); }
  tra(P, x0, base - 17, w, 10, M.tra, 9); P.rect(x0, base - 8, w, 3, M.tra[2]); P.hl(x0, base - 8, w, M.tra[0]); P.hl(x0, base - 6, w, M.tra[4]);
  // tidningar
  P.rect(x0 + 4, base - 15, 14, 7, M.papper[1]); P.rect(x0 + 5, base - 14, 12, 3, M.bla[1]); P.hl(x0 + 5, base - 10, 9, M.papper[3]);
  P.rect(x0 + 11, base - 17, 13, 8, M.papper[0]); P.rect(x0 + 11, base - 17, 13, 5, M.rod[1]); P.hl(x0 + 11, base - 17, 13, M.rod[0]); P.hl(x0 + 11, base - 9, 13, M.tra[3]); text(P, SMALL, 'PC', x0 + 13, base - 17, LJUS); P.hl(x0 + 13, base - 11, 8, M.papper[3]);
  // kaffekopp + kaktus
  P.rect(x1 - 18, base - 16, 6, 5, M.papper[0]); P.vl(x1 - 13, base - 16, 5, M.papper[2]); P.px(x1 - 12, base - 15, M.papper[1]); P.hl(x1 - 17, base - 16, 4, M.valnot[2]); P.hl(x1 - 19, base - 11, 8, M.papper[2]);
  P.rect(x1 - 8, base - 14, 6, 5, M.lera[1]); P.hl(x1 - 8, base - 14, 6, M.lera[0]); P.vl(x1 - 3, base - 13, 4, M.lera[3]); P.rect(x1 - 7, base - 21, 4, 7, M.lov[1]); P.vl(x1 - 7, base - 21, 7, M.lov[0]); P.vl(x1 - 4, base - 20, 6, M.lov[2]); P.rect(x1 - 6, base - 23, 2, 2, 0xf4889c);
  return { img: P.flush(), x: OX, y: OY, sort: base };
}

export function makePlant(x, y) {
  const w = 34, h = 50, OX = x - 17, OY = y - 49, P = new Pix(w, h, OX, OY), K = M.lera, L = M.lov;
  // stora, delade blad runt en stam: varje blad har ljus överkant, mittnerv och mörk undersida
  for (let i = 0; i < 26; i++) P.px(x + (i > 12 ? 1 : 0), y - 14 - i, L[3]);
  const blad = (cx, cy, rx, ry, dir, t) => {
    for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) {
      if ((xx / rx) ** 2 + (yy / ry) ** 2 > 1) continue;
      const snitt = Math.abs(xx) > rx * 0.45 && (yy + dir * xx + 30) % 5 === 0;
      if (snitt) continue;
      P.px(cx + xx, cy + yy, yy > ry * 0.45 ? L[t + 1] : yy < -ry * 0.35 && xx * dir < rx * 0.5 ? L[Math.max(0, t - 1)] : L[t]);
    }
    for (let i = -rx + 2; i < rx - 1; i++) P.px(cx + i, cy + Math.round(i * 0.25 * dir), L[Math.max(0, t - 1)]);
  };
  for (const b of [[-9, -20, 7, 5, -1, 2], [9, -19, 7, 5, 1, 2], [-8, -30, 8, 6, -1, 2], [8, -29, 8, 6, 1, 2], [0, -24, 8, 6, 1, 1], [-5, -39, 8, 6, -1, 1], [6, -40, 8, 6, 1, 1]]) blad(x + b[0], y + b[1], ...b.slice(2));
  // terrakottakruka
  for (let j = 0; j < 10; j++) { const k = j >> 2; P.hl(x - 7 + k, y - 10 + j, 15 - k * 2, K[1]); P.hl(x - 7 + k, y - 10 + j, 3, K[0]); P.hl(x + 5 - k, y - 10 + j, 3, K[2]); }
  P.rect(x - 9, y - 14, 19, 4, K[1]); P.hl(x - 9, y - 14, 19, K[0]); P.hl(x - 9, y - 11, 19, K[3]); P.hl(x - 7, y - 14, 15, M.valnot[3]); P.hl(x - 5, y - 1, 11, K[3]);
  return { img: P.kant().flush(), x: OX, y: OY, sort: y };
}

export function makeGate(x) {
  const OX = x - 4, OY = 70, P = new Pix(9, 36, OX, OY), y1 = 104, r = M.stal;
  P.rect(x - 2, 76, 5, y1 - 79, 0xe4f4f8, 0.62); P.vl(x - 2, 76, y1 - 79, 0xffffff, 0.8); P.vl(x + 1, 78, y1 - 83, r[2], 0.7);
  P.rect(x - 3, y1 - 4, 7, 4, r[2]); P.hl(x - 3, y1 - 4, 7, r[0]); P.hl(x - 3, y1 - 1, 7, r[4]);
  P.rect(x - 3, 72, 7, 4, r[2]); P.hl(x - 3, 72, 7, r[0]); P.hl(x - 3, 75, 7, r[4]); P.rect(x, 73, 2, 1, M.turkos[0]);
  return { img: P.flush(), x: OX, y: OY, sort: y1 };
}

// liten bil i sidovy (höger); speglas vid behov
export function makeCar(color, kind = 0) {
  const P = new Pix(30, 14), r = rampAv(blanda(color, 0xe09060, 0.12)), glas = 0x4c7a9c;
  if (kind === 1) { // skåpbil
    P.rect(1, 1, 24, 10, r[1]); P.rect(25, 4, 3, 7, r[1]); P.hl(1, 1, 24, r[0]); P.hl(1, 8, 27, r[2]); P.rect(1, 9, 27, 2, r[2]); P.rect(20, 3, 6, 4, glas); P.hl(20, 3, 6, 0xb4e0ec); P.vl(18, 2, 8, r[2]); P.rect(5, 4, 9, 3, r[0]);
  } else {
    P.rect(2, 6, 26, 5, r[1]); P.hl(2, 6, 26, r[0]); P.rect(7, 2, 14, 4, r[1]); P.hl(8, 1, 12, r[0]); P.px(21, 5, r[1]); P.px(6, 5, r[1]);
    P.rect(8, 3, 5, 3, glas); P.rect(15, 3, 5, 3, glas); P.hl(8, 3, 5, 0xb4e0ec); P.hl(15, 3, 5, 0xb4e0ec);
    P.rect(2, 9, 26, 2, r[2]); P.vl(14, 6, 4, r[2]); P.rect(26, 7, 2, 1, 0xfff2ac); P.rect(2, 7, 1, 2, M.rod[1]);
  }
  P.kant();
  for (const wx of [7, 22]) { P.rect(wx - 2, 9, 5, 5, M.svart[3]); P.rect(wx - 1, 10, 3, 3, M.stal[2]); P.px(wx - 1, 10, M.stal[0]); }
  return P.flush();
}

// ---------- Möbler och prylar som beror på lokalen (floor-plans.js) ----------
// träbänk (Gatuplan har ingen soffa)
export function makeBench(b) {
  const w = b.x1 - b.x0, H = 24, P = new Pix(w, H);
  P.skugga(w / 2, H - 2, w / 2 - 1, 2, 0.25);
  for (const x of [4, w - 8]) { P.rect(x, 3, 3, 20, M.svart[2]); P.vl(x, 3, 20, M.svart[0]); }
  tra(P, 1, 1, w - 2, 5, M.tra, 1); tra(P, 1, 7, w - 2, 4, M.tra, 2); tra(P, 1, 13, w - 2, 6, M.tra, 3); P.hl(1, 18, w - 2, M.tra[4]);
  return { img: P.flush(), x: b.x0, y: b.base - H, sort: b.base };
}
// lådor, tunna, papperskorg, golvskylt, pelare
export function makeProp(p) {
  const w = p.x1 - p.x0, d = p.y1 - p.y0;
  let P, H;
  if (p.kind === 'crates') { H = d + 22; P = new Pix(w, H); kartong(P, 0, H - 22, w, 22); kartong(P, 3, H - 40, w - 12, 18, M.rod); kartong(P, 8, H - 46, w - 20, 7); P.kant(); }
  else if (p.kind === 'barrel') {
    H = d + 12; P = new Pix(w, H); const r = M.bla;
    P.rect(1, 3, w - 2, H - 4, r[1]); P.rect(1, 3, 3, H - 4, r[0]); P.rect(w - 6, 3, 5, H - 4, r[2]); P.oval(w / 2, 3.5, w / 2 - 1, 3, r[0]); P.oval(w / 2, 3.5, w / 2 - 3, 1.8, r[2]);
    for (const y of [9, H - 9]) { P.hl(1, y, w - 2, r[3]); P.hl(1, y + 1, w - 2, r[0]); } P.rect(5, 12, w - 10, 7, M.gul[1]); P.hl(5, 12, w - 10, M.gul[0]); P.kant();
  } else if (p.kind === 'bin') {
    H = d + 10; P = new Pix(w, H); const r = M.stal;
    P.rect(1, 3, w - 2, H - 3, r[2]); P.rect(1, 3, 2, H - 3, r[1]); P.rect(w - 4, 3, 3, H - 3, r[3]); for (let x = 4; x < w - 4; x += 3) P.vl(x, 6, H - 9, r[3]); P.rect(0, 1, w, 3, r[1]); P.hl(0, 1, w, r[0]); P.hl(0, 3, w, r[4]); P.rect((w >> 1) - 3, 0, 5, 2, M.papper[0]); P.kant();
  } else if (p.kind === 'stand') {
    const t = $t('REA'), sw = Math.max(w + 4, textW(SMALL, t) + 6), e = (sw - w - 4) >> 1; H = d + 26; P = new Pix(sw + 2, H);
    for (const x of [2 + e, w + 1 + e]) { P.rect(x, 22, 3, H - 22, M.tra[2]); P.vl(x, 22, H - 22, M.tra[0]); }
    P.rect(1, 6, sw, 18, M.papper[1]); P.rect(1, 6, sw, 5, M.rod[1]); P.hl(1, 6, sw, M.rod[0]); P.hl(1, 11, sw, M.rod[3]); P.box(1, 6, sw, 18, M.rod[3]); text(P, SMALL, t, 1 + ((sw - textW(SMALL, t)) >> 1), 15, M.rod[2]);
    return { img: P.flush(), x: p.x0 - 3 - e, y: p.y1 - H, sort: p.y1 };
  } else if (p.kind === 'verkstad') return makeVerkstad(p);
  else if (p.kind === 'pillar') { H = p.y1 - 7; P = new Pix(w, H); P.rect(0, 0, w, H, M.papper[1]); P.rect(0, 0, 3, H, M.papper[0]); P.rect(w - 4, 0, 4, H, M.papper[2]); P.block(0, 0, w, 5, M.massing); P.block(0, H - 7, w, 7, M.massing); return { img: P.flush(), x: p.x0, y: 7, sort: p.y1 }; }
  else { H = d + 10; P = new Pix(w, H); kartong(P, 0, 0, w, H); }
  return { img: P.flush(), x: p.x0, y: p.y1 - H, sort: p.y1 };
}

// verkstadsavdelningen i Varuhuset och uppåt: två arbetsbänkar (en med en dator på, en med en konsol och en tv)
// bakom en låg disk med skylten VERKSTAD
function makeVerkstad(p) {
  const w = p.x1 - p.x0, H = (p.y1 - p.y0) + 34, P = new Pix(w, H), top = H - 22;
  P.rect(4, 0, w - 8, 11, M.svart[2]); P.box(4, 0, w - 8, 11, M.massing[2]); P.hl(4, 0, w - 8, M.massing[0]);
  const label = $t('VERKSTAD'), F = textW(BIG, label) <= w - 30 ? BIG : SMALL; text(P, F, label, Math.round((w - textW(F, label)) / 2), F === BIG ? 2 : 3, M.gul[1]);
  for (const x of [8, w - 11]) { P.rect(x, 4, 3, 3, M.gron[1]); P.px(x, 4, M.gron[0]); }
  const bw = Math.floor((w - 12) / 2);
  for (let b = 0; b < 2; b++) {
    const x0 = 4 + b * (bw + 4);
    // verktygstavla bakom bänken
    tra(P, x0 + 2, 12, bw - 4, top - 12, M.ek, b + 3); P.box(x0 + 2, 12, bw - 4, top - 12, M.ek[3]);
    P.rect(x0 + 7, 15, 3, 4, M.rod[1]); P.px(x0 + 7, 15, M.rod[0]); P.vl(x0 + 8, 19, 6, M.stal[2]);                                     // skruvmejsel
    P.rect(x0 + 13, 15, 2, 3, M.stal[1]); P.rect(x0 + 16, 15, 2, 3, M.stal[2]); P.rect(x0 + 14, 18, 3, 1, M.stal[3]); P.rect(x0 + 13, 19, 2, 5, M.bla[1]); P.rect(x0 + 16, 19, 2, 5, M.bla[2]);   // tång
    P.rect(x0 + bw - 15, 15, 9, 8, M.gul[1]); P.hl(x0 + bw - 15, 15, 9, M.gul[0]); P.hl(x0 + bw - 15, 22, 9, M.gul[3]); P.rect(x0 + bw - 13, 17, 5, 2, M.gron[4]); P.px(x0 + bw - 11, 20, M.svart[2]);   // multimeter
    // bänkskiva och ben
    for (const x of [x0 + 2, x0 + bw - 5]) { P.rect(x, top + 5, 3, 13, M.stal[3]); P.vl(x, top + 5, 13, M.stal[1]); }
    tra(P, x0, top, bw, 6, M.tra, b + 7); P.hl(x0, top + 5, bw, M.tra[4]);
    if (b === 0) {
      // öppen datorlåda på bänken och en testskärm
      P.rect(x0 + 8, top - 14, 17, 14, M.beige[1]); P.hl(x0 + 8, top - 14, 17, M.beige[0]); P.vl(x0 + 24, top - 13, 13, M.beige[3]); P.rect(x0 + 10, top - 12, 13, 10, M.gron[3]); P.rect(x0 + 12, top - 10, 4, 4, M.stal[1]); P.rect(x0 + 18, top - 11, 2, 7, M.bla[1]); P.rect(x0 + 21, top - 11, 1, 7, M.gul[1]); P.hl(x0 + 11, top - 4, 6, M.massing[1]);
      P.rect(x0 + 29, top - 11, 16, 11, M.svart[2]); P.hl(x0 + 29, top - 11, 16, M.svart[0]); P.rect(x0 + 31, top - 9, 12, 7, M.gron[4]); P.hl(x0 + 32, top - 7, 7, M.gron[0]); P.hl(x0 + 32, top - 5, 5, M.gron[1]);
    } else {
      // konsol och tv
      P.rect(x0 + 6, top - 5, 17, 5, M.stal[1]); P.hl(x0 + 6, top - 5, 17, M.stal[0]); P.hl(x0 + 6, top - 1, 17, M.stal[3]); P.px(x0 + 20, top - 3, M.rod[1]); P.hl(x0 + 8, top - 3, 7, M.stal[3]);
      tjockTv(P, x0 + 26, top - 16, 20, 16, M.svart); P.rect(x0 + 28, top - 14, 16, 11, M.bla[2]); P.rect(x0 + 28, top - 14, 16, 4, M.bla[1]); P.rect(x0 + 28, top - 6, 16, 3, M.gron[1]); P.rect(x0 + 33, top - 10, 3, 4, M.rod[1]);
    }
  }
  // låg disk framför bänkarna
  const dy = H - 9, r = M.rod;
  P.rect(0, dy, w, 9, r[1]); P.rect(0, dy, w, 2, M.ek[0]); P.hl(0, dy + 2, w, M.ek[3]); P.hl(0, H - 2, w, r[3]); P.hl(0, H - 1, w, r[4]);
  for (let x = 6; x < w - 14; x += 24) { P.rect(x, dy + 4, 14, 2, M.gul[1]); P.hl(x, dy + 5, 14, M.gul[2]); }
  return { img: P.flush(), x: p.x0, y: p.y1 - H, sort: p.y1 };
}

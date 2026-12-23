// Statisk bakgrund för butiksgolvet: gatan utanför fönstren och själva rummet
// (golv, väggar, fönster, dörrkarmar, vägghyllor, affisch, klocka, verkstadsdörr).
// Ritas en gång till offscreen-canvasar.
import { Pix, hex, hash, SMALL, textW, text } from './floor-pix.js';
import { M, INK, blanda, rampAv } from './farg.js';
import { FW, FH, WALL_Y, DOOR, SLOTS, SLOT_DEPTH, HERO, ROPE, SOFA, TABLE, ARMCHAIR, COUNTER, QUEUE, PICKUP, BENCH } from './floor-layout.js';
import { $t } from './i18n.js';
import { mastarpokal } from './utmaning.js';

export const WIN = [[12, 18, 87, 71], [96, 18, 171, 71]]; // glas [x0, y0, x1, y1)
export const TRANSOM = [DOOR.x0, 12, DOOR.x1, 22];
export const DOOR_OPEN = [DOOR.x0, 26, DOOR.x1, WALL_Y];
export const STREET_W = 252;
export const NEON_BOX = [294, 9, 448, 34];
export const SHELF = { x0: 256, x1: 332, boards: [50, 74] };
export const POSTER = [338, 36, 366, 70];
export const CLOCK = [382, 46, 8];
export const TV = [398, 34, 444, 62];
export const SPOT_X = [52, 132, 214, 318, 420, 478];

const T = (theme, k, fb) => hex(theme && theme[k], fb);

// ---------- Gatan ----------
const HUS = [
  // x0, x1, takfot, ramp, sort, markisfärg
  [0, 40, 13, M.lera, 'tegel', M.gron], [40, 84, 20, M.beige, 'puts', M.rod], [84, 122, 9, M.turkos, 'puts', M.orange],
  [122, 170, 16, M.gul, 'puts', M.rod], [170, 208, 11, M.lila, 'puts', M.turkos], [208, 252, 18, M.lera, 'tegel', M.bla],
];
export function paintStreet(opts = {}) {
  const P = new Pix(STREET_W, WALL_Y);
  // himlen i breda, platta band
  [0x7cc0ec, 0x92cef0, 0xaedcf2, 0xcae8f0, 0xe6f0e4].forEach((c, i) => P.rect(0, i * 10, STREET_W, 14, c));
  for (const [x0, x1, top, r0, kind, mk] of HUS) {
    const r = r0.map((c, i) => blanda(c, 0xf4dcc0, i < 2 ? 0.22 : 0.16)), w = x1 - x0;   // lite luftdis över gatan
    P.rect(x0, top, w, 54 - top, r[1]);
    if (kind === 'tegel') for (let y = top + 4; y < 40; y += 3) { P.hl(x0, y, w, r[2], 0.55); for (let x = x0 + (Math.floor(y / 3) & 1) * 3; x < x1; x += 6) P.px(x, y + 1, r[2], 0.6); }
    P.vl(x0, top, 54 - top, r[0]); P.rect(x1 - 2, top, 2, 54 - top, r[2]);
    // takfot
    P.rect(x0 - 1, top - 1, w + 2, 2, r[0]); P.hl(x0 - 1, top + 1, w + 2, r[2]); P.hl(x0, top + 2, w, r[2], 0.5);
    // fönster med karm, två tonade rutor och bräda
    for (let wy = top + 5; wy < 34; wy += 11) for (let wx = x0 + 4; wx + 6 < x1 - 2; wx += 9) {
      const tant = hash(wx, wy, 9) > 0.66;
      P.rect(wx - 1, wy - 1, 7, 8, M.papper[1]); P.vl(wx + 5, wy, 7, M.papper[3]);
      P.rect(wx, wy, 5, 6, tant ? 0xffd888 : 0x4c7a9c); P.rect(wx, wy, 5, 2, tant ? 0xfff0b8 : 0x8cc4dc); P.vl(wx + 2, wy, 6, M.papper[2]);
      P.hl(wx - 2, wy + 7, 9, r[3], 0.7); P.hl(wx - 1, wy + 6, 7, M.papper[0]);
    }
    // butik i bottenplan: skyltfönster, dörr och randig markis med bågkant
    P.rect(x0 + 2, 42, w - 4, 12, M.valnot[2]); P.rect(x0 + 4, 45, w - 16, 7, 0x3c6480); P.rect(x0 + 4, 45, w - 16, 2, 0x7cb4cc); P.rect(x0 + 6, 48, 3, 4, 0xffd888); P.rect(x0 + 12, 49, 4, 3, mk[1]);
    P.rect(x1 - 10, 44, 6, 10, M.valnot[3]); P.rect(x1 - 9, 45, 4, 5, 0x7cb4cc); P.px(x1 - 6, 51, M.massing[1]);
    for (let x = x0 + 1; x < x1 - 1; x++) {
      const vit = ((x - x0 - 1) >> 2) % 2 === 0, c = vit ? M.papper : mk, k = (x - x0 - 1) % 4;
      P.px(x, 38, c[0]); P.rect(x, 39, 1, 3, c[1]); P.px(x, 42, c[2]); if (k === 1 || k === 2) P.px(x, 43, c[2]);
    }
    P.hl(x0 + 2, 44, w - 4, INK, 0.35);
  }
  // träd: stam, tre rundade kronlager och ljusa bladtofsar
  for (const tx of [30, 150, 230]) {
    P.rect(tx - 1, 38, 3, 16, M.valnot[2]); P.vl(tx - 1, 38, 16, M.valnot[1]); P.vl(tx + 1, 38, 16, M.valnot[3]);
    P.oval(tx + 1, 32, 12, 11, M.lov[3]); P.oval(tx, 30, 11.5, 11, M.lov[2]); P.oval(tx - 2, 27, 8.5, 8, M.lov[1]); P.oval(tx - 5, 24, 4, 3.4, M.lov[0]);
    for (const [dx, dy, t] of [[5, 34, 1], [-8, 34, 1], [7, 27, 1], [1, 21, 0], [2, 29, 0], [-1, 38, 3], [8, 38, 3]]) { P.hl(tx + dx - 1, dy, 3, M.lov[t]); P.px(tx + dx, dy - 1, M.lov[t]); }
  }
  // vägen: trottoarkant på andra sidan, asfalt i två toner och streckad mittlinje
  P.rect(0, 52, STREET_W, 2, M.sten[1]); P.hl(0, 54, STREET_W, M.sten[3]);
  P.rect(0, 55, STREET_W, 11, 0x5e5866); P.rect(0, 55, STREET_W, 2, 0x4e4858); P.hl(0, 65, STREET_W, 0x6e6874);
  for (let x = 0; x < STREET_W; x += 18) { P.rect(x, 59, 10, 1, M.papper[1]); P.hl(x, 60, 10, 0x4e4858); }
  P.rect(196, 61, 8, 2, 0x4a4454); P.hl(196, 61, 8, 0x746e7a);
  // trottoaren (här går kunderna): stora plattor
  P.hl(0, 66, STREET_W, M.sten[0]); P.hl(0, 67, STREET_W, M.sten[3]);
  P.rect(0, 68, STREET_W, WALL_Y - 68, M.sten[1]);
  for (let rad = 0; rad < 3; rad++) for (let x = -7; x < STREET_W; x += 21) {
    const px = x + rad * 9, y = 68 + rad * 6, t = hash(x, rad, 8);
    if (t > 0.7) P.rect(px, y, 20, 5, M.sten[0], 0.4); else if (t < 0.25) P.rect(px, y, 20, 5, M.sten[2], 0.35);
    P.hl(px, y, 20, M.sten[0], 0.7); P.vl(px + 20, y, 6, M.sten[2]); P.hl(px, y + 5, 21, M.sten[2]);
  }
  for (const tx of [30, 150, 230]) P.skugga(tx + 4, 70, 11, 2, 0.16);
  // gatlykta
  P.rect(118, 26, 2, 42, M.svart[2]); P.vl(118, 26, 42, M.svart[0]); P.rect(116, 65, 6, 3, M.svart[2]); P.hl(116, 65, 6, M.svart[0]);
  P.rect(115, 21, 8, 2, M.svart[2]); P.hl(116, 20, 6, M.svart[1]); P.rect(116, 23, 6, 4, 0xffe8a0); P.hl(116, 23, 6, 0xfff8dc); P.hl(115, 27, 8, M.svart[2]);
  // trottoarskylt utanför dörren (prylen "trottoarskylt")
  if (opts.items?.askylt) {
    P.skugga(149, 79, 9, 2, 0.25);
    P.block(141, 60, 15, 16, M.tra); P.rect(142, 61, 13, 12, 0x2c4438); P.hl(142, 61, 13, 0x1e322a);
    text(P, SMALL, $t('NYHET'), 142, 62, 0xfff8ec); P.hl(143, 69, 11, 0xf8d458); P.hl(144, 71, 8, 0xa4ecdc);
    P.rect(141, 76, 2, 3, M.tra[3]); P.rect(154, 76, 2, 3, M.tra[3]);
  }
  return P.flush();
}

// moln som driver (ritas förskjutet och upprepat): runda bullar med platt, varm undersida
export function paintClouds() {
  const P = new Pix(STREET_W, 30);
  for (const [x, y, s] of [[30, 16, 1], [140, 12, 0.85], [212, 19, 0.7]]) {
    for (const [c, dy] of [[0xc8dcea, 1], [0xfff8ec, 0]]) for (const [dx, oy, rx, ry] of [[-13, 0, 8, 4.5], [-3, -4, 9, 7], [8, -1, 8, 5.5], [16, 1, 6, 3.5]]) {
      const cy = y + oy * s + dy;
      for (let yy = Math.floor(cy - ry * s); yy <= y + 2 + dy; yy++) for (let xx = Math.floor(x + dx * s - rx * s); xx <= x + dx * s + rx * s; xx++) if (((xx + 0.5 - x - dx * s) / (rx * s)) ** 2 + ((yy + 0.5 - cy) / (ry * s)) ** 2 <= 1) P.px(xx, yy, c);
    }
  }
  return P.flush();
}

// guldskylten i skyltfönstret (köpet Supporter i appen, core/kop.js → fit.items.guldskylt) – ritas sist, ovanpå
// brädorna i Källarhålan
function paintGuldskylt(P) {
  const x0 = 20, y0 = 57, w = 60, h = 11, G = M.massing;
  P.rect(x0, y0, w, h, G[1]); P.rect(x0 + 1, y0 + 1, w - 2, 3, G[0]); P.rect(x0 + 1, y0 + h - 3, w - 2, 2, G[2]); P.box(x0, y0, w, h, G[4]);
  const t = 'SUPPORTER', tw = textW(SMALL, t);
  text(P, SMALL, t, Math.round(x0 + (w - tw) / 2), y0 + 3, 0x4c2a14);
  for (const sx of [x0 + 5, x0 + w - 6]) { P.px(sx, y0 + 5, 0xfff8ec); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.px(sx + dx, y0 + 5 + dy, G[3]); }
}

// Holoskylten i högra skyltfönstret (1.1: hela samlingen Framtidens prototyper eller köpet Framtidspaketet,
// core/framtid.js → fit.items.holoskylt): en svävande cyan skylt med svepande linjer och en projektor under
function paintHoloskylt(P) {
  const [x0w, y0w, x1w] = WIN[1], w = 58, h = 13, x0 = Math.round((x0w + x1w) / 2 - w / 2), y0 = y0w + 5;
  P.rect(x0, y0, w, h, 0x2a8fae, 0.72); for (let y = y0 + 1; y < y0 + h; y += 2) P.hl(x0, y, w, 0x1e6a82, 0.5);
  P.box(x0, y0, w, h, 0x8cf0fa, 0.95); P.hl(x0 + 1, y0 + 1, w - 2, 0xd8fcff, 0.6);
  const t = $t('FRAMTID'), tw = textW(SMALL, t);
  text(P, SMALL, t, Math.round(x0 + (w - tw) / 2), y0 + 4, 0xf4ffff);
  for (const sx of [x0 + 3, x0 + w - 4]) { P.px(sx, y0 + 6, 0xffffff); P.px(sx, y0 + 5, 0x8cf0fa); P.px(sx, y0 + 7, 0x8cf0fa); }
  // ljuskäglan från projektorn på fönsterbrädan
  const cx = Math.round((x0w + x1w) / 2), by = y0 + h;
  for (let y = by; y < by + 9; y++) { const s = Math.round((by + 9 - y) * 0.5); P.hl(cx - s, y, s * 2 + 1, 0x8cf0fa, 0.24); }
  P.rect(cx - 3, by + 9, 7, 2, M.svart[2]); P.hl(cx - 2, by + 9, 5, 0x8cf0fa);
}

// Mästarpokalen i högra skyltfönstret, nere till höger (1.2: alla tolv medaljer i Utmaningarna, core/utmaning.js):
// guld med ljuset uppifrån vänster, sel-out-kontur och en mörk sockel med en liten plakett
const POKAL = [
  '..oooooooooo..',
  '.oLLhMMMMMMDo.',
  'ooLhMMMMMMMDoo',
  'oMoLhMMMMMDoMo',
  'oMoLMMMMMMDoMo',
  '.ooLMMMMMMDoo.',
  '...oLMMMMDo...',
  '....oLMMDo....',
  '.....oMDo.....',
  '.....oMDo.....',
  '....oLMMDo....',
  '...oooooooo...',
  '...sSSSSSSs...',
  '..sSSpppSSSs..',
  '..ssssssssss..',
];
function paintMastarpokal(P) {
  const [, , x1w, y1w] = WIN[1], h = POKAL.length, x0 = x1w - 18, y0 = y1w - h - 1;
  const F = { o: 0x6a4208, D: 0x9a6a14, M: 0xd8a630, L: 0xf2cf62, h: 0xfff8ec, s: 0x2a1c1e, S: 0x4a3430, p: 0xd8a630 };
  for (let x = x0 + 2; x < x0 + 13; x++) P.px(x, y0 + h, 0x2a1c1e, 0.35);   // skugga på fönsterbrädan
  POKAL.forEach((rad, y) => [...rad].forEach((c, x) => { if (F[c] != null) P.px(x0 + x, y0 + y, F[c]); }));
  // en stjärna som blänker ovanför
  const sx = x0 + 3, sy = y0 - 3;
  P.px(sx, sy, 0xfff8ec); P.px(sx - 1, sy, 0xf2cf62, 0.7); P.px(sx + 1, sy, 0xf2cf62, 0.7); P.px(sx, sy - 1, 0xf2cf62, 0.7); P.px(sx, sy + 1, 0xf2cf62, 0.7);
}

// ---------- Rummet ----------
// opts: { lokal: 1–9, items: { … }, sign, openSlots }  – lokalen styr hur slitet eller fint rummet är
export function paintRoom(theme, opts = {}) {
  const P = new Pix(FW, FH);
  const lokal = opts.lokal || 1, items = opts.items || {};
  let wall = T(theme, 'wall', 0x3d5a80), wallDk = T(theme, 'wallDark', 0x2c4463);
  const flA = T(theme, 'floorA', 0xe9e1d2), flB = T(theme, 'floorB', 0xd8ccb6);
  // 1 Källarhålan: smutsig puts · 2 Gatuplan: blek färg · 3 och uppåt: butikens egen färg
  if (lokal === 1) { wall = blanda(wall, 0x8a7a62, 0.62); wallDk = blanda(wallDk, 0x5c4a3c, 0.6); }
  else if (lokal === 2) { wall = blanda(wall, 0xa8a088, 0.34); wallDk = blanda(wallDk, 0x6c5c4c, 0.3); }
  else wall = blanda(wall, 0x4c7cb0, 0.3);
  paintFloor(P, flA, flB, lokal, items, opts.openSlots ?? 3);
  paintWalls(P, wall, wallDk, lokal);
  paintStorefront(P, wall, items, opts.sign, lokal);
  if (opts.art?.paintWallDecor) opts.art.paintWallDecor(P, { wall, wallDk, theme, items, lokal, year: opts.year || 1990, menuLines: opts.menuLines || [], WALL, SHELF, POSTER, CLOCK, TV, NEON_BOX });
  else paintWallDecor(P, wall, wallDk, theme, items, lokal);
  if (lokal === 1) { paintWorn(P, wall); paintShabby(P); }
  if (opts.plan?.partition) paintPartition(P, opts.plan);
  if (lokal === 2) paintPlain(P, wall);
  if (lokal >= 6) paintLuxury(P);
  if (lokal >= 7) paintVaruhus(P, lokal);
  if (items.guldskylt) paintGuldskylt(P);
  if (items.holoskylt) paintHoloskylt(P);
  if (mastarpokal()) paintMastarpokal(P);
  if (opts.trophies?.length) paintTrophies(P, opts.trophies);
  return P;
}
const sprickaV = (P, x, y, n, c) => { for (let i = 0; i < n; i++) { P.px(x, y + i, c); if (hash(i, 1, 97) > 0.6) P.px(++x, y + i, c); } };
// Gatuplan: rent men enkelt – några lagade fläckar och en spricka kvar
function paintPlain(P, wall) {
  for (const [x0, y0, w, h] of [[251, 40, 5, 7], [446, 46, 6, 6]]) { P.rect(x0, y0, w, h, blanda(wall, 0xfff0d0, 0.2)); P.hl(x0, y0 + h, w, blanda(wall, INK, 0.25)); }
  sprickaV(P, 332, 36, 12, blanda(wall, INK, 0.5));
}
// löparen från dörren: sammet i två toner med mässingskant
function lopare(P, y0, y1, r) {
  const x0 = DOOR.cx - 18;
  P.rect(x0, y0, 36, y1 - y0, r[2]); P.rect(x0 + 5, y0, 26, y1 - y0, r[1]); P.vl(x0 + 5, y0, y1 - y0, r[3]); P.vl(x0 + 30, y0, y1 - y0, r[3]);
  for (const x of [x0, x0 + 34]) { P.rect(x, y0, 2, y1 - y0, M.massing[2]); P.vl(x, y0, y1 - y0, M.massing[1]); }
  for (let y = y0 + 8; y < y1 - 4; y += 14) { P.px(DOOR.cx, y - 2, M.massing[1]); P.hl(DOOR.cx - 1, y - 1, 3, M.massing[1]); P.hl(DOOR.cx - 2, y, 5, M.massing[1]); P.hl(DOOR.cx - 1, y + 1, 3, M.massing[2]); P.px(DOOR.cx, y + 2, M.massing[2]); }
}
// Varuhuset och uppåt: löparen fortsätter in i butiken, och (Kedjan) en stadskarta med filialerna; Imperiet får
// guldkrona över dörren och en dubbel guldlist
function paintVaruhus(P, lokal) {
  lopare(P, WALL_Y + 92, WALL_Y + 112, lokal === 9 ? M.lila : lokal === 8 ? M.bla : M.rod);
  P.rect(DOOR.cx - 18, WALL_Y + 112, 36, 2, M.massing[1]); P.hl(DOOR.cx - 18, WALL_Y + 113, 36, M.massing[3]);
  if (lokal >= 8) {
    // stadskarta med filialerna i det vänstra skyltfönstret
    const x0 = 44, y0 = 24, w = 38, h = 30;
    P.rect(x0 - 1, y0 - 1, w + 2, h + 2, M.tra[3]); P.rect(x0, y0, w, h, M.papper[1]); P.hl(x0, y0, w, M.papper[0]); P.hl(x0, y0 + h - 1, w, M.papper[2]);
    P.rect(x0 + 2, y0 + 3, 10, 7, M.lov[0], 0.6); P.rect(x0 + 24, y0 + 22, 10, 6, M.lov[0], 0.6);
    P.hl(x0 + 2, y0 + 20, w - 4, M.papper[3]); P.vl(x0 + 14, y0 + 2, h - 4, M.papper[3]); P.vl(x0 + 28, y0 + 2, h - 4, M.papper[3]);
    for (let x = x0 + 1; x < x0 + w - 1; x++) P.rect(x, y0 + 12 + Math.round(Math.sin(x * 0.3) * 2), 1, 2, M.bla[1]);   // ån
    for (const [dx, dy] of [[7, 6], [22, 7], [34, 16], [9, 24], [24, 25], [35, 4]]) { P.rect(x0 + dx - 1, y0 + dy - 1, 3, 3, M.rod[1]); P.px(x0 + dx - 1, y0 + dy - 1, M.rod[0]); P.px(x0 + dx, y0 + dy + 2, M.rod[3]); }
    P.block(x0 + 17, y0 + 14, 5, 5, M.massing); P.px(x0 + 19, y0 + 13, M.massing[0]);   // huvudbutiken
    P.rect(x0, y0 + h + 1, w, 7, M.svart[2]); const kt = $t('KEDJAN'); text(P, SMALL, kt, x0 + Math.round((w - textW(SMALL, kt)) / 2), y0 + h + 2, M.massing[1]);
  }
  if (lokal === 9) {
    P.hl(250, 59, 256, M.massing[1]); P.hl(250, 60, 256, M.massing[3]);
    // krona över ingången
    const cx = DOOR.cx, y = 1;
    P.rect(cx - 10, y + 4, 21, 6, M.massing[1]); P.hl(cx - 10, y + 4, 21, M.massing[0]); P.hl(cx - 10, y + 9, 21, M.massing[3]);
    for (const dx of [-10, -5, 0, 5, 9]) { P.rect(cx + dx, y + 1, 2, 3, M.massing[1]); P.px(cx + dx, y, M.massing[0]); }
    P.rect(cx - 1, y + 6, 3, 2, M.rod[1]); P.rect(cx - 7, y + 6, 2, 2, M.bla[1]); P.rect(cx + 6, y + 6, 2, 2, M.gron[1]);
  }
}
// Årtiondenas pokaler (core/artionden.js) står på fönsterbrädan i skyltfönstret – en per avklarat kapitel.
// list = [{ id: '80', color: 0x… }]
export function paintTrophies(P, list) {
  const [x0, , x1, y1] = WIN[1], base = y1 + 3, G = M.massing;
  const n = list.length, step = Math.min(14, Math.floor((x1 - x0 - 8) / Math.max(1, n)));
  const start = Math.round((x0 + x1) / 2 - (step * n) / 2) + 2;
  list.forEach((t, i) => {
    const x = start + i * step, r = rampAv(t.color ?? G[1]);
    P.rect(x + 1, base - 4, 10, 4, r[1]); P.hl(x + 1, base - 4, 10, r[0]); P.hl(x, base - 1, 12, r[3]);                    // sockel i kapitlets färg
    P.hl(x + 3, base - 5, 6, G[3]); P.hl(x + 4, base - 6, 4, G[2]); P.rect(x + 5, base - 9, 2, 3, G[2]); P.vl(x + 5, base - 9, 3, G[1]);
    P.rect(x + 2, base - 15, 8, 4, G[1]); P.hl(x + 3, base - 11, 6, G[2]); P.hl(x + 4, base - 10, 4, G[3]); P.hl(x + 2, base - 15, 8, G[0]); P.rect(x + 3, base - 14, 2, 2, G[0]); P.vl(x + 9, base - 14, 3, G[3]);
    P.vl(x + 1, base - 14, 2, G[2]); P.vl(x + 10, base - 14, 2, G[3]); P.px(x + 3, base - 14, 0xfff8ec);
  });
}
// Megastore: mässingslister och en röd matta från dörren
function paintLuxury(P) {
  for (const [x, w] of [[6, 3], [90, 3], [174, 3], [237, 269]]) { P.hl(x, 54, w, M.massing[0]); P.rect(x, 55, w, 2, M.massing[1]); P.hl(x, 57, w, M.massing[3]); }
  lopare(P, WALL_Y + 16, WALL_Y + 92, M.rod);
}

// ---- golven, ett per lokal ----
function plank(P, r, bh, langd, sliten) {
  for (let rad = 0, y = WALL_Y; y < FH; rad++, y += bh) {
    for (let x = -Math.floor(hash(rad, 3, 21) * langd); x < FW; x += langd) {
      const t = hash(x, rad, 22), c = t > 0.72 ? blanda(r[1], r[0], 0.45) : t < 0.28 ? blanda(r[1], r[2], 0.5) : r[1];
      P.rect(x, y, langd, bh, c); P.hl(x, y, langd, blanda(c, r[0], 0.6)); P.hl(x, y + bh - 1, langd, r[2]); P.vl(x + langd - 1, y, bh, r[3], 0.7);
      // ådring: två korta streck och ibland en kvist
      const ax = x + 6 + Math.floor(hash(x, rad, 23) * (langd - 30)), ay = y + 3 + Math.floor(hash(x, rad, 24) * (bh - 7));
      P.hl(ax, ay, 14, r[2], 0.55); P.hl(ax + 5, ay + 2, 16, r[2], 0.4);
      if (t > 0.86) { P.rect(ax + 18, ay - 1, 3, 2, r[2]); P.px(ax + 19, ay, r[3]); }
      P.px(x + 2, y + (bh >> 1), r[3], 0.8); P.px(x + langd - 4, y + (bh >> 1), r[3], 0.8);
      if (sliten && t > 0.5 && t < 0.6) P.rect(ax, y + 2, 18, bh - 4, r[3], 0.25);
    }
  }
}
function plattor(P, tw, th, farg, fog, glans = true) {
  for (let ty = 0, y = WALL_Y; y < FH; ty++, y += th) for (let tx = 0, x = 0; x < FW; tx++, x += tw) {
    const r = farg(tx, ty);
    P.rect(x, y, tw, th, r[1]); P.hl(x + 1, y + 1, tw - 1, r[0]); P.vl(x + 1, y + 1, th - 1, r[0]); P.hl(x + 1, y + th - 1, tw - 1, r[2]); P.vl(x + tw - 1, y + 1, th - 1, r[2]);
    P.hl(x, y, tw, fog); P.vl(x, y, th, fog);
    if (glans) { P.hl(x + 4, y + 4, 5, r[0]); P.hl(x + 4, y + 5, 2, r[0]); }
  }
}
const ton = (c) => [blanda(c, 0xfffaf0, 0.5), c, blanda(c, 0x8a6a58, 0.2)];
// marmorådror: sneda, brutna linjer
function adror(P, c, a, antal) {
  for (let i = 0; i < antal; i++) {
    let x = Math.floor(hash(i, 1, 31) * FW), y = WALL_Y + Math.floor(hash(i, 2, 32) * (FH - WALL_Y));
    const n = 18 + Math.floor(hash(i, 3, 33) * 26);
    for (let k = 0; k < n; k++) { P.hl(x, y, 2, c, a); x += 2; if (hash(k, i, 34) > 0.45) y += 1; if (hash(k, i, 35) > 0.9) P.hl(x, y - 2, 3, c, a * 0.7); }
  }
}
// små romber i plattornas hörn (Megastore: mässing, Kedjan: blått)
function inlagg(P, tw, th, r) { for (let y = WALL_Y + th; y < FH; y += th) for (let x = tw; x < FW; x += tw) for (let j = -3; j <= 3; j++) { const w = 4 - Math.abs(j); P.hl(x - w + 1, y + j, w * 2 - 1, j < 0 ? r[1] : r[2]); } }

function paintFloor(P, flA, flB, lokal = 2, items = {}, openSlots = 3) {
  if (lokal === 1) {
    // sprucken betong med gjutfogar, lagningar och fläckar
    P.rect(0, WALL_Y, FW, FH - WALL_Y, M.betong[1]);
    for (let i = 0; i < 26; i++) { const x = hash(i, 5, 41) * FW, y = WALL_Y + hash(i, 6, 42) * (FH - WALL_Y); P.oval(x, y, 16 + hash(i, 7, 43) * 26, 5 + hash(i, 8, 44) * 9, i % 3 ? M.betong[2] : M.betong[0], 0.3); }
    for (let y = WALL_Y + 66; y < FH; y += 88) { P.hl(0, y, FW, M.betong[3]); P.hl(0, y + 1, FW, M.betong[0], 0.6); }
    for (let x = 90; x < FW; x += 126) { P.vl(x, WALL_Y, FH - WALL_Y, M.betong[3]); P.vl(x + 1, WALL_Y, FH - WALL_Y, M.betong[0], 0.5); }
    for (const [cx, cy, len, s] of [[230, 380, 50, 2], [430, 400, 34, 3], [340, 190, 40, 5], [200, 262, 26, 6]]) {
      let x = cx, y = cy;
      for (let i = 0; i < len; i++) { P.px(x, y, M.betong[4]); P.px(x + 1, y + 1, M.betong[0], 0.6); x += hash(i, s, 90) > 0.4 ? 1 : 0; y += hash(i, s, 91) > 0.45 ? 1 : 0; if (hash(i, s, 92) > 0.92) P.hl(x, y, 4, M.betong[4]); }
    }
    for (const [x, y, w, h] of [[290, 366, 34, 16], [392, 178, 28, 13]]) { P.rect(x, y, w, h, M.betong[0], 0.7); P.hl(x, y + h, w, M.betong[3]); P.vl(x + w, y, h, M.betong[3]); P.hl(x + 5, y + 5, 12, M.betong[2]); }
    for (const [cx, cy, r] of [[300, 330, 10], [470, 200, 8], [212, 150, 8]]) { P.oval(cx, cy, r, r * 0.5, M.betong[3], 0.7); P.oval(cx + 1, cy, r * 0.6, r * 0.28, M.betong[4], 0.7); P.hl(cx - 4, cy - 2, 4, M.betong[0], 0.7); }
  } else if (lokal === 2) plank(P, [0xd8a878, 0xbc8658, 0xa06e46, 0x7a4e34], 14, 92, true);
  else if (lokal === 3) { const A = ton(blanda(flA, 0xf4e4c4, 0.6)), B = ton(blanda(flB, 0xdcb48c, 0.62)); plattor(P, 24, 18, (x, y) => ((x + y) & 1 ? A : B), 0xc09c7c); }
  else if (lokal === 4) {
    // fiskbensparkett: brädor på snedden i vartannat band, ljusa och mörka om vartannat
    const r = [0xf4d098, 0xdcaa6c, 0xc89054, 0x9c6a3e], BW = 32, PH = 11;
    for (let y = WALL_Y; y < FH; y++) for (let x = 0; x < FW; x++) {
      const band = Math.floor(x / BW), lx = x - band * BW, u = y + (band & 1 ? lx >> 1 : (BW - 1 - lx) >> 1), k = Math.floor(u / PH), v = u - k * PH, h = hash(k, band, 51);
      let c = h > 0.66 ? blanda(r[1], r[0], 0.5) : h < 0.33 ? blanda(r[1], r[2], 0.6) : r[1];
      if (v === 0) c = r[3]; else if (v === 1) c = blanda(c, r[0], 0.7); else if (v === 6 && (lx + k * 7) % 13 > 3) c = blanda(c, r[2], 0.5);
      if (lx === 0) c = r[3];
      P.px(x, y, c);
    }
  } else if (lokal === 5) { const A = ton(0xe4dcd0), B = ton(0xd4c8bc), C = ton(0xdcd2c6); plattor(P, 48, 32, (x, y) => [A, B, C][Math.floor(hash(x, y, 61) * 3)], 0xa8988c); adror(P, 0xbcaea4, 0.8, 26); }
  else if (lokal === 6) { const A = ton(0xf6ead4), B = ton(0xecdcc0); plattor(P, 64, 44, (x, y) => ((x + y) & 1 ? A : B), 0xd0a860); adror(P, 0xe0c090, 0.9, 34); inlagg(P, 64, 44, M.massing); }
  else if (lokal === 7) {
    // terrazzo: ljus botten med glesa stenflisor och mässingslister
    const A = ton(0xf0e6d8); plattor(P, 96, 64, () => A, 0xd0a860, false);
    for (let i = 0; i < 900; i++) { const x = Math.floor(hash(i, 1, 71) * FW), y = WALL_Y + Math.floor(hash(i, 2, 72) * (FH - WALL_Y)), c = [0xd8b498, 0xb8c0b8, 0xe0a890, 0xc8b8a8][i % 4]; P.rect(x, y, 2 + (i % 2), 1 + (i % 3 ? 0 : 1), c); }
  } else if (lokal === 8) { const A = ton(0xe4e6e6), B = ton(0xccd4dc); plattor(P, 48, 32, (x, y) => ((x + y) & 1 ? A : B), 0x94a4b8); adror(P, 0xb0bccc, 0.7, 22); inlagg(P, 48, 32, M.bla); }
  else { const A = ton(0xf6ecdc), B = [0x5c5064, 0x3e3548, 0x2e2738]; plattor(P, 40, 28, (x, y) => ((x + y) & 1 ? A : B), 0xc89632); adror(P, 0xb89c84, 0.45, 30); }

  // personalgolvet bakom disken: räfflad gummimatta
  P.rect(COUNTER.x0, WALL_Y, COUNTER.x1 - COUNTER.x0, COUNTER.front - WALL_Y, M.svart[2]);
  for (let y = WALL_Y + 2; y < COUNTER.front; y += 4) { P.hl(COUNTER.x0, y, COUNTER.x1 - COUNTER.x0, M.svart[1]); P.hl(COUNTER.x0, y + 1, COUNTER.x1 - COUNTER.x0, M.svart[3]); }
  P.vl(COUNTER.x0, WALL_Y, COUNTER.front - WALL_Y, M.massing[3]);

  // dagsljuset genom fönstren: tydliga, sneda ljusrutor med spröjsens skugga
  if (lokal !== 1) for (const [x0, x1] of [[12, 48], [51, 87], [96, 132], [135, 171], [DOOR.x0 + 3, DOOR.x1 - 3]]) for (let y = WALL_Y + 4; y < WALL_Y + 62; y++) { const s = Math.round((y - WALL_Y) * 0.55); P.hl(x0 + s, y, x1 - x0, 0xffe8a8, 0.2); }
  // spotlightsens pölar: två platta, ovala toner
  const pol = (cx, cy, rx, ry, a = 0.13) => { P.oval(cx, cy, rx, ry, 0xfff0c0, a); P.oval(cx, cy, rx * 0.66, ry * 0.66, 0xfff0c0, a); };
  if (HERO) pol(HERO.cx, HERO.base - 18, 92, 46, 0.16);
  SLOTS.forEach((v, i) => { if (i < openSlots) pol((v.x0 + v.x1) / 2, v.base - 4, (v.x1 - v.x0) * 0.62, 24); });
  pol(QUEUE[0][0], QUEUE[0][1] + 12, 44, 30); pol(PICKUP[0][0], PICKUP[0][1] + 12, 44, 30);

  // dörrmatta i borst med ljus kant
  const mx0 = DOOR.cx - 24;
  P.rect(mx0, WALL_Y + 1, 48, 15, M.valnot[3]); P.rect(mx0 + 2, WALL_Y + 3, 44, 11, M.valnot[2]); P.hl(mx0, WALL_Y + 1, 48, M.valnot[1]); P.hl(mx0, WALL_Y + 16, 48, INK, 0.35);
  for (let x = mx0 + 1; x < mx0 + 48; x += 2) P.px(x, WALL_Y + 15, M.valnot[1]);
  text(P, SMALL, $t('VÄLKOMMEN'), DOOR.cx - (textW(SMALL, $t('VÄLKOMMEN')) >> 1), WALL_Y + 6, 0xf4e8d0);
  P.hl(DOOR.x0, WALL_Y, DOOR.x1 - DOOR.x0, M.stal[1]);
  // museimatta under stjärnobjektet, väntrumsmatta vid soffan (finare med prylen "ny matta")
  if (ROPE) paintRug(P, ROPE.x0 - 10, ROPE.back - 12, ROPE.x1 + 10, ROPE.front + 12, M.rod, 'museum');
  if (SOFA && (items.matta || lokal >= 4)) paintRug(P, SOFA.x0 - 14, SOFA.base - 36, ARMCHAIR.x1 + 10, TABLE.base + 26, lokal >= 6 ? M.natt : M.turkos, 'museum');
  else if (SOFA) paintRug(P, SOFA.x0 - 10, SOFA.base - 32, ARMCHAIR.x1 + 8, TABLE.base + 22, M.bla, 'stripe');
  else if (BENCH) paintRug(P, BENCH.x0 - 10, BENCH.base - 26, BENCH.x1 + 10, BENCH.base + 14, M.sten, 'stripe');
  // golvdekaler: stå här
  for (const [fx, fy, r] of [[QUEUE[0][0], QUEUE[0][1], M.gul], [PICKUP[0][0], PICKUP[0][1], M.gron]]) {
    P.rect(fx - 12, fy - 5, 24, 9, r[1]); P.box(fx - 12, fy - 5, 24, 9, r[3]); P.hl(fx - 11, fy - 4, 22, r[0]);
    for (const sx of [-6, 3]) { P.rect(fx + sx, fy - 3, 3, 3, r[4]); P.rect(fx + sx, fy + 1, 3, 1, r[4]); }
  }
  // kontaktskuggor under möbler: ljuset kommer från vänster, skuggan faller åt höger
  for (const v of SLOTS) shadowRect(P, v.x0 + 1, v.base, v.x1 - v.x0 - 2, 4);
  shadowRect(P, COUNTER.x0, COUNTER.base, COUNTER.x1 - COUNTER.x0, 5);
  if (SOFA) shadowRect(P, SOFA.x0 + 2, SOFA.base, SOFA.x1 - SOFA.x0 - 4, 3);
  if (ARMCHAIR) shadowRect(P, ARMCHAIR.x0 + 2, ARMCHAIR.base, ARMCHAIR.x1 - ARMCHAIR.x0 - 4, 3);
  if (TABLE) shadowRect(P, TABLE.x0 + 2, TABLE.base, TABLE.x1 - TABLE.x0 - 4, 3);
  if (BENCH) shadowRect(P, BENCH.x0 + 2, BENCH.base, BENCH.x1 - BENCH.x0 - 4, 3);
  if (HERO) P.skugga(HERO.cx + 3, HERO.base + 1, 58, 5, 0.32);
  // väggens skugga på golvet
  for (const [x0, x1] of [[0, DOOR.x0], [DOOR.x1, FW]]) { P.rect(x0, WALL_Y, x1 - x0, 5, 0x2a1428, 0.2); P.rect(x0, WALL_Y, x1 - x0, 2, 0x2a1428, 0.2); }
}

function shadowRect(P, x, y, w, h) {
  P.rect(x, y, w + 3, h, 0x2a1428, 0.2); P.rect(x, y, w + 1, Math.max(1, h - 2), 0x2a1428, 0.24);
}

function paintRug(P, x0, y0, x1, y1, r, kind) {
  const w = x1 - x0, h = y1 - y0, G = kind === 'museum' ? M.massing : M.papper;
  P.rect(x0 + 2, y1, w, 2, 0x2a1428, 0.24);
  for (let y = y0 + 1; y < y1 - 1; y += 2) { P.px(x0 - 1, y, G[1]); P.px(x1, y, G[2]); }   // fransar
  P.rect(x0, y0, w, h, r[2]); P.box(x0, y0, w, h, r[3]);
  P.box(x0 + 2, y0 + 2, w - 4, h - 4, G[1]); P.box(x0 + 3, y0 + 3, w - 6, h - 6, G[2]);
  P.rect(x0 + 6, y0 + 6, w - 12, h - 12, r[1]); P.box(x0 + 6, y0 + 6, w - 12, h - 12, r[3]);
  if (kind === 'museum') {
    // rombmönster i en mörkare ton med guldprick
    const cx = (x0 + x1) >> 1, cy = (y0 + y1) >> 1;
    for (let y = y0 + 8; y < y1 - 8; y++) for (let x = x0 + 8; x < x1 - 8; x++) {
      const u = Math.abs((((x - cx) % 24) + 36) % 24 - 12), v = Math.abs((((y - cy) % 18) + 27) % 18 - 9), d = u * 0.75 + v;
      if (d >= 7.5 && d < 9) P.px(x, y, r[2]); else if (d < 1.6) P.px(x, y, G[1]); else if (d < 3) P.px(x, y, r[3]);
    }
  } else for (let y = y0 + 10; y < y1 - 9; y += 9) { P.rect(x0 + 7, y, w - 14, 3, r[2]); P.hl(x0 + 7, y + 1, w - 14, G[2], 0.55); }
}

function paintWalls(P, wall, wallDk, lokal = 2) {
  const W = rampAv(wall), fin = lokal >= 3;
  // tapeten: butikens färg med en svag, bred rand och mörkare ton uppe under taket
  P.rect(6, 7, 500, 50, wall);
  for (let x = 6; x < 506; x += 16) P.rect(x, 7, 8, 48, blanda(wall, W[0], 0.14));
  P.rect(6, 7, 500, 5, W[2]); P.rect(6, 12, 500, 2, W[2], 0.4);
  // bröstpanelen: riktiga träspeglar (målad och sliten i de två enkla lokalerna)
  const r = fin ? (lokal >= 6 ? M.valnot : [0xc88858, 0xa0683e, 0x7e4e30, 0x5c3824, 0x402620]) : rampAv(blanda(wallDk, 0x8a6a4c, 0.35));
  P.rect(6, 58, 500, 22, r[1]);
  for (let x = 6; x < 506; x += 36) {
    P.vl(x, 58, 22, r[3]); P.vl(x + 1, 58, 22, r[0], 0.7);
    P.rect(x + 5, 62, 27, 14, r[2]); P.hl(x + 5, 62, 27, r[3]); P.vl(x + 5, 62, 14, r[3]); P.hl(x + 6, 76, 27, r[0]); P.vl(x + 32, 63, 14, r[0]);
    P.rect(x + 8, 65, 21, 8, r[1]); P.hl(x + 8, 65, 21, r[0]); P.vl(x + 8, 65, 8, r[0]);
  }
  // listen ovanpå panelen
  P.hl(6, 55, 500, r[0]); P.rect(6, 56, 500, 2, blanda(r[0], r[1], 0.5)); P.hl(6, 58, 500, r[3]); P.hl(6, 59, 500, r[2]);
  // sockel
  P.rect(6, 80, 500, 6, r[3]); P.hl(6, 80, 500, r[1]); P.hl(6, 81, 500, r[2]); P.hl(6, 85, 500, r[4]);
  // spotlightsens ljus på väggen: en smal och en bred kägla i platta toner (i den slitna lokalen är två trasiga)
  const spots = [...SPOT_X, ...(lokal >= 4 ? [92, 173, 266, 369, 449] : [])], dod = (sx) => lokal <= 2 && (sx === 132 || sx === 420);
  for (const sx of SPOT_X) if (!dod(sx)) for (let y = 10; y < 55; y++) {
    const b = 3 + (y - 9) * 0.42, s = 2 + (y - 9) * 0.22;
    P.hl(Math.round(sx - b), y, Math.round(b * 2), 0xfff0c0, 0.08); P.hl(Math.round(sx - s), y, Math.round(s * 2), 0xfff0c0, 0.08);
  }
  // tak, skena och lampor
  P.rect(0, 0, FW, 7, M.svart[2]); P.hl(0, 6, FW, M.svart[4]); P.rect(6, 2, 500, 2, lokal >= 6 ? M.massing[2] : M.stal[3]); P.hl(6, 2, 500, lokal >= 6 ? M.massing[0] : M.stal[2]);
  const L = lokal >= 6 ? M.massing : M.svart;
  for (const sx of spots) {
    P.rect(sx - 2, 4, 5, 5, L[1]); P.vl(sx - 2, 4, 5, L[0]); P.vl(sx + 2, 4, 5, L[3]); P.hl(sx - 3, 8, 7, L[2]);
    P.hl(sx - 2, 9, 5, dod(sx) ? M.betong[2] : 0xffe8a0); if (!dod(sx)) P.hl(sx - 1, 9, 3, 0xfffae8);
  }
  // sidoväggar
  for (const x0 of [0, 506]) { P.rect(x0, 0, 6, FH, M.svart[2]); P.vl(x0 === 0 ? 5 : 506, 7, FH - 7, x0 ? M.svart[3] : M.svart[1]); P.vl(x0 === 0 ? 4 : 507, 7, FH - 7, M.svart[1], 0.5); }
}

function glass(P, x0, y0, x1, y1, a = 0.1) {
  P.erase(x0, y0, x1 - x0, y1 - y0);
  const w = x1 - x0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const s = (x - x0 + (y - y0)) % Math.max(46, w >> 1);
    P.px(x, y, 0xf4fbff, s >= 14 && s < 22 ? a + 0.16 : s >= 25 && s < 28 ? a + 0.12 : a);
  }
  P.hl(x0, y0, w, INK, 0.3);
}
const KARM = [0xc08c5c, 0x94603c, 0x70442e, 0x4e2e24];   // fönsterkarmar i betsat trä
function frameRect(P, x0, y0, x1, y1, t = 3) {
  const w = x1 - x0;
  P.rect(x0 - t, y0 - t, w + t * 2, t, KARM[1]); P.rect(x0 - t, y0, t, y1 - y0, KARM[1]); P.rect(x1, y0, t, y1 - y0, KARM[2]); P.rect(x0 - t, y1, w + t * 2, t, KARM[2]);
  P.hl(x0 - t, y0 - t, w + t * 2, KARM[0]); P.vl(x0 - t, y0 - t, y1 - y0 + t, KARM[0]); P.hl(x0 - 1, y0 - 1, w + 2, KARM[3]); P.vl(x0 - 1, y0, y1 - y0, KARM[3]); P.vl(x1 + t - 1, y0 - t + 1, y1 - y0 + t, KARM[3]); P.hl(x0, y1, w, KARM[0]);
}

function paintStorefront(P, wall, items = {}, sign = '', lokal = 3) {
  for (const [x0, y0, x1, y1] of WIN) {
    glass(P, x0, y0, x1, y1);
    frameRect(P, x0, y0, x1, y1);
    const mx = (x0 + x1) >> 1;
    P.rect(mx - 1, y0, 3, y1 - y0, KARM[1]); P.vl(mx - 1, y0, y1 - y0, KARM[0]); P.vl(mx + 1, y0, y1 - y0, KARM[3]);
    // fönsterbräda i ljust trä med skugga under
    const b = x1 - x0 + 10;
    P.rect(x0 - 5, y1 + 3, b, 2, M.ek[1]); P.hl(x0 - 5, y1 + 3, b, M.ek[0]); P.rect(x0 - 5, y1 + 5, b, 2, M.ek[3]); P.hl(x0 - 4, y1 + 7, b - 2, INK, 0.45);
  }
  plantSmall(P, 28, 74);
  // skyltfönsteraffisch (prylen "affisch")
  if (items.affisch) {
    P.rect(104, 28, 30, 38, M.papper[1]); P.box(104, 28, 30, 38, M.papper[4]);
    P.rect(106, 30, 26, 20, M.bla[2]); P.rect(106, 38, 26, 12, M.bla[1]); P.rect(106, 45, 26, 5, M.turkos[0]);
    P.block(111, 35, 16, 10, M.svart); P.rect(114, 38, 10, 4, M.gron[1]); P.hl(114, 38, 10, M.gron[0]);
    P.rect(105, 52, 28, 13, M.rod[1]); P.hl(105, 52, 28, M.rod[0]); P.hl(105, 64, 28, M.rod[2]); text(P, SMALL, $t('NYHET!'), 107, 56, 0xfff8ec);
    P.hl(116, 26, 6, M.papper[0], 0.8);
  }
  // lysande fasadskylt ovanför fönstren (prylen "lysande fasadskylt" – ingår från Hörnbutiken)
  if (items.logoskylt || lokal >= 4) {
    const x0 = 14, x1 = 170, y0 = 7, y1 = 17;
    P.rect(x0, y0, x1 - x0, y1 - y0, M.valnot[3]); P.box(x0, y0, x1 - x0, y1 - y0, M.massing[2]); P.hl(x0, y0, x1 - x0, M.massing[0]);
    const t = String(sign || $t('BUTIKEN')).toUpperCase(), tw = textW(SMALL, t);
    text(P, SMALL, t, Math.round((x0 + x1 - tw) / 2), y0 + 3, 0xfff2b8);
    for (let x = x0 + 4; x < x1 - 3; x += 6) if (x < (x0 + x1 - tw) / 2 - 5 || x > (x0 + x1 + tw) / 2 + 3) { P.rect(x, y0 + 4, 2, 2, 0xf8d458); P.px(x, y0 + 4, 0xfffae0); }
  }
  // dörr: karm, överljus och öppning
  const { x0, x1 } = DOOR, w = x1 - x0;
  glass(P, TRANSOM[0], TRANSOM[1], TRANSOM[2], TRANSOM[3], 0.14);
  P.rect(x0 - 3, 9, w + 6, 3, KARM[1]); P.hl(x0 - 3, 9, w + 6, KARM[0]); P.hl(x0, 11, w, KARM[3]);
  P.rect(x0, 22, w, 4, KARM[1]); P.hl(x0, 22, w, KARM[0]); P.hl(x0, 25, w, KARM[3]);
  P.erase(x0, 26, w, WALL_Y - 26);
  P.rect(x0 - 3, 9, 3, WALL_Y - 9, KARM[1]); P.vl(x0 - 3, 9, WALL_Y - 9, KARM[0]); P.vl(x0 - 1, 12, WALL_Y - 12, KARM[3]);
  P.rect(x1, 9, 3, WALL_Y - 9, KARM[2]); P.vl(x1 + 2, 9, WALL_Y - 9, KARM[3]); P.vl(x1, 12, WALL_Y - 12, KARM[1]);
  const ing = $t('INGÅNG'), iw = textW(SMALL, ing) + 6;
  P.rect(DOOR.cx - (iw >> 1), 13, iw, 8, M.gron[3]); P.box(DOOR.cx - (iw >> 1), 13, iw, 8, M.gron[1]); text(P, SMALL, ing, DOOR.cx - (iw >> 1) + 3, 15, 0xf4ffe0);
  // pelare mellan skyltfönster och innervägg
  const r = rampAv(wall);
  P.rect(238, 7, 12, 79, blanda(wall, r[0], 0.4)); P.rect(238, 7, 2, 79, r[0]); P.rect(247, 7, 3, 79, r[2]); P.vl(249, 7, 79, r[3]);
  P.rect(237, 7, 14, 4, M.ek[1]); P.hl(237, 7, 14, M.ek[0]); P.hl(237, 11, 14, M.ek[3]); P.rect(237, 78, 14, 8, M.valnot[2]); P.hl(237, 78, 14, M.valnot[0]); P.hl(237, 85, 14, M.valnot[4]);
}

export function plantSmall(P, x, y) {
  P.rect(x - 4, y - 6, 9, 2, M.lera[1]); P.hl(x - 4, y - 6, 9, M.lera[0]); P.rect(x - 3, y - 4, 7, 4, M.lera[1]); P.vl(x - 3, y - 4, 4, M.lera[0]); P.vl(x + 3, y - 4, 4, M.lera[2]); P.hl(x - 3, y - 1, 7, M.lera[3]);
  for (const [dx, dy, t] of [[-5, -10, 2], [3, -10, 2], [-1, -9, 3], [-3, -13, 1], [2, -14, 1], [-1, -17, 1], [5, -12, 2], [-6, -13, 2]]) { P.rect(x + dx, y + dy, 3, 4, M.lov[t]); P.px(x + dx, y + dy, M.lov[Math.max(0, t - 1)]); P.px(x + dx + 1, y + dy + 4, M.lov[t]); P.px(x + dx + 2, y + dy + 3, M.lov[t + 1]); }
}

// Väggdekorens byggstenar – datorbutiken använder alla, andra verksamheter (shop.floorArt)
// plockar det de vill ha och ritar resten själva.
export const WALL = {
  neonPlate(P) {
    const [x0, y0, x1, y1] = NEON_BOX, w = x1 - x0, h = y1 - y0;
    P.rect(x0 + 2, y0 + 2, w, h, INK, 0.3);
    P.rect(x0, y0, w, h, M.svart[2]); P.rect(x0 + 3, y0 + 3, w - 6, h - 6, M.svart[3]); P.box(x0, y0, w, h, M.svart[4]); P.hl(x0 + 1, y0 + 1, w - 2, M.svart[1]); P.vl(x0 + 1, y0 + 1, h - 2, M.svart[1]);
    for (const [bx, by] of [[x0 + 2, y0 + 2], [x1 - 4, y0 + 2], [x0 + 2, y1 - 4], [x1 - 4, y1 - 4]]) { P.rect(bx, by, 2, 2, M.massing[2]); P.px(bx, by, M.massing[0]); }
  },
  // vägghylla (lådor ritas dynamiskt efter lagret) – grövre ställning med större lager
  shelf(P, items, label = ['', $t('LAGER'), $t('LAGER 2'), $t('LAGER 3'), $t('PROFFSLAGER')]) {
    const S = SHELF, w = S.x1 - S.x0;
    const lager = items.lager4 ? 4 : items.lager3 ? 3 : items.lager2 ? 2 : 1, r = lager >= 4 ? M.massing : lager >= 3 ? M.orange : lager >= 2 ? M.stal : M.valnot;
    P.rect(S.x0 + 1, 30, w - 2, 46, INK, 0.16);
    for (const x of [S.x0 + 1, S.x1 - 4]) { P.rect(x, 28, 3, 52, r[1]); P.vl(x, 28, 52, r[0]); P.vl(x + 2, 28, 52, r[3]); if (lager >= 2) for (let y = 32; y < 78; y += 5) P.px(x + 1, y, r[3]); }
    for (const by of S.boards) {
      P.rect(S.x0 - 1, by, w + 2, 4, M.ek[1]); P.hl(S.x0 - 1, by, w + 2, M.ek[0]); P.hl(S.x0 - 1, by + 3, w + 2, M.ek[3]); P.hl(S.x0 + 8, by + 1, 22, M.ek[2]); P.hl(S.x0 + 44, by + 2, 18, M.ek[2]);
      P.rect(S.x0 + 1, by + 4, w - 2, 2, INK, 0.28);
    }
    const lagerTxt = label[lager], lw = textW(SMALL, lagerTxt) + 6;
    P.rect(S.x0 + 1, 20, lw, 9, M.valnot[3]); P.box(S.x0 + 1, 20, lw, 9, M.massing[2]); text(P, SMALL, lagerTxt, S.x0 + 4, 22, M.massing[0]);
    return lager;
  },
  ac(P, items) {
    if (items.ac) { P.block(256, 9, 32, 9, M.papper); P.rect(258, 14, 28, 2, M.papper[3]); P.hl(258, 13, 28, M.papper[2]); P.rect(283, 11, 2, 1, 0x68bc58); P.hl(257, 18, 31, INK, 0.3); }
  },
  // affisch med stjärnobjektet (ikonen läggs på av floor.js)
  poster(P, label = $t('NYHET')) {
    const [x0, y0, x1, y1] = POSTER, w = x1 - x0, h = y1 - y0;
    P.rect(x0 + 1, y0 + 2, w + 1, h + 1, INK, 0.3);
    P.rect(x0 - 1, y0 - 1, w + 2, h + 2, M.ek[3]); P.hl(x0 - 1, y0 - 1, w + 2, M.ek[1]); P.vl(x0 - 1, y0 - 1, h + 2, M.ek[1]);
    P.rect(x0, y0, w, h, M.natt[3]); P.rect(x0, y0 + 9, w, h - 9, M.natt[2]); P.rect(x0, y0 + 17, w, h - 17, M.lila[3]);
    for (const [sx, sy] of [[2, 3], [9, 2], [19, 4], [24, 9], [4, 11], [25, 2]]) P.px(x0 + sx, y0 + sy, 0xfff2ac);
    P.rect(x0, y1 - 9, w, 9, M.gul[1]); P.hl(x0, y1 - 9, w, M.gul[0]); P.hl(x0, y1 - 1, w, M.gul[2]); text(P, SMALL, label, x0 + Math.round((w - textW(SMALL, label)) / 2), y1 - 7, 0x5c2c1c);
  },
  clock(P) {
    const [cx, cy, r] = CLOCK;
    P.oval(cx + 1.5, cy + 2.5, r + 1.5, r + 1.5, INK, 0.3);
    P.oval(cx + 0.5, cy + 0.5, r + 1.5, r + 1.5, M.valnot[3]); P.oval(cx + 0.5, cy + 0.5, r + 0.8, r + 0.8, M.tra[1]); P.oval(cx + 0.5, cy + 0.5, r - 0.6, r - 0.6, M.papper[2]); P.oval(cx + 0.8, cy + 0.9, r - 1.2, r - 1.2, M.papper[0]);
    P.hl(cx - 4, cy - r - 1, 6, M.tra[0]);
    for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) P.px(cx + dx, cy + dy, M.valnot[2]);
  },
  // tv-skärm på väggarm (bilden ritas dynamiskt av floor.js)
  tv(P) {
    const [x0, y0, x1, y1] = TV, w = x1 - x0, h = y1 - y0;
    P.rect(x0, y1 + 1, w + 3, 3, INK, 0.28); P.rect(((x0 + x1) >> 1) - 3, y1, 6, 4, M.svart[2]);
    P.rect(x0 - 3, y0 - 2, w + 6, h + 5, M.svart[2]); P.hl(x0 - 3, y0 - 2, w + 6, M.svart[0]); P.vl(x0 - 3, y0 - 2, h + 5, M.svart[1]); P.hl(x0 - 3, y1 + 2, w + 6, M.svart[4]); P.rect(x1 - 1, y1 + 1, 2, 1, 0x68bc58);
  },
  extinguisher(P) { P.rect(446, 62, 6, 14, M.rod[1]); P.vl(447, 63, 12, M.rod[0]); P.vl(451, 63, 13, M.rod[3]); P.hl(447, 61, 4, M.rod[2]); P.rect(448, 58, 3, 3, M.svart[2]); P.hl(450, 58, 4, M.svart[1]); P.rect(447, 67, 4, 4, M.papper[1]); P.hl(446, 76, 6, INK, 0.4); },
  // dörren till verkstaden/köket med fönster, varningsrand och skylt
  door(P, sign = $t('VERKSTAD')) {
    const x0 = 456, x1 = 500, y0 = 38, w = x1 - x0, h = WALL_Y - y0, r = M.turkos;
    P.rect(x0 - 3, y0 - 3, w + 6, h + 3, KARM[1]); P.hl(x0 - 3, y0 - 3, w + 6, KARM[0]); P.vl(x0 - 3, y0 - 3, h + 3, KARM[0]); P.vl(x1 + 2, y0 - 2, h + 2, KARM[3]); P.hl(x0, y0 - 1, w, KARM[3]);
    P.rect(x0, y0, w, h, r[2]); P.vl(x0, y0, h, r[1]); P.hl(x0, y0, w, r[1]); P.vl(x1 - 1, y0, h, r[4]);
    P.rect(x0 + 5, 63, w - 14, 11, r[3]); P.hl(x0 + 5, 74, w - 14, r[1]); P.hl(x0 + 5, 63, w - 14, r[4]);
    // fönstret: varm verkstad med bänk, låda och lampa
    P.rect(467, 43, 22, 17, KARM[3]); P.rect(469, 45, 18, 13, 0xf0a850); P.rect(469, 45, 18, 5, 0xffd888); P.rect(476, 45, 4, 2, 0xfff8dc);
    P.rect(469, 54, 18, 4, M.tra[3]); P.hl(469, 54, 18, M.tra[1]); P.rect(471, 50, 5, 4, M.kartong[3]); P.hl(471, 50, 5, M.kartong[1]); P.rect(480, 51, 5, 3, M.bla[2]); P.hl(480, 51, 5, M.bla[0]);
    P.hl(467, 60, 22, KARM[0]);
    P.rect(492, 60, 3, 9, M.massing[1]); P.vl(492, 60, 9, M.massing[0]); P.vl(495, 61, 9, r[4]);
    for (let y = 78; y < WALL_Y; y++) for (let x = x0; x < x1; x++) P.px(x, y, ((x + y) >> 2) % 2 ? (y === 78 ? M.gul[0] : M.gul[1]) : M.svart[2]);
    P.rect(452, 23, 52, 11, M.svart[2]); P.box(452, 23, 52, 11, M.gul[2]); P.hl(452, 23, 52, M.gul[0]);
    text(P, SMALL, sign, 478 - (textW(SMALL, sign) >> 1), 26, M.gul[1]);
  },
  socket(P) { P.block(268, 68, 6, 6, M.papper); P.px(270, 70, M.papper[4]); P.px(272, 70, M.papper[4]); },
  // stereo/radio på bänken bakom disken
  radio(P, items) {
    if (!items.stereo) return;
    P.rect(334, 63, 22, 13, M.rod[2]); P.hl(334, 63, 22, M.rod[0]); P.vl(334, 63, 13, M.rod[1]); P.hl(334, 75, 22, M.rod[4]);
    for (const x of [336, 348]) { P.rect(x, 66, 6, 7, M.svart[3]); P.rect(x + 1, 67, 4, 4, M.svart[1]); P.px(x + 2, 68, M.stal[1]); }
    P.rect(343, 66, 4, 2, M.turkos[0]); P.hl(343, 70, 4, M.gul[1]); P.hl(343, 72, 4, M.papper[1]);
    P.vl(354, 58, 5, M.stal[1]); P.px(354, 57, M.stal[0]);
  },
};

function paintWallDecor(P, wall, wallDk, theme, items = {}, lokal = 2) {
  WALL.neonPlate(P);
  WALL.shelf(P, items);
  WALL.ac(P, items);
  WALL.poster(P);
  WALL.clock(P);
  WALL.tv(P);
  WALL.extinguisher(P);
  WALL.door(P, theme?.workshopSign || $t('VERKSTAD'));
  WALL.socket(P);
  WALL.radio(P, items);
}

// Sliten lokal, del två: plywood för fönstren, spindelväv i hörnen, flagnande tapet och lite dunklare ljus
function paintShabby(P) {
  const r = M.kartong;
  for (const [x0, y0, x1, y1] of WIN) {
    for (let k = 0, y = y0 - 1; y < y1 + 1; k++, y += 11) {
      const h = Math.min(11, y1 + 1 - y), dx = [0, -1, 1, 0, -1][k], c = k % 2 ? r[1] : blanda(r[1], r[2], 0.4), bx = x0 - 2 + dx, bw = x1 - x0 + 4;
      P.rect(bx, y, bw, h, c); P.hl(bx, y, bw, r[0]); P.hl(bx, y + h - 1, bw, r[3]); P.hl(bx + 10 + k * 7, y + 4, 22, r[2]); P.hl(bx + 14 + k * 5, y + 6, 14, r[2]);
      if (k === 1 || k === 3) { P.rect(bx + 52, y + 4, 3, 2, r[3]); P.px(bx + 53, y + 4, r[4]); }
      for (const sx of [bx + 2, bx + bw - 4]) { P.rect(sx, y + 4, 2, 2, M.svart[2]); P.px(sx, y + 4, M.stal[1]); }
    }
    if (x0 === WIN[1][0]) { const t = $t('TRASIG'), w = Math.max(26, textW(SMALL, t) + 6), lx = x0 + 10, ly = y0 + 19; P.rect(lx + 1, ly + 1, w, 12, INK, 0.3); P.rect(lx, ly, w, 12, M.papper[1]); P.hl(lx, ly, w, M.papper[0]); P.hl(lx, ly + 11, w, M.papper[3]); P.rect(lx + (w >> 1) - 3, ly - 2, 7, 3, 0xf8e8a8, 0.9); text(P, SMALL, t, lx + 3, ly + 4, M.rod[2]); }
  }
  // spindelväv i övre hörnen
  const web = (cx, cy, dir) => {
    for (let i = 0; i < 14; i++) { P.px(cx + dir * i, cy + Math.round(i * 0.55), 0xe8e0d0, 0.55); P.px(cx + dir * Math.round(i * 0.5), cy + i, 0xe8e0d0, 0.55); P.px(cx + dir * i, cy + Math.round(i * 0.2), 0xe8e0d0, 0.4); }
    for (let i = 4; i < 13; i += 4) for (let j = 0; j <= i; j++) P.px(cx + dir * (i - Math.round(j * 0.55)), cy + Math.round(j * (i / 13) + i * 0.3), 0xf4ecdc, 0.4);
  };
  web(7, 8, 1); web(505, 8, -1);
  // flagnande tapet
  for (const [px, py, w, h] of [[252, 12, 9, 13], [446, 38, 7, 12]]) for (let y = 0; y < h; y++) { const l = w - Math.round(y * 0.45); P.hl(px, py + y, l, M.sten[y < 2 ? 1 : 2]); P.px(px + l, py + y, M.papper[1]); }
  // en trasig takspot hänger i sladden
  P.vl(132, 9, 5, M.svart[3]); P.rect(130, 14, 5, 4, M.svart[1]); P.hl(130, 14, 5, M.svart[0]); P.hl(131, 18, 3, M.betong[2]);
  P.darken(6, 7, 500, FH - 7, 0.93);
}

// Sliten lokal: fläckar, avflagad färg, hink under läckan
function paintWorn(P, wall) {
  // fuktfläck uppe på väggen
  P.oval(262, 14, 17, 8, 0x7c6444, 0.4); P.oval(260, 12, 11, 5, 0x6c5438, 0.4);
  // lagad puts: tegel som tittar fram
  P.rect(250, 38, 6, 12, M.sten[1]); for (let y = 39; y < 49; y += 3) { const dx = (y >> 1) & 1; P.rect(250 + dx, y, 4, 2, M.lera[2]); P.hl(250 + dx, y, 4, M.lera[1]); }
  sprickaV(P, 332, 36, 18, blanda(wall, INK, 0.6));
  // hink på golvet under läckan
  const bx = 260, by = WALL_Y + 24;
  P.skugga(bx + 2, by, 8, 2.4, 0.35);
  for (let y = 0; y < 10; y++) { const i = y >> 2; P.hl(bx - 6 + i, by - 10 + y, 12 - i * 2, M.stal[2]); P.hl(bx - 5 + i, by - 10 + y, 3, M.stal[1]); P.px(bx + 5 - i, by - 10 + y, M.stal[3]); }
  P.hl(bx - 6, by - 11, 12, M.stal[0]); P.hl(bx - 5, by - 10, 10, M.bla[1]); P.hl(bx - 4, by - 10, 3, M.bla[0]);
  // tejpad lapp på väggen
  P.rect(225, 60, 11, 9, M.papper[1]); P.hl(225, 60, 11, M.papper[0]); P.rect(229, 58, 4, 3, M.gul[0], 0.9); P.hl(227, 63, 7, M.papper[3]); P.hl(227, 65, 5, M.papper[3]);
}

// Källarhålan: förrådet till vänster bakom en plywoodvägg – kartonger, lastpall, rör och en lapp
function paintPartition(P, plan) {
  const px = plan.partition;
  const box = (x, y, w, h, tejp = M.papper) => {
    const r = M.kartong; P.rect(x + 2, y + h - 1, w + 2, 4, INK, 0.35);
    P.rect(x, y, w, h, r[1]); P.rect(x, y, w, 5, r[0]); P.hl(x, y + 5, w, r[3]); P.rect(x + w - 4, y + 5, 4, h - 5, r[2]); P.hl(x, y + h - 1, w, r[3]);
    P.rect(x + (w >> 1) - 2, y, 5, 5, tejp[2]); P.rect(x + (w >> 1) - 2, y + 6, 5, 4, tejp[3]); P.rect(x + 4, y + h - 9, 9, 5, r[3], 0.5); P.vl(x, y, h, r[0]);
  };
  box(40, 118, 32, 34); box(76, 136, 38, 44); box(28, 150, 42, 32, M.rod); box(28, 266, 36, 32); box(20, 296, 54, 40); box(80, 304, 42, 32, M.bla);
  // lastpall med lådor
  box(28, 360, 44, 34); box(76, 368, 34, 26, M.rod);
  P.rect(18, 393, 100, 4, M.tra[1]); P.hl(18, 393, 100, M.tra[0]); P.hl(18, 396, 100, M.tra[3]); for (const x of [20, 62, 104]) P.block(x, 397, 12, 6, M.tra); P.rect(18, 403, 100, 3, M.tra[2]); P.hl(18, 405, 100, M.tra[4]);
  // röret längs väggen
  P.rect(8, 92, 5, FH - 104, M.stal[2]); P.vl(9, 92, FH - 104, M.stal[0]); P.vl(12, 92, FH - 104, M.stal[4]); for (const y of [200, 330]) P.block(7, y, 7, 6, M.lera);
  P.rect(6, WALL_Y, px - 14, FH - WALL_Y, 0x2a1838, 0.46);
  // själva väggen sedd från sidan: plywood från tak till golv, skugga på butikssidan
  for (let k = 0, y = 7; y < FH - 6; k++, y += 40) { const h = Math.min(40, FH - 6 - y), r = M.kartong; P.rect(px - 8, y, 8, h, k % 2 ? r[1] : blanda(r[1], r[2], 0.4)); P.hl(px - 8, y, 8, r[0]); P.hl(px - 8, y + h - 1, 8, r[4]); P.vl(px - 7, y, h, r[0], 0.7); P.vl(px - 4, y + 8, 14, r[2]); for (const x of [px - 6, px - 3]) P.px(x, y + 5, M.svart[2]); }
  P.vl(px - 8, 7, FH - 13, M.kartong[4]); P.vl(px - 1, 7, FH - 13, M.kartong[3]);
  P.rect(px, WALL_Y, 7, FH - 6 - WALL_Y, 0x2a1428, 0.2); P.rect(px, WALL_Y, 3, FH - 6 - WALL_Y, 0x2a1428, 0.2);
  // lapp på väggen
  P.rect(px - 7, 40, 6, 22, M.papper[1]); P.vl(px - 5, 43, 16, M.papper[3]); P.vl(px - 3, 43, 12, M.papper[3]);
}

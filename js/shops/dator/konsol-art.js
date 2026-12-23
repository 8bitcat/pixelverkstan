// Konsolbänken i pixelstil: väggen med verktygstavlan, ESD-mattan, TV:n (tjock-TV före 2006,
// platt efter), konsolen uppifrån (stängd eller öppen med kortet), handkontrollen, skruvarna och
// skruvskålen – plus ikoner för reservdelarna och verktygen i lådan.
// Allt ritas i en låg upplösning (LW × LH logiska pixlar) och skalas upp utan utjämning.
// Ingen DOM vid import: filen laddas även i Node (via index.js).
import { hex, css, mul, mix, hash, SMALL, ctxText, textW } from '../../core/floor-pix.js';
import { attractFrame } from './art-products.js';
import { CONSOLE, SPOTS, KTEXT } from './konsol-fel.js';

export const LW = 320, LH = 180;
const MAT_Y = 54;

// ---------- Färgverktyg ----------
const H = (c) => (typeof c === 'number' ? c : hex(c));
const sh = (c, f) => css(mul(H(c), f));
const lt = (c, t) => css(mix(H(c), 0xfff0c8, t));
const dk = (c, t) => css(mix(H(c), 0x3a1424, t));
const pen = (g) => {
  const r = (x, y, w, h, c) => { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // fasad låda: ljus överkant/vänsterkant, mörk under/höger – aldrig en platt ruta
  const box = (x, y, w, h, c, edge = true) => {
    r(x, y, w, h, typeof c === 'number' ? css(c) : c);
    if (!edge || w < 3 || h < 3) return;
    r(x, y, w, 1, lt(c, 0.28)); r(x, y, 1, h, lt(c, 0.18));
    r(x, y + h - 1, w, 1, dk(c, 0.35)); r(x + w - 1, y, 1, h, dk(c, 0.28));
  };
  const disc = (cx, cy, rad, c) => { for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(Math.max(0, rad * rad - y * y))); r(cx - w, cy + y, w * 2 + 1, 1, c); } };
  const ring = (cx, cy, rad, c) => { for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; r(cx + Math.cos(t) * rad, cy + Math.sin(t) * rad, 1, 1, c); } };
  const rbox = (x, y, w, h, c, rad = 2) => { r(x + rad, y, w - rad * 2, h, c); r(x, y + rad, w, h - rad * 2, c); for (let i = 1; i < rad; i++) { r(x + rad - i, y + i, w - (rad - i) * 2, h - i * 2, c); } };
  return { r, box, disc, ring, rbox };
};

// ---------- Var allt ligger ----------
const BODY = { cart: [150, 86], disc: [150, 90], modern: [164, 94], dator: [176, 78], hand: [132, 78], vr: [140, 76] };
const PORTRAIT = { gameboy: [86, 120], gbc: [84, 118], ds: [104, 124], '3ds': [104, 124] };
export function benchLayout(shape) {
  const c = CONSOLE[shape] || { kind: 'cart', screws: 4 };
  const [w, h] = PORTRAIT[shape] || BODY[c.kind] || BODY.cart;
  const cx = c.kind === 'hand' ? 186 : 196, cy = c.kind === 'hand' && PORTRAIT[shape] ? 114 : 118;
  const body = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
  const hand = c.kind === 'hand';
  const tv = hand ? screenRect(shape, body) : { x: 10, y: 8, w: 92, h: 66 };
  const ctrl = ['hand', 'dator', 'vr'].includes(c.kind) ? null : { x: 12, y: 116, w: 86, h: 52 };
  const lid = { x: 262, y: 6, w: 54, h: 40 };
  const dish = { x: 296, y: 160 };
  const n = c.screws || 4;
  const SP = [[0.05, 0.08], [0.95, 0.08], [0.05, 0.86], [0.95, 0.86], [0.5, 0.08], [0.5, 0.86], [0.05, 0.47], [0.95, 0.47]];
  const screws = SP.slice(0, n).map(([u, v]) => [Math.round(body.x + u * body.w), Math.round(body.y + v * (body.h - 6))]);
  const power = hand ? [body.x + body.w - 10, body.y + 5] : [body.x + 16, body.y + body.h - 16];
  const spots = {};
  for (const [id, s] of Object.entries(SPOTS)) {
    if (s.ctrl && ctrl) spots[id] = [Math.round(ctrl.x + (id === 'spak' ? 0.3 : 0.7) * ctrl.w), Math.round(ctrl.y + 0.5 * ctrl.h)];
    else spots[id] = [Math.round(body.x + 6 + s.pos[0] * (body.w - 12)), Math.round(body.y + 5 + s.pos[1] * (body.h - 16))];
  }
  if (hand) { spots.knapp = [body.x + body.w - 26, body.y + body.h - 24]; spots.spak = [body.x + 18, body.y + body.h - 26]; }
  if (c.kind === 'dator') spots.tangent = [body.x + body.w / 2, body.y + body.h - 22];
  return { kind: c.kind, body, tv, ctrl, lid, dish, screws, power, spots, hand };
}
function screenRect(shape, b) {
  if (PORTRAIT[shape] && (shape === 'ds' || shape === '3ds')) return { x: b.x + 14, y: b.y + 8, w: b.w - 28, h: 44 };
  if (PORTRAIT[shape]) return { x: b.x + 14, y: b.y + 12, w: b.w - 28, h: 44 };
  const wide = ['switch', 'switch2', 'steamdeck', 'kometaflip'].includes(shape);
  return wide ? { x: b.x + 30, y: b.y + 10, w: b.w - 60, h: b.h - 24 } : { x: b.x + 34, y: b.y + 10, w: b.w - 68, h: b.h - 28 };
}

// ---------- Scenen ----------
// st: { shape, look, kind, year, kon, t, show (TV-läget eller null), boot (s sedan start), hints: [[x,y]…], open,
//       found: spot, glow: {spot: färg}, fixedSpots: Set, faultSpot, faultCue }
export function drawBench(g, L, st) {
  const p = pen(g), t = st.t;
  // vägg med verktygstavla i en träram
  p.r(0, 0, LW, MAT_Y, '#c08c5c');
  for (let y = 3; y < MAT_Y - 6; y += 5) for (let x = 3; x < LW; x += 5) { p.r(x, y, 1, 1, '#7c4c34'); p.r(x, y + 1, 1, 1, '#dcac78'); }
  p.r(0, 0, LW, 2, '#8a5438'); p.r(0, 2, LW, 1, '#a06a44');
  p.r(0, MAT_Y - 7, LW, 1, '#e8bc84'); p.r(0, MAT_Y - 6, LW, 4, '#a0643e'); p.r(0, MAT_Y - 2, LW, 2, '#5a3228');
  // verktyg som hänger på tavlan (bakom TV:n syns de inte)
  const hang = [[118, '#c9323a', 'mejsel'], [130, '#3a78d8', 'mejsel'], [142, '#e0a02a', 'mejsel'], [160, '#5a5a62', 'tang'], [182, '#2c2c30', 'kolv'], [214, '#3fb04a', 'mejsel'], [228, '#7a5bc9', 'mejsel']];
  for (const [x, c, k] of hang) {
    p.r(x + 1, 6, 2, 2, '#2a2018');
    if (k === 'mejsel') { p.box(x, 9, 4, 12, c); p.r(x + 1, 21, 2, 14, '#b8bcc4'); p.r(x + 1, 21, 1, 14, '#e8eaee'); }
    else if (k === 'tang') { p.box(x - 2, 9, 3, 16, '#c9323a'); p.box(x + 3, 9, 3, 16, '#c9323a'); p.r(x - 1, 25, 6, 3, '#8a8f9c'); p.r(x, 28, 4, 8, '#b8bcc4'); }
    else { p.box(x - 1, 9, 6, 14, '#2c2c30'); p.r(x + 1, 23, 2, 10, '#b8bcc4'); p.r(x + 1, 33, 2, 3, '#d8b24a'); }
  }
  // lampa
  p.r(244, 0, 2, 13, '#5a3228'); p.box(238, 12, 14, 4, '#dc4840'); p.box(235, 16, 20, 4, '#dc4840'); p.r(237, 20, 16, 1, '#fff4c0'); for (let i = 0; i < 5; i++) p.r(233 - i * 3, 22 + i * 5, 24 + i * 6, 5, `rgba(255,236,170,${0.17 - i * 0.03})`);
  // ESD-matta med rutnät och linjal
  p.r(0, MAT_Y, LW, LH - MAT_Y, '#a86c44');
  p.r(3, MAT_Y + 3, LW - 6, LH - MAT_Y - 5, '#2c5a58'); p.r(3, MAT_Y + 2, LW - 6, LH - MAT_Y - 5, '#3a786e');
  for (let y = MAT_Y + 8; y < LH - 4; y += 12) p.r(4, y, LW - 8, 1, '#46897c');
  for (let x = 12; x < LW - 4; x += 12) p.r(x, MAT_Y + 3, 1, LH - MAT_Y - 7, '#46897c');
  p.r(3, MAT_Y + 2, LW - 6, 1, '#7cc4a8'); p.r(3, MAT_Y + 2, 1, LH - MAT_Y - 5, '#5ca890');
  for (let x = 6; x < LW - 6; x += 4) p.r(x, LH - 5, 1, x % 20 === 6 ? 2 : 1, '#e8d8a0');
  // skärmens ljus på mattan
  if (st.show && !L.hand) for (let i = 0; i < 18; i++) p.r(L.tv.x + 6 + i * 4, L.tv.y + L.tv.h + 10, 2, 1, 'rgba(160,200,255,0.10)');

  if (!L.hand) drawTv(g, p, L.tv, st);
  else drawMagnifier(p, st);
  drawCable(p, L, st);
  if (L.ctrl) drawController(p, L.ctrl, st);
  drawConsole(g, p, L, st);
  // locket bredvid
  if (st.open) drawLidAside(p, L.lid, st);
  drawDish(p, L.dish, st.kon.screws.filter((x) => !x).length, st.screwType);
  // markeringar (hjälpläget)
  for (const h of st.hints || []) hintMark(p, h[0], h[1], t, h[2] || 9);
}

function hintMark(p, x, y, t, rad) {
  const a = 0.55 + 0.45 * Math.sin(t * 6), c = `rgba(255,214,64,${a.toFixed(2)})`, d = rad + Math.round(Math.sin(t * 6));
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.r(x + sx * d - (sx < 0 ? 0 : 3), y + sy * d - (sy < 0 ? 0 : 0), 4, 1, c); p.r(x + sx * d - (sx < 0 ? 0 : 0), y + sy * d - (sy < 0 ? 0 : 3), 1, 4, c); }
}

// ---------- TV ----------
function drawTv(g, p, R, st) {
  const crt = st.year < 2006;
  if (crt) {
    const wood = st.year < 1990;
    p.box(R.x, R.y, R.w, R.h, wood ? '#6a4628' : '#4a4a52');
    if (wood) for (let y = R.y + 3; y < R.y + R.h - 2; y += 3) p.r(R.x + 2, y, R.w - 4, 1, '#5a3a20');
    p.box(R.x + 4, R.y + 4, R.w - 22, R.h - 10, '#26262c');
    p.box(R.x + R.w - 16, R.y + 6, 12, R.h - 14, '#3a3a40');
    for (let i = 0; i < 3; i++) { p.disc(R.x + R.w - 10, R.y + 14 + i * 12, 3, '#8a8f9c'); p.r(R.x + R.w - 10, R.y + 12 + i * 12, 1, 3, '#2c2c30'); }
    p.r(R.x + 6, R.y + R.h, 10, 3, '#2a2a30'); p.r(R.x + R.w - 16, R.y + R.h, 10, 3, '#2a2a30');
  } else {
    p.box(R.x, R.y, R.w, R.h - 6, '#16161a');
    p.r(R.x + R.w / 2 - 10, R.y + R.h - 6, 20, 3, '#2c2c34'); p.r(R.x + R.w / 2 - 18, R.y + R.h - 3, 36, 3, '#3a3a44');
  }
  const S = crt ? { x: R.x + 7, y: R.y + 7, w: R.w - 28, h: R.h - 16 } : { x: R.x + 3, y: R.y + 3, w: R.w - 6, h: R.h - 12 };
  drawScreen(g, p, S, st, crt);
  if (crt) { p.r(S.x, S.y, S.w, 1, 'rgba(255,255,255,0.10)'); p.r(S.x, S.y, 1, S.h, 'rgba(255,255,255,0.07)'); }
  p.disc(R.x + (crt ? R.w - 10 : R.w - 6), R.y + R.h - (crt ? 9 : 9), 1, st.show ? '#e23b5a' : '#5a2a2a');
}
// handhållna: förstoringslampan på armen (skärmen sitter i själva konsolen)
function drawMagnifier(p, st) {
  p.r(30, 0, 3, 40, '#8a8f9c'); p.r(30, 40, 30, 3, '#8a8f9c');
  p.ring(60, 54, 15, '#d8d6d0'); p.ring(60, 54, 14, '#b8bcc4');
  p.disc(60, 54, 13, 'rgba(180,220,255,0.12)'); p.r(52, 46, 5, 2, 'rgba(255,255,255,0.35)');
}

// Skärmens innehåll: symtomet eller en fungerande spelbild
export function drawScreen(g, p, S, st, crt = true) {
  const t = st.t, show = st.show, T = KTEXT.tv;
  p.r(S.x, S.y, S.w, S.h, '#0a0b10');
  if (!show) { p.r(S.x + 3, S.y + 3, Math.round(S.w * 0.4), 1, 'rgba(255,255,255,0.06)'); return; }
  // uppstart: brus en kort stund
  if (st.boot < 0.6) { noise(p, S, t, 0.9); return; }
  const tone = st.year < 1990 ? '#3fb04a' : st.year < 2000 ? '#f0e030' : '#7ee8fa';
  const scene = (dim = 0) => { g.save(); attractFrame(g, st.kind === 'dator' && st.year < 1992 ? 'invaders' : 'platform', S.x, S.y, S.w, S.h, t, tone); g.restore(); if (dim) p.r(S.x, S.y, S.w, S.h, `rgba(0,0,0,${dim})`); };
  const label = (s, c = '#f4f2ec', y = S.y + S.h / 2 - 2) => { const w = textW(SMALL, s); ctxText(g, SMALL, s, Math.round(S.x + (S.w - w) / 2), Math.round(y), c); };
  const blink = Math.floor(t * 2) % 2;
  switch (show) {
    case 'ok': scene(); if (blink) label(T.ok, '#f4f2ec', S.y + S.h - 9); break;
    case 'grafik': scene(); for (let i = 0; i < 14; i++) { const x = S.x + Math.floor(hash(i, Math.floor(t * 3)) * (S.w - 6)), y = S.y + Math.floor(hash(i, 7 + Math.floor(t * 3)) * (S.h - 6)); p.r(x, y, 6, 6, ['#e23b5a', '#3a78d8', '#f0e030', '#f4f2ec'][i % 4]); p.r(x + 1, y + 2, 4, 1, '#0a0b10'); } break;
    case 'blink': p.r(S.x, S.y, S.w, S.h, blink ? '#8a8a8a' : '#0a0b10'); break;
    case 'svart': label(T.ingen, blink ? '#8a8f9c' : '#5a5f6a'); break;
    case 'brus': scene(0.3); noise(p, S, t, 0.55); break;
    case 'ljud': scene(); speaker(p, S.x + S.w - 14, S.y + 4, true); break;
    case 'svag': scene(0.82); break;
    case 'knapp': scene(0.3); if (blink) label(T.knapp); pad(p, S.x + S.w / 2 - 6, S.y + S.h - 12); break;
    case 'disk': p.r(S.x, S.y, S.w, S.h, '#f4f2ec'); p.box(S.x + S.w / 2 - 8, S.y + 6, 16, 16, '#3a78d8'); p.r(S.x + S.w / 2 - 4, S.y + 7, 8, 5, '#b8bcc4'); p.r(S.x + S.w / 2 - 5, S.y + 15, 10, 6, '#f4f2ec'); label(T.disk, '#2c2c30', S.y + S.h - 12); break;
    case 'gron': p.r(S.x, S.y, S.w, S.h, '#2aa83a'); break;
    case 'tid': p.r(S.x, S.y, S.w, S.h, '#1c3a8a'); label('00:00  01-01', '#f4f2ec', S.y + 8); label(T.tid, blink ? '#f0e030' : '#f4f2ec'); break;
    case 'skiva': { p.r(S.x, S.y, S.w, S.h, '#14161e'); const cx = S.x + S.w / 2, cy = S.y + S.h / 2 - 6; p.disc(cx, cy, 8, '#b8bcc4'); p.disc(cx, cy, 2, '#14161e'); const a = t * 6; p.r(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 2, 2, '#f4f2ec'); label(T.skiva, '#f4f2ec', S.y + S.h - 10); break; }
    case 'ylod': case 'rrod': case 'frag': break;   // TV:n är svart – lamporna på konsolen säger allt
    case 'varm': if (st.boot < 3) scene(); else { scene(0.6); thermo(p, S.x + S.w / 2 - 3, S.y + 6); if (blink) label(T.varm, '#e23b5a', S.y + S.h - 10); } break;
    case 'stick': { scene(); const dx = Math.round((st.boot * 8) % 20); p.r(S.x + 6, S.y + S.h - 10, 8, 2, '#f0e030'); p.r(S.x + 5, S.y + S.h - 11, 2, 4, '#f0e030'); p.r(S.x + S.w - 20 - dx, S.y + 6, 3, 3, '#e23b5a'); break; }
    case 'rader': scene(); for (let i = 0; i < 5; i++) p.r(S.x + 6 + i * Math.round(S.w / 6), S.y, 2, S.h, '#0a0b10'); break;
    case 'halv': scene(); p.r(S.x, S.y, S.w, Math.round(S.h / 2), '#0a0b10'); break;
    case 'ladd': p.r(S.x, S.y, S.w, S.h, '#0a0b10'); battery(p, S.x + S.w / 2 - 8, S.y + S.h / 2 - 10, blink); label(T.ladd, '#e23b5a', S.y + S.h - 10); break;
    case 'lucka': scene(0.5); label(T.lucka, '#f4f2ec'); break;
    case 'stang': if (st.boot < 2) scene(); break;
    case 'spar': scene(0.5); if (blink) label(T.spar, '#f4f2ec'); break;
    default: scene();
  }
  if (crt) for (let y = S.y; y < S.y + S.h; y += 2) p.r(S.x, y, S.w, 1, 'rgba(0,0,0,0.16)');
}
function noise(p, S, t, a) { const k = Math.floor(t * 20); for (let y = S.y; y < S.y + S.h; y += 1) for (let x = S.x; x < S.x + S.w; x += 2) if (hash(x, y, k) < a * 0.5) { const v = Math.floor(hash(y, x, k) * 200 + 40); p.r(x, y, 2, 1, `rgb(${v},${v},${v})`); } }
function speaker(p, x, y, mute) { p.r(x, y + 2, 3, 4, '#f4f2ec'); p.r(x + 3, y, 2, 8, '#f4f2ec'); if (mute) for (let i = 0; i < 5; i++) { p.r(x + 6 + i, y + 1 + i, 1, 1, '#e23b5a'); p.r(x + 10 - i, y + 1 + i, 1, 1, '#e23b5a'); } }
function pad(p, x, y) { p.box(x, y, 12, 6, '#8a8f9c'); p.r(x + 2, y + 2, 3, 1, '#2c2c30'); p.r(x + 3, y + 1, 1, 3, '#2c2c30'); p.r(x + 8, y + 2, 2, 2, '#e23b5a'); }
function thermo(p, x, y) { p.r(x + 1, y, 3, 9, '#f4f2ec'); p.r(x + 2, y + 3, 1, 6, '#e23b5a'); p.disc(x + 2, y + 10, 2, '#e23b5a'); }
function battery(p, x, y, on) { p.box(x, y, 16, 9, '#f4f2ec'); p.r(x + 16, y + 3, 2, 3, '#f4f2ec'); p.r(x + 1, y + 1, 14, 7, '#0a0b10'); if (on) p.r(x + 2, y + 2, 3, 5, '#e23b5a'); }

// kabeln mellan konsolen och TV:n
function drawCable(p, L, st) {
  if (L.hand) return;
  const [x0, y0] = [L.body.x + 6, L.body.y + 10], [x1, y1] = [L.tv.x + L.tv.w - 4, L.tv.y + L.tv.h - 2];
  const c = st.year >= 2005 ? '#1c1c22' : '#2c2c30';
  for (let i = 0; i <= 40; i++) { const u = i / 40, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 14; p.r(x, y, 2, 2, c); }
  p.r(x1 - 1, y1 - 2, 4, 3, st.year >= 2005 ? '#3a3a44' : '#d8b24a');
}

// ---------- Handkontrollen ----------
function ctrlStyle(year) { return year < 1985 ? 'joy' : year < 1991 ? 'rect' : year < 1996 ? 'bone' : 'modern'; }
function drawController(p, R, st) {
  const cy = st.conYear || st.year;
  const style = st.shape === 'n64' ? 'three' : st.shape === 'atari2600' ? 'joy' : ctrlStyle(cy);
  const body = st.look.pad || (['nes', 'snes', 'wii', 'xbox360', 'ps5', 'dreamcast', 'playstation'].includes(st.shape) ? '#b8b4ab' : '#2c2c34');
  const x = R.x, y = R.y, open = st.open;
  // sladd till konsolen (trådlösa efter 2005)
  if (cy < 2005) for (let i = 0; i < 30; i++) { const u = i / 30; p.r(x + R.w - 6 + u * 20, y + 6 - Math.sin(u * 3) * 4 - u * 8, 2, 2, '#1c1c22'); }
  if (style === 'joy') {
    p.box(x + 18, y + 12, 40, 34, '#1c1a18'); p.r(x + 20, y + 14, 36, 2, '#3a3632');
    p.disc(x + 38, y + 29, 7, '#2a2724'); p.box(x + 36, y + 6, 4, 22, '#1c1a18'); p.r(x + 26, y + 16, 6, 4, '#c9323a');
  } else if (style === 'rect') {
    p.box(x + 4, y + 12, 70, 28, body); p.r(x + 8, y + 16, 62, 20, '#2c2c30');
  } else if (style === 'three') {
    p.box(x + 4, y + 8, 76, 18, body); p.box(x + 6, y + 24, 14, 22, body); p.box(x + 34, y + 24, 14, 24, body); p.box(x + 64, y + 24, 14, 22, body);
  } else {
    p.rbox(x + 4, y + 10, 76, 26, body, 4); p.rbox(x + 6, y + 28, 22, 20, body, 4); p.rbox(x + 56, y + 28, 22, 20, body, 4);
    p.r(x + 6, y + 10, 72, 1, lt(body, 0.25));
  }
  if (!open) {
    // knappar
    p.r(x + 14, y + 22, 9, 3, '#1c1c22'); p.r(x + 17, y + 19, 3, 9, '#1c1c22');
    p.disc(x + 60, y + 24, 2, '#c9323a'); p.disc(x + 66, y + 20, 2, style === 'modern' ? '#3a78d8' : '#c9323a');
    if (style === 'modern' || style === 'three') { p.disc(x + 30, y + 34, 4, '#1c1c22'); p.disc(x + 30, y + 33, 3, '#3a3a44'); }
  } else if (style === 'joy') {
    // öppen joystick: kretskortet med de fem kontaktbladen
    p.r(x + 22, y + 16, 32, 26, '#2a6a3a');
    for (let i = 0; i < 5; i++) p.r(x + 25 + i * 6, y + 20, 3, 3, '#c8ccd4');
    p.disc(x + 38, y + 32, 4, '#1c1a18'); p.r(x + 26, y + 36, 6, 3, '#c9323a');
    cue(p, st, 'knapp', x + 38, y + 24);
  } else {
    // öppen: kretskort, membran och spak
    p.r(x + 10, y + 14, 64, 16, '#2a6a3a');
    for (let i = 0; i < 6; i++) p.r(x + 12 + i * 10, y + 18, 6, 1, '#d8b24a');
    p.rbox(x + 50, y + 16, 22, 14, '#3a3a40', 2);
    for (let i = 0; i < 4; i++) p.disc(x + 55 + (i % 2) * 10, y + 20 + Math.floor(i / 2) * 6, 2, '#1c1c22');
    p.box(x + 14, y + 16, 14, 12, '#3a3a40'); p.r(x + 18, y + 18, 6, 1, '#1c1c22'); p.r(x + 20, y + 16, 2, 10, '#1c1c22');
    if (style === 'modern' || style === 'three') { p.box(x + 22, y + 30, 14, 12, '#5a5a62'); p.disc(x + 29, y + 36, 3, '#2c2c30'); }
    cue(p, st, 'knapp', x + 61, y + 23);
    cue(p, st, 'spak', x + 29, y + 36);
  }
}

// ---------- Konsolen ----------
function drawConsole(g, p, L, st) {
  const B = L.body, look = st.look, bodyC = look.body || '#2c2c30';
  // skugga
  p.r(B.x + 3, B.y + B.h, B.w, 3, 'rgba(0,0,0,0.28)'); p.r(B.x + B.w, B.y + 3, 3, B.h, 'rgba(0,0,0,0.22)');
  if (!st.open) {
    // ovansida + framsida
    p.box(B.x, B.y, B.w, B.h - 6, bodyC);
    p.box(B.x, B.y + B.h - 6, B.w, 6, sh(bodyC, 0.72));
    closedDetails(g, p, L, st);
  } else {
    // botten med kretskortet
    p.box(B.x, B.y, B.w, B.h, sh(bodyC, 0.62));
    p.r(B.x + 3, B.y + 3, B.w - 6, B.h - 6, sh(bodyC, 0.45));
    pcb(p, L, st);
  }
  // skruvar
  for (let i = 0; i < L.screws.length; i++) screw(p, L.screws[i][0], L.screws[i][1], st.screwType, st.kon.screws[i]);
  // lampor
  leds(p, L, st);
}

function closedDetails(g, p, L, st) {
  const B = L.body, look = st.look, s = st.shape, k = L.kind, bodyC = look.body || '#2c2c30';
  const x = B.x, y = B.y, w = B.w, h = B.h - 6;
  const vents = (x0, y0, n, len, c) => { for (let i = 0; i < n; i++) p.r(x0 + i * 3, y0, 1, len, c); };
  // handkontrollsuttag och lampa på framsidan
  if (k === 'cart' || k === 'disc') for (let i = 0; i < 2; i++) { p.r(x + w * 0.62 + i * 14, y + h + 1, 10, 4, '#16161a'); p.r(x + w * 0.62 + i * 14 + 2, y + h + 2, 6, 1, '#3a3a44'); }
  if (k === 'cart') {
    if (s === 'atari2600') {
      p.r(x, y + h * 0.55, w, h * 0.45, look.wood); for (let i = 0; i < 5; i++) p.r(x + 2, y + h * 0.58 + i * 6, w - 4, 1, sh(look.wood, 0.8));
      for (let i = 0; i < 6; i++) { p.box(x + 14 + i * 22, y + h * 0.62, 8, 6, '#b8bcc4'); p.r(x + 17 + i * 22, y + h * 0.62 - 3, 2, 4, '#2c2c30'); }
      for (let i = 0; i < 14; i++) p.r(x + 4, y + 4 + i * 3, w - 8, 1, sh(bodyC, 0.8));
      p.box(x + w / 2 - 22, y + 10, 44, 14, look.panel);
    } else if (s === 'nes') {
      p.box(x + 8, y + h - 30, w - 16, 26, look.flap); p.r(x + 8, y + h - 18, w - 16, 1, sh(look.flap, 0.7));
      p.r(x, y + 10, w, 2, look.stripe); vents(x + 10, y + 16, 12, 8, sh(bodyC, 0.8));
    } else if (s === 'snes') {
      p.rbox(x + w / 2 - 34, y + 12, 68, 18, look.top, 3); p.r(x + w / 2 - 28, y + 18, 56, 6, '#1c1c22');
      p.box(x + 18, y + h - 22, 16, 8, look.btn); p.box(x + w - 34, y + h - 22, 16, 8, look.btn2 || look.btn);
    } else if (s === 'megadrive') {
      p.disc(x + w / 2, y + h / 2, 26, look.ring); p.ring(x + w / 2, y + h / 2, 26, sh(look.ring, 1.4)); p.box(x + w / 2 - 20, y + h / 2 - 5, 40, 10, '#0c0c10');
      ctxText(g, SMALL, '16-BIT', x + 12, y + h - 12, look.gold);
    } else if (s === 'n64') {
      p.rbox(x + 4, y + 4, w - 8, h - 8, sh(bodyC, 1.15), 6); p.box(x + w / 2 - 26, y + h / 2 - 6, 52, 12, '#16161c');
      p.box(x + w / 2 - 22, y + 6, 44, 12, look.top); p.disc(x + 20, y + h - 14, 4, look.btn);
    } else {
      // Master System, Neo Geo
      p.r(x, y + 14, w, 3, look.stripe || look.gold || '#c9323a');
      p.box(x + w / 2 - 30, y + 24, 60, 12, look.slot || '#16161c');
      vents(x + 10, y + h - 20, 18, 10, sh(bodyC, 0.7));
      if (look.gold) ctxText(g, SMALL, 'NEO GEO', x + 10, y + 4, look.gold);
    }
  } else if (k === 'disc') {
    if (['ps2', 'xbox', 'wii'].includes(s)) {
      for (let i = 0; i < 9; i++) p.r(x + 6, y + 6 + i * 8, w - 12, 3, sh(bodyC, i % 2 ? 0.85 : 1.15));
      p.box(x + 20, y + h - 10, w - 40, 6, sh(bodyC, 0.6));
      if (s === 'xbox') { p.disc(x + w / 2, y + h / 2, 12, look.x); p.disc(x + w / 2, y + h / 2, 8, look.jewel); }
      if (s === 'ps2') p.r(x + w - 14, y + 4, 4, h - 8, look.stripe);
      if (s === 'wii') p.r(x + 4, y + h - 8, 4, 2, look.light);
    } else if (s === 'gamecube') {
      p.box(x + 10, y + 4, w - 20, 14, look.handle); p.disc(x + w / 2, y + h / 2 + 6, 26, look.top); p.disc(x + w / 2, y + h / 2 + 6, 22, sh(look.top, 0.9));
      p.box(x + w / 2 - 8, y + h / 2 - 2, 16, 16, sh(look.top, 1.2));
    } else {
      // PS1, Saturn, Dreamcast: runt lock
      const lid = look.lid || sh(bodyC, 0.9);
      p.disc(x + w / 2 - 14, y + h / 2, 30, sh(lid, 0.8)); p.disc(x + w / 2 - 14, y + h / 2, 28, lid);
      p.r(x + w / 2 - 30, y + h / 2 - 20, 14, 1, lt(lid, 0.3));
      if (look.swirl) { p.ring(x + w - 26, y + 18, 6, look.swirl); p.ring(x + w - 26, y + 18, 3, look.swirl); }
      p.box(x + w - 34, y + h - 20, 12, 8, look.btn || '#2c2c30'); p.box(x + w - 20, y + h - 20, 12, 8, look.btn || '#2c2c30');
    }
  } else if (k === 'modern') {
    for (let yy = y + 6; yy < y + h - 6; yy += 4) for (let xx = x + w - 40; xx < x + w - 8; xx += 4) p.r(xx, yy, 2, 2, look.vent || sh(bodyC, 0.7));
    if (s === 'xbox360') { p.disc(x + 22, y + h - 18, 9, look.side); p.ring(x + 22, y + h - 18, 9, look.ring); }
    if (s === 'ps4') { p.r(x, y + h / 2, w, 2, look.slant); p.r(x + 8, y + h - 4, w - 50, 1, look.light); }
    if (s === 'ps5') { p.r(x + w / 2 - 14, y, 28, h, look.core); p.r(x + w / 2 - 2, y + 4, 4, h - 8, look.light); }
    if (s === 'seriesx') { p.disc(x + w / 2 - 14, y + h / 2, 22, look.vent); for (let i = -18; i <= 18; i += 4) p.r(x + w / 2 - 14 + i, y + h / 2 - 1, 2, 2, look.top); }
    if (s === 'xboxone') { p.r(x + 4, y + 4, w / 2, h - 8, sh(bodyC, 1.25)); p.disc(x + 18, y + h - 14, 3, look.light); }
    if (s === 'ps3') { p.r(x + 4, y + 6, w - 50, h - 12, look.gloss); p.r(x + 10, y + 10, w - 70, 2, 'rgba(255,255,255,0.18)'); }
    if (s === 'wiiu') { p.r(x + 4, y + h - 8, w - 8, 2, look.light); }
    p.r(x + 10, y + h - 3, w * 0.4, 1, sh(bodyC, 0.5));
  } else if (k === 'dator') {
    // tangentbord
    const kx = x + 12, ky = y + 18, kw = w - (s === 'amiga500' ? 44 : 24), rows = 5;
    p.box(kx - 2, ky - 2, kw + 4, rows * 9 + 4, sh(bodyC, 0.7));
    for (let r = 0; r < rows; r++) for (let c = 0; c < Math.floor(kw / 9); c++) { const kxx = kx + c * 9 + (r % 2) * 3; if (kxx + 8 > kx + kw) continue; p.box(kxx, ky + r * 9, 8, 8, look.keys); p.r(kxx + 2, ky + r * 9 + 2, 4, 1, lt(look.keys, 0.25)); }
    p.r(kx + 24, ky + rows * 9 - 9, 60, 8, look.keys);
    p.box(x + 10, y + 5, 22, 6, look.badge);
    if (s === 'amiga500') { p.box(x + w - 28, y + 24, 22, 5, '#1c1c20'); p.r(x + w - 10, y + 23, 4, 1, '#c9323a'); }
  } else if (k === 'hand') {
    const S = L.tv;
    p.box(S.x - 4, S.y - 4, S.w + 8, S.h + 8, '#2c2c34');
    if (['switch', 'switch2'].includes(s)) { p.rbox(x, y, 26, h, look.blue, 4); p.rbox(x + w - 26, y, 26, h, look.red, 4); p.disc(x + 13, y + 18, 5, '#1c1c22'); p.disc(x + w - 13, y + 40, 5, '#1c1c22'); for (let i = 0; i < 4; i++) p.disc(x + w - 13 + [0, 5, 0, -5][i], y + 18 + [-5, 0, 5, 0][i], 1, '#2c2c30'); }
    else if (s === 'steamdeck') { p.disc(x + 14, y + 16, 6, '#1c1c22'); p.disc(x + w - 14, y + 16, 6, '#1c1c22'); p.box(x + 8, y + h - 24, 14, 14, sh(bodyC, 1.3)); p.box(x + w - 22, y + h - 24, 14, 14, sh(bodyC, 1.3)); }
    else {
      const portrait = !!PORTRAIT[s], by = portrait ? S.y + S.h + 14 : y + h / 2;
      const dx = portrait ? x + 18 : x + 16, ax = portrait ? x + w - 22 : x + w - 18;
      p.r(dx - 6, by - 2, 13, 4, '#1c1c22'); p.r(dx - 2, by - 6, 4, 13, '#1c1c22');
      p.disc(ax, by - 3, 3, look.btn); p.disc(ax - 8, by + 3, 3, look.btn);
      if (portrait && s !== 'ds' && s !== '3ds') for (let i = 0; i < 6; i++) p.r(x + w - 26 + i * 3, y + h - 14 + i, 1, 8, sh(bodyC, 0.7));
      if (s === 'ds' || s === '3ds') { p.r(x + 4, S.y + S.h + 6, w - 8, 2, sh(bodyC, 0.7)); p.box(x + w / 2 - 18, S.y + S.h + 12, 36, 26, '#5a6a7a'); }
    }
  } else if (k === 'vr') {
    p.rbox(x + 6, y + 4, w - 12, h - 10, bodyC, 8);
    p.r(x, y + h / 2 - 6, 8, 12, look.strap); p.r(x + w - 8, y + h / 2 - 6, 8, 12, look.strap);
    for (const [u, v] of [[0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]]) { p.disc(x + u * w, y + v * h, 4, look.lens); p.r(x + u * w - 1, y + v * h - 2, 1, 1, '#8a8f9c'); }
  }
  // strömknapp
  const [px, py] = L.power;
  p.box(px - 3, py - 3, 7, 6, sh(bodyC, 0.55)); p.r(px - 1, py - 1, 3, 2, lt(bodyC, 0.4));
  // skärmen på handhållna
  if (L.hand) drawScreen(g, p, L.tv, st, false);
}

// ---------- Kretskortet ----------
function pcb(p, L, st) {
  const B = L.body, x = B.x + 6, y = B.y + 5, w = B.w - 12, h = B.h - 12;
  const green = st.year < 1995 ? '#2f6a3a' : st.year < 2010 ? '#2a5a3a' : '#1f3a4a';
  p.box(x, y, w, h, green);
  for (let i = 0; i < 18; i++) { const yy = y + 3 + Math.floor(hash(i, 3) * (h - 6)); p.r(x + 2, yy, w - 4, 1, sh(green, 1.25)); }
  for (let i = 0; i < 12; i++) { const xx = x + 3 + Math.floor(hash(i, 9) * (w - 6)); p.r(xx, y + 2, 1, h - 4, sh(green, 1.18)); }
  for (let i = 0; i < 30; i++) p.r(x + 2 + Math.floor(hash(i, 5) * (w - 4)), y + 2 + Math.floor(hash(i, 6) * (h - 4)), 1, 1, '#d8b24a');
  // fyllnadskretsar
  for (let i = 0; i < 5; i++) { const cx = x + 10 + Math.floor(hash(i, 11) * (w - 30)), cy = y + 8 + Math.floor(hash(i, 12) * (h - 20)); chip(p, cx, cy, 10, 6, '#1c1c22'); }
  for (const id of st.spots) part(p, id, L.spots[id], st);
}
function chip(p, x, y, w, h, c) { p.box(x, y, w, h, c); for (let i = 1; i < w - 1; i += 2) { p.r(x + i, y - 1, 1, 1, '#b8bcc4'); p.r(x + i, y + h, 1, 1, '#b8bcc4'); } p.r(x + 1, y + 1, 1, 1, '#5a5a62'); }
function part(p, id, at, st) {
  if (!at) return;
  const [x, y] = at, fixed = st.fixedSpots?.has(id);
  if (SPOTS[id]?.ctrl && !L_HAND(st)) return;   // sitter i handkontrollen
  switch (id) {
    case 'kontakt': p.box(x - 26, y - 4, 52, 8, '#1c1c22'); for (let i = 0; i < 24; i++) p.r(x - 24 + i * 2, y - 2, 1, 4, fixed ? '#f0d060' : '#c9a23a'); break;
    case 'chip': chip(p, x - 9, y - 6, 18, 12, '#16161a'); p.r(x - 5, y - 1, 10, 1, '#5a5a62'); break;
    case 'kond': for (let i = 0; i < 4; i++) { const cx = x - 9 + (i % 2) * 10, cy = y - 5 + Math.floor(i / 2) * 10; p.disc(cx, cy, 3, fixed ? '#2a4ad8' : '#1c2a6a'); p.r(cx - 1, cy, 3, 1, '#b8bcc4'); p.r(cx, cy - 1, 1, 3, '#b8bcc4'); } break;
    case 'reg': p.box(x - 5, y - 8, 10, 6, '#b8bcc4'); p.box(x - 4, y - 2, 8, 6, '#1c1c22'); for (let i = 0; i < 3; i++) p.r(x - 3 + i * 3, y + 4, 1, 3, '#b8bcc4'); break;
    case 'port': p.box(x - 7, y - 4, 14, 8, '#8a8f9c'); p.r(x - 5, y - 2, 10, 4, '#1c1c22'); break;
    case 'laser': p.disc(x, y, 12, '#3a3a40'); p.disc(x, y, 3, '#8a8f9c'); p.r(x + 6, y - 2, 18, 1, '#b8bcc4'); p.r(x + 6, y + 2, 18, 1, '#b8bcc4'); p.box(x + 10, y - 4, 8, 8, '#2c2c30'); p.disc(x + 14, y, 2, fixed ? '#7ec8ff' : '#3a78d8'); break;
    case 'batt': if (st.shape === 'psp' || st.kind === 'hand' && st.shape !== 'ds' && st.shape !== '3ds') { p.box(x - 10, y - 5, 20, 10, '#3a3a44'); p.r(x - 8, y - 3, 16, 1, '#e0a02a'); } else { p.disc(x, y, 4, '#b8bcc4'); p.r(x - 2, y - 2, 2, 1, '#f4f2ec'); } break;
    case 'cpu': p.box(x - 14, y - 10, 28, 20, '#8a8f9c'); for (let i = 0; i < 7; i++) p.r(x - 12 + i * 4, y - 9, 2, 18, '#5a5f6a'); break;
    case 'flak': p.disc(x, y, 9, '#1c1c22'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + st.t * (st.show ? 12 : 0); p.r(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 2, 2, '#5a5a62'); } p.disc(x, y, 2, '#3a3a44'); break;
    case 'psu': p.box(x - 16, y - 9, 32, 18, '#8a8f9c'); for (let i = 0; i < 8; i++) p.r(x - 14 + i * 4, y - 7, 2, 6, '#5a5f6a'); p.box(x + 2, y + 2, 10, 5, '#e0a02a'); break;
    case 'rem': p.disc(x - 10, y, 3, '#5a5a62'); p.disc(x + 10, y, 3, '#5a5a62'); p.r(x - 10, y - 3, 20, 1, '#1c1c22'); p.r(x - 10, y + (fixed ? 3 : 5), 20, 1, '#1c1c22'); break;
    case 'minne': p.box(x - 10, y - 4, 20, 8, '#1c1c22'); p.box(x - 7, y - 3, 14, 6, fixed ? '#3a3a44' : '#2c2c30'); break;
    case 'flop': p.box(x - 14, y - 8, 28, 16, '#8a8f9c'); p.r(x - 10, y - 2, 20, 3, '#2c2c30'); p.r(x + 2, y + 3, 6, 2, '#5a4a3a'); break;
    case 'tangent': p.box(x - 50, y - 8, 100, 16, '#b8bcc4'); for (let i = 0; i < 24; i++) p.disc(x - 46 + i * 4, y - 3 + (i % 2) * 5, 1, '#3a3a44'); break;
    case 'skarm': p.box(x - 24, y - 10, 48, 20, '#5a6a5a'); p.r(x - 22, y + 10, 44, 2, '#e0a02a'); break;
    case 'flat': p.r(x - 16, y - 2, 32, 4, '#e0a02a'); p.box(x + 14, y - 4, 8, 8, '#2c2c30'); break;
    case 'kamera': for (let i = 0; i < 4; i++) { p.disc(x + (i % 2) * 40 - 4, y + Math.floor(i / 2) * 24 - 8, 4, '#1c1c22'); p.r(x + (i % 2) * 40 - 5, y + Math.floor(i / 2) * 24 - 9, 1, 1, '#8a8f9c'); } break;
    case 'knapp': p.rbox(x - 10, y - 7, 20, 14, '#3a3a40', 2); for (let i = 0; i < 4; i++) p.disc(x - 5 + (i % 2) * 10, y - 3 + Math.floor(i / 2) * 6, 2, '#1c1c22'); break;
    case 'spak': p.box(x - 7, y - 7, 14, 14, '#5a5a62'); p.disc(x, y, 4, '#2c2c30'); break;
  }
  cue(p, st, id, x, y);
}
const L_HAND = (st) => st.kind === 'hand';
// synliga spår av felet (smuts, läckage, uppsvällt) – försvinner när felet är åtgärdat
function cue(p, st, id, x, y) {
  if (st.faultSpot !== id || st.fixedSpots?.has(id)) return;
  const c = st.faultCue;
  if (c === 'smuts') for (let i = 0; i < 16; i++) p.r(x - 10 + Math.floor(hash(i, 1) * 20), y - 5 + Math.floor(hash(i, 2) * 10), 1, 1, i % 3 ? '#6a6050' : '#8a8070');
  else if (c === 'lack') { p.r(x - 6, y + 2, 9, 3, 'rgba(120,80,30,0.75)'); p.r(x - 4, y + 5, 5, 1, 'rgba(120,80,30,0.6)'); }
  else if (c === 'syra') for (let i = 0; i < 10; i++) p.r(x - 6 + Math.floor(hash(i, 4) * 12), y - 4 + Math.floor(hash(i, 5) * 8), 2, 1, i % 2 ? '#8ad0a0' : '#e8f0e0');
  else if (c === 'svall') { p.r(x - 11, y - 6, 22, 1, '#e0a02a'); p.r(x - 11, y + 5, 22, 1, '#e0a02a'); }
}

function screw(p, x, y, type, inPlace) {
  if (!inPlace) { p.disc(x, y, 2, '#16161a'); p.r(x - 1, y - 1, 1, 1, '#2c2c30'); return; }
  p.disc(x, y, 2, '#c8ccd4'); p.r(x - 2, y - 1, 1, 1, '#f4f6fa'); p.r(x + 1, y + 2, 2, 1, '#6a6f7a');
  head(p, x, y, type);
}
function head(p, x, y, type) {
  const c = '#3a3a44';
  if (type === 'phillips') { p.r(x - 1, y, 3, 1, c); p.r(x, y - 1, 1, 3, c); }
  else if (type === 'gamebit') { p.ring(x, y, 1, c); p.r(x, y, 1, 1, '#c8ccd4'); }
  else if (type === 'triwing') { p.r(x, y - 1, 1, 2, c); p.r(x - 1, y + 1, 1, 1, c); p.r(x + 1, y + 1, 1, 1, c); }
  else { p.r(x - 1, y - 1, 3, 3, c); p.r(x, y, 1, 1, '#c8ccd4'); }
}
// magnetskålen för skruvarna
function drawDish(p, d, n, type) {
  p.disc(d.x + 1, d.y + 2, 10, 'rgba(0,0,0,0.3)');
  p.disc(d.x, d.y, 10, '#5a5f6a'); p.disc(d.x, d.y, 9, '#8a8f9c'); p.disc(d.x, d.y, 7, '#3a3d44');
  p.r(d.x - 6, d.y - 7, 5, 1, '#c8ccd4');
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = 1 + (i % 3) * 2; screw(p, Math.round(d.x + Math.cos(a) * r), Math.round(d.y + Math.sin(a) * r), type, true); }
}
function drawLidAside(p, R, st) {
  const c = st.look.body || '#2c2c30';
  p.r(R.x + 2, R.y + R.h, R.w, 2, 'rgba(0,0,0,0.3)');
  p.box(R.x, R.y, R.w, R.h, sh(c, 0.85));
  p.r(R.x + 3, R.y + 3, R.w - 6, R.h - 6, sh(c, 0.6));
  for (let i = 0; i < 5; i++) p.r(R.x + 6, R.y + 7 + i * 6, R.w - 12, 1, sh(c, 0.5));
}
function leds(p, L, st) {
  const [x, y] = L.power, show = st.show, t = st.t;
  if (!show || st.open) { p.r(x + 5, y - 1, 2, 2, '#3a2a2a'); return; }
  const blink = Math.floor(t * 2) % 2;
  if (show === 'rrod') { for (let i = 0; i < 4; i++) p.r(x + 6 + (i % 2) * 4, y - 3 + Math.floor(i / 2) * 4, 2, 2, i < 3 ? '#ff3030' : '#3a2a2a'); return; }
  if (show === 'ylod') { p.r(x + 5, y - 1, 3, 2, st.boot < 2.5 ? '#ffd030' : blink ? '#ff3030' : '#3a2a2a'); return; }
  if (show === 'frag') { p.r(x + 5, y - 1, 3, 2, blink ? '#ff3030' : '#3fd04a'); return; }
  if (show === 'blink') { p.r(x + 5, y - 1, 3, 2, blink ? '#ff3030' : '#3a2a2a'); return; }
  if (show === 'svart' && ['reg7805', 'xb1psu'].includes(st.fault)) { p.r(x + 5, y - 1, 3, 2, '#3a2a2a'); return; }
  if (show === 'stang' && st.boot > 2) { p.r(x + 5, y - 1, 3, 2, '#3a2a2a'); return; }
  p.r(x + 5, y - 1, 3, 2, st.year >= 2000 ? '#3fd04a' : '#ff3030');
}

// ---------- Ikoner för lådan ----------
// kind: reservdelens icon-fält ('kontakt', 'kond' …) eller ett verktyg ('phillips', 'lupp', 'clean' …)
const ICON_CACHE = new Map();
export function benchIcon(kind, W = 64, H = 54) {
  const key = kind + W + 'x' + H;
  let src = ICON_CACHE.get(key);
  if (!src) {
    const lw = 32, lh = 27, low = document.createElement('canvas'); low.width = lw; low.height = lh;
    const g = low.getContext('2d'), p = pen(g);
    iconArt(p, kind);
    src = document.createElement('canvas'); src.width = W; src.height = H;
    const cx = src.getContext('2d'); cx.imageSmoothingEnabled = false;
    const k = Math.max(1, Math.floor(Math.min(W / lw, H / lh)));
    cx.drawImage(low, Math.round((W - lw * k) / 2), Math.round((H - lh * k) / 2), lw * k, lh * k);
    ICON_CACHE.set(key, src);
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}
export const spareIcon = (part, W, H) => benchIcon(part.icon || 'chip', W, H);
function iconArt(p, k) {
  const steel = '#b8bcc4';
  const driver = (handle, tip) => { p.box(3, 11, 13, 6, handle); p.r(4, 12, 11, 1, lt(handle, 0.3)); p.r(16, 13, 10, 2, steel); p.r(16, 13, 10, 1, '#e8eaee'); tip(26, 14); };
  switch (k) {
    case 'phillips': driver('#c9323a', (x, y) => { p.r(x, y - 2, 1, 4, '#3a3a44'); p.r(x - 1, y - 1, 3, 1, '#3a3a44'); }); break;
    case 'gamebit': driver('#3a78d8', (x, y) => { p.r(x, y - 2, 3, 4, '#8a8f9c'); p.r(x + 1, y - 1, 1, 2, '#2c2c30'); }); p.disc(8, 5, 3, '#8a8f9c'); break;
    case 'triwing': driver('#e0a02a', (x, y) => { p.r(x, y - 2, 1, 1, '#3a3a44'); p.r(x, y + 1, 1, 1, '#3a3a44'); p.r(x + 1, y - 1, 1, 2, '#3a3a44'); }); break;
    case 'torx': driver('#3fb04a', (x, y) => { p.r(x - 1, y - 1, 3, 3, '#3a3a44'); }); break;
    case 'lupp': p.ring(12, 11, 7, '#2c2c30'); p.ring(12, 11, 6, '#8a8f9c'); p.disc(12, 11, 5, 'rgba(170,220,255,0.55)'); p.r(9, 8, 3, 1, '#f4f6fa'); p.box(17, 16, 4, 4, '#2c2c30'); p.box(20, 19, 8, 4, '#c9323a'); break;
    case 'multi': p.box(8, 3, 16, 22, '#e0a02a'); p.box(10, 5, 12, 6, '#8aa070'); p.r(11, 7, 6, 2, '#1c2a1c'); p.disc(16, 17, 4, '#2c2c30'); p.r(16, 14, 1, 3, '#f4f2ec'); p.r(2, 22, 8, 1, '#c9323a'); p.r(22, 22, 8, 1, '#1c1c22'); break;
    case 'clean': p.box(4, 6, 9, 18, '#e8eaf0'); p.r(5, 4, 7, 3, '#3a78d8'); p.r(5, 14, 7, 4, '#3a78d8'); p.r(16, 6, 12, 1, '#f4f2ec'); p.r(15, 5, 3, 3, '#ffffff'); p.r(26, 5, 3, 3, '#ffffff'); p.r(16, 12, 12, 1, '#f4f2ec'); p.r(15, 11, 3, 3, '#ffffff'); break;
    case 'solder': p.box(2, 11, 14, 6, '#2c2c30'); p.r(3, 12, 12, 1, '#5a5a62'); p.r(16, 13, 10, 2, '#b8bcc4'); p.r(26, 13, 3, 2, '#e0a02a'); p.r(20, 20, 10, 1, '#c8ccd4'); p.disc(24, 21, 2, '#c8ccd4'); break;
    case 'reflow': p.box(3, 14, 14, 10, '#c9323a'); p.box(5, 16, 6, 3, '#1c1c22'); p.r(12, 17, 3, 3, '#e0a02a'); p.r(17, 8, 8, 4, '#8a8f9c'); p.r(25, 9, 4, 2, '#5a5f6a'); p.r(27, 6, 2, 1, '#ff8030'); p.r(28, 13, 2, 1, '#ff8030'); break;
    case 'reseat': p.r(4, 6, 22, 2, '#c8ccd4'); p.r(4, 12, 22, 2, '#c8ccd4'); p.r(4, 8, 3, 4, '#8a8f9c'); p.r(26, 8, 2, 1, '#c8ccd4'); p.r(26, 11, 2, 1, '#c8ccd4'); break;
    case 'kontakt': p.box(3, 9, 26, 10, '#1c1c22'); for (let i = 0; i < 12; i++) { p.r(4 + i * 2, 11, 1, 6, '#d8b24a'); } break;
    case 'kond': for (let i = 0; i < 3; i++) { p.box(4 + i * 9, 6, 7, 12, ['#1c2a6a', '#2a2a30', '#1c4a2a'][i]); p.r(5 + i * 9, 7, 5, 1, '#b8bcc4'); p.r(5 + i * 9, 18, 1, 4, steel); p.r(9 + i * 9, 18, 1, 4, steel); } break;
    case 'reg': p.box(9, 3, 14, 8, steel); p.disc(16, 6, 2, '#5a5f6a'); p.box(10, 11, 12, 8, '#1c1c22'); for (let i = 0; i < 3; i++) p.r(12 + i * 4, 19, 1, 6, steel); break;
    case 'chip': p.box(6, 7, 20, 13, '#16161a'); for (let i = 0; i < 9; i++) { p.r(7 + i * 2, 5, 1, 2, steel); p.r(7 + i * 2, 20, 1, 2, steel); } p.disc(8, 9, 1, '#5a5a62'); break;
    case 'batt': p.disc(16, 13, 9, '#c8ccd4'); p.disc(16, 13, 7, '#e8eaf0'); p.r(12, 11, 8, 1, '#8a8f9c'); p.r(14, 14, 4, 1, '#8a8f9c'); break;
    case 'membran': p.rbox(4, 6, 24, 15, '#2c2c34', 3); for (let i = 0; i < 4; i++) p.disc(10 + (i % 2) * 12, 10 + Math.floor(i / 2) * 7, 2, '#5a5a62'); break;
    case 'laser': p.r(3, 9, 26, 1, steel); p.r(3, 17, 26, 1, steel); p.box(10, 6, 12, 14, '#2c2c30'); p.disc(16, 13, 3, '#3a78d8'); p.r(15, 12, 1, 1, '#c8e4ff'); p.r(22, 10, 6, 6, '#2a6a3a'); break;
    case 'minne': p.box(6, 5, 20, 17, '#1c1c22'); p.r(8, 7, 16, 2, '#3a3a44'); for (let i = 0; i < 8; i++) p.r(8 + i * 2, 22, 1, 2, '#d8b24a'); break;
    case 'spak': p.box(7, 9, 18, 14, '#5a5a62'); p.disc(16, 9, 5, '#2c2c30'); p.disc(16, 8, 4, '#3a3a44'); p.r(5, 20, 4, 2, '#e0a02a'); break;
    case 'pasta': p.box(4, 10, 18, 6, '#e8eaf0'); p.r(22, 12, 5, 2, '#c8ccd4'); p.r(27, 12, 2, 2, '#b8bcc4'); p.r(2, 11, 2, 4, '#8a8f9c'); p.r(6, 12, 12, 2, '#b8bcc4'); break;
    case 'xclamp': for (let i = 0; i < 4; i++) { p.box(4 + i * 7, 6, 4, 14, steel); p.box(3 + i * 7, 4, 6, 3, '#8a8f9c'); p.disc(6 + i * 7, 22, 2, '#5a5f6a'); } break;
    case 'rem': p.ring(16, 13, 9, '#1c1c22'); p.ring(16, 13, 8, '#2c2c30'); break;
    case 'hdmi': p.box(6, 9, 20, 10, steel); p.r(8, 11, 16, 5, '#1c1c22'); p.r(10, 16, 12, 2, '#1c1c22'); break;
    case 'usbc': p.rbox(8, 10, 16, 8, steel, 3); p.r(11, 13, 10, 2, '#1c1c22'); break;
    case 'psu': p.box(4, 5, 24, 18, '#8a8f9c'); for (let i = 0; i < 5; i++) p.r(6 + i * 4, 7, 2, 8, '#5a5f6a'); p.box(16, 17, 10, 4, '#e0a02a'); break;
    case 'flat': p.r(3, 11, 26, 5, '#e0a02a'); for (let i = 0; i < 8; i++) p.r(4 + i * 3, 12, 1, 3, '#c8902a'); p.r(27, 10, 3, 7, '#d8b24a'); break;
    default: p.box(6, 6, 20, 15, '#8a8f9c');
  }
}

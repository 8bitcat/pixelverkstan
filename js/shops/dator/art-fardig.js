// Pixelsprites för färdigbyggda datorer (fardiga.js): datorn själv i nio former (IBM-klon, hemdator, varuhus-PC,
// kontorsdator, familjedator, mediacenter, laptop, gamingdator, mini-PC) och kartongen den kommer i.
// Skärmen visar tidens skrivbord: grön text på 80-talet, DOS-blått, Windows-turkos, Luna-blått, mörkt med rutor.
// Samma penna som konsolerna (art-products.js): logiska pixlar × S skärmpixlar.
import { Pen, shade, mixh } from './art-products.js';

export const FARDIG_BOX = { w: 30, h: 24 };   // datorn (logiska pixlar)
export const KARTONG_BOX = { w: 16, h: 13 };  // kartongen

const BEIGE = '#d8cfb8';
// tidens skrivbord på skärmen
function screenArt(p, x, y, w, h, year, kind = 'pc') {
  const k = 1 / p.S;
  if (kind === 'mono' || year < 1987) {
    p.r(x, y, w, h, '#06140a');
    for (let i = 0; i < Math.floor(h / 1.6); i++) p.r(x + 0.8, y + 0.8 + i * 1.6, Math.max(1, (w - 2) * (0.35 + ((i * 37) % 50) / 100)), 0.7, '#3fe070');
    return;
  }
  if (kind === 'game') {   // spel på gamingdatorns skärm: himmel, berg och ett sikte
    p.r(x, y, w, h, '#1a2a5a'); p.r(x, y + h * 0.55, w, h * 0.45, '#2a5a3a');
    p.r(x + w * 0.15, y + h * 0.35, w * 0.3, h * 0.25, '#4a5a7a'); p.r(x + w * 0.55, y + h * 0.28, w * 0.35, h * 0.32, '#3a4a6a');
    p.r(x + w / 2 - k, y + h / 2 - 1, 2 * k, 2, '#f4f1ea'); p.r(x + w / 2 - 1, y + h / 2 - k, 2, 2 * k, '#f4f1ea');
    p.r(x + 0.5, y + h - 1.3, w * 0.3, 0.7, '#e23b5a');
    return;
  }
  if (kind === 'media') {   // film i mediacentret
    p.r(x, y, w, h, '#0b0c10'); p.r(x, y + h * 0.15, w, h * 0.7, '#e8a040'); p.r(x, y + h * 0.5, w, h * 0.35, '#7a3a2a'); p.r(x + w * 0.6, y + h * 0.25, w * 0.15, w * 0.15, '#fff2a0');
    return;
  }
  if (year < 1991) {   // DOS: blått fönster med gul rubrik
    p.r(x, y, w, h, '#1a2a9a'); p.r(x, y, w, 1, '#8ad0d8'); p.r(x + 1, y + 2, w - 2, h - 3, '#2a3ab0');
    for (let i = 0; i < 3; i++) p.r(x + 2, y + 3 + i * 1.6, w * 0.5, 0.6, '#f0e030');
    return;
  }
  if (year < 2001) {   // Windows 3.1/95: turkost skrivbord, grått aktivitetsfält och ett fönster
    p.r(x, y, w, h, '#2a8a8a'); p.r(x, y + h - 1.2, w, 1.2, '#c0c0c0'); p.r(x + 0.3, y + h - 1, 2, 0.8, '#3a9a3a');
    p.r(x + w * 0.3, y + 1, w * 0.6, h * 0.55, '#c0c0c0'); p.r(x + w * 0.3, y + 1, w * 0.6, 0.9, '#1a2a8a');
    p.r(x + 1, y + 1.2, 1.4, 1.2, '#f0e030'); p.r(x + 1, y + 3.2, 1.4, 1.2, '#e8e6e0');
    return;
  }
  if (year < 2007) {   // XP: blå himmel, grön kulle, grön startknapp
    p.r(x, y, w, h, '#4a8ae0'); p.r(x, y + h * 0.6, w, h * 0.4, '#4ab04a'); p.r(x, y + h - 1.2, w, 1.2, '#2a5ad0'); p.r(x, y + h - 1.2, 3, 1.2, '#3ab03a');
    p.r(x + 1, y + 1, 1.4, 1.2, '#f0e030');
    return;
  }
  // senare: mörkt skrivbord med rutor och färgade fält
  p.r(x, y, w, h, '#14203a'); p.r(x, y + h - 1, w, 1, '#0a0e18');
  const cols = ['#3a78d8', '#45b964', '#e8b230', '#e23b5a'];
  for (let i = 0; i < 4; i++) p.r(x + 1 + (i % 2) * 2.6, y + 1 + Math.floor(i / 2) * 2.2, 2, 1.6, cols[i]);
  p.r(x + w * 0.45, y + 1.2, w * 0.45, h * 0.5, mixh('#3a78d8', '#14203a', 0.4));
}
// CRT-skärm i beige plast, med skärmyta (sw, sh) räknad inifrån
function crt(p, x, y, w, h, body, year, kind) {
  p.box(x, y, w, h, body);
  p.r(x + 1, y + 1, w - 2, h - 3, shade(body, 0.8));
  screenArt(p, x + 1.6, y + 1.6, w - 3.2, h - 4.2, year, kind);
  p.r(x + w - 3, y + h - 1.4, 1, 0.7, '#45e06a');
  p.r(x + w * 0.3, y + h, w * 0.4, 1.2, shade(body, 0.75));
}
// platt skärm på fot
function lcd(p, x, y, w, h, body, year, kind) {
  p.box(x, y, w, h, body);
  screenArt(p, x + 0.8, y + 0.8, w - 1.6, h - 1.8, year, kind);
  p.r(x + w / 2 - 1, y + h, 2, 2, shade(body, 0.8)); p.r(x + w / 2 - 4, y + h + 1.8, 8, 0.8, shade(body, 0.7));
}
const monitor = (p, x, y, w, h, year, body, kind) => (year >= 2004 ? lcd(p, x, y + 1, w, h - 2, year >= 2004 ? '#2a2c32' : body, year, kind) : crt(p, x, y, w, h, body, year, kind));
function drive(p, x, y, w, col) { p.r(x, y, w, 1, shade(col, 0.72)); p.r(x, y + 1, w, 0.4, shade(col, 1.15)); }

const FORMS = {
  // IBM-kloner: liggande plåtlåda med två diskettstationer och skärmen ovanpå
  klon(p, L, y) {
    p.box(1, 15, 28, 8, L.color); p.r(1, 15, 28, 1, shade(L.color, 1.12));
    drive(p, 15, 17, 6, L.color); drive(p, 15, 19.5, 6, L.color); p.r(21.5, 17.2, 0.8, 0.8, '#2a2a30'); p.r(21.5, 19.7, 0.8, 0.8, '#2a2a30');
    p.r(3, 17.5, 5, 1.4, L.accent); p.r(25, 20.5, 2, 1, '#c9323a'); p.r(3, 21, 1, 1, '#45e06a');
    crt(p, 5, 1, 18, 14, shade(L.color, 0.98), y, y < 1987 ? 'mono' : 'pc');
  },
  // hemdatorn: låg låda, färgskärm och tangentbord framför
  hemdator(p, L, y) {
    p.box(3, 13, 24, 6, L.color); drive(p, 17, 15, 7, L.color); p.r(5, 15, 6, 1.2, L.accent);
    crt(p, 6, 0, 18, 13, shade(L.color, 1.02), y, 'pc');
    p.box(1, 20, 28, 3.6, shade(L.color, 1.05)); for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) p.r(2 + i * 2, 20.7 + r * 1.3, 1.5, 0.9, shade(L.color, 0.72));
  },
  // varuhus-PC: minitorn med CD-lucka och klistermärken, skärm med högtalare på sidorna
  varuhus(p, L, y) {
    p.box(21, 4, 8, 20, L.color); drive(p, 22, 6, 6, L.color); p.r(22, 6.2, 6, 0.6, '#3a3a40'); drive(p, 22, 9, 6, L.color);
    p.r(22.2, 14, 2.6, 1.8, L.accent); p.r(25.2, 14, 2.4, 1.8, '#3a78d8'); p.r(22.5, 21, 1.2, 1.2, '#45e06a');
    crt(p, 3, 3, 16, 14, shade(L.color, 0.98), y, 'pc');
    for (const sx of [0, 18.5]) { p.box(sx, 12, 2.6, 6, '#3a3a40'); p.r(sx + 0.6, 13, 1.4, 1.4, '#1a1a1e'); p.r(sx + 0.6, 15.5, 1.4, 1.4, '#1a1a1e'); }
    p.box(1, 21, 18, 2.6, shade(L.color, 1.05));
  },
  // kontorsdator: liten svart låda bredvid skärmen
  kontor(p, L, y) {
    p.box(22, 9, 7, 15, L.color); p.r(22, 9, 7, 1, shade(L.color, 1.6)); drive(p, 23, 11, 5, L.color); p.r(23, 20, 1, 1, L.accent); p.r(25, 20, 2, 0.6, shade(L.color, 1.5));
    monitor(p, 1, 2, 19, 16, y, '#d8d0bc', 'pc');
    p.box(2, 21.5, 16, 2, shade(L.color, 1.3));
  },
  // familjedator: silverfärgat torn med färgad front och brännare
  familj(p, L, y) {
    p.box(20, 2, 9, 22, L.color); p.r(20.5, 3, 2, 20, L.accent); drive(p, 23, 4, 5, L.color); drive(p, 23, 6.5, 5, L.color);
    p.r(23, 9, 5, 5, shade(L.color, 0.88)); p.r(24.6, 20, 1.6, 1.6, '#3fd0e0'); p.r(23.5, 16, 4, 0.6, shade(L.color, 0.7));
    monitor(p, 1, 3, 18, 15, y, '#d8d4cc', 'pc');
    p.box(1, 21.5, 17, 2, shade(L.color, 1.15));
  },
  // mediacenter: låg svart låda med blå display under en platt skärm, fjärrkontroll framför
  media(p, L, y) {
    lcd(p, 4, 1, 22, 13, '#1c1d22', y, 'media');
    p.box(2, 17, 26, 6, L.color); p.r(2, 17, 26, 0.8, shade(L.color, 1.8));
    p.r(9, 19, 10, 2, '#0a1a2a'); p.r(9.6, 19.5, 6, 1, L.accent); p.r(21, 19.5, 2, 2, shade(L.color, 1.6)); p.r(4, 20, 3, 0.6, shade(L.color, 1.6));
    p.r(25, 23, 4, 1, '#2a2a30'); p.r(25.6, 23.1, 0.6, 0.6, '#e23b5a');
  },
  // laptop: uppfälld, sedd snett framifrån
  laptop(p, L, y) {
    p.box(5, 3, 20, 14, L.color); screenArt(p, 6, 4, 18, 11.5, y, 'pc'); p.r(14.5, 3.3, 1, 0.5, '#1a1a1e');
    p.box(2, 17, 26, 5, shade(L.color, 1.06)); p.r(2, 17, 26, 0.6, shade(L.color, 0.7));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) p.r(3.5 + i * 1.95, 18 + r * 1.3, 1.5, 0.9, '#2a2c32');
    p.r(12, 20.8, 6, 0.9, shade(L.color, 0.82)); p.r(26, 18, 1, 0.6, L.accent);
  },
  // gamingdator: svart torn med glassida, RGB-fläktar och bred skärm
  gaming(p, L, y) {
    p.box(17, 1, 12, 23, L.color); p.r(18, 2, 8, 20, '#0a0a12');
    for (const fy of [4, 10, 16]) { p.ell(22, fy + 2, 2.2, 2.2, L.accent); p.ell(22, fy + 2, 1.4, 1.4, '#0a0a12'); p.r(21.7, fy + 1.7, 0.6, 0.6, shade(L.accent, 1.4)); }
    p.r(18, 2, 8, 0.6, shade(L.accent, 1.3)); p.r(18, 21.4, 8, 0.6, '#3fd0e0'); p.r(27, 3, 1, 1, '#f4f1ea');
    lcd(p, 0, 5, 16, 11, '#15161a', y, 'game'); p.r(0, 15.2, 16, 0.5, L.accent);
    p.box(0, 21.5, 15, 2.2, '#22232a'); for (let i = 0; i < 6; i++) p.r(1 + i * 2.3, 22, 1.6, 0.8, mixh(L.accent, '#3fd0e0', i / 5));
  },
  // mini-PC: en liten kub bakom skärmen
  mini(p, L, y) {
    monitor(p, 1, 2, 19, 16, y, '#d8d0bc', 'pc');
    p.box(21, 15, 8, 8, L.color); p.r(21, 15, 8, 1, shade(L.color, 1.4)); p.r(22.5, 20.5, 1, 1, L.accent); p.r(24.5, 17, 3, 0.6, shade(L.color, 0.7));
    p.box(2, 21.5, 16, 2, '#3a3d44');
  },
};

const SPR = new Map();
const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
// datorn (30×24 logiska pixlar)
export function fardigSprite(p, S = 3) {
  const key = 'd|' + p.id + '|' + S;
  if (SPR.has(key)) return SPR.get(key);
  const [c, ctx] = can(FARDIG_BOX.w * S, FARDIG_BOX.h * S);
  const pen = new Pen(ctx, S);
  const L = p.look || { form: p.form, color: BEIGE, accent: '#3a78d8', year: p.year };
  (FORMS[L.form] || FORMS.kontor)(pen, L, L.year || p.year || 2000);
  SPR.set(key, c);
  return c;
}
// kartongen (16×13): brun låda med märkets färg, en bild av datorn och märkesnamnet
export function kartongSprite(p, S = 3) {
  const key = 'k|' + p.id + '|' + S;
  if (SPR.has(key)) return SPR.get(key);
  const [c, ctx] = can(KARTONG_BOX.w * S, KARTONG_BOX.h * S);
  const pen = new Pen(ctx, S), L = p.look || {}, acc = L.accent || '#3a78d8';
  const glossy = (p.year || 2000) >= 1998;
  const base = glossy ? '#f2efe6' : '#c9a36b';
  pen.box(0, 1, 16, 12, base); pen.r(0, 1, 16, 0.6, shade(base, 1.15));
  pen.r(0, 9.5, 16, 2.2, acc); pen.r(0, 9.5, 16, 0.4, shade(acc, 1.3));
  // liten bild av datorn på kartongen, märkets färgfält med en vit logga och tejp över locket
  const img = fardigSprite(p, S);
  pen.r(2.5, 2.2, 11, 7, shade(base, 0.9));
  ctx.drawImage(img, Math.round(3 * S), Math.round(2.4 * S), Math.round(10 * S), Math.round(6.6 * S));
  pen.r(1, 10.1, 3, 1, '#ffffff'); pen.r(4.6, 10.1, 5, 1, shade(acc, 1.5)); pen.r(12, 10.1, 3, 1, '#ffffff');
  pen.r(6.5, 1, 3, 1.1, glossy ? '#c8c2b6' : '#e0c28e');
  SPR.set(key, c);
  return c;
}
// menyikon: datorn framför sin kartong
export function fardigIcon(p, W = 64, H = 54) {
  const [c, ctx] = can(W, H);
  const k = kartongSprite(p, 4), d = fardigSprite(p, 4);
  const f = Math.min(W / (FARDIG_BOX.w * 4 + 10), H / (FARDIG_BOX.h * 4 + 4));
  const kw = k.width * f * 0.8, kh = k.height * f * 0.8;
  ctx.drawImage(k, W - kw - 1, Math.max(0, (H - kh) / 2 - H * 0.12), kw, kh);
  const dw = d.width * f, dh = d.height * f;
  ctx.drawImage(d, Math.round((W - dw) / 2 - W * 0.08), Math.round(H - dh - 1), dw, dh);
  return c;
}

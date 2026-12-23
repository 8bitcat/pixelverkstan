// 🏙 Staden: konkurrenterna som en pixlad gata (höjden = marknadsandelen) och en topplista med nästa butik att gå om.
// Logiken ligger i core/rival.js (cityBoard), butikerna i shops/dator/konkurrenter.js. Öppnas från HUD:ens 🏙-knapp,
// tangenten S och snabbmenyn (main.js). skylineCanvas används också i nyheterna (ui-models.js).
import { openModal, closeModal } from './ui.js';
import { cityBoard, ordinal } from './rival.js';
import * as KE from './kedja.js';
import { SMALL, textW, ctxText, hex, css, mix, mul, bayer, hash } from './floor-pix.js';
import { $t, $n, $kr } from './i18n.js';

// all text i rutan – samlad för översättning
export const T = {
  title: $t('🏙 Staden'),
  close: $t('Stäng'),
  share: (pct, rank, of) => $t`Du har <b>${pct} %</b> av marknaden – <b>${ordinal(rank)} av ${of}</b> i staden.`,
  trend: (d) => (d > 0.004 ? ` <span class="ok">${$t`▲ +${Math.round(d * 100)} % på ett år`}</span>` : d < -0.004 ? ` <span class="bad">${$t`▼ ${Math.round(d * 100)} % på ett år`}</span>` : ''),
  next: (name, pct) => $t`🎯 Nästa att gå om: <b>${name}</b> (${pct} %)`,
  nextHow: $t('Så går du om dem:'),
  first: $t('👑 Du är störst i staden! Håll ställningarna – nya kedjor öppnar med åren.'),
  how: $t('Andelen räknas om varje kvartal: ditt rykte, din lokal, skyltningen, personalen, egna modeller och nöjda kunder mot konkurrenternas styrka. Den du har gått om länge kan gå i konkurs.'),
  top: $t('Topplistan'),
  passed: (y) => $t`✓ omsprungen ${y}`,
  closedTitle: $t('Utslagna och nedlagda'),
  konkurs: (y) => $t`konkurs ${y}`, nedlagd: (y) => $t`lade ner ${y}`,
  logTitle: $t('Senast i staden'),
  you: $t('Din butik'), youKind: $t('det är du'),
  newsTitle: $t('🏙 Staden'), newsLine: (pct, rank, of, next) => $t`Du har ${pct} % av marknaden – ${ordinal(rank)} av ${of}.${next ? $t` Nästa att gå om: ${next}.` : $t(' Du är störst!')}`, newsBtn: $t('Öppna Staden'),
  bokShare: $t('Marknadsandel'), bokRank: $t('Placering'), bokRankText: (rank, of) => $t`${ordinal(rank)} av ${of} i staden`, bokTop: $t('Störst i staden'),
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Gatan i pixlar ----------
const W = 360, H = 132, GROUND = 112;
// skyltens text på en eller två rader så att den ryms på fasaden
function signLines(s, max) {
  if (textW(SMALL, s) <= max) return [s];
  for (const sep of [' ', '-', '.']) {
    const i = s.indexOf(sep, 1);
    if (i > 0) { const a = s.slice(0, sep === ' ' ? i : i + (sep === '-' ? 1 : 0)), b = s.slice(sep === '-' ? i + 1 : i).trim(); if (textW(SMALL, a) <= max && textW(SMALL, b) <= max) return [a, b]; }
  }
  const h = Math.ceil(s.length / 2);
  return [s.slice(0, h) + '-', s.slice(h)].map((x) => { while (textW(SMALL, x) > max && x.length > 1) x = x.slice(0, -1); return x; });
}
const px = (ctx, x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css(c) : c; ctx.fillRect(x, y, w, h); };
// liten pil (trend) och bock (omsprungen) – egna glyfer, typsnittet har dem inte
function arrow(ctx, x, y, up, c) { for (let i = 0; i < 3; i++) px(ctx, x + 2 - i, up ? y + i : y + 2 - i, 1 + i * 2, 1, c); }
function check(ctx, x, y, c) { px(ctx, x, y + 2, 1, 1, c); px(ctx, x + 1, y + 3, 1, 1, c); px(ctx, x + 2, y + 2, 1, 1, c); px(ctx, x + 3, y + 1, 1, 1, c); px(ctx, x + 4, y, 1, 1, c); }

export function skylineCanvas(game, board = cityBoard(game), { scale = 3 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H; cv.className = 'stad-sky';
  cv.style.width = '100%'; cv.style.maxWidth = W * scale + 'px'; cv.style.aspectRatio = `${W} / ${H}`;
  const ctx = cv.getContext('2d');
  if (!board) return cv;
  const year = board.year;
  // skymningshimmel i steg, stjärnor, måne med kratrar och moln
  const top = year < 2000 ? 0x3c2450 : 0x2c2458, mitt = year < 2000 ? 0x94405c : 0x7c3c78, low = year < 2000 ? 0xf4a060 : 0xf08c84;
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < W; x++) {
    const k = Math.min(1, Math.floor(y / GROUND * 9 + bayer(x, y)) / 9);
    ctx.fillStyle = css(k < 0.5 ? mix(top, mitt, k * 2) : mix(mitt, low, k * 2 - 1)); ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i, 3, year) * W), y = Math.floor(hash(i, 7, year) * 44); px(ctx, x, y, 1, 1, hash(i, 9) > 0.5 ? '#fff0c8' : '#d8b0d8'); }
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y <= 38) px(ctx, W - 28 + x, 14 + y, 1, 1, x + y > 5 ? 0xe8b878 : (x === -2 && y === -1) || (x > 0 && x < 3 && y > 1 && y < 4) ? 0xf0cc90 : 0xfff0c0);
  for (const [mx, my, b] of [[30, 30, 34], [150, 18, 26], [250, 38, 40]]) { px(ctx, mx, my, b, 2, 0xc8708c); px(ctx, mx + 5, my - 2, b - 14, 2, 0xe08c94); px(ctx, mx + 4, my + 2, b - 4, 1, 0x94486c); }
  // stadssiluetten i två lager
  for (const [lag, c, hoj] of [[1, 0x7c3c64, 30], [2, 0x54305c, 18]]) for (let x = 0; x < W;) {
    const w = 9 + Math.floor(hash(x, lag, 5) * 14), h = hoj + Math.floor(hash(x, lag + 5, 5) * 30);
    px(ctx, x, GROUND - h, w, h, c); px(ctx, x, GROUND - h, 1, h, mix(c, 0xf4a060, 0.3)); px(ctx, x, GROUND - h, w, 1, mix(c, 0xf4a060, 0.4));
    if (hash(x, lag, 8) > 0.6) px(ctx, x + (w >> 1), GROUND - h - 6, 1, 6, c);
    for (let wy = GROUND - h + 3; wy < GROUND - 4; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (hash(wx, wy, 11) > 0.68) px(ctx, wx, wy, 1, 2, lag === 1 ? 0xd88868 : 0xf0b858);
    x += w;
  }
  // trottoar med plattor, kantsten och gata
  px(ctx, 0, GROUND, W, 6, 0xb0988c); px(ctx, 0, GROUND, W, 1, 0xdcc4ac); px(ctx, 0, GROUND + 5, W, 1, 0x6c5058);
  for (let x = 0; x < W; x += 12) px(ctx, x, GROUND + 1, 1, 4, 0x8c7470);
  px(ctx, 0, GROUND + 6, W, H - GROUND - 6, 0x4a3c50); px(ctx, 0, GROUND + 6, W, 1, 0x342838);
  for (let x = 4; x < W; x += 18) { px(ctx, x, GROUND + 12, 9, 1, 0xf0cc60); px(ctx, x, GROUND + 13, 9, 1, 0x7c6050); }
  // husen: störst till vänster, höjden efter andelen
  const rows = board.rows, n = rows.length;
  const slot = Math.floor((W - 8) / Math.max(n, 3)), bw = Math.min(62, slot - 6);
  const x0 = Math.floor((W - slot * n) / 2) + Math.floor((slot - bw) / 2);
  rows.forEach((r, i) => {
    const x = x0 + i * slot, h = Math.round(Math.min(GROUND - 34, 30 + r.share * 150)), y = GROUND - h;
    const base = hex(r.color, 0x888888), wall = r.du ? 0x4878b4 : mix(base, 0x5c3450, 0.52), du = mix(wall, 0x3a1430, 0.35), lj = mix(wall, 0xffd8a0, 0.35);
    // fasad med skugga och tegel-/panelmönster
    px(ctx, x, y, bw, h, wall);
    px(ctx, x - 1, y - 1, 1, h + 1, mix(wall, 0x2a1c1e, 0.7)); px(ctx, x + bw, y - 1, 1, h + 1, mix(wall, 0x2a1c1e, 0.7));
    px(ctx, x, y, 1, h, lj); px(ctx, x + bw - 3, y, 3, h, du);
    px(ctx, x - 1, y - 3, bw + 2, 1, mix(wall, 0x2a1c1e, 0.7)); px(ctx, x - 1, y - 2, bw + 2, 3, wall); px(ctx, x - 1, y - 2, bw + 2, 1, lj); px(ctx, x, y + 1, bw, 2, du);
    for (let yy = y + 4; yy < GROUND; yy += 4) for (let xx = x + ((yy >> 2) & 1) * 3; xx < x + bw - 3; xx += 6) { px(ctx, xx, yy, 3, 1, mix(wall, 0x3a1430, 0.14)); }
    // fönster: tända och släckta (nätbutiker har lager med lastkajer i stället)
    for (let wy = y + 18; wy < GROUND - 16; wy += 8) for (let wx = x + 3; wx < x + bw - 7; wx += 7) {
      const lit = hash(wx + i * 31, wy, year) > (r.online ? 0.7 : 0.35);
      px(ctx, wx - 1, wy - 1, 6, 7, du); px(ctx, wx, wy, 4, 5, lit ? 0xf8c860 : 0x3c2c50); px(ctx, wx, wy, 4, 1, lit ? 0xfff0b8 : 0x5c4870); if (lit) px(ctx, wx + 2, wy + 1, 1, 4, 0xd89848); px(ctx, wx - 1, wy + 5, 6, 1, lj);
    }
    // bottenvåning: skyltfönster och dörr (eller lastport)
    const gy = GROUND - 14;
    px(ctx, x + 1, gy, bw - 2, 14, du);
    if (r.online) { for (let k = 0; k < 2; k++) { const dx = x + 4 + k * Math.floor((bw - 8) / 2); px(ctx, dx, gy + 3, Math.floor((bw - 12) / 2), 11, 0x8a8478); for (let ly = gy + 5; ly < GROUND; ly += 2) px(ctx, dx, ly, Math.floor((bw - 12) / 2), 1, 0x6c665c); } }
    else {
      px(ctx, x + 4, gy + 3, bw - 18, 8, 0xf8d078); px(ctx, x + 4, gy + 3, bw - 18, 2, 0xfff0b8); for (let k = 0; k < bw - 22; k += 5) px(ctx, x + 6 + k, gy + 8, 3, 3, [0x5490dc, 0xdc4840, 0x68bc58][(k / 5) % 3]);
      for (let k = 0; k < bw - 2; k++) { const mc = (k >> 2) & 1 ? 0xfff8ec : base; px(ctx, x + 1 + k, gy - 1, 1, 3, mc); px(ctx, x + 1 + k, gy + 2, 1, 1, mix(mc, 0x3a1430, 0.3)); }
      px(ctx, x + bw - 12, gy + 3, 7, 11, 0x744830); px(ctx, x + bw - 11, gy + 4, 5, 4, 0xf8d078); px(ctx, x + bw - 7, gy + 8, 1, 1, 0xf0c040);
    }
    // skylten på taket
    const lines = signLines(r.du ? T.you.toUpperCase() : r.short, bw - 2);
    const sh = lines.length * 6 + 3, sy = y - sh - 1, sw = Math.min(bw + 4, Math.max(...lines.map((l) => textW(SMALL, l))) + 6), sx = x + Math.floor((bw - sw) / 2);
    px(ctx, sx - 1, sy - 1, sw + 2, sh + 2, 0x2a1c1e);
    px(ctx, sx, sy, sw, sh, base);
    px(ctx, sx, sy, sw, 1, mix(base, 0xffffff, 0.45));
    lines.forEach((l, k) => ctxText(ctx, SMALL, l, sx + Math.round((sw - textW(SMALL, l)) / 2), sy + 2 + k * 6, '#2a1c1e'));
    px(ctx, sx + 3, sy + sh + 1, 1, 1, 0x2a1c1e); px(ctx, sx + sw - 4, sy + sh + 1, 1, 1, 0x2a1c1e);
    // placering och andel ovanför skylten
    const label = `${r.rank}. ${r.pct}%`, ly = sy - 8, lw = textW(SMALL, label), lx = x + Math.floor((bw - lw) / 2);
    ctxText(ctx, SMALL, label, lx + 1, ly + 1, '#2a1c1e'); ctxText(ctx, SMALL, label, lx, ly, r.du ? '#7ee8fa' : '#fff6d8');
    if (Math.abs(r.trend) > 0.004) arrow(ctx, lx + lw + 2, ly + 1, r.trend > 0, r.trend > 0 ? '#8be36b' : '#ff6a6a');
    if (r.passed) check(ctx, sx - 7, sy + 1, '#8be36b');
    // du: en stjärna över skylten
    if (r.du) { const cx = x + Math.floor(bw / 2); px(ctx, cx, ly - 6, 1, 5, '#f5c542'); px(ctx, cx - 2, ly - 4, 5, 1, '#f5c542'); px(ctx, cx - 1, ly - 5, 3, 3, '#f5c542'); }
  });
  // dina filialer (core/kedja.js): små butiker med din blå markis i gatuplanet, en per filial
  KE.filialer(game).forEach((f, i) => {
    const fx = 4 + i * 17, fy = GROUND - 12;
    px(ctx, fx, fy, 14, 12, 0x4878b4); px(ctx, fx + 12, fy, 2, 12, 0x34507c);
    for (let k = 0; k < 14; k++) px(ctx, fx + k, fy + 2, 1, 2, k % 4 < 2 ? 0x7ee8fa : 0xf1ebe0);
    px(ctx, fx + 2, fy + 6, 6, 4, 0xffe08a); px(ctx, fx + 9, fy + 6, 3, 6, 0x5a3a22);
    px(ctx, fx + 5, fy - 4, 1, 4, 0x8a8f9c); px(ctx, fx + 6, fy - 4, 4, 3, 0x7ee8fa);
  });
  return cv;
}

// ---------- Rutan ----------
export function openCity(game) {
  const b = cityBoard(game);
  if (!b) return;
  const row = (r) => `<div class="prow stad-row${r.du ? ' du' : ''}" style="grid-template-columns:34px 1fr auto">
      <span class="stad-rank" style="background:${esc(r.color)}">${r.rank}</span>
      <div><div class="nm">${esc(r.du ? T.you : r.name)}${r.passed ? ` <small class="ok">${T.passed(r.passedYear)}</small>` : ''}</div><div class="sp">${esc(r.du ? T.youKind : $t(r.kind))}${r.profileName ? ` · ${r.profileIcon} ${esc(r.profileName)}` : ''}</div></div>
      <b class="stad-pct">${r.pct} %${Math.abs(r.trend) > 0.004 ? ` <span class="${r.trend > 0 ? 'ok' : 'bad'}">${r.trend > 0 ? '▲' : '▼'}</span>` : ''}</b></div>`;
  const next = b.next
    ? `<div class="news stad-next"><b>${T.next(esc(b.next.name), b.next.pct)}</b><i>${T.nextHow}</i>${b.next.needs.map((n) => `<i>${n.icon} ${esc(n.text)}</i>`).join('')}</div>`
    : `<div class="news stad-next"><b>${T.first}</b></div>`;
  const closed = b.closed.length ? `<h3>${T.closedTitle}</h3><p class="sp stad-closed">${b.closed.map((c) => `${esc(c.name)} (${c.why === 'konkurs' ? T.konkurs(c.year) : T.nedlagd(c.year)})`).join(' · ')}</p>` : '';
  const fil = KE.filialer(game), filHtml = fil.length ? `<h3>${$t`🏙️ Dina filialer (${fil.length})`}</h3><p class="sp">${fil.map((f) => { const p = KE.PLATSER.find((x) => x.id === f.plats) || {}; return `${p.icon || ''} ${esc(p.name || '')} – ${esc(f.chef.name)}`; }).join(' · ')}${$t`<br>Filialerna ger <b>+${$n(KE.kedjaPull(game), 2)}</b> i dragningskraft och <b>${$kr(Math.round(KE.kedjaNetto(game)))}</b> i månaden.`}</p>` : '';
  const log = b.log.length ? `<h3>${T.logTitle}</h3><div class="stad-log">${b.log.slice(0, 6).map((l) => `<div><span>${l.icon}</span> ${l.y} · ${esc(l.text)}</div>`).join('')}</div>` : '';
  const body = `<div class="staden"><span data-sky></span>
    <p class="stad-sum">${T.share(b.me.pct, b.me.rank, b.of)}${T.trend(b.me.trend)}</p>
    ${next}
    <h3>${T.top}</h3><div class="plist">${b.rows.map(row).join('')}</div>
    ${filHtml}${closed}${log}
    <p class="sp stad-how">${T.how}</p></div>`;
  const dlg = openModal(T.title, body, [{ label: T.close, onClick: closeModal }]);
  dlg.querySelector('[data-sky]').replaceWith(skylineCanvas(game, b));
  return dlg;
}

// nyheterna: gatan i litet format, en rad och en knapp till Staden
export function cityNewsHtml(game) {
  const b = cityBoard(game);
  if (!b) return '';
  return `<div class="news stad-news"><b>${T.newsTitle}</b><span data-sky-news></span><i>${esc(T.newsLine(b.me.pct, b.me.rank, b.of, b.next?.name))}</i><button class="btn btn-small" data-city>${T.newsBtn}</button></div>`;
}
export function mountCityNews(dlg, game, onOpen) {
  const el = dlg.querySelector('[data-sky-news]');
  if (el) el.replaceWith(skylineCanvas(game, cityBoard(game), { scale: 2 }));
  const bt = dlg.querySelector('[data-city]');
  if (bt) bt.onclick = () => { closeModal(); (onOpen || openCity)(game); };
}

// bokslutet: andel, placering och de största i staden (game.closeYear sparar cityYear i årets rad)
export function bokslutCityRows(bk) {
  const c = bk?.city;
  if (!c) return '';
  const top = c.top.slice(0, 3).map((r) => `<span style="white-space:nowrap;color:inherit">${r.du ? '<u>' : ''}${esc(r.du ? T.you : r.name)} ${r.pct} %${r.du ? '</u>' : ''}</span>`).join(' · ');
  return `<span>${T.bokShare}</span><b>${c.pct} %${Math.abs(c.trend || 0) > 0.004 ? ` <span class="${c.trend > 0 ? 'ok' : 'bad'}">${c.trend > 0 ? '▲' : '▼'}</span>` : ''}</b><span>${T.bokRank}</span><b>${T.bokRankText(c.rank, c.of)}</b><span>${T.bokTop}</span><b class="stad-boktop">${top}</b>`;
}

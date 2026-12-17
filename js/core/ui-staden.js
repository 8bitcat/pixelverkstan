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
  // himmel i skymning, ditrad i band (äldre år lite varmare, nutiden kallare)
  const top = year < 2000 ? 0x2b2350 : 0x1d2a52, low = year < 2000 ? 0xe88a5a : 0xd87aa0;
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < W; x++) {
    const t = y / GROUND, k = Math.min(1, Math.floor(t * 6 + bayer(x, y)) / 6);
    ctx.fillStyle = css(mix(top, low, k)); ctx.fillRect(x, y, 1, 1);
  }
  // stjärnor och en måne
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i, 3, year) * W), y = Math.floor(hash(i, 7, year) * 40); px(ctx, x, y, 1, 1, hash(i, 9) > 0.5 ? '#fff6d8' : '#b9c3ff'); }
  px(ctx, W - 34, 10, 7, 7, '#fff3c4'); px(ctx, W - 32, 9, 3, 1, '#fff3c4'); px(ctx, W - 32, 17, 3, 1, '#fff3c4'); px(ctx, W - 30, 11, 3, 4, mix(top, 0xfff3c4, 0.35));
  // stadssiluett långt bort
  for (let x = 0; x < W;) {
    const w = 8 + Math.floor(hash(x, 1, 5) * 14), h = 22 + Math.floor(hash(x, 2, 5) * 36);
    px(ctx, x, GROUND - h, w, h, mix(top, 0x000000, 0.25));
    for (let wy = GROUND - h + 3; wy < GROUND - 4; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (hash(wx, wy, 11) > 0.78) px(ctx, wx, wy, 1, 2, 0x6a6084);
    x += w + 1;
  }
  // trottoar och gata
  px(ctx, 0, GROUND, W, 5, 0x9a948c); px(ctx, 0, GROUND, W, 1, 0xc9c2b6);
  px(ctx, 0, GROUND + 5, W, H - GROUND - 5, 0x2a2730);
  for (let x = 4; x < W; x += 18) px(ctx, x, GROUND + 11, 9, 1, 0xd8c650);
  // husen: störst till vänster, höjden efter andelen
  const rows = board.rows, n = rows.length;
  const slot = Math.floor((W - 8) / Math.max(n, 3)), bw = Math.min(62, slot - 6);
  const x0 = Math.floor((W - slot * n) / 2) + Math.floor((slot - bw) / 2);
  rows.forEach((r, i) => {
    const x = x0 + i * slot, h = Math.round(Math.min(GROUND - 34, 30 + r.share * 150)), y = GROUND - h;
    const base = hex(r.color, 0x888888), wall = r.du ? 0x3d5a80 : mix(mul(base, 0.45), 0x3a3440, 0.45);
    // fasad med skugga och tegel-/panelmönster
    px(ctx, x, y, bw, h, wall);
    px(ctx, x + bw - 3, y, 3, h, mul(wall, 0.75));
    px(ctx, x, y, bw, 2, mul(wall, 1.25));
    for (let yy = y + 4; yy < GROUND; yy += 4) for (let xx = x + ((yy >> 2) & 1) * 3; xx < x + bw - 3; xx += 6) px(ctx, xx, yy, 1, 1, mul(wall, 0.85));
    // fönster: tända och släckta (nätbutiker har lager med lastkajer i stället)
    for (let wy = y + 18; wy < GROUND - 16; wy += 8) for (let wx = x + 3; wx < x + bw - 7; wx += 7) {
      const lit = hash(wx + i * 31, wy, year) > (r.online ? 0.7 : 0.35);
      px(ctx, wx, wy, 4, 5, lit ? 0xffe08a : 0x232030); if (lit) px(ctx, wx, wy, 4, 1, 0xfff4c8);
    }
    // bottenvåning: skyltfönster och dörr (eller lastport)
    const gy = GROUND - 14;
    px(ctx, x + 2, gy, bw - 5, 14, mul(wall, 0.7));
    if (r.online) { for (let k = 0; k < 2; k++) { const dx = x + 4 + k * Math.floor((bw - 8) / 2); px(ctx, dx, gy + 3, Math.floor((bw - 12) / 2), 11, 0x8a8478); for (let ly = gy + 5; ly < GROUND; ly += 2) px(ctx, dx, ly, Math.floor((bw - 12) / 2), 1, 0x6c665c); } }
    else {
      px(ctx, x + 4, gy + 3, bw - 18, 8, 0x8fd3e8); px(ctx, x + 4, gy + 3, bw - 18, 1, 0xd8f4ff);
      px(ctx, x + bw - 12, gy + 3, 7, 11, 0x5a3a22); px(ctx, x + bw - 7, gy + 8, 1, 1, 0xf0c040);
    }
    // skylten på taket
    const lines = signLines(r.du ? T.you.toUpperCase() : r.short, bw - 2);
    const sh = lines.length * 6 + 3, sy = y - sh - 1, sw = Math.min(bw + 4, Math.max(...lines.map((l) => textW(SMALL, l))) + 6), sx = x + Math.floor((bw - sw) / 2);
    px(ctx, sx - 1, sy - 1, sw + 2, sh + 2, 0x17151a);
    px(ctx, sx, sy, sw, sh, base);
    px(ctx, sx, sy, sw, 1, mix(base, 0xffffff, 0.45));
    lines.forEach((l, k) => ctxText(ctx, SMALL, l, sx + Math.round((sw - textW(SMALL, l)) / 2), sy + 2 + k * 6, '#17151a'));
    px(ctx, sx + 3, sy + sh + 1, 1, 1, 0x17151a); px(ctx, sx + sw - 4, sy + sh + 1, 1, 1, 0x17151a);
    // placering och andel ovanför skylten
    const label = `${r.rank}. ${r.pct}%`, ly = sy - 8, lw = textW(SMALL, label), lx = x + Math.floor((bw - lw) / 2);
    ctxText(ctx, SMALL, label, lx + 1, ly + 1, '#17151a'); ctxText(ctx, SMALL, label, lx, ly, r.du ? '#7ee8fa' : '#fff6d8');
    if (Math.abs(r.trend) > 0.004) arrow(ctx, lx + lw + 2, ly + 1, r.trend > 0, r.trend > 0 ? '#8be36b' : '#ff6a6a');
    if (r.passed) check(ctx, sx - 7, sy + 1, '#8be36b');
    // du: en stjärna över skylten
    if (r.du) { const cx = x + Math.floor(bw / 2); px(ctx, cx, ly - 6, 1, 5, '#f5c542'); px(ctx, cx - 2, ly - 4, 5, 1, '#f5c542'); px(ctx, cx - 1, ly - 5, 3, 3, '#f5c542'); }
  });
  // dina filialer (core/kedja.js): små butiker med din blå markis i gatuplanet, en per filial
  KE.filialer(game).forEach((f, i) => {
    const fx = 4 + i * 17, fy = GROUND - 12;
    px(ctx, fx, fy, 14, 12, 0x3d5a80); px(ctx, fx + 12, fy, 2, 12, 0x2c4463);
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

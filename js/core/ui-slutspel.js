// 👑 Imperiet – slutspelets flik i Karriären och bitarna i Lokalen och Årtionden (core/ui-karriar.js kopplar in).
// Logiken ligger i core/slutspel.js, datan och texterna i shop.slutspel (shops/dator/slutspel.js).
// Allt ritas i pixelstil på egna canvas: stadsdelarna, museisalen, pokalskåpet, arkadrummets scen och kronan.
import * as SL from './slutspel.js';
import * as KE from './kedja.js';
import { SMALL, textW, ctxText, css, mix, mul, hash } from './floor-pix.js';
import { $t, $n, $kr } from './i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D = (game) => game.shop.slutspel;
const LN = (game, n) => game.shop.fit?.LOKAL_NAME?.[n] || String(n);
const visas = (game) => SL.harSlutspel(game) && (game.lokal || 1) >= D(game).GALA_LOKAL;
export const imperietSyns = visas;
const canvas = (w, h, cls) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.className = cls; cv.style.aspectRatio = `${w} / ${h}`; return cv; };
const pxf = (ctx) => (x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css(c) : c; ctx.fillRect(x, y, w, h); };
const btn = (label, data, ok, cls = 'btn-go') => `<button class="btn btn-small ${ok ? cls : ''}" ${data}${ok ? '' : ' disabled'}>${label}</button>`;
const tag = (text, cls = '') => `<span class="kar-tag ${cls}">${esc(text)}</span>`;

// ---------- fliken ----------
export function imperietHtml(game) {
  if (!SL.harSlutspel(game)) return '';
  const T = D(game).ST;
  return `<p class="kar-how">${esc(T.how)}</p>${legendHtml(game)}${filialerHtml(game)}${kontorHtml(game)}${museumHtml(game)}${galaHtml(game)}${esportHtml(game)}`;
}

function legendHtml(game) {
  const T = D(game).ST, list = SL.legendLista(game), klar = SL.legendKlar(game), n = list.filter((m) => m.klar).length;
  const goals = list.map((m) => `<div class="kar-mal ${m.klar ? 'klar' : ''}"><span>${m.klar ? '✅' : m.ikon}</span><div><b>${esc(m.text)}</b>${m.klar ? '' : `<div class="xpbar kar-bar"><i style="width:${Math.round((m.har / m.n) * 100)}%"></i></div>`}</div><small>${m.har}/${m.n}</small></div>`).join('');
  return `<div class="slut-legend ${klar ? 'klar' : ''}"><div class="slut-legend-head"><span data-slut-krona="${klar ? 1 : 0}"></span><div><b>${klar ? T.legendKlar : `👑 ${esc(T.legend)}`}</b><small>${klar ? $t`sedan ${game.slut.legend}` : $t`${n}/${list.length} mål`} · ${esc(T.legendHow)}</small></div></div><div class="kar-mal-lista">${goals}</div></div>`;
}

// stadsdelarna: filialerna med nivåer
function filialerHtml(game) {
  const T = D(game).ST, list = KE.filialer(game);
  const rows = list.map((f) => filialRad(game, f)).join('');
  const nya = SL.stadsdelarOppna(game) ? '' : `<small class="kar-krav">🗺️ ${esc($t('Flygplatsen och Tech-parken öppnar när alla sex filialer har nivå 2.'))}</small>`;
  return `<h3 class="kar-filial-rubrik">${T.filTitle} <small>${list.length}/${KE.filialMax(game) || 6}</small></h3><p class="kar-how">${esc(T.filHow)}</p>
    <span data-slut-stad></span><div class="kar-filialer">${rows || `<small>${esc(KE.kanOppna(game) || '')}</small>`}${nya}</div>`;
}
export function filialRad(game, f) {
  const p = KE.PLATSER.find((x) => x.id === f.plats) || {}, net = KE.filialNetto(game, f);
  return `<div class="kar-filial"><span class="kar-filial-ikon">${p.icon || '🏙️'}</span><div>${$t`<b>${esc(p.name || '')}</b><small>${esc(D(game).FILIAL_NIVA_NAMN[SL.filialNiva(f)])} · nivå ${SL.filialNiva(f)} · ${net >= 0 ? '+' : '−'}${$kr(Math.abs(net))}/mån</small>`}</div>${uppKnapp(game, f)}</div>`;
}
// knappen «Bygg ut» (används också i Lokalens filiallista)
export function uppKnapp(game, f) {
  if (!SL.harSlutspel(game)) return '';
  const n = SL.filialNiva(f), why = SL.kanUppgradera(game, f), T = D(game).ST;
  if (n >= 3) return tag(`⭐ ${T.filMax}`, 'ok');
  if (why && (game.lokal || 1) < 9) return `<small class="kar-krav">🔒 ${esc(why)}</small>`;
  return btn(`⬆️ ${T.filUpp(n + 1)} · ${$kr(SL.filialUppCost(game, f))}`, `data-slut-upp="${f.id}"`, !why && !game.mirror);
}

// huvudkontoret: avdelningarna som byggs ut en nivå i taget (upgrades.js HK, köps som prylar med game.buyItem)
function kontorHtml(game) {
  const T = D(game).ST, F = game.shop.fit;
  if (!F?.HK) return '';
  const oppet = (game.lokal || 1) >= 9;
  const rows = F.HK.map((a) => {
    const n = F.hkNiva(game.fit, a.id), it = F.itemInfo(`hk-${a.id}-${n + 1}`), cost = it ? F.priceFor(it.cost, game.year) : 0;
    const r = !it ? tag(T.hkMax, 'ok') : !oppet ? '' : btn(`⬆️ ${T.filUpp(n + 1)} · ${$kr(cost)}`, `data-slut-hk="${it.id}"`, cost <= game.money && !game.mirror);
    return `<div class="kar-filial"><span class="kar-filial-ikon">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(T.hkRad(n, F.HK_NIVAER, a.verkan(a.del * Math.max(1, n))))}</small></div>${r}</div>`;
  }).join('');
  return `<h3 class="kar-filial-rubrik">${T.hkTitle}</h3><p class="kar-how">${esc(T.hkHow)}${oppet ? '' : ` <b>${esc(T.hkLast(LN(game, 9)))}</b>`}</p>
    <span data-slut-kontor></span><div class="kar-filialer">${rows}</div>`;
}

function museumHtml(game) {
  const Dd = D(game), T = Dd.ST, oppet = SL.museumOppet(game);
  const salar = SL.museumLista(game).map((sal) => `<div class="slut-sal"><b>${sal.ikon} ${esc(sal.name)} <small>${sal.har}/${sal.pjaser.length}${sal.klar ? ' ✓' : ''}</small></b><div class="slut-pjaser">${sal.pjaser.map((x) => {
    const why = SL.kanKopaPjas(game, x.id);
    const r = x.har ? `<small class="ok">${esc(T.museumHar)}</small>` : !oppet ? '' : game.year < x.from ? `<small>🔒 ${esc(T.museumFrom(x.from))}</small>` : btn(`${T.museumKop} · ${$kr(x.cost)}`, `data-slut-pjas="${x.id}"`, !why && !game.mirror);
    return `<div class="slut-pjas ${x.har ? 'har' : ''}"><span data-icon="${x.id}"></span><div><small class="slut-pjas-namn">${esc(x.part.name)}</small>${r}</div></div>`;
  }).join('')}</div></div>`).join('');
  return `<h3 class="kar-filial-rubrik">${T.museumTitle} <small>${SL.museumAntal(game)}/${SL.museumMax(game)}</small></h3><p class="kar-how">${esc(T.museumHow(Dd.MUSEUM_ALDER))}${oppet ? (SL.museumIntakt(game) ? $t` Entrén: <b>+${$kr(SL.museumIntakt(game))}/mån</b>.` : '') : ` <b>${esc(T.museumLast(LN(game, Dd.MUSEUM_LOKAL)))}</b>`}</p>
    <span data-slut-museum></span><div class="slut-salar">${salar}</div>`;
}

function galaHtml(game) {
  const Dd = D(game), T = Dd.ST, p = SL.galaPoang(game), ribba = SL.galaRibba(game), c = SL.pokalRaknare(game), g = game.slut.galor;
  const delar = Object.entries(p.delar).map(([k, v]) => `<span class="slut-del${v ? '' : ' noll'}">${esc(T.delar[k])} <b>${$n(v)}</b></span>`).join('');
  const kWhy = SL.kanKampanj(game);
  const kamp = kWhy === T.galaKampanjDone ? tag(T.galaKampanjDone, 'ok') : (game.lokal || 1) < (Dd.KAMPANJ.lokal || 0) ? `<small class="kar-krav">📣 ${esc(T.galaKampanj)}: 🔒 ${esc(T.lastLokal(LN(game, Dd.KAMPANJ.lokal)))}</small>` : btn(`📣 ${T.galaKampanj} +${Dd.KAMPANJ.poang} · ${$kr(SL.kampanjCost(game))}`, 'data-slut-kampanj', !kWhy && !game.mirror);
  const senaste = g.slice(-4).reverse().map((x) => `<div>${x.medalj === 'guld' ? '🥇' : x.medalj === 'silver' ? '🥈' : x.medalj === 'brons' ? '🥉' : '▫️'} ${esc(T.galaRubrik(x.ar))} <small>${$n(x.poang)}/${$n(x.ribba)}</small></div>`).join('');
  return `<h3 class="kar-filial-rubrik">${T.galaTitle} <small>${esc(T.pokaler(c.guld, c.silver, c.brons))}</small></h3><p class="kar-how">${esc(T.galaHow(LN(game, Dd.GALA_LOKAL)))}</p>
    <span data-slut-pokaler></span>
    <div class="slut-gala"><div class="slut-gala-nu">${T.galaNext($n(p.total), $n(ribba))}<div class="xpbar kar-bar wide"><i style="width:${Math.round(Math.min(1, p.total / Math.max(1, ribba)) * 100)}%"></i></div><div class="slut-delar">${delar}</div><div class="slut-kamp">${kamp}</div></div>
    <div class="slut-senaste">${senaste || `<small>${esc(T.galaNone)}</small>`}</div></div>`;
}

function esportHtml(game) {
  const Dd = D(game), T = Dd.ST, s = game.slut, last = s.esport.at(-1);
  const rows = Dd.ESPORT.map((e) => {
    const why = SL.kanSponsra(game, e.id), gjord = s.esport.filter((x) => x.id === e.id).length;
    const r = why === T.esportDone ? tag(T.esportDone, 'ok') : (game.lokal || 1) < e.lokal || (why && why !== $kr(SL.esportCost(game, e))) ? `<small class="kar-krav">🔒 ${esc(why)}</small>` : btn(`${T.sponsra} · ${$kr(SL.esportCost(game, e))}`, `data-slut-esport="${e.id}"`, !why && !game.mirror);
    return `<div class="kar-filial"><span class="kar-filial-ikon">${e.ikon}</span><div><b>${esc(e.name)}</b><small>${$t`${e.lag} lag · +${e.poang} på galan · +${e.stars} stjärnor`}${gjord > 1 ? $t` · ${gjord} gånger` : ''}</small></div>${r}</div>`;
  }).join('');
  return `<h3 class="kar-filial-rubrik">${T.esportTitle}</h3><p class="kar-how">${esc(T.esportHow)} <small>(${esc(T.arsKvar)})</small></p>
    <span data-slut-arkad></span>${last ? `<p class="kar-how">${esc(T.esportVann(last.vinnare, Dd.ESPORT.find((e) => e.id === last.id)?.name || ''))} <small>(${last.ar})</small></p>` : ''}<div class="kar-filialer">${rows}</div>`;
}

// ---------- Årtionden: slutspelets kapitel efter 20-talet ----------
export function legendKapitelHtml(game) {
  if (!SL.harSlutspel(game)) return '';
  const T = D(game).ST, list = SL.legendLista(game), klar = SL.legendKlar(game), status = klar ? 'klar' : (game.lokal || 1) >= 9 ? 'aktiv' : 'kommande';
  const goals = status === 'kommande' ? '' : `<div class="kar-mal-lista">${list.map((m) => `<div class="kar-mal ${m.klar ? 'klar' : ''}"><span>${m.klar ? '✅' : m.ikon}</span><div><b>${esc(m.text)}</b>${m.klar ? '' : `<div class="xpbar kar-bar"><i style="width:${Math.round((m.har / m.n) * 100)}%"></i></div>`}</div><small>${m.har}/${m.n}</small></div>`).join('')}</div>`;
  const st = { klar: $t('Legend!'), aktiv: $t('Pågår nu'), kommande: $t('Kommer') }[status];
  return `<div class="kar-kapitel ${status}"><div class="kar-kapitel-head"><span data-slut-krona="${klar ? 1 : 0}"></span><div><b>👑 ${esc(T.legendKapitel)} <small>${esc(T.legendTitle)}</small></b><small>${esc(T.legendHow)}${status === 'kommande' ? ` ${esc(T.lastLokal(LN(game, 9)))}` : ''}</small></div><span class="kar-tag ${status === 'klar' ? 'ok' : status === 'aktiv' ? 'nu' : ''}">${esc(st)}</span></div>${goals}${visas(game) ? `<div class="kar-mitt"><button class="btn btn-small" data-goto="imperiet">${$t('👑 Till Imperiet')}</button></div>` : ''}</div>`;
}
// ---------- Lokalen: stegets sista pinne ----------
export function legendStegHtml(game) {
  if (!SL.harSlutspel(game)) return '';
  const T = D(game).ST, list = SL.legendLista(game), n = list.filter((m) => m.klar).length, klar = SL.legendKlar(game);
  const right = klar ? tag(`👑 ${T.legend}`, 'ok') : (game.lokal || 1) >= 9 ? `<small>${$t`${n}/${list.length} mål`}</small><button class="btn btn-small btn-go" data-goto="imperiet">${$t('👑 Till Imperiet')}</button>` : `<small>🔒 ${esc(T.lastLokal(LN(game, 9)))}</small>`;
  return `<div class="slut-steg ${klar ? 'nu' : (game.lokal || 1) >= 9 ? 'nasta' : 'last'}"><span data-slut-krona="${klar ? 1 : 0}" data-stor="1"></span><div><b>★ ${esc(T.legend)}</b><small>${esc(T.legendHow)}</small></div><div class="kar-lokal-r">${right}</div></div>`;
}

// ---------- montering: ritningar och knappar ----------
export function mount(dlg, game, { act, redraw }) {
  if (!SL.harSlutspel(game)) return;
  dlg.querySelectorAll('[data-slut-krona]').forEach((el) => el.replaceWith(kronaCanvas(el.dataset.slutKrona === '1', !!el.dataset.stor)));
  const rep = (sel, fn) => { const el = dlg.querySelector(sel); if (el) el.replaceWith(fn(game)); };
  rep('[data-slut-stad]', stadCanvas); rep('[data-slut-kontor]', kontorCanvas); rep('[data-slut-museum]', museumCanvas); rep('[data-slut-pokaler]', pokalCanvas); rep('[data-slut-arkad]', arkadCanvas);
  const go = (cmd, args, local) => { if (act) act(cmd, args); else local(); redraw(); };
  dlg.querySelectorAll('[data-slut-upp]').forEach((b) => (b.onclick = () => go('filialUpp', { id: +b.dataset.slutUpp }, () => SL.filialUpp(game, +b.dataset.slutUpp))));
  dlg.querySelectorAll('[data-slut-hk]').forEach((b) => (b.onclick = () => go('buyItem', { id: b.dataset.slutHk }, () => game.buyItem(b.dataset.slutHk))));
  dlg.querySelectorAll('[data-slut-pjas]').forEach((b) => (b.onclick = () => go('museumKop', { id: b.dataset.slutPjas }, () => SL.museumKop(game, b.dataset.slutPjas))));
  dlg.querySelectorAll('[data-slut-kampanj]').forEach((b) => (b.onclick = () => go('galaKampanj', {}, () => SL.galaKampanj(game))));
  dlg.querySelectorAll('[data-slut-esport]').forEach((b) => (b.onclick = () => go('esportSponsra', { id: b.dataset.slutEsport }, () => SL.esportSponsra(game, b.dataset.slutEsport))));
}

// guldkronan (Legend) – grå när titeln inte är nådd
const KRONA = ['.k...kk...k.', 'kwk.kyyk.kwk', 'kyykkyykkyyk', 'kyyyyyyyyyyk', 'kyyryyyyryyk', 'kyyyyccyyyyk', 'kyyyyyyyyyYk', 'kYYYYYYYYYYk', 'kkkkkkkkkkkk'];
const KPAL = { k: '#2a1c1e', y: '#f5c542', Y: '#b8862a', r: '#e23b4a', w: '#fff6d8', c: '#7ee8fa' };
function kronaCanvas(klar, stor = false) {
  const S = stor ? 4 : 3, W = 12 * S + 8, H = KRONA.length * S + 10;
  const cv = canvas(W, H, stor ? 'slut-krona' : 'slut-pokal'), ctx = cv.getContext('2d'), px = pxf(ctx);
  if (stor) px(0, 0, W, H, klar ? 0x3b3456 : 0x2b2738);
  KRONA.forEach((r, y) => [...r].forEach((ch, x) => { let c = KPAL[ch]; if (!c) return; if (!klar && ch !== 'k') c = css(mix(parseInt(c.slice(1), 16), 0x9a958c, 0.7)); px(4 + x * S, 5 + y * S, S, S, c); }));
  if (klar) for (const [x, y] of [[1, 1], [W - 3, 3], [W / 2, 0]]) px(Math.floor(x), y, 1, 1, '#fff6d8');
  return cv;
}

// stadsdelarna: åtta tomter längs en gata, filialen växer med nivån
function stadCanvas(game) {
  const W = 240, H = 72, G = 56, cv = canvas(W, H, 'slut-cv'), ctx = cv.getContext('2d'), px = pxf(ctx);
  for (let y = 0; y < G; y++) px(0, y, W, 1, mix(0x1d2a52, 0xd87aa0, Math.floor((y / G) * 5) / 5));
  for (let i = 0; i < 24; i++) px(Math.floor(hash(i, 4, 7) * W), Math.floor(hash(i, 8, 7) * 24), 1, 1, '#fff6d8');
  for (let x = 0; x < W;) { const w = 7 + Math.floor(hash(x, 2, 3) * 10), h = 14 + Math.floor(hash(x, 5, 3) * 22); px(x, G - h, w, h, 0x2a2f52); x += w + 1; }
  px(0, G, W, 3, 0x9a948c); px(0, G + 3, W, H - G - 3, 0x2a2730); for (let x = 3; x < W; x += 14) px(x, G + 9, 7, 1, 0xd8c650);
  const list = KE.filialer(game), slot = W / 8;
  KE.PLATSER.forEach((p, i) => {
    const x = Math.floor(i * slot) + 3, w = Math.floor(slot) - 6, f = list.find((q) => q.plats === p.id), locked = p.ny && !SL.stadsdelarOppna(game);
    if (!f) {
      // tom tomt (gräs och skylt) eller en låst ny stadsdel bakom staket
      px(x, G - 3, w, 3, locked ? 0x4a4a52 : 0x3f7a3a);
      if (locked) { for (let k = 0; k < w; k += 3) px(x + k, G - 9, 1, 6, 0x8a8478); px(x, G - 8, w, 1, 0x8a8478); px(x + w / 2 - 2, G - 15, 5, 5, 0xe8b230); px(x + w / 2 - 1, G - 17, 3, 2, 0xb9b2a6); }
      else { px(x + 2, G - 10, 1, 7, 0x8a6a4a); px(x, G - 13, 7, 4, 0xf1ebe0); }
      return;
    }
    const n = SL.filialNiva(f), h = [0, 14, 26, 40][n], y = G - h, wall = [0, 0x3d5a80, 0x46708f, 0x2a3a5a][n];
    px(x, y, w, h, wall); px(x + w - 2, y, 2, h, mul(wall, 0.7));
    for (let k = 0; k < w; k++) px(x + k, G - 12, 1, 2, k % 4 < 2 ? 0x7ee8fa : 0xf1ebe0);   // markisen
    px(x + 2, G - 8, w - 8, 5, 0xffe08a); px(x + w - 5, G - 8, 3, 8, 0x5a3a22);
    for (let wy = y + 3; wy < G - 15; wy += 5) for (let wx = x + 2; wx < x + w - 3; wx += 4) if (hash(wx, wy, i) > 0.3) px(wx, wy, 2, 3, 0xffe08a);
    if (n === 3) { px(x - 1, y - 2, w + 2, 2, 0xd8b24a); px(x + w / 2 - 1, y - 7, 2, 5, 0xd8b24a); px(x + w / 2 - 3, y - 9, 6, 3, 0xe23b4a); }
    for (let k = 0; k < n; k++) px(x + 2 + k * 4, y - (n === 3 ? 5 : 4), 3, 3, 0xf5c542);   // nivåstjärnor
  });
  return cv;
}

// museisalen: fyra salar à fyra montrar, pjäsens ikon på sockeln
function museumCanvas(game) {
  const W = 256, H = 84, cv = canvas(W, H, 'slut-cv'), ctx = cv.getContext('2d'), px = pxf(ctx), oppet = SL.museumOppet(game);
  px(0, 0, W, H, oppet ? 0x3a2f2a : 0x2b2738);
  for (let x = 0; x < W; x += 16) px(x, 0, 1, 52, 0x4a3c34);   // väggpaneler
  for (let y = 52; y < H; y += 4) for (let x = (y / 4) % 2 ? 0 : 8; x < W; x += 16) { px(x, y, 8, 4, 0xd8cfc0); px(x + 8, y, 8, 4, 0xb9b2a6); }   // schackgolv i marmor
  SL.museumLista(game).forEach((sal, si) => {
    const sx = si * 64;
    px(sx + 4, 3, 56, 6, sal.color); px(sx + 4, 8, 56, 1, mul(sal.color, 0.6));
    const name = sal.name.toUpperCase(), tw = textW(SMALL, name);
    if (tw <= 54) ctxText(ctx, SMALL, name, sx + 32 - Math.floor(tw / 2), 4, '#2a1c1e');
    sal.pjaser.forEach((x, i) => {
      const cx = sx + 8 + i * 14, by = 60;
      px(cx, by - 14, 12, 14, x.har ? 0xf1ebe0 : 0x6a6058); px(cx + 10, by - 14, 2, 14, 0xb9b2a6); px(cx - 1, by - 15, 14, 2, 0xd8b24a);
      if (x.har && x.part) { try { const ic = game.shop.icon(x.part, 24, 20); ctx.imageSmoothingEnabled = false; ctx.drawImage(ic, cx - 2, by - 33, 16, 14); } catch { /* ikonen saknas */ } px(cx + 1, by - 35, 10, 1, '#fff6d8'); }
      else { px(cx + 3, by - 22, 6, 6, 0x4a4040); ctxText(ctx, SMALL, '?', cx + 5, by - 22, '#9a958c'); }
    });
    if (sal.klar) for (let k = 0; k < 5; k++) px(sx + 10 + k * 10, 12, 3, 3, 0xf5c542);
  });
  if (!oppet) { ctx.fillStyle = 'rgba(23,21,26,.55)'; ctx.fillRect(0, 0, W, H); }
  return cv;
}

// huvudkontoret i genomskärning: en flygel per avdelning, varje nivå inreder ett rum (fyra rum per våning)
function kontorCanvas(game) {
  const W = 240, H = 84, G = 74, cv = canvas(W, H, 'slut-cv'), ctx = cv.getContext('2d'), px = pxf(ctx), F = game.shop.fit;
  for (let y = 0; y < G; y++) px(0, y, W, 1, mix(0x1d2a52, 0xd87aa0, Math.floor((y / G) * 5) / 5));
  for (let i = 0; i < 24; i++) px(Math.floor(hash(i, 4, 9) * W), Math.floor(hash(i, 8, 9) * 24), 1, 1, '#fff6d8');
  for (let x = 0; x < W;) { const w = 7 + Math.floor(hash(x, 2, 5) * 10), h = 12 + Math.floor(hash(x, 5, 5) * 18); px(x, G - h, w, h, 0x2a2f52); x += w + 1; }
  px(0, G, W, 3, 0x9a948c); px(0, G + 3, W, H - G - 3, 0x2a2730); for (let x = 3; x < W; x += 14) px(x, G + 6, 7, 1, 0xd8c650);
  const FARG = { region: 0x46708f, butik: 0x8a4a5a, reklam: 0x8a6a2a, bud: 0x3f7a5a }, SKJORTA = [0xc9323a, 0x3a78d8, 0x45b964, 0xe8b230, 0xb05ad0];
  F.HK.forEach((a, i) => {
    const n = F.hkNiva(game.fit, a.id), vagg = FARG[a.id], x = i * 60 + 4, w = 52, van = Math.ceil(n / 4), top = G - van * 11;
    if (!n) {   // tom tomt: gräs, staket och skylt
      px(x, G - 3, w, 3, 0x3f7a3a); for (let k = 0; k < w; k += 4) px(x + k, G - 8, 1, 5, 0x8a6a4a); px(x, G - 7, w, 1, 0x8a6a4a);
      px(x + 25, G - 16, 2, 13, 0x5a3a22); px(x + 18, G - 21, 16, 8, 0x2a1c1e); px(x + 19, G - 20, 14, 6, 0xf1ebe0); px(x + 21, G - 18, 10, 2, vagg);
      return;
    }
    px(x - 1, top - 1, w + 2, G - top + 1, 0x2a1c1e); px(x, top, w, G - top, vagg); px(x + w - 2, top, 2, G - top, mul(vagg, 0.7));
    for (let r = 0; r < van * 4; r++) {
      const rx = x + 2 + (r % 4) * 12, ry = G - 10 - Math.floor(r / 4) * 11, klart = r < n;
      px(rx, ry, 11, 9, klart ? 0xffe08a : 0x3a3440);
      if (!klart) { px(rx, ry + 8, 11, 1, 0x4a4450); continue; }
      px(rx, ry, 11, 1, 0xfff0c0); px(rx, ry + 8, 11, 1, 0x8a6a4a);
      const m = SKJORTA[Math.floor(hash(r, i, 11) * 5)], v = r % 4;
      if (v === 3) {   // avdelningens eget rum
        if (a.id === 'region') { px(rx + 1, ry + 2, 9, 5, 0x3a78d8); px(rx + 2, ry + 3, 3, 2, 0x45b964); px(rx + 6, ry + 4, 3, 2, 0x45b964); }
        else if (a.id === 'butik') { px(rx + 1, ry + 3, 9, 1, 0x8a6a4a); for (let k = 0; k < 4; k++) { px(rx + 1 + k * 2, ry + 1, 1, 2, SKJORTA[k]); px(rx + 1 + k * 2, ry + 5, 2, 3, SKJORTA[(k + 2) % 5]); } }
        else if (a.id === 'reklam') { px(rx + 2, ry + 2, 7, 4, 0xf1ebe0); px(rx + 3, ry + 3, 3, 2, 0xe23b4a); px(rx + 3, ry + 6, 1, 2, 0x5a3a22); px(rx + 7, ry + 6, 1, 2, 0x5a3a22); }
        else { px(rx + 1, ry + 4, 4, 4, 0xb8862a); px(rx + 6, ry + 4, 4, 4, 0xb8862a); px(rx + 3, ry + 1, 4, 3, 0xd8b24a); px(rx + 3, ry + 4, 1, 1, 0xf1ebe0); px(rx + 8, ry + 4, 1, 1, 0xf1ebe0); }
      } else {   // skrivbord, skärm och en anställd
        const s = v === 1 ? 6 : 1, b = v === 1 ? 1 : 5;
        px(rx + s, ry + 2, 3, 2, 0xe0b090); px(rx + s, ry + 1, 3, 1, 0x5a3a22); px(rx + s, ry + 4, 3, 4, m);
        px(rx + b, ry + 6, 5, 1, 0x5a3a22); px(rx + b, ry + 7, 1, 1, 0x5a3a22); px(rx + b + 4, ry + 7, 1, 1, 0x5a3a22); px(rx + b + 1, ry + 3, 3, 3, 0x2a1c1e); px(rx + b + 1, ry + 3, 2, 2, 0x7ee8fa);
      }
    }
    // taket: avdelningens skylt, i guld när allt är utbyggt
    const max = n >= F.HK_NIVAER; px(x - 1, top - 3, w + 2, 2, max ? 0xd8b24a : 0xb9b2a6);
    const t = String(n), tw = textW(SMALL, t); px(x + 20, top - 12, 13, 9, 0x2a1c1e); px(x + 21, top - 11, 11, 7, max ? 0xf5c542 : 0xf1ebe0);
    ctxText(ctx, SMALL, t, x + 26 - Math.floor(tw / 2), top - 10, '#2a1c1e');
  });
  return cv;
}

// pokalskåpet: galornas pokaler på hyllor, äldst först
function pokalCanvas(game) {
  const W = 220, H = 58, cv = canvas(W, H, 'slut-cv'), ctx = cv.getContext('2d'), px = pxf(ctx);
  px(0, 0, W, H, 0x5a3a22); px(3, 3, W - 6, H - 6, 0x2a1f1a);
  for (const y of [27, 52]) { px(3, y, W - 6, 3, 0x8a6a4a); px(3, y + 3, W - 6, 1, 0x3a2a1a); }
  const COL = { guld: [0xf5c542, 0xb8862a], silver: [0xd8dde6, 0x8a929e], brons: [0xd08a4a, 0x8a5a2a] };
  const med = game.slut.galor.filter((g) => g.medalj).slice(-26);
  med.forEach((g, i) => {
    const row = i < 13 ? 0 : 1, x = 8 + (i % 13) * 16, y = row ? 36 : 11, [c, d] = COL[g.medalj];
    px(x, y, 10, 2, c); px(x + 1, y + 2, 8, 5, c); px(x + 7, y + 2, 2, 5, d); px(x - 2, y + 1, 2, 4, c); px(x + 10, y + 1, 2, 4, c);
    px(x + 4, y + 7, 2, 4, d); px(x + 2, y + 11, 6, 3, 0x5a3a22); px(x + 2, y + 11, 6, 1, c);
    px(x + 2, y + 1, 1, 3, '#fff6d8');
  });
  if (!med.length) { const t = $t('INGA POKALER ÄN'); ctxText(ctx, SMALL, t, Math.floor((W - textW(SMALL, t)) / 2), 15, '#9a958c'); }
  // glasdörrarnas reflexer
  for (let k = 0; k < 3; k++) px(20 + k * 70, 4, 1, H - 8, 'rgba(255,255,255,.08)');
  return cv;
}

// arkadrummet: scen med storbild, publik och två spelare vid datorerna
function arkadCanvas(game) {
  const W = 220, H = 64, cv = canvas(W, H, 'slut-cv'), ctx = cv.getContext('2d'), px = pxf(ctx), s = game.slut, last = s.esport.at(-1);
  px(0, 0, W, H, 0x1a1626);
  for (let x = 0; x < W; x += 20) px(x + 5, 2, 10, 2, hash(x, 1, 3) > 0.5 ? 0xff3aa0 : 0x3ad0ff);   // spotlights
  px(60, 6, 100, 30, 0x2a1c1e); px(62, 8, 96, 26, last ? 0x203a6a : 0x2a2a3a);   // storbilden
  if (last) {
    const t = String(last.vinnare).toUpperCase(), w = textW(SMALL, t);
    if (w <= 92) ctxText(ctx, SMALL, t, 110 - Math.floor(w / 2), 13, '#f5c542');
    px(96, 22, 28, 2, 0xf5c542); px(100, 24, 20, 6, 0xf5c542); px(108, 30, 4, 2, 0xb8862a);   // pokalen på skärmen
  } else ctxText(ctx, SMALL, '- - -', 98, 18, '#6a6084');
  px(40, 40, 140, 6, 0x5a5560); px(40, 40, 140, 1, 0x9a948c);   // scenen
  for (const x of [56, 150]) { px(x, 34, 14, 6, 0x3a78d8); px(x + 2, 32, 10, 2, 0x7ee8fa); px(x + 5, 26, 4, 6, 0xe0b090); px(x + 4, 24, 6, 3, 0x5a3a22); }
  for (let i = 0; i < 40; i++) { const x = 4 + i * 5.4, y = 52 + (i % 2) * 4; px(Math.floor(x), y, 4, 8, [0xc9323a, 0x3a78d8, 0x45b964, 0xe8b230, 0xb05ad0][i % 5]); px(Math.floor(x) + 1, y - 3, 2, 3, 0xe0b090); }
  return cv;
}

// Lärlingsmålen: guiden mitt på skärmen (Carl 2026-12-13: «hintet om att butiken är tom behöver komma upp mitt på
// skärmen så man får en guide genom spelet, med olika mål för att lära sig»).
//
// Nio mål i ordning – köp in, packa upp, ta emot kunden, ny monter, bygg, sälj tre, bygg ut, anställ, Karriären.
// Varje mål visas först som ett stort kort på golvet (nedre delen, så att disken och dörren syns) (Sune, förra ägaren, berättar vad man gör och pekar på
// knappen). «Okej!» fäller ihop det till en smal rad längst ner på golvet; tryck på raden för att se kortet igen.
// Ett klart mål ger en belöning och ett ✓-kort, sedan kommer nästa. Därefter tar Karriären över (årtiondenas mål).
//
// Läget sparas i game.lara { i, visad, karriar, klar } (game.save/load). Gamla sparningar som redan sålt tre datorer
// eller byggt ut räknas som klara. Gäster i co-op (game.mirror) och testrobotar (navigator.webdriver, utom ?guide=1)
// får ingen guide – robotarnas tester räknar pengar och klickar mitt på golvet.
import { $t, $kr } from './i18n.js';
import { portrait, SHOPKEEPER } from './people.js';
import { ikonHtml, pixlaEmoji } from './pixikon.js';
import * as Ljud from './ljud.js';
import * as Matt from './matt.js';

const WEB = typeof document !== 'undefined';
export const AV = WEB && (/[?&]guide=0/.test(location.search) || (typeof navigator !== 'undefined' && navigator.webdriver && !/[?&]guide=1/.test(location.search)));
const MENTOR = { ...SHOPKEEPER, hair: '#d8d8d8', hat: null, glasses: true, beard: true, shirt: '#3a6fb7', top: 'shirt', apron: false };

const harLager = (g) => Object.values(g.stock || {}).some((n) => n > 0);
const fyllda = (g) => (g.fit?.slots || []).filter(Boolean).length;

// mal = HUD-knappen (data-h) som pekas ut, 'order' = beställningskortets knapp
export const MAL = [
  { id: 'kop', ikon: '🛒', mal: 'shop', belon: 0,
    titel: () => $t('Butiken är tom!'),
    text: () => $t('Tryck på Grossist och köp Startpaketet. Då får du delar till de första datorerna.'),
    inne: (d) => tryck(d, '[data-kit]', $t('Startpaketet har allt till de första kunderna. Tryck på Köp!')),
    klar: (g) => g.deliveries.length > 0 || harLager(g) || g.stats.served > 0 },
  { id: 'packa', ikon: '📦', mal: null, belon: 300,
    titel: () => $t('Packa upp lådan'),
    text: (g) => (g.deliveries.some((d) => d.state === 'arrived')
      ? $t('Lådan står vid dörren. Tryck på den, så packas delarna upp och ställs ut i montrarna.')
      : $t('Budbilen är på väg med lådan. Den ställs vid dörren om en stund.')),
    golv: (g) => {   // på väg: nedräkning vid dörren (rapporten 17 dec, a1)
      if (g.deliveries.some((d) => d.state === 'arrived')) return $t('Tryck på lådan');
      const d = g.deliveries.find((x) => x.state === 'coming');
      return d ? $t`🚚 Lådan kommer om ${Math.max(1, Math.ceil(d.eta - g.time))} s` : '';
    },
    inne: (d) => tryck(d, '[data-btn="unpack-show"]', $t('Tryck här! Delarna ställs ut i montrarna, och då kommer kunderna.')),
    klar: (g) => !g.deliveries.length && (harLager(g) || g.stats.served > 0) },
  { id: 'kund', ikon: '😊', mal: null, belon: 300,
    titel: () => $t('Ta emot din första kund'),
    text: () => $t('När en kund står vid BESTÄLL med ett ❗ – tryck på kunden och ta emot beställningen.'),
    golv: (g) => (g.queue()[0]?.phase === 'queue' ? $t('Tryck på kunden') : $t('En kund kommer in!')),
    inne: (d) => tryck(d, '[data-btn="accept"]', $t('Tryck här och ta emot beställningen. Sedan bygger du datorn.')),
    klar: (g) => g.orders.length > 0 || g.stats.served > 0 },
  { id: 'monter', ikon: '🏪', mal: 'fit', belon: 1500,
    titel: () => $t('Ställ ut fler varor'),
    text: () => $t('Kunderna köper det de ser. Tryck på Butiken och ställ en ny monter på en ledig plats.'),
    inne: (d) => tryck(d, '[data-tab="platser"]:not(.on)', $t('Tryck på Platser.'))
      || tryck(d, '.slot-card.empty', $t('Tryck på en ledig plats.'))
      || tryck(d, '[data-opt^="cat:"]', $t('Välj en hylla och tryck på Köp. Den ställs ut direkt.'))
      || tryck(d, '[data-opt]', $t('Välj något att ställa ut och tryck på Köp.')),
    klar: (g) => fyllda(g) >= 4 || g.lokal >= 2 },
  { id: 'bygg', ikon: '🔧', mal: 'order', belon: 600,
    titel: () => $t('Bygg din första dator'),
    text: () => $t('Tryck på Bygg på beställningen. Sätt i delarna, koppla kablarna och starta datorn vid skrivbordet.'),
    klar: (g) => g.stats.served >= 1 || (g.customers || []).some((c) => c.phase === 'ready') },
  { id: 'tre', ikon: '⭐', mal: null, belon: 1000,
    titel: () => $t('Sälj tre datorer'),
    text: () => $t('Fler kunder kommer. Saknas en del köper du in den hos Grossisten – den kommer i en låda.'),
    inne: (d) => tryck(d, '[data-btn="buymissing"]', $t('En del saknas i lagret. Tryck här och köp in den – den kommer i en låda, och sedan tar du emot beställningen.')),
    klar: (g) => g.stats.served >= 3 },
  { id: 'gatu', ikon: '🏗️', mal: 'fit', flik: 'lokal', belon: 2500,
    titel: () => $t('Bygg ut butiken'),
    text: () => $t('Källarhålan är trång. Tryck på Butiken → Lokalen och flytta upp till Gatuplan: fler platser, fler kunder och plats för personal.'),
    inne: (d, g) => tryck(d, '[data-tab="lokal"]:not(.on)', $t('Tryck på Lokalen.'))   // i18n-ok (flikens id)
      || tryck(d, '.lok-rad.nasta [data-item]', $t('Tryck på Flytta hit!'))
      || tryck(d, '.lok-rad.nasta', $t`Spara ihop till flytten först – du har ${$kr(g.money)}. Sälj fler datorer!`, true),
    klar: (g) => g.lokal >= 2 },
  { id: 'anstall', ikon: '👥', mal: 'staff', belon: 2000,
    titel: () => $t('Anställ din första medarbetare'),
    // rapporten 17 dec, m14: säg vad som krävs (Gatuplan) och vad lönen kostar
    text: (g) => {
      if ((g.lokal || 1) < 2) { const it = g.shop.fit?.ITEMS?.find((x) => x.id === 'lokal2'); return $t`Personal kräver Gatuplan. Flytta först under Butiken → Lokalen${it ? ` (${$kr(g.shop.fit.priceFor(it.cost, g.year))})` : ''}, sedan kan du anställa.`; }
      const lon = Math.min(...((g.staffing?.cands || []).map((s) => s.lon).filter(Boolean)), Infinity);
      return $t('En tekniker bygger datorer åt dig medan du tar hand om kunderna. Tryck på Personal.') + (Number.isFinite(lon) ? ' ' + $t`Lönen dras varje månad – från ${$kr(lon)}.` : '');
    },
    inne: (d) => tryck(d, '[data-hire]', $t('Välj en tekniker och tryck på Anställ.'))
      || tryck(d, '[data-tab="sokande"]:not(.on)', $t('Tryck på Sökande.'))
      || tryck(d, '[data-hire]', $t('Lönen kostar varje månad – spara ihop lite mer först, eller flytta till en större lokal.'), true),
    klar: (g) => (g.staff || []).length >= 1 },
  { id: 'karriar', ikon: '🏆', mal: 'karriar', belon: 3000,
    titel: () => $t('Nu klarar du dig själv!'),
    text: () => $t('Karriären visar målen för varje årtionde. Gå om konkurrenterna i staden och bygg ett imperium. Tryck på Karriär.'),
    klar: (g) => !!g.lara?.karriar },
];

// målet inne i en öppen ruta: första synliga träffen (en avstängd knapp räknas inte, utom med ocksaAv)
function tryck(dlg, sel, text, ocksaAv = false) {
  for (const el of dlg.querySelectorAll(sel)) if ((ocksaAv || !el.disabled) && el.offsetParent) return { el, text };
  return null;
}

// montern kommer före första bygget i guiden: då stannar man i butiken när beställningen är mottagen (main.js onAccept)
export function monterForst(g) {
  const L = g.lara, n = MAL.findIndex((m) => m.id === 'monter');
  return !AV && !g.mirror && g.shop?.id === 'dator' && !!L && !L.klar && !L.igen && L.i <= n && !MAL[n].klar(g);
}

export function ensureLara(game, sparad = null) {
  if (sparad && typeof sparad === 'object') { game.lara = { o: 2, i: Math.max(0, Math.min(MAL.length, sparad.i | 0)), visad: sparad.visad ?? -1, karriar: !!sparad.karriar, klar: !!sparad.klar, igen: !!sparad.igen }; return; }
  // äldre sparning utan guide: den som redan kommit en bit behöver den inte
  const veteran = (game.stats?.served || 0) >= 3 || (game.lokal || 1) >= 2;
  game.lara = { o: 2, i: 0, visad: -1, karriar: false, klar: veteran };
}

// ---------- logiken: körs varje bildruta i butiken (main.js) ----------
let fira = null;   // { mal, belon, t } – ✓-kortet efter ett klart mål
export function tick(game, dt, ui) {
  if (AV || !game || game.mirror || !game.lara || game.shop?.id !== 'dator') { tipsDolj(); return gom(); }   // målen gäller datorbutiken
  const L = game.lara;
  if (fira && (!ui?.synlig || ui.synlig())) { fira.t -= dt; if (fira.t <= 0) fira = null; }
  if (!L.klar && !L.igen) {   // igen = genomgången från Inställningar: stegas med Nästa, utan belöningar
    const m = MAL[L.i];
    if (!m) L.klar = true;
    else if (m.klar(game)) {
      if (m.belon) { game.money += m.belon; game.emit('toast', { text: $t`🎯 Mål klart: ${m.titel(game)} +${$kr(m.belon)}`, kind: 'good' }); }
      try { Ljud.spela('belonning'); } catch { /* inget ljud */ }
      fira = { mal: m, belon: m.belon, t: 1.5 };
      Matt.h(`forsta_mal${L.i + 1}_${m.id}`);   // 📊 p1: hur långt nya spelare kommer i guiden (en gång per installation)
      L.i++;
      if (L.i >= MAL.length) L.klar = true;
      game.save(); game.emit('change');
    }
  }
  if (WEB) document.body.classList.toggle('lara-aktiv', !L.klar);   // Karriärens målchip väntar tills lärlingsmålen är klara (css/pixel.css)
  rita(game, ui);
  tips(game, ui);
}

// ---------- kortet och raden ----------
let rot = null, sig = '';
function el() {
  if (rot || !WEB) return rot;
  rot = document.createElement('div'); rot.id = 'lara';
  rot.addEventListener('click', (e) => {
    const g = rot._game; if (!g) return;
    const b = e.target.closest('[data-lara]');
    if (!b) return;
    const L = g.lara;
    if (b.dataset.lara === 'ok') { L.visad = L.i; g.save(); }
    else if (b.dataset.lara === 'visa') { L.visad = -1; }
    else if (b.dataset.lara === 'ga') { L.visad = L.i; rot._ui?.oppna?.(MAL[L.i]); }
    else if (b.dataset.lara === 'nasta') { L.i++; L.visad = -1; if (L.i >= MAL.length) { L.klar = true; L.igen = false; } g.save(); }
    else if (b.dataset.lara === 'hoppa') {   // grundregeln: guiden kan hoppas över och öppnas igen under Inställningar
      L.klar = true; L.igen = false; g.save();
      g.emit('toast', { text: $t('Guiden finns kvar under ⚙️ Inställningar → Visa guiden igen.'), kind: '' });
    }
    sig = ''; rita(g, rot._ui);
  });
  // Karriär öppnad (knappen i HUD:en) = sista målet klart
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-h="karriar"]') && rot?._game?.lara) rot._game.lara.karriar = true; }, true);
  document.body.append(rot);
  return rot;
}
export const dolj = () => { tipsDolj(); gom(); };

// ---------- ringen på golvet (rapporten 17 dec, u2/a7): pulserande gul ring och en pil med text vid lådan/kunden ----------
let ringEl = null;
function golvRing(p, text) {
  if (!WEB) return;
  if (!p) { if (ringEl && ringEl.style.display !== 'none') ringEl.style.display = 'none'; return; }
  if (!ringEl) {
    ringEl = document.createElement('div'); ringEl.id = 'lara-golv';
    ringEl.innerHTML = '<div class="lg-ring"></div><div class="lg-pil"></div><div class="lg-txt"></div>';
    document.body.append(ringEl);
  }
  if (ringEl.style.display === 'none') ringEl.style.display = '';
  const t = ringEl.querySelector('.lg-txt');
  if (t.textContent !== text) t.textContent = text;
  ringEl.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
}
function gom() {
  golvRing(null);
  if (WEB && document.body.classList.contains('lara-aktiv') && !(rot?._game?.lara && !rot._game.lara.klar)) document.body.classList.remove('lara-aktiv'); if (rot && rot.style.display !== 'none') { rot.style.display = 'none'; sig = ''; } markera(null); }

// pekar ut knappen: gul ram och en studsande pil (css/pixel.css .lara-mal)
let markerad = null;
function markera(sel) {
  const nu = sel ? document.querySelector(sel + '.btn') || document.querySelector(sel) : null;   // knappen «Butiken», inte siffrorna bredvid
  if (markerad && markerad !== nu) markerad.classList.remove('lara-mal');
  if (nu && !nu.classList.contains('lara-mal')) nu.classList.add('lara-mal');
  markerad = nu;
}

function rita(game, ui) {
  const r = el(); if (!r) return;
  r._game = game; r._ui = ui;
  const L = game.lara;
  const synlig = ui?.synlig ? ui.synlig() : true;
  if (!synlig || (L.klar && !fira)) return gom();
  const g = ui?.golv ? ui.golv() : { x: 0, y: 0, w: innerWidth, h: innerHeight };
  const m = fira ? null : MAL[L.i];
  // det målet pekar på golvet (lådan, kunden): ring + kort text där, och kortet fälls ihop så att golvet syns
  const gm = !fira && m?.golv && ui?.golvMal ? ui.golvMal(m.id) : null;
  golvRing(gm, gm ? m.golv(game) : '');
  const stor = !!fira || (L.visad !== L.i && !gm);
  const text = m ? m.text(game) : '';
  const nySig = [stor, fira ? 'f' + fira.mal.id : m.id, Math.round(g.x), Math.round(g.y), Math.round(g.w), Math.round(g.h)].join('|');
  if (r.style.display === 'none') r.style.display = '';
  markera(!fira && m?.mal ? (m.mal === 'order' ? '#orders .ocard .btn-go' : `#hud [data-h="${m.mal}"]`) : null);
  if (nySig === sig) {
    // samma kort, ny text (budbilen → lådan står vid dörren): byt bara texten, kortet ska inte blinka
    const p = stor && !fira && text !== r._text ? r.querySelector('.lara-txt > p:not(.lara-belon)') : null;
    if (p) { p.innerHTML = text; pixlaEmoji(p); r._text = text; }
    return;
  }
  sig = nySig; r._text = text;
  const steg = (n) => `<div class="lara-steg">${MAL.map((x, i) => `<i class="${i < n ? 'ok' : i === n ? 'nu' : ''}"></i>`).join('')}</div>`;
  if (fira) {
    r.className = 'lara-stor lara-fira';
    r.innerHTML = `<div class="lara-kort"><div class="lara-bock">${ikonHtml('bock')}</div><div class="lara-txt">
      <small>${$t`MÅL ${MAL.indexOf(fira.mal) + 1} AV ${MAL.length} KLART`}</small><b>${fira.mal.titel(game)}</b>
      ${fira.belon ? `<p class="lara-belon">+${$kr(fira.belon)}</p>` : ''}${steg(MAL.indexOf(fira.mal) + 1)}</div></div>`;
  } else if (stor) {
    r.className = 'lara-stor';
    const ga = m.mal && m.mal !== 'order' && ui?.oppna;
    r.innerHTML = `<div class="lara-kort"><div class="lara-mentor"></div><div class="lara-txt">
      <small>${$t`LÄRLINGSMÅL ${L.i + 1} AV ${MAL.length}`}</small><b>${m.ikon} ${m.titel(game)}</b><p>${text}</p>
      ${m.belon && !L.igen ? `<p class="lara-belon">${$t`Belöning: ${$kr(m.belon)}`}</p>` : ''}${steg(L.i)}
      <div class="lara-knappar">${L.igen
        ? `<button class="btn btn-go" data-lara="nasta">${L.i + 1 < MAL.length ? $t('Nästa ›') : $t('Klar!')}</button>`
        : `${ga ? `<button class="btn btn-go" data-lara="ga">${$t('Visa mig')}</button>` : ''}<button class="btn" data-lara="ok">${$t('Okej!')}</button>`}
      <button class="btn btn-small lara-hoppa" data-lara="hoppa">${$t('Hoppa över guiden')}</button></div></div></div>`;
    const mc = r.querySelector('.lara-mentor');
    try { const p = portrait(MENTOR, '#9fd0e8'); p.classList.add('lara-portratt'); mc.append(p); } catch { /* ingen bild */ }
    mc.insertAdjacentHTML('beforeend', `<span>${$t('Sune')}</span>`);
  } else {
    r.className = 'lara-rad';
    r.innerHTML = `<button class="lara-radknapp" data-lara="visa">${ikonHtml('mal')}<span><small>${L.i + 1}/${MAL.length}</small> ${m.titel(game)}</span><em>›</em></button>`;
  }
  pixlaEmoji(r);
  // placering
  const kw = Math.min(fira ? 300 : stor ? Math.max(380, Math.round(g.w * 0.62)) : Math.max(330, Math.round(g.w * 0.55)), g.w - 16);   // växer med golvet (iPad, dator); ✓-kortet är litet
  r.style.width = kw + 'px';
  r.style.left = Math.round(g.x + (g.w - kw) / 2) + 'px';
  // båda förankras i golvets nederkant: disken, dörren och kön (överst på golvet) ska alltid gå att trycka på
  if (stor) { r.style.transform = 'translateY(-100%)'; r.style.top = Math.round(g.y + g.h - 6) + 'px'; }
  else { r.style.transform = 'translateY(-100%)'; r.style.top = Math.round(g.y + g.h - 6) + 'px'; }
}

// ---------- tipset inne i rutorna (Carl 2026-12-13: «sen när man öppnar är det lätt att missa knappen») ----------
// När en ruta är öppen och målet har en knapp där: strålkastare på knappen (resten tonas ner), en studsande pil och
// en pratbubbla från Sune. Allt i ett eget lager över rutan, utan klick (pointer-events: none) – knappen trycks som vanligt.
let tipsEl = null, tipsTxt = '', tipsMal = null, sunePortratt = null;
function tipsDolj() {
  if (tipsEl && tipsEl.style.display !== 'none') tipsEl.style.display = 'none';
  tipsTxt = '';
  if (tipsMal) { tipsMal.classList.remove('lara-mal-inne'); tipsMal = null; }
}
function tips(game, ui) {
  const L = game.lara, m = MAL[L.i];
  const dlg = !L.klar && !fira && m?.inne && ui?.dialog ? ui.dialog() : null;
  const t = dlg ? m.inne(dlg, game) : null;
  if (!t) return tipsDolj();
  if (!tipsEl) {
    tipsEl = document.createElement('div'); tipsEl.id = 'lara-tips';
    tipsEl.innerHTML = '<div class="lt-spot"></div><div class="lt-pil"></div><div class="lt-bubbla"><div class="lt-sune"></div><p></p></div>';
    try { sunePortratt = portrait(MENTOR, '#9fd0e8'); sunePortratt.classList.add('lt-portratt'); tipsEl.querySelector('.lt-sune').append(sunePortratt); } catch { /* ingen bild */ }
    document.body.append(tipsEl);
  }
  if (tipsEl.style.display === 'none') tipsEl.style.display = '';
  if (tipsMal !== t.el) {
    tipsMal?.classList.remove('lara-mal-inne');
    tipsMal = t.el; t.el.classList.add('lara-mal-inne');
    try { t.el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* gammal webbläsare */ }
  }
  if (tipsTxt !== t.text) {
    tipsTxt = t.text;
    const p = tipsEl.querySelector('.lt-bubbla p');
    p.innerHTML = `<small>${$t('Sune')} · ${L.i + 1}/${MAL.length}</small>${t.text}`;
    pixlaEmoji(p);
  }
  // placering varje bildruta (rutan rullar, telefonen vrids)
  const r = t.el.getBoundingClientRect(), W = innerWidth, H = innerHeight, pad = 5;
  const spot = tipsEl.querySelector('.lt-spot'), pil = tipsEl.querySelector('.lt-pil'), bub = tipsEl.querySelector('.lt-bubbla');
  Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  const bw = Math.min(340, W - 16);
  bub.style.width = bw + 'px';
  const bh = bub.offsetHeight, ovan = r.top > H * 0.5 || r.bottom + 40 + bh > H;
  const cx = r.left + r.width / 2;
  pil.classList.toggle('upp', !ovan);
  pil.style.left = Math.round(cx - 16) + 'px';
  pil.style.top = Math.round(ovan ? r.top - pad - 34 : r.bottom + pad + 2) + 'px';
  bub.style.left = Math.round(Math.max(8, Math.min(W - bw - 8, cx - bw / 2))) + 'px';
  bub.style.top = Math.round(ovan ? Math.max(4, r.top - pad - 34 - bh) : Math.min(H - bh - 4, r.bottom + pad + 34)) + 'px';
}

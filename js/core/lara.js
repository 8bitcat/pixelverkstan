// Lärlingsmålen: guiden mitt på skärmen (Carl 2026-12-13: «hintet om att butiken är tom behöver komma upp mitt på
// skärmen så man får en guide genom spelet, med olika mål för att lära sig»).
//
// Nio mål i ordning – köp in, packa upp, ta emot kunden, bygg, sälj tre, ny monter, bygg ut, anställ, Karriären.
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
    klar: (g) => g.deliveries.length > 0 || harLager(g) || g.stats.served > 0 },
  { id: 'packa', ikon: '📦', mal: null, belon: 300,
    titel: () => $t('Packa upp lådan'),
    text: (g) => (g.deliveries.some((d) => d.state === 'arrived')
      ? $t('Lådan står vid dörren. Tryck på den, så packas delarna upp och ställs ut i montrarna.')
      : $t('Budbilen är på väg med lådan. Den ställs vid dörren om en stund.')),
    klar: (g) => !g.deliveries.length && (harLager(g) || g.stats.served > 0) },
  { id: 'kund', ikon: '😊', mal: null, belon: 300,
    titel: () => $t('Ta emot din första kund'),
    text: () => $t('När en kund står vid BESTÄLL med ett ❗ – tryck på kunden och ta emot beställningen.'),
    klar: (g) => g.orders.length > 0 || g.stats.served > 0 },
  { id: 'bygg', ikon: '🔧', mal: 'order', belon: 600,
    titel: () => $t('Bygg din första dator'),
    text: () => $t('Tryck på Bygg på beställningen. Sätt i delarna, koppla kablarna och starta datorn vid skrivbordet.'),
    klar: (g) => g.stats.served >= 1 },
  { id: 'tre', ikon: '⭐', mal: null, belon: 1000,
    titel: () => $t('Sälj tre datorer'),
    text: () => $t('Fler kunder kommer. Saknas en del köper du in den hos Grossisten – den kommer i en låda.'),
    klar: (g) => g.stats.served >= 3 },
  { id: 'monter', ikon: '🏪', mal: 'fit', belon: 1500,
    titel: () => $t('Ställ ut fler varor'),
    text: () => $t('Kunderna köper det de ser. Tryck på Butiken och ställ en ny monter på en ledig plats.'),
    klar: (g) => fyllda(g) >= 4 || g.lokal >= 2 },
  { id: 'gatu', ikon: '🏗️', mal: 'fit', flik: 'lokal', belon: 2500,
    titel: () => $t('Bygg ut butiken'),
    text: () => $t('Källarhålan är trång. Tryck på Butiken → Lokalen och flytta upp till Gatuplan: fler platser, fler kunder och plats för personal.'),
    klar: (g) => g.lokal >= 2 },
  { id: 'anstall', ikon: '👥', mal: 'staff', belon: 2000,
    titel: () => $t('Anställ din första medarbetare'),
    text: () => $t('En tekniker bygger datorer åt dig medan du tar hand om kunderna. Tryck på Personal.'),
    klar: (g) => (g.staff || []).length >= 1 },
  { id: 'karriar', ikon: '🏆', mal: 'karriar', belon: 3000,
    titel: () => $t('Nu klarar du dig själv!'),
    text: () => $t('Karriären visar målen för varje årtionde. Gå om konkurrenterna i staden och bygg ett imperium. Tryck på Karriär.'),
    klar: (g) => !!g.lara?.karriar },
];

export function ensureLara(game, sparad = null) {
  if (sparad && typeof sparad === 'object') { game.lara = { i: Math.max(0, Math.min(MAL.length, sparad.i | 0)), visad: sparad.visad ?? -1, karriar: !!sparad.karriar, klar: !!sparad.klar }; return; }
  // äldre sparning utan guide: den som redan kommit en bit behöver den inte
  const veteran = (game.stats?.served || 0) >= 3 || (game.lokal || 1) >= 2;
  game.lara = { i: 0, visad: -1, karriar: false, klar: veteran };
}

// ---------- logiken: körs varje bildruta i butiken (main.js) ----------
let fira = null;   // { mal, belon, t } – ✓-kortet efter ett klart mål
export function tick(game, dt, ui) {
  if (AV || !game || game.mirror || !game.lara || game.shop?.id !== 'dator') return gom();   // målen gäller datorbutiken
  const L = game.lara;
  if (fira) { fira.t -= dt; if (fira.t <= 0) fira = null; }
  if (!L.klar) {
    const m = MAL[L.i];
    if (!m) L.klar = true;
    else if (m.klar(game)) {
      if (m.belon) { game.money += m.belon; game.emit('toast', { text: $t`🎯 Mål klart: ${m.titel(game)} +${$kr(m.belon)}`, kind: 'good' }); }
      try { Ljud.spela('belonning'); } catch { /* inget ljud */ }
      fira = { mal: m, belon: m.belon, t: 2.2 };
      L.i++;
      if (L.i >= MAL.length) L.klar = true;
      game.save(); game.emit('change');
    }
  }
  if (WEB) document.body.classList.toggle('lara-aktiv', !L.klar);   // Karriärens målchip väntar tills lärlingsmålen är klara (css/pixel.css)
  rita(game, ui);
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
    sig = ''; rita(g, rot._ui);
  });
  // Karriär öppnad (knappen i HUD:en) = sista målet klart
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-h="karriar"]') && rot?._game?.lara) rot._game.lara.karriar = true; }, true);
  document.body.append(rot);
  return rot;
}
export const dolj = () => gom();
function gom() {
  if (WEB && document.body.classList.contains('lara-aktiv') && !(rot?._game?.lara && !rot._game.lara.klar)) document.body.classList.remove('lara-aktiv'); if (rot && rot.style.display !== 'none') { rot.style.display = 'none'; sig = ''; } markera(null); }

// pekar ut knappen: gul ram och en studsande pil (css/pixel.css .lara-mal)
let markerad = null;
function markera(sel) {
  const nu = sel ? document.querySelector(sel) : null;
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
  const stor = !!fira || L.visad !== L.i;
  const text = m ? m.text(game) : '';
  const nySig = [stor, fira ? 'f' + fira.mal.id : m.id, text, Math.round(g.x), Math.round(g.y), Math.round(g.w), Math.round(g.h)].join('|');
  if (r.style.display === 'none') r.style.display = '';
  markera(!fira && m?.mal ? (m.mal === 'order' ? '#orders .ocard .btn-go' : `#hud [data-h="${m.mal}"]`) : null);
  if (nySig === sig) return;
  sig = nySig;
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
      ${m.belon ? `<p class="lara-belon">${$t`Belöning: ${$kr(m.belon)}`}</p>` : ''}${steg(L.i)}
      <div class="lara-knappar">${ga ? `<button class="btn btn-go" data-lara="ga">${$t('Visa mig')}</button>` : ''}<button class="btn" data-lara="ok">${$t('Okej!')}</button></div></div></div>`;
    const mc = r.querySelector('.lara-mentor');
    try { const p = portrait(MENTOR, '#9fd0e8'); p.classList.add('lara-portratt'); mc.append(p); } catch { /* ingen bild */ }
    mc.insertAdjacentHTML('beforeend', `<span>${$t('Sune')}</span>`);
  } else {
    r.className = 'lara-rad';
    r.innerHTML = `<button class="lara-radknapp" data-lara="visa">${ikonHtml('mal')}<span><small>${L.i + 1}/${MAL.length}</small> ${m.titel(game)}</span><em>›</em></button>`;
  }
  pixlaEmoji(r);
  // placering
  const kw = Math.min(stor ? Math.max(380, Math.round(g.w * 0.62)) : Math.max(330, Math.round(g.w * 0.55)), g.w - 16);   // växer med golvet (iPad, dator)
  r.style.width = kw + 'px';
  r.style.left = Math.round(g.x + (g.w - kw) / 2) + 'px';
  // båda förankras i golvets nederkant: disken, dörren och kön (överst på golvet) ska alltid gå att trycka på
  if (stor) { r.style.transform = 'translateY(-100%)'; r.style.top = Math.round(g.y + g.h - 6) + 'px'; }
  else { r.style.transform = 'translateY(-100%)'; r.style.top = Math.round(g.y + g.h - 6) + 'px'; }
}

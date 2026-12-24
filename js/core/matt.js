// Mätpunkter till den anonyma statistiken (js/stats8.js → stats.8bitcat.io, D:\GamesProjects\stats-server).
// Andra delar av spelet anropar bara h('namn') – den här modulen avgör om något skickas:
//   - statistiken är på bara i appen (window.PV_APPLAGE / ?applage=app) eller på webben med ?stats8=1
//   - namn som börjar med forsta_ och intro_klar skickas EN gång per installation (tratten), resten varje gång
//
// Standardnamnen (samma i alla 8bitcat-appar): intro_klar, forsta_vinst, kop, betyg_fragad, notis_ja, notis_nej,
// notis_oppnad (köpen och betyget går via s8() nedan). Datorbutikens egna: forsta_kunden (första betalande kunden), forsta_bygget (första datorn byggd och
// startad), forsta_aret (första nya året), forsta_konsolen (första konsolen lagad).
// 1.1.3 (rapporten p1): forsta_mal1_kop … forsta_mal9_karriar (guidens mål i ordning), forsta_bygget_start (första
// bygget som påbörjas) och forsta_extra (Extra öppnat första gången). 1.2.2: köpen skickas med vara, pris och plats (App Privacy: Purchase History).
//   import * as Matt from './core/matt.js';  Matt.h('kop');
import { APPLAGE, APP } from './applage.js';

export const HANDELSER = {
  intro: 'intro_klar', vinst: 'forsta_vinst',
  notisJa: 'notis_ja', notisNej: 'notis_nej', notisOppnad: 'notis_oppnad',
  kunden: 'forsta_kunden', bygget: 'forsta_bygget', aret: 'forsta_aret', konsolen: 'forsta_konsolen',
};

const NYCKEL = 'pixelverkstan_matt';   // vilka engångshändelser som redan skickats (matchar inte sparningarnas SAVE_RE)
let aktiv = false;

const lasSkickade = () => { try { return JSON.parse(localStorage.getItem(NYCKEL) || '{}') || {}; } catch { return {}; } };
const engang = (namn) => /^forsta_/.test(namn) || namn === 'intro_klar';

export function h(namn) {
  if (!aktiv || !window.stats8) return;
  if (engang(namn)) {
    const s = lasSkickade();
    if (s[namn]) return;
    s[namn] = 1;
    try { localStorage.setItem(NYCKEL, JSON.stringify(s)); } catch { /* privat läge */ }
  }
  try { window.stats8.h(namn); } catch { /* statistiken får aldrig störa spelet */ }
}

// Köpen och de andra standardanropen i stats8 version 2: butik, kopStart, kop, kopAvbrutet, kopVantar, kopFel, aterstall,
// betyg, flerSpel, spelkop (spelets egna kronor – räknas aldrig som intäkt)
export function s8(namn, ...a) {
  if (!aktiv) return;
  try { window.stats8?.[namn]?.(...a); } catch { /* statistiken får aldrig störa spelet */ }
}

export const paslagen = () => aktiv;

function statistikTillaten() {
  if (APPLAGE) return true;
  try { return /[?&]stats8=1/.test(location.search); } catch { return false; }
}
// spelaren hade Datorbutiken sparad innan statistiken fanns
function befintlig() {
  try { return Object.keys(localStorage).some((k) => k === APP.sparPrefix || k.startsWith(APP.sparPrefix + '_')); } catch { return false; }
}

// Följer spelet som main.js startar (spel() ger det aktuella eller null) och skickar de första stegen. Ett nytt
// spel (nytt startår, co-op) kopplas på av sig själv.
function bevaka(spel) {
  let sett = null;
  // b7 (js/balans8.js): speltiden och åren, så att balansagentens svar kan jämföras med riktiga spelare. Åren räknas bara för
  // nya installationer som började 1983 (år 1983 = nivå 1) – den som redan spelat har ingen speltid från början.
  const ny = (() => { try { if (!localStorage.getItem('balans8') && befintlig()) localStorage.setItem('balans8_gammal', '1'); return !localStorage.getItem('balans8_gammal'); } catch { return false; } })();
  let fore = performance.now();
  setInterval(() => { const nu = performance.now(); if (!document.hidden && spel()) window.balans8?.tick((nu - fore) / 1000); fore = nu; }, 1000);
  const koppla = (g) => {
    g.onSpelkop = (vara, kr, plats) => s8('spelkop', vara, kr, 'kronor', plats);
    const fran = g.stats?.served || 0;   // en sparning som redan har kunder räknas inte som «första kunden»
    g.on((typ) => {
      if (typ === 'levelup') { h(HANDELSER.aret); if (ny && g.startYear === 1983 && !g.utm && !g.dagens) window.balans8?.niva(g.year - 1982); }
      if (typ !== 'change') return;
      if (!fran && (g.stats?.served || 0) > 0) h(HANDELSER.kunden);
      if ((g.customers || []).some((c) => c.payout && !c.payout.product)) h(HANDELSER.bygget);
    });
  };
  setInterval(() => {
    let g = null;
    try { g = spel(); } catch { /* inte startat */ }
    if (g && g !== sett && typeof g.on === 'function') { sett = g; koppla(g); }
  }, 1000);
}

// main.js: Matt.starta({ version, spel: () => game })
export function starta({ version, spel } = {}) {
  if (aktiv || !statistikTillaten() || !window.stats8) return;
  aktiv = true;
  try { window.stats8.start(APP.statistik, { version, befintlig: befintlig() }); } catch { aktiv = false; return; }
  if (spel) bevaka(spel);
}

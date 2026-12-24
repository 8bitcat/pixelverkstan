// ⭐ Betygsfrågan i Computer Store Tycoon (grundregel 8, stats-server/TRE-REGLER-BRIEF.md). Apples egen ruta
// (SKStoreReviewController via @capacitor-community/in-app-review) visas bara i ett glatt ögonblick: Karriärens
// game.emit('glad', { orsak }) – nytt år, ny lokal, ny färdighetsnivå i Verkstadsbrevet, ny butiksnivå eller en
// konkurrent som gåtts om (core/karriar.js). Aldrig för en ny spelare (minst 3 speldagar eller 3 glada ögonblick),
// högst var 120:e dag och aldrig från en knapp (Apple visar dessutom rutan högst tre gånger om året).
// Knappen «Betygsätt» i inställningarna öppnar i stället App Store direkt på «Skriv ett omdöme».
// Förlaga: mobilfabriken/js/core/betyg.js. På webben (utan tillägget) händer ingenting; testerna sätter window.__betygTest.
import { APP } from './applage.js';
import * as Matt from './matt.js';

const NYCKEL = 'pixelverkstan_betyg';   // { senast: ms, n, glada, dagar, dag, orsak }
export const DAGAR = 120;
export const KRAV_DAGAR = 3, KRAV_GLADA = 3;
const las = () => { try { const v = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const spara = (v) => { try { localStorage.setItem(NYCKEL, JSON.stringify(v)); } catch { /* privat läge */ } };
const plugin = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.InAppReview || null : null; } catch { return null; } };
export const betygLage = () => las();   // (testerna)
const idag = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// en ny speldag (main.js när ett spel öppnas)
export function raknaSpeldag() {
  const s = las(), d = idag();
  if (s.dag === d) return;
  s.dag = d; s.dagar = (s.dagar | 0) + 1;
  spara(s);
}

export const betygsattLank = () => `https://apps.apple.com/app/id${APP.appleId}?action=write-review`;
export function oppnaLank(u) {
  try { (window.__flerspelTest || ((x) => window.open(x, '_blank', 'noopener')))(u); } catch { /* ok */ }
}
export const betygsatt = () => oppnaLank(betygsattLank());

// Ett glatt ögonblick: räknas alltid och frågar Apple om rutan när villkoren är uppfyllda. Svarar true om frågan ställdes.
export function betygOgonblick(orsak, { fordrojning = 2600 } = {}) {
  if (typeof window === 'undefined') return false;
  const s = las();
  s.glada = (s.glada | 0) + 1;
  spara(s);
  const P = plugin() || window.__betygTest || null;
  if (!P?.requestReview) return false;
  if ((s.dagar | 0) < KRAV_DAGAR && s.glada < KRAV_GLADA) return false;   // inte för en ny spelare
  if (s.senast && Date.now() - s.senast < DAGAR * 864e5) return false;     // högst var 120:e dag
  s.senast = Date.now(); s.n = (s.n | 0) + 1; s.orsak = String(orsak || '').slice(0, 16);
  spara(s);
  Matt.s8('betyg', 'visad');   // 📊
  setTimeout(() => { try { P.requestReview()?.catch?.(() => {}); } catch { /* ok */ } }, fordrojning);
  return true;
}

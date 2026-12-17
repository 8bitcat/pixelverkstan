// 🔧 Dagens bygge (apprapporten 17 dec, s2): samma dator för alla varje dag. Datumet bestämmer året och beställningen,
// så alla spelare får exakt samma bygge. Man bygger på tid, får stjärnor och kan dela resultatet utan facit
// (bara år, tid, stjärnor och misstag – inga delar). Tider i proffsläget går till Game Center-topplistan
// cst.lb.dagens (lägst vinner, återkommande varje dag – skapas i App Store Connect med 1.2).
//   idag()                  dagens datum 'YYYY-MM-DD' (spelarens tidszon)
//   arFor(datum, ar)        året för datumets bygge, ur listan med startår
//   bestallning(game, d)    datumets beställning i ett nytt spel från det året (samma för alla)
//   resultat(d) / spara(d, r) bästa resultatet för datumet (localStorage)
//   svit()                  dagar i rad med ett klart dagens bygge
import { FIRST_NAMES } from './people.js';

export const SLOT = 9100;
const KEY = 'pixelverkstan_dagens';
const tva = (n) => String(n).padStart(2, '0');
export const idag = (d = new Date()) => `${d.getFullYear()}-${tva(d.getMonth() + 1)}-${tva(d.getDate())}`;

function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// startåren i karriären (1983 …): dagens bygge tar ett av dem, aldrig samma två dagar i rad
export function arFor(datum, ar) {
  const lista = (ar || []).map((y) => (typeof y === 'object' ? y.year : y)).filter(Boolean);
  if (!lista.length) return 1983;
  const i = hash('ar' + datum) % lista.length;
  const igar = new Date(datum + 'T12:00:00'); igar.setDate(igar.getDate() - 1);
  const j = hash('ar' + idag(igar)) % lista.length;
  return lista[i === j ? (i + 1) % lista.length : i];
}

// beställningen: shop.generateOrder med ett slumptal som bara beror på datumet. En vanlig byggbeställning
// (ingen tjänst, reparation eller färdig produkt) med minst fyra delar.
// Beställningen får inte bero på spelarens läge (lager, händelser, Verkstadsbrevets nivå), därför ett neutralt spel
// ovanpå det riktiga: tomt lager, inga händelser, nivå 3, allt får säljas.
export const NIVA = 3;
function neutralt(game) {
  const n = Object.create(game);
  Object.defineProperties(n, {
    careerTierCap: { value: NIVA }, stock: { value: {} }, shown: { value: {} }, models: { value: [] }, progress: { value: 0 },
    activeEvents: { value: [] }, eventMul: { value: () => 1 }, eventVal: { value: () => null },
    canSell: { value: () => true }, stockFree: { value: () => 0 }, shownFree: { value: () => 0 },
  });
  return n;
}
export function bestallning(game, datum) {
  const orig = Math.random, g = neutralt(game);
  Math.random = mulberry(hash('bygge' + datum));
  let o = null;
  try {
    for (let i = 0; i < 300; i++) {
      const x = game.shop.generateOrder(g, FIRST_NAMES);
      if (x && !x.service && !x.repair && !x.consoleRepair && !x.product && (x.items || []).filter((it) => it.part).length >= 4) { o = x; break; }
    }
  } finally { Math.random = orig; }
  if (!o) return null;
  o.id = 'dagens-' + datum; o.dagens = datum; o.guided = false;
  return o;
}

const las = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
export const resultat = (datum) => las()[datum] || null;
// sparar om det är bättre: fler stjärnor, sedan kortare tid. Behåller de 30 senaste dagarna.
export function spara(datum, r) {
  const a = las(), f = a[datum];
  const battre = !f || r.stj > f.stj || (r.stj === f.stj && r.tid < f.tid);
  if (battre) a[datum] = { tid: Math.round(r.tid), stj: r.stj, fel: r.fel, hjalp: !!r.hjalp };
  for (const k of Object.keys(a).sort().slice(0, -30)) delete a[k];
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* fullt */ }
  return { battre, basta: a[datum] };
}
// antal dagar i rad med ett klart dagens bygge, till och med i dag eller i går
export function svit(nu = new Date()) {
  const a = las(); let n = 0; const d = new Date(nu);
  if (!a[idag(d)]) d.setDate(d.getDate() - 1);
  while (a[idag(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export const mmss = (sek) => { const s = Math.max(0, Math.round(sek)); return `${Math.floor(s / 60)}:${tva(s % 60)}`; };

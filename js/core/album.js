// 🃏 Samlaralbumet (apprapporten 17 dec, s4): varje del man bygger in första gången blir ett kort. Albumet har en sida
// per årtionde och kategori (80-talets processorer, 90-talets grafikkort …) med plats för 8 kort, och en full sida
// ger pengar i butiken. Ett helt årtionde ger mer. Albumet gäller hela installationen, alla startår och spel.
//   lagg(game, parts)   lägger in delarna från ett levererat bygge → { nya, sidor, decennier } (det som blev nytt/fullt)
//   lage(game)          albumet: decennier → sidor → kort (för fliken i Karriären)
// Ingen DOM här (förutom localStorage) – går att köra i Node.
import { $t } from './i18n.js';
import { skala } from './karriar.js';

export const PER_SIDA = 8;
export const SIDA_BAS = 3000;       // en full sida, 1990 års kronor (skalas med året och lokalen som Karriärens belöningar)
export const DECENNIUM_BAS = 15000; // alla sidor i ett årtionde
export const DECENNIER = [1980, 1990, 2000, 2010, 2020, 2030];
const UTAN = new Set(['fardig', 'konsol', 'spel', 'arkad', 'reservdel']);
const KEY = 'pixelverkstan_album';

const las = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { return {}; } };
const skriv = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* fullt */ } };
export const decOf = (y) => Math.floor((y || 1983) / 10) * 10;
export const sidId = (dec, cat) => `${dec}:${cat}`;

// sidorna i ett årtionde: kategorierna som har delar då, och hur många kort sidan rymmer (färre om det finns färre delar)
const sidCache = new Map();
export function sidorFor(shop, dec) {
  const k = dec + '|' + shop.parts.length;
  if (sidCache.has(k)) return sidCache.get(k);
  const n = {};
  for (const p of shop.parts) if (!UTAN.has(p.cat) && decOf(p.year) === dec) n[p.cat] = (n[p.cat] || 0) + 1;
  const ordning = shop.catOrder || Object.keys(n);
  const s = ordning.filter((c) => n[c]).map((cat) => ({ dec, cat, plats: Math.min(PER_SIDA, n[cat]) }));
  sidCache.set(k, s);
  return s;
}

export function lagg(game, parts) {
  const shop = game?.shop;
  if (!shop || game.mirror || !parts?.length) return { nya: [], sidor: [], decennier: [] };
  const a = las(); a.k ||= {}; a.full ||= {}; a.dfull ||= {};
  const nya = [], sidor = [], decennier = [];
  for (const id of parts) {
    const p = shop.part[id];
    if (!p || UTAN.has(p.cat)) continue;
    const dec = decOf(p.year), sid = sidId(dec, p.cat), kort = (a.k[sid] ||= []);
    const sida = sidorFor(shop, dec).find((s) => s.cat === p.cat);
    if (!sida || kort.includes(id) || kort.length >= sida.plats) continue;
    kort.push(id); nya.push({ id, dec, cat: p.cat, n: kort.length, plats: sida.plats });
    if (kort.length >= sida.plats && !a.full[sid]) {
      a.full[sid] = game.year || 1;
      const kr = skala(game, SIDA_BAS);
      game.money += kr; game.stats.earned = (game.stats.earned || 0) + kr;
      sidor.push({ dec, cat: p.cat, kr });
      if (!a.dfull[dec] && sidorFor(shop, dec).every((s) => a.full[sidId(dec, s.cat)])) {
        a.dfull[dec] = game.year || 1;
        const kr2 = skala(game, DECENNIUM_BAS);
        game.money += kr2; game.stats.earned += kr2;
        decennier.push({ dec, kr: kr2 });
      }
    }
  }
  if (nya.length) skriv(a);
  return { nya, sidor, decennier };
}

export function lage(game) {
  const a = las(), shop = game.shop;
  return DECENNIER.map((dec) => {
    const sidor = sidorFor(shop, dec).map((s) => ({ ...s, kort: (a.k?.[sidId(dec, s.cat)] || []).filter((id) => shop.part[id]), full: !!a.full?.[sidId(dec, s.cat)] }));
    const kort = sidor.reduce((n, s) => n + s.kort.length, 0), plats = sidor.reduce((n, s) => n + s.plats, 0);
    return { dec, sidor, kort, plats, full: !!a.dfull?.[dec] };
  }).filter((d) => d.sidor.length);
}
export const totalt = (game) => lage(game).reduce((t, d) => ({ kort: t.kort + d.kort, plats: t.plats + d.plats }), { kort: 0, plats: 0 });
export const decNamn = (dec) => (dec < 2000 ? $t`${String(dec).slice(2)}-talet` : $t`${dec}-talet`);

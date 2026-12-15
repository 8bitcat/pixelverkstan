// Karriären – progressionsbanorna och det som får spelaren att komma tillbaka (Carl 2026-12-13: «tänk att man ska jobba
// och att åren ska gå och att nya saker släpps … bygg tydliga progressioner»). Ingen DOM: körs även i Node
// (tools/karriar.mjs). Rutorna ligger i core/ui-karriar.js, all text och alla tal i shops/<butik>/karriar-text.js
// (game.shop.karriar). En butik utan karriar (Hamburgerbaren) får ingenting av det här.
//
// Två sorters läge:
//   game.career (i sparningen, per butik och startår): färdigheterna i Verkstadsbrevet { skills: {bygg,fel,konsol} = nivå,
//     sxp: poäng }, mark (vad som redan firats: lokal, butiksnivå, omsprungna konkurrenter) och seen (senast sparad, ms –
//     «Medan du var borta»). core/konsolrep.js läser game.career.skills.konsol som konsolfelens svårighet.
//   spelarens eget (localStorage 'pixelverkstan_karriar', gäller alla sparningar): streak, dagens belöning, dagliga
//     uppdrag och veckans uppdrag.
//
// Glada ögonblick: game.emit('glad', { orsak }) vid nytt år, ny butiksnivå, ny lokal, ny färdighetsnivå och omsprungen
// konkurrent – betygsfrågan (betyg.js) hänger på den. game.emit('karriar', { typ, … }) talar om för rutorna att något ska
// firas (belöningsrutan) eller att ett uppdrag blev klart.
import { MAX_STAFF } from './staff.js';
import { APPLAGE } from './applage.js';
import { artKolla, artNasta, kapitelText } from './artionden.js';
import * as FR from './framtid.js';
import * as UT from './utmaning.js';
import { filialNetto } from './kedja.js';
import { slutText, slutNasta } from './slutspel.js';
import { $t, $n, $kr } from './i18n.js';

const XPY = 30;   // = XP_PER_YEAR i game.js (importeras inte – game.js importerar den här filen)
const KEY = 'pixelverkstan_karriar';
export const SKILL_IDS = ['bygg', 'fel', 'konsol'];
const K = (game) => game?.shop?.karriar || null;
export const harKarriar = (game) => !!K(game);
const fmt = (n) => $n(Math.round(n));
const runda = (n, s = 50) => Math.max(s, Math.round(n / s) * s);

// ---------- spelarens läge (localStorage) ----------
let store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat läge */ } },
};
export function setStore(s) { store = s; }   // tester
export function lasSpelare() {
  let d = null;
  try { d = JSON.parse(store.get(KEY) || 'null'); } catch { d = null; }
  d = d && typeof d === 'object' ? d : {};
  const s = d.streak || {};
  return {
    streak: { senast: typeof s.senast === 'string' ? s.senast : null, dagar: Math.max(0, s.dagar | 0), basta: Math.max(0, s.basta | 0), frys: typeof s.frys === 'string' ? s.frys : null, frysNu: typeof s.frysNu === 'string' ? s.frysNu : null, firat: typeof s.firat === 'string' ? s.firat : null },
    gava: { senast: typeof d.gava?.senast === 'string' ? d.gava.senast : null, kort: Math.max(0, d.gava?.kort | 0) },
    uppdrag: d.uppdrag && Array.isArray(d.uppdrag.list) ? d.uppdrag : null,
    vecka: d.vecka && typeof d.vecka === 'object' ? d.vecka : null,
  };
}
function skrivSpelare(p) { store.set(KEY, JSON.stringify(p)); }

// ---------- datum ----------
export const datumAv = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tillUTC = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const dagMellan = (a, b) => Math.round((tillUTC(b) - tillUTC(a)) / 86400000);
export const plusDagar = (s, n) => { const t = new Date(tillUTC(s) + n * 86400000); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`; };
export function veckaAv(s) {
  const t = new Date(tillUTC(s)), dag = (t.getUTCDay() + 6) % 7;   // måndag = 0
  t.setUTCDate(t.getUTCDate() - dag + 3);                         // torsdagen i samma vecka avgör året
  const y = t.getUTCFullYear(), f = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((t - f) / 86400000 - 3 + ((f.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- streak (förlåtande: en missad dag nollar bara bonusen, frysskydd en dag per vecka) ----------
const frysRedo = (s, idag) => !s.frys || dagMellan(s.frys, idag) >= 7;
// räknar dagen; svarar { dagar, ny, frys (skyddet användes nu), firande (3/7/14/30 eller null) }
export function raknaDag(idag = datumAv()) {
  const p = lasSpelare(), s = p.streak;
  if (s.senast === idag) return { dagar: s.dagar, ny: false, frys: false, firande: null };
  const gap = s.senast ? dagMellan(s.senast, idag) : null;
  let frys = false;
  if (gap === 1) s.dagar += 1;
  else if (gap === 2 && s.dagar > 0 && frysRedo(s, idag)) { s.dagar += 1; s.frys = idag; frys = true; }
  else s.dagar = 1;
  s.senast = idag; s.basta = Math.max(s.basta, s.dagar);
  if (frys) s.frysNu = idag;
  skrivSpelare(p);
  return { dagar: s.dagar, ny: true, frys, firande: [3, 7, 14, 30].includes(s.dagar) ? s.dagar : null };
}
// streaken som den står just nu (utan att räkna dagen)
export function streakNu(idag = datumAv()) {
  const s = lasSpelare().streak;
  if (!s.senast) return 0;
  const gap = dagMellan(s.senast, idag);
  if (gap <= 1) return s.dagar;
  if (gap === 2 && frysRedo(s, idag)) return s.dagar;   // frysskyddet håller den vid liv en dag
  return 0;
}
export const streakBasta = () => lasSpelare().streak.basta;
export const frysTillganglig = (idag = datumAv()) => frysRedo(lasSpelare().streak, idag);
export const frysAnvandIdag = (idag = datumAv()) => lasSpelare().streak.frysNu === idag;
export const streakBonus = (dagar) => Math.min(1, Math.max(0, dagar - 1) * 0.1);

// ---------- värden som skalar med butiken ----------
const prisIdx = (game) => (typeof game.priceIdx === 'number' ? game.priceIdx : game.shop?.fit?.priceFor ? game.shop.fit.priceFor(1000, game.year) / 1000 : 1);
const lokalMul = (game) => 1 + 0.4 * Math.max(0, (game.lokal || 1) - 1);
// BELONING (butikens karriärdata): hur mycket belöningarna är värda mot ett jobb – datorbutiken trimmar den med tools/balans.mjs
export const skala = (game, bas) => runda(bas * prisIdx(game) * lokalMul(game) * (K(game)?.BELONING ?? 1));

// ---------- dagens belöning ----------
export const gavaKlar = (idag = datumAv()) => lasSpelare().gava.senast !== idag;
export function gavaLage(game, idag = datumAv()) {
  const p = lasSpelare(), D = K(game);
  // dagens streak räknas med (gåvan tas i dag): i går + 1, eller 1 om den bröts
  const sn = streakNu(idag), dagar = p.streak.senast === idag ? sn : sn + 1, bonus = streakBonus(dagar), vantar = p.gava.senast !== idag;
  const nasta = vantar ? p.gava.kort % 7 : null, tagenIdag = vantar ? null : (p.gava.kort - 1) % 7;
  const kort = (D?.KORT || []).map((k, i) => ({ ...k, i, belopp: k.typ === 'pengar' ? runda(skala(game, k.bas) * (1 + bonus)) : 0, tagen: vantar ? i < p.gava.kort % 7 : i <= tagenIdag, nu: i === nasta }));
  return { kort, nasta, vantar, dagar, bonus, basta: p.streak.basta, frys: frysRedo(p.streak, idag), frysNu: p.streak.frysNu === idag, serie: p.gava.kort };
}
// delar till mysterielådan och museipjäsen (bara sådant som säljs i år)
const BYGG_CATS = ['cpu', 'gpu', 'ram', 'storage', 'sound', 'psu', 'cooler', 'case', 'mb', 'media', 'fans'];
function arsDelar(game) { return (game.shop.parts || []).filter((p) => game.onSale ? game.onSale(p) : p.year <= game.year && (p.until ?? 9999) >= game.year); }
export function ladaInnehall(game, rnd = Math.random) {
  const all = arsDelar(game), items = {};
  const pool = all.filter((p) => BYGG_CATS.includes(p.cat) && p.tier >= 2 && p.tier <= 4);
  for (let i = 0; i < 3 && pool.length; i++) { const p = pool[Math.floor(rnd() * pool.length)]; items[p.id] = (items[p.id] || 0) + 1; }
  if (game.fit?.items?.konsolbank) { const res = all.filter((p) => p.cat === 'reservdel'); for (let i = 0; i < 2 && res.length; i++) { const p = res[Math.floor(rnd() * res.length)]; items[p.id] = (items[p.id] || 0) + 1; } }
  return items;
}
export function museiPjas(game) {
  const all = arsDelar(game).filter((p) => p.cat === 'gpu' || p.cat === 'cpu');
  return all.sort((a, b) => (b.tier || 0) - (a.tier || 0) || (b.cost || 0) - (a.cost || 0))[0] || null;
}
// en låda med delar ställs vid dörren (som när man handlat hos grossisten)
function giftBox(game, items) {
  if (!Object.keys(items).length) return null;
  const d = { id: game.nextId++, items, state: 'arrived', gift: true };
  game.deliveries.push(d);
  game.emit?.('delivery', d);
  return d;
}
// ta emot dagens kort: { kort, belopp, items, stars, firande }. null om dagens redan är tagen (eller i en kompis butik).
export function oppnaGava(game, idag = datumAv(), rnd = Math.random) {
  if (game.mirror || !K(game)) return null;
  const dag = raknaDag(idag);
  const p = lasSpelare();
  if (p.gava.senast === idag) return null;
  const D = K(game), i = p.gava.kort % 7, k = D.KORT[i], bonus = streakBonus(dag.dagar);
  const out = { kort: k, i, belopp: 0, items: null, stars: 0, part: null };
  if (k.typ === 'pengar') out.belopp = runda(skala(game, k.bas) * (1 + bonus));
  else if (k.typ === 'lada') { out.items = ladaInnehall(game, rnd); giftBox(game, out.items); }
  else if (k.typ === 'rykte') out.stars = k.stars;
  else if (k.typ === 'museum') { const m = museiPjas(game); if (m) { out.part = m.id; giftBox(game, { [m.id]: 1 }); } out.stars = k.stars; }
  if (out.belopp) { game.money += out.belopp; game.stats.earned += out.belopp; }
  if (out.stars) game.stats.stars = (game.stats.stars || 0) + out.stars;
  p.gava = { senast: idag, kort: p.gava.kort + 1 };
  skrivSpelare(p);
  game.save?.(); game.emit?.('change');
  return out;
}
// firandet vid 3/7/14/30 dagar i rad: en extra summa, en gång per streak-dag (lagras i spelarens läge)
export function firaStreak(game, dagar, idag = datumAv()) {
  const D = K(game);
  if (!D || game.mirror || !D.FIRANDE[dagar]) return 0;
  const p = lasSpelare();
  if (p.streak.firat === `${idag}:${dagar}`) return 0;
  p.streak.firat = `${idag}:${dagar}`;
  skrivSpelare(p);
  const kr = skala(game, D.FIRANDE[dagar]);
  game.money += kr; game.stats.earned += kr;
  game.save?.(); game.emit?.('change');
  return kr;
}

// ---------- dagliga uppdrag och veckans uppdrag ----------
// butikens uppdrag + framtidens (core/framtid.js, kan() avgör när de är med i dragningen)
const alltUppdrag = (D) => [...(D.UPPDRAG || []), ...FR.UPPDRAG, ...UT.UPPDRAG];   // + utmaningarnas (1.2)
export function dagensUppdrag(game, idag = datumAv()) {
  const D = K(game);
  if (!D) return { list: [], vecka: null };
  const p = lasSpelare(), idx = prisIdx(game);
  let changed = false;
  if (p.uppdrag?.datum !== idag) {
    const rnd = seeded(hashStr('dag:' + idag)), pool = alltUppdrag(D).filter((u) => !u.kan || u.kan(game));
    const valda = [];
    while (valda.length < 3 && pool.length) valda.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    p.uppdrag = { datum: idag, rad: 0, list: valda.map((u) => ({ id: u.id, n: u.n(game, idx), har: 0, tagen: false })) };
    changed = true;
  }
  const v = veckaAv(idag);
  if (p.vecka?.nr !== v) {
    const u = D.VECKOUPPDRAG[hashStr('vecka:' + v) % D.VECKOUPPDRAG.length];
    p.vecka = { nr: v, id: u.id, n: u.n(game, idx), har: 0, tagen: false };
    changed = true;
  }
  if (changed) skrivSpelare(p);
  const def = (id) => alltUppdrag(D).find((u) => u.id === id) || D.VECKOUPPDRAG.find((u) => u.id === id);
  const view = (x, vecka = false) => { const d = def(x.id); return d ? { ...x, vecka, ikon: d.ikon, text: d.text(x.n, fmt), klar: x.har >= x.n, bel: vecka ? skala(game, d.bel) : skala(game, d.bel), stars: d.stars || 0 } : null; };
  return { list: p.uppdrag.list.map((x) => view(x)).filter(Boolean), vecka: p.vecka ? view(p.vecka, true) : null, rad: p.uppdrag.rad || 0 };
}
// något hände i butiken: ev = { typ: 'betalt', kind, stars, pro, total, product } eller { typ: 'lada' }
// svarar med uppdragen som blev klara just nu
export function uppdragFramsteg(game, ev, idag = datumAv()) {
  if (!K(game) || game.mirror) return [];
  dagensUppdrag(game, idag);
  const p = lasSpelare(), done = [];
  const steg = (x, n) => { if (x.tagen || x.har >= x.n || n <= 0) return; x.har = Math.min(x.n, x.har + n); if (x.har >= x.n) done.push(x.id); };
  const U = p.uppdrag;
  if (ev.typ === 'betalt') U.rad = ev.stars >= 3 ? (U.rad || 0) + 1 : 0;
  for (const x of U.list) {
    if (ev.typ === 'lada') { if (x.id === 'lada') steg(x, 1); continue; }
    if (ev.typ === 'utmaning') { if (x.id === 'u_klar') steg(x, 1); if (x.id === 'u_tre' && ev.stjarnor >= 3) steg(x, 1); continue; }
    if (ev.typ !== 'betalt') continue;
    if (x.id === 'bygg' && ev.kind === 'bygg') steg(x, 1);
    if (x.id === 'proffs' && ev.kind === 'bygg' && ev.pro) steg(x, 1);
    if (x.id === 'laga' && ev.kind === 'fel') steg(x, 1);
    if (x.id === 'konsol' && ev.kind === 'konsol') steg(x, 1);
    if (x.id === 'salj') steg(x, ev.total || 0);
    if (x.id === 'nojd' && U.rad > x.har) steg(x, U.rad - x.har);
    if (x.id === 'stjarnor' && !ev.product) steg(x, ev.stars || 0);
    if (x.id === 'produkt' && ev.product) steg(x, 1);
    if (x.id === 'f_ai' && ev.kind === 'bygg' && ev.tpl === 'aiassistent') steg(x, 1);
    if (x.id === 'f_robot' && ev.robot) steg(x, 1);
    if (x.id === 'f_ny' && ev.product && ev.prodYear >= FR.FRAMTID_FRAN) steg(x, 1);
  }
  const V = p.vecka;
  if (V && ev.typ === 'betalt') {
    if (V.id === 'v_kunder') steg(V, 1);
    if (V.id === 'v_salj') steg(V, ev.total || 0);
    if (V.id === 'v_proffs' && ev.kind === 'bygg' && ev.pro) steg(V, 1);
  }
  skrivSpelare(p);
  return done;
}
// hämta belöningen för ett klart uppdrag (id eller 'vecka')
export function hamtaUppdrag(game, id, idag = datumAv()) {
  if (game.mirror || !K(game)) return null;
  const view = dagensUppdrag(game, idag), p = lasSpelare();
  const x = id === 'vecka' ? p.vecka : p.uppdrag.list.find((u) => u.id === id);
  const v = id === 'vecka' ? view.vecka : view.list.find((u) => u.id === id);
  if (!x || !v || x.tagen || x.har < x.n) return null;
  x.tagen = true;
  skrivSpelare(p);
  game.money += v.bel; game.stats.earned += v.bel;
  if (v.stars) game.stats.stars = (game.stats.stars || 0) + v.stars;
  game.save?.(); game.emit?.('change');
  return { belopp: v.bel, stars: v.stars, text: v.text };
}
export function uppdragVantar(game, idag = datumAv()) {
  const u = dagensUppdrag(game, idag);
  return [...u.list, ...(u.vecka ? [u.vecka] : [])].some((x) => x.klar && !x.tagen);
}

// ---------- Verkstadsbrevet (i sparningen) ----------
export function ensureCareer(game, saved = null) {
  if (game.career && !saved) return game.career;
  const s = saved && typeof saved === 'object' ? saved : null;
  const c = { skills: {}, sxp: {}, mark: null, seen: 0 };
  const D = K(game);
  for (const id of SKILL_IDS) {
    let x = Number.isFinite(+s?.sxp?.[id]) ? Math.max(0, +s.sxp[id]) : null;
    if (x == null) {
      // äldre sparning: erfarenheten räknas fram ur det man gjort, så att ingen blir nedgraderad
      const st = game.stats || {};
      x = id === 'bygg' ? (st.served || 0) * 3 : id === 'fel' ? Math.round((st.served || 0) * 0.6) : (st.konsolRep || 0) * 4;
      if (!s && (st.served || 0) === 0) x = 0;
    }
    c.sxp[id] = x;
    c.skills[id] = D ? levelOf(D.SKILL[id], x) : 1;
  }
  if (s?.mark && typeof s.mark === 'object') c.mark = { lokal: s.mark.lokal | 0, niva: s.mark.niva | 0, passed: s.mark.passed | 0 };
  c.seen = Number.isFinite(+s?.seen) ? +s.seen : 0;
  // årtiondenas kapitel (core/artionden.js): räknare, klara mål och klara kapitel
  const art = s?.art && typeof s.art === 'object' ? s.art : null;
  const obj = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, v]) => Number.isFinite(+v)).map(([k, v]) => [k, +v])) : {});
  c.art = { cnt: obj(art?.cnt), done: obj(art?.done), kap: obj(art?.kap) };
  // Framtiden 1.1 (core/framtid.js): samlingens prototyper, och året Startpaketet gav sitt startkapital (core/kop.js)
  if (s?.fram && typeof s.fram === 'object') c.fram = { prot: obj(s.fram.prot), klar: +s.fram.klar || 0 };
  if (+s?.startpaket > 0) c.startpaket = +s.startpaket;
  game.career = c;
  return c;
}
export function levelOf(def, x) { let n = 1; for (let i = 1; i < def.steg.length; i++) if (x >= def.steg[i]) n = i + 1; return Math.min(5, n); }
export const skillLevel = (game, id) => (K(game) ? game.career?.skills?.[id] ?? 1 : 5);
// vilken bana ett jobb räknas till
export function careerKind(order) {
  if (!order || order.product) return null;
  if (order.consoleRepair) return 'konsol';
  if (order.repair || order.service) return 'fel';
  return 'bygg';
}
export const tierCap = (game) => (K(game) ? K(game).TIER_CAP[skillLevel(game, 'bygg')] : 5);
export const repairCap = (game) => (K(game) ? K(game).REPAIR_CAP[skillLevel(game, 'fel')] : 9);
export const tipBonus = (game, order) => { const k = careerKind(order), D = K(game); return k && D ? D.TIP_BONUS[skillLevel(game, k)] || 0 : 0; };
export const diagMul = (game) => (K(game) ? K(game).DIAG_MUL[skillLevel(game, 'fel')] || 1 : 1);
// hur en bana står: nivå, poäng, steg och vad nästa nivå ger
export function skillInfo(game, id) {
  const D = K(game), def = D.SKILL[id], c = ensureCareer(game), lvl = c.skills[id], x = c.sxp[id];
  const cur = def.steg[lvl - 1], next = lvl < 5 ? def.steg[lvl] : null;
  return { id, def, lvl, x, cur, next, frac: next == null ? 1 : (x - cur) / (next - cur), now: def.niva[lvl - 1], up: next == null ? null : def.niva[lvl], left: next == null ? 0 : next - x, jobs: next == null ? 0 : Math.max(1, Math.ceil((next - x) / 5)) };
}
// poäng för ett jobb: 2 + stjärnor, +1 utan hjälp (tjänster 2)
export const poangFor = (p, order) => (order?.service ? 2 : 2 + Math.max(1, Math.min(3, p.stars || 1)) + (p.pro ? 1 : 0));

// game.pay(): kunden betalade. Färdigheter, uppdrag och glada ögonblick.
export function careerPaid(game, p, order = null) {
  if (!K(game) || game.mirror) return;
  const c = ensureCareer(game), D = K(game);
  const kind = p.kind !== undefined ? p.kind : careerKind(order);
  if (kind && SKILL_IDS.includes(kind)) {
    const from = c.skills[kind];
    c.sxp[kind] += poangFor(p, order);
    c.skills[kind] = levelOf(D.SKILL[kind], c.sxp[kind]);
    if (c.skills[kind] > from) {
      const def = D.SKILL[kind], n = c.skills[kind];
      game.emit('karriar', { typ: 'fardighet', skill: kind, niva: n, title: D.T.fardighet(def.name, n), text: D.T.fardighetText(def.niva[n - 1].text, def.niva[n - 1].more), ikon: def.icon });
      game.emit('glad', { orsak: 'fardighet', skill: kind, niva: n });
    }
  }
  if (kind === 'bygg') FR.vidBygge(game);   // Framtidens prototyper: en per levererat bygge från 2027
  const robot = !!p.staff && (game.staff || []).some((s) => s.robot && s.name === p.staff);
  const prodYear = order?.product ? game.shop.part?.[order.product]?.year || 0 : 0;
  const done = uppdragFramsteg(game, { typ: 'betalt', kind, stars: p.stars || 0, pro: !!p.pro, total: p.total || 0, product: !!p.product, tpl: order?.template || null, robot, prodYear });
  for (const id of done) game.emit('karriar', { typ: 'uppdrag', id });
}
// glada ögonblick som syns i spelets läge: ny lokal, ny butiksnivå, omsprungen konkurrent. Körs efter varje ändring.
export const passedCount = (game) => Object.values(game.city?.r || {}).filter((s) => s && s.passed).length;
export function kollaGlad(game) {
  if (!K(game) || game.mirror) return [];
  const c = ensureCareer(game), D = K(game), out = [];
  UT.kolla(game);   // utmaningen (1.2): målen nådda eller tiden slut
  const now = { lokal: game.lokal || 1, niva: game.level || 1, passed: passedCount(game) };
  if (!c.mark) { c.mark = now; return out; }
  const F = game.shop.fit;
  if (now.lokal > c.mark.lokal) {
    const name = F?.LOKAL_NAME?.[now.lokal] || $t`lokal ${now.lokal}`;
    out.push({ typ: 'lokal', lokal: now.lokal, title: D.T.lokalNy(name), text: D.T.lokalNyText(F?.SLOTS_PER_LOKAL?.[now.lokal] ?? '', MAX_STAFF[Math.min(MAX_STAFF.length - 1, now.lokal)] || 0, bortaTak(game, now.lokal)), ikon: '🏬' });
    game.emit('glad', { orsak: 'lokal', lokal: now.lokal });
  }
  if (now.niva > c.mark.niva) {
    const title = (game.shop.levels || [])[now.niva - 1]?.title || '';
    out.push({ typ: 'niva', niva: now.niva, title: D.T.niva(now.niva, title), text: D.T.nivaText, ikon: '⭐' });
    game.emit('glad', { orsak: 'niva', niva: now.niva });
  }
  if (now.passed > c.mark.passed) {
    const C = game.shop.city, ids = Object.entries(game.city?.r || {}).filter(([, s]) => s?.passed).sort((a, b) => (b[1].passedYear || 0) - (a[1].passedYear || 0));
    const name = C?.RIVAL?.[ids[0]?.[0]]?.name || '';
    out.push({ typ: 'omsprungen', title: D.T.omsprungen(name), text: '', ikon: '🏁', rival: ids[0]?.[0] });
    game.emit('glad', { orsak: 'omsprungen', rival: ids[0]?.[0] });
  }
  c.mark = { lokal: Math.max(c.mark.lokal, now.lokal), niva: Math.max(c.mark.niva, now.niva), passed: Math.max(c.mark.passed, now.passed) };
  artKolla(game);   // årtiondenas lägesmål (lokal, konkurrent, filialer, störst i staden)
  FR.kollaLagen(game);   // prototyperna för första roboten och 30-talet
  for (const x of out) game.emit('karriar', x);
  return out;
}

// Co-op: värdens firande (game.emit('karriar') hos värden, core/coop.js) med texten skriven om på gästens språk.
// Fälten typ + lokal/niva/skill/rival/kap/kr räcker; går något inte att slå upp står värdens text kvar.
export function karriarText(game, d) {
  const D = K(game);
  if (!D || !d) return d;
  try {
    if (d.typ === 'fardighet' && D.SKILL?.[d.skill]) {
      const def = D.SKILL[d.skill], n = d.niva, nv = def.niva?.[n - 1];
      if (nv) return { ...d, title: D.T.fardighet(def.name, n), text: D.T.fardighetText(nv.text, nv.more) };
    }
    if (d.typ === 'lokal' && d.lokal) {
      const F = game.shop.fit, name = F?.LOKAL_NAME?.[d.lokal] || $t`lokal ${d.lokal}`;
      return { ...d, title: D.T.lokalNy(name), text: D.T.lokalNyText(F?.SLOTS_PER_LOKAL?.[d.lokal] ?? '', MAX_STAFF[Math.min(MAX_STAFF.length - 1, d.lokal)] || 0, bortaTak(game, d.lokal)) };
    }
    if (d.typ === 'niva' && d.niva) return { ...d, title: D.T.niva(d.niva, (game.shop.levels || [])[d.niva - 1]?.title || ''), text: D.T.nivaText };
    if (d.typ === 'omsprungen') return { ...d, title: D.T.omsprungen(game.shop.city?.RIVAL?.[d.rival]?.name || '') };
    if (d.typ === 'kapitel') { const t = kapitelText(game, d.kap, d.kr); if (t) return { ...d, ...t }; }
    if (d.typ === 'gala' || d.typ === 'legend' || d.typ === 'esport') { const t = slutText(game, d); if (t) return { ...d, ...t }; }
  } catch { /* värdens text */ }
  return d;
}

// ---------- Medan du var borta ----------
export function bortaTak(game, lokal = game.lokal || 1) {
  const T = K(game)?.BORTA_TAK || [0, 2, 3, 4, 6, 8, 12];
  return lokal < T.length ? T[lokal] : T[T.length - 1] + 2 * (lokal - T.length + 1);
}
// räknar fram vad personalen och postordern drog in medan spelaren var borta (från fromMs till nowMs) och lägger in
// pengarna. Svarar null om det var för kort eller inget hände.
export function bortaBerakna(game, nowMs = Date.now(), fromMs = game._seenAtLoad) {
  const D = K(game);
  if (!D || game.mirror || !fromMs || !(nowMs > fromMs)) return null;
  const min = (nowMs - fromMs) / 60000;
  if (min < D.BORTA_MIN) return null;
  const lokal = game.lokal || 1, tak = bortaTak(game, lokal), h = Math.min(min / 60, tak);
  // personalen: en tekniker drar in ungefär 2,5 månadslöner i timmen efter lönen, en säljare 1,5
  let staffKr = 0;
  for (const s of game.staff || []) staffKr += (s.lon || 0) * (s.role === 'tekniker' ? 2.5 : 1.5) * h;
  // filialerna (core/kedja.js): en fjärdedel av månadsnettot per timme borta
  for (const f of game.filialer || []) staffKr += Math.max(0, filialNetto(game, f)) * 0.25 * h;
  staffKr = staffKr ? runda(staffKr, 10) : 0;
  // postorder: egna modeller säljer en fjärdedel så bra som när man är i butiken – delarna dras ur lagret
  let postN = 0, postKr = 0;
  const MOD = game.shop.models;
  if (MOD && game.sellModelUnit) {
    const xp0 = game.xp, y = game.year;
    for (const m of game.models || []) {
      if (m.state !== 'sale') continue;
      const n = Math.floor(MOD.salesRate(m, y, { lokal, filialer: (game.filialer || []).length, eventMul: 1 }) * (3600 / 40) * h * 0.25);
      for (let i = 0; i < n; i++) { const kr = game.sellModelUnit(m); if (!kr) break; postN++; postKr += kr; }
    }
    game.xp = xp0;   // åren går bara när man spelar
  }
  if (staffKr) { game.money += staffKr; game.stats.earned += staffKr; }
  const total = staffKr + postKr;
  const F = game.shop.fit, nextL = lokal + 1;
  const res = { min: Math.round(min), h, tak, capped: min / 60 > tak, staffN: (game.staff || []).length, staffKr, postN, postKr, total,
    lokalName: F?.LOKAL_NAME?.[lokal] || '', next: F?.LOKAL_NAME?.[nextL] ? { name: F.LOKAL_NAME[nextL], h: bortaTak(game, nextL) } : null };
  if (game.career) game.career.seen = nowMs;
  game._seenAtLoad = nowMs;
  if (!total) return null;
  game.save?.(); game.emit?.('change');
  return res;
}

// ---------- Tidslinjen: vad som släpps ----------
// nyheterna ett visst år: { year, parts: [bästa nya delen per kategori], consoles, os, events }
export function slapps(game, year) {
  const D = K(game), shop = game.shop;
  const fresh = (shop.parts || []).filter((p) => p.year === year);
  const top = [];
  // det spännande först: grafikkort, processorer och ljud före chassin och kablar
  const PRIO = ['gpu', 'cpu', 'sound', 'storage', 'ram', 'media', 'mb', 'case', 'psu', 'cooler', 'fans'];
  for (const cat of [...PRIO, ...(shop.catOrder || []).filter((c) => !PRIO.includes(c))]) {
    if (['konsol', 'spel', 'arkad', 'reservdel'].includes(cat)) continue;
    const p = fresh.filter((x) => x.cat === cat).sort((a, b) => (b.tier || 0) - (a.tier || 0) || (b.cost || 0) - (a.cost || 0))[0];
    if (p) top.push(p);
  }
  const consoles = fresh.filter((p) => p.cat === 'konsol' || p.cat === 'arkad');
  const os = (D?.OS_YEARS || []).filter(([y]) => y === year).map(([, n]) => n);
  const events = (shop.events?.EVENTS || []).filter((e) => e.year === year).map((e) => ({ icon: e.icon, title: e.title }));
  return { year, count: fresh.filter((p) => !['spel', 'reservdel'].includes(p.cat)).length, parts: top, consoles, os, events };
}

// ---------- Lokalen: stegen ----------
export function lokalStege(game) {
  const F = game.shop.fit;
  if (!F?.LOKAL_NAME) return [];
  const cur = game.lokal || 1, max = F.LOKAL_MAX || F.LOKAL_NAME.length - 1, out = [];
  for (let n = 1; n <= max; n++) {
    const it = (F.ITEMS || []).find((i) => i.group === 'lokal' && i.lokal === n) || null;
    const cost = it ? F.priceFor(it.cost, game.year) : 0;
    const needsN = n - 1, yearOk = !it || (it.year || 0) <= game.year;
    // krav utöver pengar (Varuhuset: personal, Kedjan: en butikschef, Imperiet: filialer – upgrades.js kravFor)
    const krav = it && n > cur && F.kravFor && game.kravCtx ? F.kravFor(it, game.kravCtx()) : '';
    const status = n < cur ? 'klar' : n === cur ? 'nu' : n === cur + 1 && yearOk ? 'nasta' : 'last';
    out.push({ n, name: F.LOKAL_NAME[n], item: it, cost, year: it?.year || 0, yearOk, needs: n > 1 ? F.LOKAL_NAME[needsN] : null, status,
      slots: F.SLOTS_PER_LOKAL?.[n] ?? null, staff: MAX_STAFF[Math.min(MAX_STAFF.length - 1, n)] || 0, borta: bortaTak(game, n), arcade: n >= (F.ARCADE_LOKAL || 99), afford: game.money >= cost && !krav, krav, filialer: F.FILIAL_MAX?.[n] || 0, desc: it?.desc || '' });
  }
  return out;
}

// ---------- Nästa mål (över alla banor) ----------
// lista med { bana, text, frac, ikon, tab } sorterad: klara att hämta först, sedan närmast målet
export function nastaMal(game, { idag = datumAv(), board = null } = {}) {
  const D = K(game);
  if (!D) return [];
  const T = D.T, out = [];
  const y = game.year, last = game.lastYear ?? 2026;
  if (y < last) { const rem = XPY - (game.xp % XPY); out.push({ bana: 'tid', ikon: '📅', text: T.goalYear(rem, y + 1), frac: 1 - rem / XPY, tab: 'tid' }); }
  ensureCareer(game);
  for (const id of SKILL_IDS) {
    const s = skillInfo(game, id);
    if (s.next == null) continue;
    if (id === 'konsol' && !game.fit?.items?.konsolbank && s.x === 0) continue;   // ingen konsolbänk ännu
    out.push({ bana: 'brev', ikon: s.def.icon, text: T.jobsTo(s.jobs, s.def.jobb[s.jobs === 1 ? 0 : 1], s.lvl + 1, s.def.name), frac: s.frac, tab: 'brev' });
  }
  // lokalen: först när de guidade kunderna är klara (startkassan behövs till delarna)
  const nl = lokalStege(game).find((l) => l.status === 'nasta'), guided = (game.stats?.served || 0) >= (game.shop.tutorialCount || 3);
  if (nl) out.push({ bana: 'lokal', ikon: '🏬', text: nl.afford ? T.moveTo(nl.name) : T.moneyTo(fmt(nl.cost - game.money), nl.name), frac: (guided ? 1 : 0.4) * (nl.afford ? 0.95 : Math.max(0, Math.min(0.94, game.money / Math.max(1, nl.cost)))), tab: 'lokal' });
  out.push(...artNasta(game));   // årtiondets kapitel
  out.push(...slutNasta(game));  // slutspelet: närmaste Legend-målet (Imperiet)
  if (board?.next) out.push({ bana: 'stad', ikon: '🏙', text: T.passGoal(board.next.name, board.me.pct, board.next.pct), frac: Math.min(0.98, board.me.pct / Math.max(1, board.next.pct)), tab: 'stad' });
  if (!game.mirror) {
    const u = dagensUppdrag(game, idag);
    for (const x of [...u.list, ...(u.vecka ? [u.vecka] : [])]) {
      if (x.tagen) continue;
      if (x.klar) out.push({ bana: 'uppdrag', ikon: '✅', text: T.claimGoal(x.text), frac: 2, tab: 'uppdrag' });
      else out.push({ bana: 'uppdrag', ikon: x.ikon, text: `${x.text} (${x.id === 'salj' || x.id === 'v_salj' ? `${fmt(x.har)}/${$kr(x.n)}` : `${x.har}/${x.n}`})`, frac: (x.har / x.n) * 0.97, tab: 'uppdrag' });
    }
  }
  return out.sort((a, b) => b.frac - a.frac);
}

// ---------- Startår (köpet «Alla startår» styr) ----------
// Webben: alla startår är öppna. Appen: bara det första tills köpet finns. Köpet (nästa etapp) anropar
// laasUppAllaStartar(true) när det är köpt eller återställt; ?startar=alla gör samma sak för tester.
let allaStartar = (() => {
  if (!APPLAGE) return true;
  try { if (new URLSearchParams(location.search).get('startar') === 'alla') return true; } catch { /* Node */ }
  try { return localStorage.getItem('pixelverkstan_alla_startar') === '1'; } catch { return false; }
})();
export function laasUppAllaStartar(pa = true) { allaStartar = !!pa; try { localStorage.setItem('pixelverkstan_alla_startar', pa ? '1' : '0'); } catch { /* privat läge */ } }
// Framtidspaketet (core/kop.js) öppnar startåret Framtiden (2027) även utan Alla startår
let framtidStart = false;
export function laasUppFramtiden(pa = true) { framtidStart = !!pa; }
// startYears: [{ year, … }] → åren som går att välja
export function startarUpplasta(startYears = []) {
  const ys = startYears.map((y) => (typeof y === 'object' ? y.year : y));
  return allaStartar ? ys : [...ys.slice(0, 1), ...(framtidStart ? ys.filter((y) => y >= FR.FRAMTID_FRAN) : [])];
}
export const startarAllaOppna = () => allaStartar;
// klick på ett låst startår: köpet (nästa etapp) sätter en hanterare som öppnar butiken och svarar true
export let onLastStartar = null;
export function setOnLastStartar(fn) { onLastStartar = typeof fn === 'function' ? fn : null; }

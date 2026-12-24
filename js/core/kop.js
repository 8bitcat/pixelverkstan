// Köpen i appen Computer Store Tycoon (Carls beslut 2026-12-12, docs/APP-PLAN.md): Startkapital 29/99 kr
// (förbrukningsvaror), Proffsverkstaden 39 kr, Alla startår 39 kr och Supporter 49 kr (engångsköp som följer
// Apple-kontot). @capgo/native-purchases = StoreKit 2, i appen som window.Capacitor.Plugins.NativePurchases.
// Mönstret är Moon Dust (moondust/www/js/kop.js) och Smartphone Empire (mobilfabriken/js/core/kop.js).
//
// I webbläsaren är ALLT upplåst. Testerna styr med window.__test (sätts före sidans moduler, page.addInitScript):
//   las: true                       låset som i appen: bara det köpta är upplåst
//   priser: { sku: '29,00 kr', … }  priser utan Apple
//   plugg: { … }                    ett låtsat NativePurchases (samma metoder som nedan)
// Läget ligger i localStorage 'pixelverkstan_kop' = { v: 1, kopt: [id], tx: [transactionId], vantar: [id] }.
//
//   PRODUKTER, produkt(id)  ager(id)  medLas()  vidKop(f)  startKop()  hamtaPriser()  prisFor(p)  kopa(id, spel)
//   aterstall({ tyst })     vidSpel(game)  (det köpta in i ett spel som öppnas: verktygen, guldskylten, väntande pengar)
//   belopp(game, id)        startkapitalet i det här spelet (följer året och lokalen)
import { T } from './apptext.js';
import { APP } from './applage.js';
import * as KA from './karriar.js';
import * as Matt from './matt.js';
import { $n } from './i18n.js';
import * as FR from './framtid.js';
import * as UT from './utmaning.js';

const SKU = APP.bundle + '.';
export const PRODUKTER = [
  // ordningen i Extra (1.2.2): Välkomstpaketet, det som är kvar för alltid, startkapitalet sist
  { id: 'startpaket', sku: SKU + 'startpaket', ikon: '🎒', typ: 'las', ny: true, bas: 8000 },
  { id: 'proffsverkstad', sku: SKU + 'proffsverkstad', ikon: '🛠️', typ: 'las' },
  { id: 'allastartar', sku: SKU + 'allastartar', ikon: '📅', typ: 'las' },
  { id: 'supporter', sku: SKU + 'supporter', ikon: '🏅', typ: 'las' },
  // 1.1 Framtiden (docs/FRAMTIDEN.md, E4): priserna som spelets butik (39/39/29 kr), de gamla köpen är orörda
  { id: 'framtidspaket', sku: SKU + 'framtidspaket', ikon: '🛸', typ: 'las', ny: true },
  { id: 'robotpaket', sku: SKU + 'robotpaket', ikon: '🤖', typ: 'las', ny: true },
  // 1.1.8 (rapporten p6): Tidsmaskinen – syns i Extra först när Apple har ett pris för den (köpet granskas för sig)
  { id: 'tidsmaskin', sku: SKU + 'tidsmaskin', ikon: '⏳', typ: 'las', ny: true, vantaPris: true },
  // 1.2 Utmaningarna (docs/UTMANINGAR.md, E4): 39 kr som Alla startår och Robotpaketet, de gamla köpen är orörda
  { id: 'utmaningspaket', sku: SKU + 'utmaningspaket', ikon: '🏁', typ: 'las', ny2: true },
  { id: 'legendpaket', sku: SKU + 'legendpaket', ikon: '⭐', typ: 'las', ny2: true },
  { id: 'startkapital-liten', sku: SKU + 'startkapital.liten', ikon: '💰', typ: 'pengar', bas: 8000 },
  { id: 'startkapital-stor', sku: SKU + 'startkapital.stor', ikon: '🏦', typ: 'pengar', bas: 40000 },
].map((p) => ({ ...p, get namn() { return T.produkter[p.id].namn; }, get text() { return T.produkter[p.id].text; } }));
export const produkt = (id) => PRODUKTER.find((p) => p.id === id) || null;
export const forbruk = (p) => p?.typ === 'pengar';

// Proffsverkstaden: prylarna i shops/dator/upgrades.js som alltid finns, och budbilen som kör dubbelt så fort
export const PROFFS_PRYLAR = ['skruvdragare', 'testbank', 'konsolbank', 'triwing', 'gamebit', 'torx', 'varmluft'];
export const PROFFS_BUDBIL = 0.5;

const NYCKEL = 'pixelverkstan_kop';
let L = null;
function las() {
  if (L) return L;
  let p = null;
  try { p = JSON.parse(localStorage.getItem(NYCKEL) || 'null'); } catch { /* trasigt eller spärrat: börja om */ }
  L = {
    v: 1,
    kopt: Array.isArray(p?.kopt) ? [...new Set(p.kopt.filter((x) => PRODUKTER.some((q) => q.id === x && !forbruk(q))))] : [],
    tx: Array.isArray(p?.tx) ? p.tx.filter((t) => typeof t === 'string' && t).slice(-300) : [],
    vantar: Array.isArray(p?.vantar) ? p.vantar.filter((x) => forbruk(produkt(x))).slice(0, 20) : [],
  };
  return L;
}
const lyssnare = new Set();
export const vidKop = (f) => { lyssnare.add(f); return () => lyssnare.delete(f); };
function spara(prod) {
  try { localStorage.setItem(NYCKEL, JSON.stringify(las())); } catch { /* fullt eller spärrat */ }
  for (const f of lyssnare) try { f(prod || null); } catch (e) { console.error(e); }
}
export const kopLage = () => JSON.parse(JSON.stringify(las()));   // (testerna)

// pluggen finns bara i iPhone-appen (eller som testets låtsade)
const plugg = () => {
  if (window.__test?.plugg) return window.__test.plugg;
  try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; }
};
export const medLas = () => !!plugg() || !!window.__test?.las;
export const ager = (id) => !medLas() || las().kopt.includes(id);
export const kopt = (id) => las().kopt.includes(id);
// köpt på riktigt i appen (eller med testets lås): det som ändrar spelet. Webben utan lås får inget extra.
export const har = (id) => medLas() && las().kopt.includes(id);

// ---------- det köpta i spelet ----------
// startkapitalet följer prisnivån (året) och lokalen, så att köpet känns lika mycket 1983 som 2026
export const belopp = (game, id) => (game ? KA.skala(game, produkt(id)?.bas || 0) : 0);
// Välkomstpaketet (id startpaket): startkapitalet ges en gång per spel (game.career.startpaket = året det gavs)
function geStartpaket(game) {
  if (!har('startpaket') || !game?.career || game.career.startpaket) return false;
  const kr = belopp(game, 'startpaket');
  game.career.startpaket = game.year || 1;
  game.money += kr; game.stats.kopt = (game.stats.kopt || 0) + kr;
  game.emit?.('toast', { text: `🎒 ${T.produkter.startpaket.namn}: +${fmt(kr)} kr`, kind: 'good' });
  return true;
}
let aktuelltSpel = null;
// main.js anropar när ett spel öppnas (inte för en gäst i samarbetsläget: det är värdens butik)
// Den som köpte Tidsmaskinen före 1.2.2 behåller den gamla årstakten (dubbel erfarenhet av allt, game.xpFull). Avgörs en gång,
// första gången köpen läses i den nya versionen.
const TEMPO = 'pixelverkstan_tempo';
function gammalTidsmaskin() {
  try {
    let v = localStorage.getItem(TEMPO);
    if (!v) { v = las().kopt.includes('tidsmaskin') ? 'gammal' : 'ny'; localStorage.setItem(TEMPO, v); }
    return v === 'gammal' && las().kopt.includes('tidsmaskin');
  } catch { return false; }
}
export function vidSpel(game) {
  aktuelltSpel = game || null;
  if (!game || game.mirror) return;
  let andrat = false;
  if (game.fit?.items) {
    if (har('proffsverkstad')) for (const id of PROFFS_PRYLAR) if (!game.fit.items[id]) { game.fit.items[id] = 1; andrat = true; }
    if (har('supporter') && !game.fit.items.guldskylt) { game.fit.items.guldskylt = 1; andrat = true; }
    if (!har('supporter') && game.fit.items.guldskylt) { delete game.fit.items.guldskylt; andrat = true; }
  }
  game.budbilMul = har('proffsverkstad') ? PROFFS_BUDBIL : 1;
  // 1.1: Robotpaketet (core/staff.js robotkandidaterna), Framtidspaketet (prototyper + Holoskylten), Startpaketet
  game.robotPaket = har('robotpaket');
  game.xpFull = gammalTidsmaskin();
  game.xpMul = har('tidsmaskin') ? 2 : 1;   // 1.1.8 Tidsmaskinen: dubbel erfarenhet (game.js xpOf)
  if (har('framtidspaket')) {
    for (const id of FR.FRAMTIDSPAKET_PROT) if (FR.gePrototyp(game, id, { tyst: true })) andrat = true;
    if (game.fit?.items && !game.fit.items.holoskylt) { game.fit.items.holoskylt = 1; andrat = true; }
  } else if (medLas() && game.fit?.items?.holoskylt && !FR.samlingKlar(game)) { delete game.fit.items.holoskylt; andrat = true; }   // återbetalt
  if (geStartpaket(game)) andrat = true;
  const st = las();
  if (st.vantar.length) { for (const id of st.vantar.splice(0)) ge(game, produkt(id)); spara(null); andrat = true; }
  if (andrat) { try { game.emit('fit'); game.save?.(); game.emit('change'); } catch { /* spelet stängdes */ } }
}
function ge(game, p) {
  if (!game || !forbruk(p)) return 0;
  const kr = belopp(game, p.id);
  game.money += kr;
  game.stats.kopt = (game.stats.kopt || 0) + kr;
  return kr;
}
// Alla startår (core/karriar.js): låset följer köpet
function synkaStartar() {
  if (medLas()) { KA.laasUppAllaStartar(ager('allastartar')); KA.laasUppFramtiden(ager('framtidspaket')); }
  UT.sattPaket({ utmaning: ager('utmaningspaket'), legend: ager('legendpaket') });   // Utmaningarna (1.2)
}

// ---------- Apple ----------
let prisMap = null, beloppMap = {}, prisVantar = null;
export const priser = () => prisMap;
export const prisFor = (p) => prisMap?.[p.sku] || '';
export const priserKlara = () => !!prisMap && PRODUKTER.every((p) => prisMap[p.sku]);
export async function hamtaPriser() {
  if (priserKlara()) return prisMap;
  const P = plugg();
  if (!P) { if (window.__test?.priser) prisMap = { ...window.__test.priser }; return prisMap; }
  // vantaTills (js/kopskydd.js): frågar igen tills App Store har svarat. Extra visar «Hämtar pris …» under tiden
  return (prisVantar ||= hamtaFranApple(P).finally(() => { prisVantar = null; }));
}
async function hamtaFranApple(P) {
  try {
    const r = await P.getProducts({ productIdentifiers: PRODUKTER.map((p) => p.sku), productType: 'inapp', vantaTills: true });
    const m = {};
    for (const x of r?.products || []) if (x?.identifier && x.priceString) { m[x.identifier] = String(x.priceString); beloppMap[x.identifier] = [x.price, x.currencyCode]; }
    if (Object.keys(m).length) prisMap = { ...prisMap, ...m };
  } catch { /* inget nät: knapparna visar «Köp» */ }
  return prisMap;
}

/** Bokför en transaktion från Apple – en gång per transactionId. Ger { prod, kr } eller null. */
export function bokfor(tx) {
  const prod = PRODUKTER.find((p) => p.sku === tx?.productIdentifier);
  if (!prod) return null;
  const st = las(), id = String(tx.transactionId || '');
  if (tx.revocationDate) {                                             // återbetalt: engångsköpet låses igen
    if (st.kopt.includes(prod.id)) { st.kopt = st.kopt.filter((x) => x !== prod.id); spara(null); synkaStartar(); if (aktuelltSpel) vidSpel(aktuelltSpel); }
    return null;
  }
  if (id && st.tx.includes(id)) return null;
  if (id) { st.tx.push(id); if (st.tx.length > 300) st.tx.splice(0, st.tx.length - 300); }
  let kr = 0;
  if (forbruk(prod)) {
    if (aktuelltSpel && !aktuelltSpel.mirror) kr = ge(aktuelltSpel, prod);
    else st.vantar.push(prod.id);
  } else if (!st.kopt.includes(prod.id)) st.kopt.push(prod.id);
  else { spara(null); return null; }
  spara(prod);
  synkaStartar();
  if (aktuelltSpel) { vidSpel(aktuelltSpel); try { aktuelltSpel.save?.(); aktuelltSpel.emit('change'); } catch { /* */ } }
  return { prod, kr };
}
const fmt = (n) => $n(Math.round(n));
export const tackText = ({ prod, kr }) => (forbruk(prod) ? (kr ? T.tackPengar(fmt(kr)) : T.tackPengarSenare) : T.tack(prod.namn));

// 📊 köpet med vara, pris och miljö (Production/Sandbox), en gång per bokförd transaktion
function mattKop(tx) { const [kr, valuta] = beloppMap[tx.productIdentifier] || []; Matt.s8('kop', tx.productIdentifier, kr, valuta, undefined, tx.environment); }
let upptagen = false;
export async function kopa(id) {
  const P = plugg(), prod = produkt(id);
  if (!P) return { ok: false, text: T.baraIAppen };
  if (!prod || upptagen) return { ok: false, text: '' };
  if (!forbruk(prod) && kopt(id)) return { ok: false, text: T.redanDin };
  upptagen = true;
  Matt.s8('kopStart', prod.sku);
  try {
    const tx = await P.purchaseProduct({ productIdentifier: prod.sku, productType: 'inapp', quantity: 1, isConsumable: forbruk(prod) });
    const r = bokfor(tx);
    if (r) mattKop(tx);
    return { ok: true, text: r ? tackText(r) : T.redanDin, prod };
  } catch (e) {
    const msg = String(e?.message || e || '');
    if (/pending|deferred/i.test(msg)) { Matt.s8('kopVantar', prod.sku); return { ok: false, text: T.vantarGodkannande }; }
    if (/cancel/i.test(msg)) { Matt.s8('kopAvbrutet', prod.sku, undefined, 'avbrutet'); return { ok: false, text: '' }; }
    Matt.s8('kopFel', prod.sku, undefined, msg.slice(0, 80));
    return { ok: false, text: T.kopFel };
  } finally { upptagen = false; }
}

// Återställ köp: engångsköpen från Apple-kontot. tyst = vid start (ingen inloggningsruta, låser återbetalda)
export async function aterstall({ tyst = false } = {}) {
  const P = plugg();
  if (!P) return { n: 0, text: T.baraIAppen };
  if (!tyst) Matt.s8('aterstall');
  try {
    if (!tyst) await P.restorePurchases();
    const r = await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    const nu = r?.purchases || [];
    let n = 0;
    const st = las();
    for (const tx of nu) {
      const prod = PRODUKTER.find((p) => p.sku === tx?.productIdentifier);
      if (!prod || forbruk(prod) || tx.revocationDate || st.kopt.includes(prod.id)) continue;
      st.kopt.push(prod.id); n++;
    }
    if (n) { spara(null); synkaStartar(); if (aktuelltSpel) vidSpel(aktuelltSpel); }
    if (tyst) await lasAterbetalda(P, nu);
    return { n, text: n ? T.aterstallda(n) : T.allaFinns };
  } catch {
    return { n: 0, text: tyst ? '' : T.aterstallFel };
  }
}
// köp som betalats tillbaka medan appen var stängd (se Moon Dusts kop.js för resonemanget)
async function lasAterbetalda(P, nu) {
  let alla;
  try { alla = (await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: false }))?.purchases || []; } catch { return; }
  const har = new Set([...nu, ...alla].filter((tx) => tx && !tx.revocationDate).map((tx) => tx.productIdentifier));
  for (const tx of alla) if (tx?.revocationDate && !har.has(tx.productIdentifier)) bokfor(tx);
}

let startad = false;
export function startKop() {
  synkaStartar(); gammalTidsmaskin();
  const P = plugg();
  if (!P || startad) return;
  startad = true;
  try { P.addListener?.('transactionUpdated', (tx) => { if (bokfor(tx)) mattKop(tx); }); } catch { /* äldre */ }
  setTimeout(() => { aterstall({ tyst: true }).catch(() => {}); }, 3000);
}

// Framhävda köp (1.2, bonus 13): ett tryck på köpet på appens sida i App Store öppnar spelet. Game Center-pluginen tar
// emot Apples PurchaseIntent (native-purchases gör det inte, APPLE-FEL C) och oppna(id) startar köpet som om spelaren
// tryckt i Extra (core/ui-app.js). I 1.0/1.1-binären saknas promoted(), och då händer ingenting.
export function startFramhavda(oppna) {
  let GC = null;
  try { GC = window.__gcTest || window.Capacitor?.Plugins?.GameCenter || null; } catch { /* ingen plugin */ }
  if (!GC?.promoted) return false;
  const kor = (pid) => {
    const prod = PRODUKTER.find((p) => p.sku === pid);
    if (!prod || upptagen) return;
    Matt.h('framhavt_kop');
    oppna(prod.id);
  };
  try { GC.addListener?.('promoted', (d) => kor(d?.productId)); } catch { /* ok */ }
  GC.promoted().then((r) => kor(r?.productId)).catch(() => {});
  return true;
}

// Konsolreparation – logiken. Ingen DOM; körs även i Node (tools/konsolrep.mjs).
// En beställning med flaggan consoleRepair = { console, fault, diff } lämnas in vid disken,
// lagas på konsolbänken (konsol-bench.js) och betalas som en PC-reparation: diagnosavgift
// vid inlämningen, resten när konsolen hämtas.
//
// Bygget (order.build) har b.kon med bänkens läge. Alla ändringar går via byggoperationen
// { t: 'kon', a, … } (applyKonOp) som tål att köras flera gånger – så kan två spelare laga ihop.
import { KFAULTS, KFAULT, CONSOLE, SPOTS, SCREW_TOOLS, FIX_TOOLS, RESERVDEL, RESERVDELAR, REPAIR_YEARS, KTEXT } from './konsol-fel.js';
import { KONSOLER } from './products.js';
import { LAST_YEAR } from './parts/canon.js';
import { newBuild } from '../../core/build-ops.js';
import { priceFor as indexPrice, itemInfo } from './upgrades.js';
import { $t } from '../../core/i18n.js';

export { KFAULTS, KFAULT, CONSOLE, SPOTS, SCREW_TOOLS, FIX_TOOLS, RESERVDEL, RESERVDELAR, KTEXT };
export const KONSOL = Object.fromEntries(KONSOLER.map((k) => [k.look.shape, k]));
export const WRONG_TIME = 20;   // sekunder som ett felgrepp kostar
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const has = (game, id) => !id || !!game?.fit?.items?.[id];
const retailOf = (p) => Math.round(p.cost * 1.3);

// ---------- Svårighet (Verkstadsbrevet) ----------
// Karriären (när den finns) sätter nivån; tills dess tar kunderna bara med fel av svårighet 1–2.
export function consoleRepairLevel(game) {
  const v = game?.career?.skills?.konsol ?? game?.skills?.konsol ?? game?.konsolLevel;
  return Number.isFinite(v) ? Math.max(1, Math.min(5, Math.round(v))) : 2;
}

// ---------- Vilka konsoler och fel ett visst år ----------
export const repairWindow = (k) => [k.year, Math.min(LAST_YEAR, k.year + REPAIR_YEARS)];
export function consolesFor(year) { return KONSOLER.filter((k) => { const [a, b] = repairWindow(k); return year >= a && year <= b; }); }
export function faultsFor(shape, year, level = 5) { return KFAULTS.filter((f) => f.cons.includes(shape) && year >= f.from && f.diff <= level); }
export const screwToolOf = (shape) => SCREW_TOOLS[CONSOLE[shape]?.screw || 'phillips'];
export const faultOf = (order) => KFAULT[order?.consoleRepair?.fault] || null;
export const consoleOf = (order) => KONSOL[order?.consoleRepair?.console] || null;
// reservdelarna i ett lagningsalternativ
export const partsOf = (opt) => opt.filter((s) => s.a === 'replace').map((s) => s.part);
export function spotsOf(shape) {
  const c = CONSOLE[shape];
  const set = new Set(c?.extra || []);
  for (const f of KFAULTS) if (f.cons.includes(shape)) set.add(f.spot);
  return [...set].filter((s) => SPOTS[s]);
}

// Vad som saknas för att kunna ta emot konsolen ('' = inget)
export function consoleNeeds(game, order) {
  if (!has(game, 'konsolbank')) return KTEXT.needBench;
  const tool = screwToolOf(order.consoleRepair.console);
  if (tool.item && !has(game, tool.item)) return KTEXT.needTool(itemInfo(tool.item)?.name || tool.name);
  return '';
}
export const canConsoleRepair = (game, order) => !consoleNeeds(game, order);
// hur ofta en kund kommer med en trasig konsol: ofta med konsolbänk, ibland utan (efterfrågantavlan)
export const consoleRepairChance = (game) => (has(game, 'konsolbank') ? 0.22 : 0.03);

// ---------- Beställningen ----------
// opts: { console, fault } för tester
export function consoleRepairOrder(game, names, opts = {}) {
  const year = game.year, level = opts.level ?? consoleRepairLevel(game);
  const cands = [];
  for (const k of consolesFor(year)) {
    const shape = k.look.shape;
    if (opts.console && opts.console !== shape) continue;
    const fs = faultsFor(shape, year, level).filter((f) => !opts.fault || f.id === opts.fault);
    if (!fs.length) continue;
    // konsoler man har verktyg för kommer oftare (men inte bara – efterfrågantavlan visar vad som saknas)
    const tool = screwToolOf(shape), w = has(game, tool.item) ? 3 : 1;
    for (let i = 0; i < w; i++) cands.push([k, fs]);
  }
  if (!cands.length) return null;
  const [k, fs] = rnd(cands), f = rnd(fs);
  const shape = k.look.shape;
  return {
    template: 'konsolrep', title: KTEXT.orderTitle(k.name), name: rnd(names), msg: rnd(f.say),
    items: [{ cat: 'konsol', part: k.id, own: true }], year,
    consoleRepair: { console: shape, fault: f.id, diff: f.diff },
    parTime: 100 + 25 * f.diff,
  };
}
export function konFee(order) {
  const f = faultOf(order), diff = order.consoleRepair?.diff || f?.diff || 1, year = order.year || 2000;
  const parts = f ? partsOf(f.fix[0]).reduce((s, id) => s + (RESERVDEL[id] ? retailOf(RESERVDEL[id]) : 0), 0) : 0;
  return indexPrice(600 + 250 * diff, year) + parts;   // arbetet: ungefär som en datorlagning per minut (tools/balans.mjs)
}
export const konXp = (order) => 8 + 5 * (order.consoleRepair?.diff || 1);

// ---------- Bänkens läge ----------
export function newKon(order) {
  const c = CONSOLE[order.consoleRepair.console];
  return { tests: 0, lastTest: null, screws: Array(c?.screws || 4).fill(true), lid: true, looked: {}, found: false, done: [], wrong: [], used: [], ok: false };
}
export function makeConsoleBuild(order) {
  const b = newBuild();
  b.phase = 'desk';
  b.kon = newKon(order);
  return b;
}
const stepKey = (s) => `${s.a}:${s.spot}${s.part ? ':' + s.part : ''}`;
export const konFixed = (order, kon) => { const f = faultOf(order); return !!f && f.fix.some((opt) => opt.every((s) => kon.done.includes(stepKey(s)))); };
export const screwsOut = (kon) => kon.screws.every((x) => !x);
export const screwsIn = (kon) => kon.screws.every(Boolean);
export const closed = (kon) => kon.lid && screwsIn(kon);
// stämmer handgreppet med något lagningsalternativ (och är det inte redan gjort)?
export function stepRight(order, kon, step) {
  const f = faultOf(order), k = stepKey(step);
  if (!f || kon.done.includes(k)) return false;
  return f.fix.some((opt) => opt.some((s) => stepKey(s) === k));
}
// det alternativ spelaren är på väg att göra (det med flest gjorda steg)
export function bestOption(order, kon) {
  const f = faultOf(order);
  if (!f) return [];
  let best = f.fix[0], bn = -1;
  for (const opt of f.fix) { const n = opt.filter((s) => kon.done.includes(stepKey(s))).length; if (n > bn) { bn = n; best = opt; } }
  return best;
}
export function nextFixStep(order, kon) { return bestOption(order, kon).find((s) => !kon.done.includes(stepKey(s))) || null; }

// Vad testet på TV:n visar just nu: 'ok' eller felets symtom
export function testShows(order, kon) { return closed(kon) && konFixed(order, kon) ? 'ok' : faultOf(order)?.tv || 'svart'; }

// Byggoperationen. op: { t:'kon', a, … }
//   test {n}                 tryck på strömknappen (n = vilket test i ordningen)
//   screw {i, v}             skruv i (v=true) eller ur (v=false)
//   lid {on}                 locket på/av
//   look {spot, tool}        titta med lupp/mät med multimeter
//   fix {act, spot, part, key}  åtgärd (key gör att samma felgrepp bara räknas en gång)
export function applyKonOp(order, b, op) {
  const kon = (b.kon ||= newKon(order));
  switch (op.a) {
    case 'test': {
      const n = op.n | 0;
      if (n <= kon.tests) break;
      kon.tests = n;
      kon.lastTest = testShows(order, kon);
      if (kon.lastTest === 'ok') kon.ok = true;
      break;
    }
    case 'screw': if (op.i >= 0 && op.i < kon.screws.length) kon.screws[op.i] = !!op.v; break;
    case 'lid': if (op.on ? true : screwsOut(kon)) kon.lid = !!op.on; break;
    case 'look': {
      kon.looked[op.spot] = op.tool;
      const f = faultOf(order);
      if (f && op.spot === f.spot && op.tool === f.tool) kon.found = true;
      break;
    }
    case 'fix': {
      const step = { a: op.act, spot: op.spot, ...(op.part ? { part: op.part } : {}) };
      const k = stepKey(step);
      if (kon.done.includes(k) || kon.wrong.includes(op.key)) break;
      if (step.part && !kon.used.includes(op.key)) kon.used.push(op.key);
      if (stepRight(order, kon, step)) { kon.done.push(k); if (step.part) (kon.parts ||= []).push(step.part); }
      else { kon.wrong.push(op.key); b.time += WRONG_TIME; }   // en stjärna per felgrepp (varningar vid leveransen), inte byggfel
      break;
    }
  }
  return b;
}

// Steget man är på (för checklistan, tipsen och markeringarna)
export function konStage(order, kon) {
  if (kon.ok) return 'done';
  if (!kon.tests) return 'test';
  const fixed = konFixed(order, kon);
  if (!fixed) {
    if (!screwsOut(kon)) return 'unscrew';
    if (kon.lid) return 'lid';
    if (!kon.found) return 'look';
    return 'fix';
  }
  if (!kon.lid) return 'lidOn';
  if (!screwsIn(kon)) return 'screwIn';
  return 'retest';
}
export function konChecklist(order, kon) {
  const f = faultOf(order), T = KTEXT.steps, tool = screwToolOf(order.consoleRepair.console), n = kon.screws.length;
  const stage = konStage(order, kon), fixed = konFixed(order, kon);
  const order7 = ['test', 'unscrew', 'lid', 'look', 'fix', 'lidOn', 'screwIn', 'retest', 'done'];
  const at = order7.indexOf(stage);
  const done = (s) => order7.indexOf(s) < at;
  const rows = [
    { key: 'test', label: T.test, done: kon.tests > 0 },
    { key: 'unscrew', label: T.unscrew(n, tool), done: fixed || screwsOut(kon) || done('unscrew') },
    { key: 'lid', label: T.lidOff, done: fixed || !kon.lid || done('lid') },
    { key: 'look', label: T.look, done: kon.found || fixed },
  ];
  // själva lagningen: stegen i det alternativ spelaren är på väg att göra
  if (f) for (const s of bestOption(order, kon)) rows.push({ key: 'fix:' + stepKey(s), label: T.fix(stepLabel(s)), done: kon.done.includes(stepKey(s)), fix: s });
  rows.push({ key: 'lidOn', label: T.lidOn, done: fixed && kon.lid });
  rows.push({ key: 'screwIn', label: T.screwIn(n), done: fixed && kon.lid && screwsIn(kon) });
  rows.push({ key: 'retest', label: T.retest, done: kon.ok });
  return rows;
}
export function stepLabel(s) {
  const spot = SPOTS[s.spot]?.name.toLowerCase() || s.spot;
  if (s.a === 'replace') return $t`Byt ${spot}: ${RESERVDEL[s.part]?.name || s.part}`;
  return `${FIX_TOOLS[s.a]?.verb || s.a} ${spot}`;
}

// ---------- Lager och personal ----------
// spelaren byter en del: tas ur lagret (kommando konsolPart, körs hos värden)
export function konsolPart(game, orderId, partId) {
  const o = game.orders.find((x) => x.id === orderId), p = RESERVDEL[partId];
  if (!o || !o.consoleRepair || !p) return false;
  if (!game.takeStock(partId)) { game.emit('toast', { text: KTEXT.noStock(p.name), kind: 'bad' }); return false; }
  return true;
}
// kan teknikern ta jobbet? → lagningsalternativet hen kan göra (delar i lager, verktyg finns) eller null
export function staffOption(game, o) {
  const f = faultOf(o);
  if (!f || !canConsoleRepair(game, o)) return null;
  for (const opt of f.fix) {
    if (opt.some((s) => FIX_TOOLS[s.a]?.item && !has(game, FIX_TOOLS[s.a].item))) continue;
    const need = {};
    for (const id of partsOf(opt)) need[id] = (need[id] || 0) + 1;
    if (Object.entries(need).every(([id, n]) => game.stockFree(id) >= n)) return opt;
  }
  return null;
}
export function staffTake(game, o) {
  const opt = staffOption(game, o);
  if (!opt) return false;
  for (const id of partsOf(opt)) game.takeStock(id);
  return true;
}
export const staffTime = (o) => 60 + 15 * (o.consoleRepair?.diff || 1);

// Byggvyns och resultatrutans texter för en konsolreparation (core/build.js: shop.textFor)
export function textFor(order) {
  if (!order?.consoleRepair) return null;
  return {
    thing: 'konsol', titleFor: (o, gen, esc) => KTEXT.title(o, esc), modeVerb: KTEXT.modeVerb, modeHelp: KTEXT.modeHelp, modePro: KTEXT.modePro, modeTitle: KTEXT.modeTitle,
    resultTitle: KTEXT.resultTitle, pickup: KTEXT.resultPickup, doneToast: KTEXT.doneToast, testHead: $t('Testa'), resultParts: $t('Lagning + reservdelar'), resultTime: $t('Lagningstid'),
  };
}

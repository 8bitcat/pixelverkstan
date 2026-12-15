// Ekonomi och tempo genom simulering (Carl 2026-12-13: «spelet ska vara roligt i årtionden»).
// Kör den RIKTIGA spelmotorn (core/game.js + shops/dator) i Node med en låtsad klocka och simulerade spelare som
// spelar i pass om dagen: tar emot kunder, köper in delar, bygger, lagar datorer och konsoler, säljer konsoler och
// färdigbyggda, köper lokaler, bås, prylar och personal, öppnar filialer, tar dagens belöning och uppdragen.
// Byggtiden är en modell av en människa vid skärmen (se PROFILER), resten sköter spelet självt.
//
//   node tools/balans.mjs                     alla fyra spelarna, tre körningar var, tabeller i terminalen
//   node tools/balans.mjs vanlig 5            en spelare, fem körningar
//   node tools/balans.mjs alla 3 --json F     dessutom allt som JSON (för docs/BALANS.md)
//   node tools/balans.mjs alla 3 --mal        avslutar med kontroll mot målen (slutkod 1 om något missas)
//   node tools/balans.mjs vanlig 3 --efter 240  spelar vidare upp till 240 min efter 2026 (eller tills Legend): slutspelet
//
// Målen (Carl 2026-12-13): ~45–90 min per årtionde för en vanlig spelare (hela karriären ~5–7 h), ingen vägg där man
// står still > 15 min, färdigbyggda ger märkbart mindre per såld men frigör tid, Startkapital hjälper men gör inte
// spelet trivialt, 3–5 konkurrenter lever alltid, dagens belöning och uppdragen känns värda men inte avgörande.
const ROOT = process.env.BALANS_ROOT ? new URL('file:///' + process.env.BALANS_ROOT.replace(/\\/g, '/').replace(/\/?$/, '/')).href : new URL('../', import.meta.url).href;

// ---------- låtsad klocka, slump och lagring ----------
const RealDate = Date;
let simMs = RealDate.UTC(2027, 0, 4, 7, 0, 0);
class SimDate extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(simMs); }
  static now() { return simMs; }
}
globalThis.Date = SimDate;
let seed = 1;
const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
Math.random = rand;
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
globalThis.setTimeout = (fn) => { try { fn(); } catch { /* toast efter guiden */ } return 0; };

const { Game } = await import(ROOT + 'js/core/game.js');
const shop = (await import(ROOT + 'js/shops/dator/index.js')).default;
const KA = await import(ROOT + 'js/core/karriar.js');
const ST = await import(ROOT + 'js/core/staff.js');
const KE = await import(ROOT + 'js/core/kedja.js');
const R = await import(ROOT + 'js/core/rival.js');
const AR = await import(ROOT + 'js/core/artionden.js');
const SL = await import(ROOT + 'js/core/slutspel.js').catch(() => null);   // slutspelet (äldre kodversioner har det inte)
const { starsFor } = await import(ROOT + 'js/core/build-ops.js');
const { SLOT_SIZES } = await import(ROOT + 'js/core/floor-plans.js');
const { composeBuild, templatesFor } = await import(ROOT + 'js/shops/dator/orders.js');
const { KONSOLER, SPEL, hypeAt } = await import(ROOT + 'js/shops/dator/products.js');
await shop.init();
if (process.env.BALANS_UTAN_SLUTSPEL) shop.slutspel = null;   // jämförelse: spelet utan slutspelet
const F = shop.fit, KON = shop.konsol, FA = shop.fardiga;
const fmt = (n) => Math.round(n).toLocaleString('sv-SE');

// ---------- spelarna ----------
// bygg = byggtid i sekunder per del (efter inlärningen), fel = misstag per bygge (Poisson), miss = risk att datorn inte
// startar vid skrivbordet (felsök och gör om), proffs = andel byggen utan hjälp, pass = minuter per dag, spar = hur
// mycket av en lokal man lägger på annat medan man sparar, buffert = rörelsekapital i byggen, brus = hur slumpvis man
// handlar, varv = sekunder mellan varje titt i grossisten/butiken.
export const PROFILER = {
  slarvig: { namn: 'Slarvig', bygg: 21, fel: 2.2, miss: 0.25, proffs: 0, pass: 25, spar: 0.6, buffert: 0.6, lager: 1.5, brus: 0.5, varv: 45, uppdrag: 0.6, gava: 0.7 },
  vanlig: { namn: 'Vanlig', bygg: 15, fel: 0.9, miss: 0.1, proffs: 0.15, pass: 40, spar: 0.25, buffert: 1, lager: 2, brus: 0.2, varv: 30, uppdrag: 0.9, gava: 0.95 },
  skicklig: { namn: 'Skicklig', bygg: 10.5, fel: 0.35, miss: 0.03, proffs: 0.8, pass: 60, spar: 0.15, buffert: 1.3, lager: 2.5, brus: 0.05, varv: 20, uppdrag: 1, gava: 1 },
  startkapital: { namn: 'Vanlig + Startkapital', bygg: 15, fel: 0.9, miss: 0.1, proffs: 0.15, pass: 40, spar: 0.25, buffert: 1, lager: 2, brus: 0.2, varv: 30, uppdrag: 0.9, gava: 0.95, kop: [{ id: 'startkapital-stor', bas: 40000, nar: 'start' }, { id: 'startkapital-liten', bas: 8000, nar: 'lokal4' }] },
};
const poisson = (l) => { let k = 0, p = Math.exp(-l), s = p; const u = rand(); while (u > s && k < 20) { k++; p *= l / k; s += p; } return k; };

// genomsnittlig delkostnad för ett bygge ett visst år (rörelsekapitalet)
const byggKost = {};
function snittBygge(y) {
  if (byggKost[y]) return byggKost[y];
  const s0 = seed; let sum = 0, n = 0;
  for (const t of templatesFor(y)) for (let i = 0; i < 3; i++) { const b = composeBuild(t, y); if (b) { sum += b.reduce((a, p) => a + p.cost, 0); n++; } }
  seed = s0;
  return (byggKost[y] = n ? sum / n : 10000);
}

// ---------- en körning ----------
export function korning(profilId, runSeed = 1, opts = {}) {
  const P = PROFILER[profilId];
  seed = runSeed * 7919 + profilId.length * 31;
  for (const k of Object.keys(mem)) delete mem[k];
  simMs = RealDate.UTC(2027, 0, 4, 7, 0, 0);
  const startYear = opts.startYear || 1983, slutYear = opts.till || 2026;
  const game = new Game(shop, { fresh: true, startYear, slot: 'sim' });
  opts.forbered?.(game, shop);   // utmaningarna (tools/utmaning-sim.mjs): egna startvillkor
  const out = { profil: profilId, seed: runSeed, ar: [], lokaler: {}, hander: [], vaggar: [], kop: [], fardig: { n: 0, vinst: 0, eget: 0 }, rivaler: [], cnt: {}, pers: { n: 0, netto: 0 }, marg: {}, anv: {}, rest: {}, in: {}, ut: {}, bel: { gava: 0, uppdrag: 0, borta: 0, kapitel: 0, mal: 0, kop: 0 }, tider: {}, slut_: { legend: null, galor: [], kop: 0 } };
  let speltid = 0;   // sekunder vid skärmen
  const salda = new Map();
  let act = 'annat', busy = 0, inShop = true, building = null, lastLook = -99, nBuilds = 0, lastMilestone = 0, lastLokalT = 0;
  const cust = new Map();   // kund-id → { t } för gång/betalning
  const cnt = (k) => { out.cnt[k] = (out.cnt[k] || 0) + 1; };
  const note = (typ, text) => { out.hander.push({ t: speltid, y: game.year, typ, text }); };
  const milestone = (text) => { const gap = speltid - lastMilestone; if (gap > 15 * 60) out.vaggar.push({ fran: lastMilestone, till: speltid, min: gap / 60, y: game.year, text }); lastMilestone = speltid; };
  const add = (o, k, v) => { const d = Math.floor((game.year - 1980) / 10) * 10 + 1980; const key = d + ':' + k; o[key] = (o[key] || 0) + v; };
  const realBuy = game.buy.bind(game);
  game.buy = (id, n = 1) => { const p = shop.part[id], c = p ? game.costOf(p) * n : 0; const ok = realBuy(id, n); if (ok) add(out.ut, p.cat === 'fardig' ? 'fardig' : shop.isProduct(p) ? 'produkt' : p.cat === 'reservdel' ? 'reservdel' : 'delar', c); return ok; };
  const realPay = game.pay.bind(game);
  game.pay = (p, c) => { out._lastPay = speltid; add(out.in, p.fardig ? 'fardig' : p.product ? 'produkt' : p.kind || 'annat', p.total); return realPay(p, c); };
  const realItem = game.buyItem.bind(game), realSlot = game.buySlot.bind(game);
  const realComplete = game.complete.bind(game);
  game.complete = (o, r) => { const dk = r?.staff && !o.repair && !o.consoleRepair && !o.service ? game.heldParts(o).reduce((a, id) => a + (shop.part[id]?.cost || 0), 0) : 0; const p = realComplete(o, r); if (r?.staff && p) { out.pers.n++; out.pers.netto += p.total - dk; } return p; };
  game.buyItem = (id) => { const m = game.money, ok = realItem(id); if (ok) add(out.ut, /^lokal/.test(id) ? 'lokal' : 'prylar', m - game.money); return ok; };
  game.buySlot = (i, o) => { const m = game.money, ok = realSlot(i, o); if (ok) add(out.ut, 'bas', m - game.money); return ok; };
  game.on((type, d) => {
    if (type === 'karriar' && d?.typ === 'kapitel') { out.bel.kapitel += 0; note('kapitel', d.title); milestone('kapitel'); }
    if (type === 'artionde' && d?.typ === 'mal') { out.bel.mal += d.kr; note('mal', d.mal); milestone('mål'); }
    if (type === 'karriar' && d?.typ === 'fardighet') { note('fardighet', d.title); milestone('färdighet'); }
    // slutspelet: en pokal på galan och titeln Legend är något nytt
    if (type === 'karriar' && d?.typ === 'gala') { out.slut_.galor.push({ y: d.ar, m: d.medalj, p: d.poang, r: d.ribba }); if (d.medalj) { note('gala', d.medalj); milestone('gala'); } }
    if (type === 'karriar' && d?.typ === 'legend') { out.slut_.legend = { t: +(speltid / 60).toFixed(1), y: game.year }; note('legend', ''); milestone('legend'); }
  });
  // årsrader
  const bokfort = () => Object.entries(out.in).reduce((a, [k, v]) => a + (k.startsWith('tot:') ? 0 : v), 0) - Object.values(out.ut).reduce((a, v) => a + v, 0);
  let yr = game.year, yrStart = { t: 0, earned: game.stats.earned, money: game.money, bok: 0 };
  const arsRad = () => {
    // det som inte syns i in/ut (löner, avgifter, händelser, belöningar, restlagret): per årtionde
    { const d = Math.floor(yr / 10) * 10; out.rest[d] = (out.rest[d] || 0) + Math.round((game.money - yrStart.money) - (bokfort() - yrStart.bok)); }
    const b = R.cityBoard(game), c = game.career, a = c.art || { kap: {}, done: {} };
    const open = b ? b.rivalsOpen : 0;
    const earned = game.stats.earned - yrStart.earned, h = Math.max(1e-6, (speltid - yrStart.t) / 3600);
    out.ar.push({ y: yr, t: +(speltid / 60).toFixed(1), min: +((speltid - yrStart.t) / 60).toFixed(1), money: Math.round(game.money), intakt: Math.round(earned), perH: Math.round(earned / h),
      lokal: game.lokal, staff: (game.staff || []).length, fil: (game.filialer || []).length, skills: { ...c.skills }, kap: Object.keys(a.kap).length, mal: Object.keys(a.done).length,
      andel: b ? b.me.pct : null, rank: b ? b.me.rank : null, open, konkurs: b ? b.closed.filter((x) => x.why === 'konkurs').length : 0, served: game.stats.served, lost: game.stats.lost });
    yrStart = { t: speltid, earned: game.stats.earned, money: game.money, bok: bokfort() };
  };

  // ---------- handlingar ----------
  const lagerVarde = () => Object.entries(game.stock).reduce((a, [id, n]) => { const p = shop.part[id]; return a + (p && !shop.isProduct(p) && game.onSale(p) ? p.cost * n : 0); }, 0);
  const reserve = () => P.buffert * snittBygge(game.year) * 1.1 + 2 * (game.staff || []).reduce((s, x) => s + x.lon, 0);
  const kanKopa = (cost) => game.money - cost >= reserve();
  function valj(ev) {
    const ch = ev.choices;
    const ok = (c) => (c.cost || 0) <= game.money * 0.3;
    const order = rand() < P.brus ? [...ch].sort(() => rand() - 0.5) : ch;
    for (const c of [...order.filter(ok), ...order]) if (game.chooseEvent(ev.id, c.id)) return true;
    game.events.pending = null; return false;
  }
  function kopDel(id, n = 1) { const p = shop.part[id]; if (!p || !game.onSale(p) || !game.canSell(p)) return false; if (game.costOf(p) * n > game.money) return false; return game.buy(id, n); }
  // det kunden får välja (chassi, nätagg, kylare): det billigaste som passar ur lagret, annars köp in
  function valDelar(o, take) {
    for (const it of o.items) {
      if (it.part || o.chosen?.[it.cat]) continue;
      const others = o.items.filter((x) => x.part).map((x) => shop.part[x.part]).filter(Boolean);
      const fits = (q) => q.cat === it.cat && (!shop.fitsWith || shop.fitsWith(q, others, game.year));
      let p = Object.keys(game.stock).map((id) => shop.part[id]).filter((q) => q && fits(q) && game.stockFree(q.id) > 0).sort((a, b) => a.cost - b.cost)[0];
      if (!p && !take) { p = shop.onSale(game.year).filter((q) => fits(q) && game.canSell(q)).sort((a, b) => a.cost - b.cost)[0]; if (p && !game.incoming(p.id)) kopDel(p.id); continue; }
      if (p && take && game.takeStock(p.id)) (o.chosen ||= {})[it.cat] = p.id;
    }
  }
  function hanteraKo() {
    const c = game.queue().find((x) => x.phase === 'queue');
    if (!c) return false;
    const o = c.order;
    if (game.orders.length >= game.maxOrders && !o.product) return false;
    if (o.product) {
      if (game.stockFree(o.product) > 0 && game.accept(c)) { salda.set(o.product, speltid); cnt('ja:' + (o.fardig ? 'fardig' : 'produkt')); if (o.fardig) { const j = FA.jamforelse(shop.part[o.product], game.year, game.fit, shop.part); out.fardig.n++; out.fardig.vinst += j.vinst; out.fardig.eget += j.eget; } busy = 4; return true; }
      game.decline(c); cnt('nej:produkt'); busy = 3; return true;
    }
    const delKost = (x) => { const f = KON.faultOf(x); return f ? KON.partsOf(f.fix[0]).reduce((a, id) => a + (KON.RESERVDEL[id]?.cost || 0), 0) : 0; };
    if (game.hasGone(o) || (o.service && !game.canDoService(o)) || (o.consoleRepair && (KON.consoleNeeds(game, o) || delKost(o) > game.money))) { game.decline(c); cnt(game.hasGone(o) ? 'nej:borta' : o.service ? 'nej:tjanst' : 'nej:konsol'); busy = 3; return true; }
    const miss = game.missingFor(o), choice = game.missingChoices(o);
    if (!miss.length && !choice.length) { if (game.accept(c)) { cnt('ja:' + (o.repair ? 'laga' : o.consoleRepair ? 'konsol' : o.service ? 'tjanst' : o.model ? 'modell' : 'bygg')); busy = 5; return true; } game.decline(c); cnt('nej:accept'); busy = 3; return true; }
    // köp in det som saknas (om det går), kunden väntar i kön
    if (c._kopt) { if (!game.deliveries.length) { c._kopt = false; } return false; }
    const toBuy = game.toBuyFor(o), cost = toBuy.reduce((s, m) => s + game.costOf(shop.part[m.id]) * m.buy, 0);
    const locked = miss.some((m) => !game.canSell(shop.part[m.id]) || !game.onSale(shop.part[m.id]));
    if (locked || cost > game.money) { game.decline(c); cnt(locked ? 'nej:last' : 'nej:pengar'); busy = 3; return true; }
    if (toBuy.length) { game.buyMissing(o); cnt('kopinn'); }
    valDelar(o, false);
    c._kopt = true; busy = 8; return true;
  }
  function packaUpp() { const d = game.deliveries.find((x) => x.state === 'arrived'); if (!d) return false; game.unpack(d.id, true); busy = 3; return true; }
  // bygga/laga: ett jobb som ingen i personalen har
  function startaJobb() {
    const o = game.orders.find((x) => !x.staff && x.serviceT == null);
    if (!o) return false;
    game.touchOrder(o.id);
    if (o.service) { game.doService(o.id); busy = 4; return true; }
    const learn = 1 + 0.6 * Math.exp(-nBuilds / 6), mul = learn * (o.year < 1996 ? 1.1 : 1);
    const pro = !o.repair && !o.consoleRepair && o.tutorial === undefined && rand() < P.proffs;
    let t, errors;
    if (o.consoleRepair) {
      const f = KON.faultOf(o), parts = f ? KON.partsOf(f.fix[0]) : [];
      game.money -= parts.reduce((s, id) => s + (KON.RESERVDEL[id]?.cost || 0), 0);
      t = (55 + 22 * (o.consoleRepair.diff || 1)) * P.bygg / 15 * learn; errors = poisson(P.fel * 0.8);
    } else if (o.repair) {
      t = (60 + 25 * (o.repair.stars || 1)) * P.bygg / 15 * learn; errors = poisson(P.fel * 0.8);
    } else {
      valDelar(o, true);
      t = (30 + P.bygg * o.items.length) * mul * (game.fit.items.skruvdragare ? 0.9 : 1) * (pro ? 1.1 : 1);
      errors = poisson(P.fel * learn * (pro ? 1.3 : 1));
      if (rand() < P.miss * learn) { t += (game.fit.items.testbank ? 25 : 50) * P.bygg / 15; errors++; }
    }
    t *= 0.85 + 0.3 * rand();
    building = { o, t, errors, pro };
    busy = t; inShop = false;
    return true;
  }
  function klarJobb() {
    const { o, t, errors, pro } = building; building = null; inShop = true;
    if (!game.orders.includes(o)) return;
    const stars = starsFor({ build: { errors, time: t }, items: o.items, parTime: o.parTime, guided: o.guided });
    const delKostnad = !o.repair && !o.consoleRepair && !o.service ? game.heldParts(o).reduce((a, id) => a + (shop.part[id]?.cost || 0), 0) : 0;
    const pay = game.complete(o, { stars, time: t, errors, help: !pro });
    if (delKostnad && pay) { const d = Math.floor(game.year / 10) * 10; const m = (out.marg[d] ||= { n: 0, pris: 0, delar: 0, tid: 0 }); m.n++; m.pris += pay.total; m.delar += delKostnad; m.tid += t; }
    nBuilds++; cnt('klar:' + (o.repair ? 'laga' : o.consoleRepair ? 'konsol' : 'bygg') + ':' + stars);
    // fyll på montrarna med det som gick åt (en av varje)
    // (men lagret får inte svälla: högst ett par byggen i delar som går att sälja i år)
    if (!o.repair && !o.consoleRepair && !o.service) for (const id of game.heldParts(o).concat(o.items.map((x) => x.part).filter(Boolean))) {
      if (game.shownFree(id) > 0 || game.incoming(id)) continue;
      const p = shop.part[id];
      if (p && (p.until ?? 9999) > game.year && lagerVarde() + p.cost <= P.lager * snittBygge(game.year) && game.money - game.costOf(p) > reserve() * 0.4) kopDel(id);
    }
  }
  // grossisten och butiken: produkter i montrarna, inredning, personal, filialer
  function tittaRunt() {
    lastLook = speltid;
    const y = game.year;
    // konsoler, spel och färdiga datorer i montrarna
    // som en spelare gör: en av de hetaste framme, och fyll på det som faktiskt säljer (sålt nyligen → två till)
    const fyll = (hot, topp, extra) => hot.slice(0, topp + extra).forEach((p, i) => {
      const vill = salda.get(p.id) > speltid - 900 ? 2 : i < topp ? 1 : 0;
      if (game.stockFree(p.id) + game.incoming(p.id) < vill && kanKopa(game.costOf(p))) kopDel(p.id);
    });
    const hetast = (list) => list.filter((q) => game.onSale(q) && game.canSell(q)).sort((a, b) => hypeAt(b, y) - hypeAt(a, y));
    if (F.hasUnit(game.fit, 'tv')) fyll(hetast(KONSOLER), 2, 2);
    if (F.hasUnit(game.fit, 'spelhylla')) fyll(hetast(SPEL), 3, 3);
    // färdiga datorer är dyra: högst två i montern åt gången, och bara nya när de gamla har sålt
    const fardigaHemma = Object.entries(game.stock).reduce((a, [id, n]) => a + (shop.part[id]?.cat === 'fardig' ? n : 0), 0) + game.deliveries.reduce((a, d) => a + Object.entries(d.items || {}).reduce((b, [id, n]) => b + (shop.part[id]?.cat === 'fardig' ? n : 0), 0), 0);
    if (F.hasUnit(game.fit, 'fardig') && fardigaHemma < 2) fyll(shop.parts.filter((p) => p.cat === 'fardig' && game.onSale(p) && game.canSell(p)).sort((a, b) => b.year - a.year), 1, 1);
    // köp in nästa sak
    const cands = [], ctx = game.kravCtx();
    const lok = (F.ITEMS || []).find((i) => i.group === 'lokal' && i.lokal === game.lokal + 1);
    const lokOk = lok && lok.year <= y && (!lok.needs || game.fit.items[lok.needs]) && !F.kravFor(lok, ctx);
    const lokCost = lok ? F.priceFor(lok.cost, y) : Infinity;
    if (lokOk) cands.push({ id: lok.id, cost: lokCost, prio: 100, lokal: true, go: () => game.buyItem(lok.id) });
    const PRIO = { askylt: 70, affisch: 69, tidningar: 50, vaxter: 49, lager2: 72, lager3: 58, lager4: 38, konsolbank: 64, oemavtal: 67, egenserie: 55, skruvdragare: 62, testbank: 48, kassa2: 46, annons: 52, logoskylt: 44, hemsida: 50, sociala: 50, stereo: 40, matta: 41, ac: 35, triwing: 54, gamebit: 53, torx: 53, varmluft: 47, dataradd: 42, antivirus: 43, natverkskit: 40, kylstation: 36 };
    for (const it of F.ITEMS || []) {
      if (it.group === 'lokal' || game.fit.items[it.id] || it.year > y || (it.needs && !game.fit.items[it.needs]) || F.kravFor(it, ctx)) continue;
      cands.push({ id: it.id, cost: F.priceFor(it.cost, y), prio: PRIO[it.id] ?? 30, go: () => game.buyItem(it.id) });
    }
    // tomma platser och märkesbås
    const units = { tv: 60, spelhylla: 51, fardig: 66, kaffe: 45, godis: 39, spelbord: 20 };
    for (let i = 0; i < game.fit.slots.length; i++) {
      if (!F.slotOpen(game.fit, i)) continue;
      const s = game.fit.slots[i], opts = F.optionsFor(game.fit, i, SLOT_SIZES[i] || 'medium', y);
      if (!s) {
        const want = [];
        for (const o of opts) {
          if (o.kind === 'unit' && o.unit !== 'arkad' && !F.hasUnit(game.fit, o.unit) && units[o.unit]) want.push({ o, prio: units[o.unit] });
          if (o.kind === 'cat' && !game.fit.slots.some((x) => x && x.cat === o.cat)) want.push({ o, prio: 43 });
          if (o.kind === 'brand' && o.level === 1 && ['gpu', 'cpu'].includes(o.cat) && !game.fit.slots.some((x) => x && x.kind === 'brand' && x.cat === o.cat && x.brand === o.brand)) want.push({ o, prio: 47 });
        }
        want.sort((a, b) => b.prio - a.prio);
        if (want[0]) cands.push({ id: 'slot' + i + ':' + want[0].o.id, cost: want[0].o.pay, prio: want[0].prio, go: () => game.buySlot(i, want[0].o.id) });
      } else if (s.kind === 'cat' && ['gpu', 'cpu'].includes(s.cat)) {
        const up = opts.filter((o) => o.kind === 'brand' && o.cat === s.cat && o.level === 1).sort(() => rand() - 0.5)[0];
        if (up) cands.push({ id: 'slot' + i + ':' + up.id, cost: up.pay, prio: 37, go: () => game.buySlot(i, up.id) });
      } else if (s.kind === 'brand' && s.level < 3) {
        const up = opts.find((o) => o.kind === 'brand' && o.cat === s.cat && o.brand === s.brand && o.level === s.level + 1);
        if (up) cands.push({ id: 'slot' + i + ':' + up.id, cost: up.pay, prio: 33 - 6 * s.level, go: () => game.buySlot(i, up.id) });
      }
    }
    // personal: tekniker först, sedan säljare (två tekniker per säljare)
    if (!process.env.BALANS_UTAN_PERSONAL && game.staff.length < ST.maxStaff(game)) {
      const tek = game.staff.filter((s) => s.role === 'tekniker').length, salj = game.staff.length - tek;
      const role = tek <= salj * 2 ? 'tekniker' : 'saljare';
      const c = ST.candidatesFor(game).filter((x) => x.role === role).sort((a, b) => (b.stats.bygg + b.stats.salj) - (a.stats.bygg + a.stats.salj))[0];
      if (c && game.money - c.lon * 4 >= reserve()) cands.push({ id: 'hire', cost: c.lon * 3, prio: 68, go: () => { const ok = game.hire(c.id); if (ok) milestone('anställd'); return ok; } });
    }
    // filialer
    if (KE.filialMax(game) && !KE.kanOppna(game)) cands.push({ id: 'filial', cost: KE.filialCost(game), prio: 85, go: () => { const ok = KE.openFilial(game); if (ok) { note('filial', KE.filialer(game).length); milestone('filial'); } return ok; } });
    // slutspelet: bygg ut filialerna, ställ ut i museet, kampanja inför galan, sponsra e-sport
    if (SL && SL.harSlutspel(game) && !process.env.BALANS_UTAN_SLUTSPEL) {
      const slutKop = (id, cost, prio, go, ms) => cands.push({ id, cost, prio, slut: true, go: () => { const m0 = game.money, ok = go(); if (ok) { out.slut_.kop += m0 - game.money; if (ms) milestone(ms); } return ok; } });
      for (const f of KE.filialer(game)) if (SL.filialNiva(f) < 3 && (game.lokal || 1) >= 9) slutKop('upp' + f.id, SL.filialUppCost(game, f), 80 - 8 * (SL.filialNiva(f) - 1), () => SL.filialUpp(game, f.id), 'filialnivå');
      for (const sal of SL.museumLista(game)) for (const x of sal.pjaser) if (!x.har && SL.museumOppet(game) && game.year >= x.from) slutKop('m:' + x.id, x.cost, 57, () => SL.museumKop(game, x.id), 'museum');
      if (!SL.kanKampanj(game) || (SL.galaMed(game) && (game.lokal || 1) >= (shop.slutspel.KAMPANJ.lokal || 0) && game.slut.kampanjSeason !== SL.seasonNu(game))) slutKop('kampanj', SL.kampanjCost(game), 61, () => SL.galaKampanj(game), null);
      const e = [...shop.slutspel.ESPORT].reverse().find((x) => (game.lokal || 1) >= x.lokal && (!x.efter || game.slut.esport.some((y) => y.id === x.efter)));
      if (e && game.slut.esportSeason !== SL.seasonNu(game)) slutKop('es:' + e.id, SL.esportCost(game, e), 59, () => SL.esportSponsra(game, e.id), 'e-sport');
    }
    for (const c of cands) c.prio += (rand() - 0.5) * 40 * P.brus;
    cands.sort((a, b) => b.prio - a.prio);
    for (const c of cands) {
      if (c.lokal) { if (game.money >= c.cost && (game.money - c.cost >= reserve() * 0.5)) { if (c.go()) { out.lokaler[game.lokal] = { t: +(speltid / 60).toFixed(1), y }; note('lokal', game.lokal); milestone('lokal'); lastLokalT = speltid; busy = 4; return true; } } continue; }
      // medan man sparar till lokalen: bara det som är litet i jämförelse
      if (lokOk && c.cost > P.spar * lokCost && c.id !== 'filial') continue;
      if (!kanKopa(c.cost)) continue;
      if (c.go()) { out.kop.push({ t: +(speltid / 60).toFixed(1), y, id: c.id, cost: c.cost }); if (c.cost >= 0.2 * (lokCost === Infinity ? 1e9 : lokCost)) milestone(c.id); busy = 3; return true; }
    }
    return false;
  }
  // in-app-köp (profilen startkapital)
  const kopGjort = new Set();
  function inAppKop(nar) {
    for (const k of P.kop || []) if (k.nar === nar && !kopGjort.has(k.id)) { kopGjort.add(k.id); const kr = KA.skala(game, k.bas); game.money += kr; out.bel.kop += kr; note('köp', `${k.id} +${fmt(kr)}`); }
  }

  // ---------- passen ----------
  const dt = 0.5, maxPass = 400;
  let pass = 0;
  // startpaketet
  game.buyMany(shop.starterKit(game));
  // --efter N: spela vidare N minuter efter 2026 (eller tills Legend) – mäter slutspelet, räknas inte i målen
  const efter = opts.efter || 0;
  const vidare = () => !opts.stopp?.(game) && (game.year < slutYear || (efter > 0 && !out.slut_.legend && out.tider[slutYear] != null && speltid < (out.tider[slutYear] + efter) * 60));
  while (vidare() && pass < maxPass) {
    pass++;
    // ny dag: medan du var borta, streak, dagens belöning
    if (pass > 1) {
      const res = KA.bortaBerakna(game, simMs, game.career.seen || simMs - 3600e3);
      if (res) out.bel.borta += res.total;
      const dag = KA.raknaDag();
      if (dag.firande) { const kr = KA.firaStreak(game, dag.firande); out.bel.gava += kr; }
    }
    if (rand() < P.gava) { const m0 = game.money, r = KA.oppnaGava(game); if (r) out.bel.gava += r.belopp + Math.max(0, game.money - m0 - r.belopp); }
    let passT = 0, nextMission = 60;
    const passLen = P.pass * 60 * (0.8 + 0.4 * rand());
    while (passT < passLen && vidare()) {
      passT += dt; speltid += dt; simMs += dt * 1000;
      game.update(dt, { shopVisible: inShop });
      // golvet: kunderna går in, ställer sig i kön, hämtar och betalar
      for (const c of [...game.customers]) {
        const s = cust.get(c.id) || { t: 0 }; s.t += dt; cust.set(c.id, s);
        if (c.phase === 'arriving' && s.t >= 3) c.phase = 'queue';
        else if (c.phase === 'ready' && c.payout) { if ((s.ready = (s.ready || 0) + dt) >= 4) { const p = c.payout; c.payout = null; game.pay(p, c); c.phase = 'leaving'; s.t = 0; } }
        else if (c.phase === 'leaving' && s.t >= 2) { game.customers = game.customers.filter((x) => x !== c); cust.delete(c.id); }
      }
      if (game.year !== yr) {
        arsRad(); yr = game.year;
        for (const m of [1990, 2000, 2010, 2020, 2026]) if (yr >= m && out.tider[m] == null) out.tider[m] = +(speltid / 60).toFixed(1);
      }
      if (passT >= nextMission) {
        nextMission += 60;
        KA.kollaGlad(game);
        if (rand() < P.uppdrag) { const u = KA.dagensUppdrag(game); for (const x of [...u.list, ...(u.vecka ? [u.vecka] : [])]) if (x.klar && !x.tagen) { const r = KA.hamtaUppdrag(game, x.vecka ? 'vecka' : x.id); if (r) out.bel.uppdrag += r.belopp; } }
        if (game.lokal >= 4) inAppKop('lokal4');
      }
      if (speltid - (out._lastPay || 0) > 900 && !out.stuck) out.stuck = { ev: game.activeEvents.map((a) => a.id + ':' + JSON.stringify(a.effect) + ':' + a.until), samples: Array.from({ length: 12 }, () => { const o = shop.generateOrder(game, ['x']); return o ? (o.product || o.template) + (o.items?.length ? '/' + game.missingFor(o).length : '') : null; }), shown: game.hasShown(), spawnT: game.spawnTimer, spawnMul: game.spawnMul, y: game.year, money: game.money, staff: game.staff.map((x) => ({ role: x.role, job: x.job, course: x.course })), orders: game.orders.map((o) => ({ id: o.id, t: o.template, staff: o.staff, serviceT: o.serviceT, service: o.service, con: !!o.consoleRepair, rep: !!o.repair, touched: o.touched })), queue: game.queue().map((c) => ({ ph: c.phase, t: c.order.template, prod: c.order.product })), cust: game.customers.map((c) => c.phase), building: !!building, busy };
      out.anv[act] = (out.anv[act] || 0) + dt;
      busy -= dt;
      if (busy > 0) continue;
      act = 'annat';
      if (building) { klarJobb(); continue; }
      if (game.events.pending) { const ev = game.eventOf(game.events.pending); if (ev) valj(ev); else game.events.pending = null; busy = 3; continue; }
      if (game.tutorialStep >= shop.tutorialCount && pass === 1) inAppKop('start');
      if (packaUpp()) continue;
      if (hanteraKo()) continue;
      if (speltid - lastLook >= P.varv && tittaRunt()) continue;
      if (startaJobb()) { act = building ? (building.o.repair ? 'laga' : building.o.consoleRepair ? 'konsol' : 'bygg') : 'annat'; continue; }
      if (speltid - lastLook >= 8 && tittaRunt()) continue;
      busy = 1; act = 'tom';
    }
    game.save();
    // till nästa dag
    simMs += (24 * 60 - P.pass) * 60e3;
  }
  arsRad();
  out.avgifter = game.stats.fees || 0;
  for (const [k, v] of Object.entries({ loner: game.stats.wages || 0, filial: game.stats.filialEarned || 0 })) out.in['tot:' + k] = v;
  out.lagerLista = Object.entries(game.stock).filter(([, n]) => n > 0).map(([id, n]) => `${id}:${n}:${shop.part[id]?.year}-${shop.part[id]?.until}:${shop.part[id]?.cost}`);
  out.lager = Math.round(Object.entries(game.stock).reduce((a, [id, n]) => a + (shop.part[id]?.cost || 0) * n, 0));
  out.speltid = +(speltid / 60).toFixed(1);
  out.pass = pass;
  out.slut = { money: Math.round(game.money), lokal: game.lokal, staff: game.staff.length, fil: (game.filialer || []).length, skills: { ...game.career.skills }, kap: Object.keys(game.career.art?.kap || {}), served: game.stats.served, lost: game.stats.lost, earned: Math.round(game.stats.earned) };
  const C = shop.city;
  out.rivaler = C.RIVALS.filter((d) => game.city?.r?.[d.id]).map((d) => ({ id: d.id, why: game.city.r[d.id].why, closed: game.city.r[d.id].closed, passed: game.city.r[d.id].passed }));
  if (game.slut) out.slut_.slutet = { museum: Object.keys(game.slut.museum).length, niva: KE.filialer(game).reduce((n, f) => n + (f.niva || 1), 0), esport: game.slut.esport.length, stadsdelar: game.slut.stadsdelar, legendMal: SL ? SL.legendLista(game).filter((m) => m.klar).length : 0 };
  out.minOpen = Math.min(...out.ar.filter((a) => a.y > startYear + 1).map((a) => a.open));
  out.maxOpen = Math.max(...out.ar.map((a) => a.open));
  return out;
}

// ---------- sammanställning ----------
const snitt = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export function sammanstall(runs) {
  const r0 = runs[0], y0 = r0.ar[0]?.y || 1983;
  const tid = (m) => snitt(runs.map((r) => r.tider[m]).filter((x) => x != null));
  const lok = {};
  for (let n = 2; n <= 9; n++) { const xs = runs.map((r) => r.lokaler[n]).filter(Boolean); if (xs.length) lok[n] = { t: snitt(xs.map((x) => x.t)), y: snitt(xs.map((x) => x.y)), n: xs.length }; }
  const decennier = {};
  for (const [a, b] of [[y0, 1990], [1990, 2000], [2000, 2010], [2010, 2020], [2020, 2026]]) {
    const xs = runs.map((r) => { const ta = a === y0 ? 0 : r.tider[a], tb = r.tider[b]; return ta != null && tb != null ? tb - ta : null; }).filter((x) => x != null);
    decennier[`${a}–${b}`] = snitt(xs);
  }
  const perAr = {};
  for (const r of runs) for (const a of r.ar) (perAr[a.y] ||= []).push(a);
  const arTab = Object.entries(perAr).map(([y, xs]) => ({ y: +y, t: snitt(xs.map((a) => a.t)), min: snitt(xs.map((a) => a.min)), money: snitt(xs.map((a) => a.money)), perH: snitt(xs.map((a) => a.perH)), lokal: snitt(xs.map((a) => a.lokal)), staff: snitt(xs.map((a) => a.staff)), fil: snitt(xs.map((a) => a.fil)),
    bygg: snitt(xs.map((a) => a.skills.bygg)), fel: snitt(xs.map((a) => a.skills.fel)), konsol: snitt(xs.map((a) => a.skills.konsol)), mal: snitt(xs.map((a) => a.mal)), kap: snitt(xs.map((a) => a.kap)), andel: snitt(xs.map((a) => a.andel)), rank: snitt(xs.map((a) => a.rank)), open: snitt(xs.map((a) => a.open)), konkurs: snitt(xs.map((a) => a.konkurs)) }));
  const vagg = runs.flatMap((r) => r.vaggar);
  const fard = runs.reduce((s, r) => ({ n: s.n + r.fardig.n, vinst: s.vinst + r.fardig.vinst, eget: s.eget + r.fardig.eget }), { n: 0, vinst: 0, eget: 0 });
  const bel = {}; for (const k of Object.keys(r0.bel)) bel[k] = snitt(runs.map((r) => r.bel[k]));
  const earned = snitt(runs.map((r) => r.slut.earned));
  return { profil: r0.profil, runs: runs.length, speltid: snitt(runs.map((r) => r.speltid)), tider: { 1990: tid(1990), 2000: tid(2000), 2010: tid(2010), 2020: tid(2020), 2026: tid(2026) }, decennier, lok, arTab,
    vaggar: { antal: vagg.length / runs.length, max: vagg.length ? Math.max(...vagg.map((v) => v.min)) : 0, lista: vagg.slice(0, 6) },
    fardig: { n: fard.n / runs.length, perSald: fard.n ? fard.vinst / fard.n : 0, egetPerSald: fard.n ? fard.eget / fard.n : 0 },
    bel, belAndel: { gava: bel.gava / earned, uppdrag: bel.uppdrag / earned, borta: bel.borta / earned, mal: bel.mal / earned, kop: bel.kop / earned },
    minOpen: Math.min(...runs.map((r) => r.minOpen)), maxOpen: Math.max(...runs.map((r) => r.maxOpen)), konkurs: snitt(runs.map((r) => r.rivaler.filter((x) => x.why === 'konkurs').length)),
    slutspel: { legend: runs.filter((r) => r.slut_?.legend).length, legendT: snitt(runs.map((r) => r.slut_?.legend?.t).filter((x) => x != null)), legendY: snitt(runs.map((r) => r.slut_?.legend?.y).filter((x) => x != null)), kop: snitt(runs.map((r) => r.slut_?.kop || 0)),
      museum: snitt(runs.map((r) => r.slut_?.slutet?.museum || 0)), niva: snitt(runs.map((r) => r.slut_?.slutet?.niva || 0)), esport: snitt(runs.map((r) => r.slut_?.slutet?.esport || 0)), mal: snitt(runs.map((r) => r.slut_?.slutet?.legendMal || 0)),
      galor: snitt(runs.map((r) => (r.slut_?.galor || []).length)), guld: snitt(runs.map((r) => (r.slut_?.galor || []).filter((g) => g.m === 'guld').length)), medalj: snitt(runs.map((r) => (r.slut_?.galor || []).filter((g) => g.m).length)) },
    slut: { money: snitt(runs.map((r) => r.slut.money)), lokal: snitt(runs.map((r) => r.slut.lokal)), fil: snitt(runs.map((r) => r.slut.fil)), kap: snitt(runs.map((r) => r.slut.kap.length)), lost: snitt(runs.map((r) => r.slut.lost / Math.max(1, r.slut.served + r.slut.lost))) } };
}
const m1 = (x) => (x == null ? '–' : x.toFixed(0));
export function skrivUt(S) {
  console.log(`\n=== ${PROFILER[S.profil].namn} (${S.runs} körningar) ===`);
  console.log(`Speltid till 1990/2000/2010/2020/2026: ${[1990, 2000, 2010, 2020, 2026].map((y) => m1(S.tider[y])).join(' / ')} min  (totalt ${(S.speltid / 60).toFixed(1)} h)`);
  console.log(`Per årtionde: ${Object.entries(S.decennier).map(([k, v]) => `${k}: ${m1(v)} min`).join(' · ')}`);
  console.log(`Lokaler (min · år): ${Object.entries(S.lok).map(([n, l]) => `${F.LOKAL_NAME[n]} ${m1(l.t)} · ${l.y.toFixed(0)}${l.n < S.runs ? ` (${l.n}/${S.runs})` : ''}`).join(' | ')}`);
  console.log(`Väggar > 15 min: ${S.vaggar.antal.toFixed(1)} per körning, längsta ${S.vaggar.max.toFixed(0)} min`);
  console.log(`Färdigbyggda: ${S.fardig.n.toFixed(0)} sålda, ${fmt(S.fardig.perSald)} kr per st mot ${fmt(S.fardig.egetPerSald)} kr för eget bygge`);
  console.log(`Belöningar (andel av intäkterna): gåvan ${(S.belAndel.gava * 100).toFixed(1)} %, uppdrag ${(S.belAndel.uppdrag * 100).toFixed(1)} %, borta ${(S.belAndel.borta * 100).toFixed(1)} %, kapitelmål ${(S.belAndel.mal * 100).toFixed(1)} %, köp ${(S.belAndel.kop * 100).toFixed(1)} %`);
  console.log(`Konkurrenter öppna: ${S.minOpen}–${S.maxOpen}, konkurser ${S.konkurs.toFixed(1)}. Slut: ${fmt(S.slut.money)} kr, lokal ${S.slut.lokal.toFixed(1)}, ${S.slut.fil.toFixed(1)} filialer, ${S.slut.kap.toFixed(1)} kapitel, ${(S.slut.lost * 100).toFixed(0)} % tröttnade`);
  if (S.slutspel) { const L = S.slutspel; console.log(`Slutspel: Legend ${L.legend}/${S.runs}${L.legendT != null ? ` (${m1(L.legendT)} min, ${L.legendY.toFixed(0)})` : ''}, ${L.mal.toFixed(1)}/6 legendmål, museet ${L.museum.toFixed(1)}/16, filialnivåer ${L.niva.toFixed(1)}, e-sport ${L.esport.toFixed(1)}, galor ${L.galor.toFixed(1)} (${L.medalj.toFixed(1)} pokaler, ${L.guld.toFixed(1)} guld), köpt för ${fmt(L.kop)} kr`); }
  console.log('  år   min  kassa      kr/h   lokal pers fil  bygg fel kons  mål kap  andel plats öppna');
  for (const a of S.arTab) if (a.y % 3 === 0 || a.y === 2026 || a.y === S.arTab[0].y) console.log(`  ${a.y} ${a.min.toFixed(1).padStart(4)} ${fmt(a.money).padStart(10)} ${fmt(a.perH).padStart(9)}  ${a.lokal.toFixed(1)}  ${a.staff.toFixed(1)} ${a.fil.toFixed(1)}  ${a.bygg.toFixed(1)} ${a.fel.toFixed(1)} ${a.konsol.toFixed(1)}  ${a.mal.toFixed(0).padStart(3)} ${a.kap.toFixed(1)}  ${a.andel == null ? '–' : a.andel.toFixed(0).padStart(3) + ' %'} ${a.rank?.toFixed(1)} ${a.open.toFixed(1)}`);
}
// målen (för --mal)
export function kontroll(all) {
  const fel = [], okL = [];
  const ok = (c, t) => (c ? okL : fel).push(t);
  const V = all.vanlig;
  if (V) {
    for (const [k, v] of Object.entries(V.decennier)) if (v != null) ok(k.startsWith('2020') ? v >= 28 && v <= 70 : v >= 45 && v <= 90, `vanlig ${k}: ${m1(v)} min (45–90${k.startsWith('2020') ? ', 20-talet 7 år: 28–70' : ''})`);
    ok(V.speltid >= 300 && V.speltid <= 420, `vanlig hela karriären ${(V.speltid / 60).toFixed(1)} h (5–7 h)`);
    ok(V.vaggar.max <= 15.5 || V.vaggar.antal <= 0.4, `vanlig: väggar > 15 min ${V.vaggar.antal.toFixed(1)} per körning (längsta ${V.vaggar.max.toFixed(0)} min)`);
    ok(V.lok[2] && V.lok[2].t >= 4 && V.lok[3] && V.lok[3].t >= 12, `vanlig: Gatuplan och Kvartersbutiken köps efter en stund (${m1(V.lok[2]?.t)} och ${m1(V.lok[3]?.t)} min)`);
    ok(V.lok[6] && V.lok[6].n === V.runs, `vanlig når Megastore i alla körningar`);
    ok(V.fardig.n >= 10 && V.fardig.perSald <= 0.5 * V.fardig.egetPerSald, `färdigbyggda: ${fmt(V.fardig.perSald)} kr mot ${fmt(V.fardig.egetPerSald)} kr för eget bygge (högst hälften)`);
    ok(V.belAndel.gava + V.belAndel.uppdrag <= 0.12 && V.belAndel.gava + V.belAndel.uppdrag >= 0.02, `dagens belöning + uppdrag ${((V.belAndel.gava + V.belAndel.uppdrag) * 100).toFixed(1)} % av intäkterna (2–12 %)`);
  }
  for (const S of Object.values(all)) ok(S.minOpen >= 3 && S.maxOpen <= 6, `${S.profil}: ${S.minOpen}–${S.maxOpen} konkurrenter öppna (3–6, sällan under 4)`);
  if (all.startkapital && V) ok(all.startkapital.speltid >= V.speltid * 0.8 && (all.startkapital.lok[4]?.t ?? 1e9) <= (V.lok[4]?.t ?? 1e9), `startkapital: ${(all.startkapital.speltid / 60).toFixed(1)} h mot ${(V.speltid / 60).toFixed(1)} h (hjälper i början, inte trivialt)`);
  if (all.skicklig && V) ok(all.skicklig.speltid < V.speltid, `skicklig snabbare än vanlig (${(all.skicklig.speltid / 60).toFixed(1)} h)`);
  if (all.slarvig && V) ok(all.slarvig.lok[5]?.n === all.slarvig.runs, `slarvig når Datorhuset i alla körningar`);
  return { fel, ok: okL };
}

// ---------- kommandoraden ----------
export const DEBUG = { last: null };
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const args = process.argv.slice(2);
  const flag = (f) => { const i = args.indexOf(f); return i >= 0 ? (args.splice(i, 1), true) : false; };
  const val = (f) => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
  const json = val('--json'), mal = flag('--mal'), flagDbg = flag('--dbg'), efterMin = +(val('--efter') || 0);
  const vem = args[0] && args[0] !== 'alla' ? [args[0]] : Object.keys(PROFILER);
  const n = +(args[1] || 3);
  const all = {};
  const t0 = RealDate.now();
  for (const p of vem) {
    const runs = [];
    for (let i = 1; i <= n; i++) runs.push(korning(p, i, { efter: efterMin }));
    if (flagDbg) for (const r of runs) console.log('IN', JSON.stringify(r.in), '\nUT', JSON.stringify(r.ut)), console.log('SUMMA', ...['in', 'ut'].map((k) => k + ' ' + JSON.stringify(Object.entries(r[k]).reduce((a, [kk, v]) => { const c = kk.split(':')[1]; a[c] = Math.round(((a[c] || 0) + v) / 1000 * 1000); return a; }, {})))), console.log('REST', JSON.stringify(r.rest), 'avgifter', r.avgifter, 'löner', r.in['tot:loner'], 'personalens jobb', JSON.stringify(r.pers)), console.log('ANV', JSON.stringify(Object.fromEntries(Object.entries(r.anv).map(([k, v]) => [k, Math.round(v / 60)])))), console.log('MARG', JSON.stringify(Object.fromEntries(Object.entries(r.marg).map(([d, m]) => [d, { n: m.n, pris: Math.round(m.pris / m.n), delar: Math.round(m.delar / m.n), s: Math.round(m.tid / m.n) }])))), console.log(r.profil, r.seed, 'lager', r.lager, JSON.stringify(r.cnt), 'kop', r.kop.length, r.kop.slice(0, 40).map((k) => `${k.y}:${k.id}`).join(' '));
    all[p] = sammanstall(runs);
    skrivUt(all[p]);
  }
  console.log(`\n(${((RealDate.now() - t0) / 1000).toFixed(1)} s)`);
  if (json) { const fs = await import('node:fs'); fs.writeFileSync(json, JSON.stringify(all, null, 1)); console.log('JSON:', json); }
  if (mal) {
    const k = kontroll(all);
    for (const t of k.ok) console.log('OK  ', t);
    for (const t of k.fel) console.log('MISS', t);
    console.log(k.fel.length ? `\n${k.fel.length} mål missade` : '\nALLA MÅL NÅDDA');
    process.exitCode = k.fel.length ? 1 : 0;
  }
}

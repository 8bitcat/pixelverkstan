// Karriären – logiken i Node (core/karriar.js + shops/dator/karriar-text.js), på några sekunder.
//   node tools/karriar.mjs
// Prövar: färdigheterna stiger av jobben och låser upp dyrare byggen, svårare datorfel och konsolfel, dricks och
// diagnosavgift; äldre sparningar; streaken över datumbyten med missad dag och frysskydd; dagens belöning (sju kort,
// serien nollas aldrig); dagliga uppdrag och veckans uppdrag; «medan du var borta» med tak per lokal; nästa mål;
// glada ögonblick; startåren.
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const { Game } = await import('../js/core/game.js');
const KA = await import('../js/core/karriar.js');
const { TEMPLATE } = await import('../js/shops/dator/orders.js');
const { consoleRepairLevel, consoleRepairOrder, consolesFor } = await import('../js/shops/dator/konsolrep.js');
const { repairOrder, FAULT } = await import('../js/shops/dator/faults.js');
const { LAST_YEAR } = await import('../js/shops/dator/parts/canon.js');
await shop.init();

let fails = 0, oks = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const mem = { _: {}, get(k) { return this._[k] ?? null; }, set(k, v) { this._[k] = String(v); } };
KA.setStore(mem);
const names = ['Test'];
const fresh = (y = 1991) => { localStorage._ = {}; const g = new Game(shop, { fresh: true, startYear: y, slot: y }); g.tutorialStep = 99; g.stats.served = 5; return g; };
const payBuild = (g, stars = 3, pro = false, kind = 'bygg') => g.pay({ price: 5000, tip: 0, bonus: 0, total: 5000, xp: 0, stars, kind, pro });

// ---------- 1. Verkstadsbrevet ----------
{
  const g = fresh(1991), ev = [];
  g.on((t, d) => ev.push([t, d]));
  ok(['bygg', 'fel', 'konsol'].every((k) => g.career.skills[k] === 1 && g.career.sxp[k] === 0), 'nytt spel: alla färdigheter nivå 1');
  ok(g.careerTierCap === 2 && g.careerRepairCap === 2 && consoleRepairLevel(g) === 1, `nivå 1: tier ≤ 2, datorfel ≤ 2★, konsolfel svårighet 1 (${g.careerTierCap}/${g.careerRepairCap}/${consoleRepairLevel(g)})`);
  // ordrarna håller sig till nivån
  let maxT = 0, builds = 0;
  for (let i = 0; i < 400; i++) { const o = shop.generateOrder(g, names); const t = o && TEMPLATE[o.template]; if (t) { builds++; maxT = Math.max(maxT, t.tier[0]); } }
  ok(builds > 50 && maxT <= 2, `Datorbygge 1: ${builds} byggen, högsta tier[0] = ${maxT}`);
  payBuild(g, 3); payBuild(g, 3);
  ok(g.career.sxp.bygg === 10 && g.career.skills.bygg === 1, `två felfria byggen = 10 poäng (${g.career.sxp.bygg})`);
  payBuild(g, 3);
  ok(g.career.skills.bygg === 2 && g.careerTierCap === 3, `tredje bygget → Datorbygge nivå 2, tier ≤ 3 (nivå ${g.career.skills.bygg})`);
  ok(ev.some(([t, d]) => t === 'karriar' && d.typ === 'fardighet' && d.skill === 'bygg' && d.niva === 2), 'händelsen karriar/fardighet för belöningsrutan');
  ok(ev.some(([t, d]) => t === 'glad' && d.orsak === 'fardighet'), "game.emit('glad', { orsak: 'fardighet' })");
  payBuild(g, 3, true);
  ok(g.career.sxp.bygg === 21, `utan hjälp ger +1 poäng (${g.career.sxp.bygg})`);
  payBuild(g, 1);
  ok(g.career.sxp.bygg === 24, `en stjärna ger 3 poäng (${g.career.sxp.bygg})`);
  // fler nivåer: dyrare byggen kommer in
  g.career.sxp.bygg = 100; payBuild(g, 3);
  ok(g.career.skills.bygg === 4 && g.careerTierCap === 5, `100+ poäng → nivå 4, alla byggen (${g.career.skills.bygg})`);
  g.startYear = 2013; g.xp = 0;
  let hi = 0;
  for (let i = 0; i < 400; i++) { const o = shop.generateOrder(g, names); const t = o && TEMPLATE[o.template]; if (t) hi = Math.max(hi, t.tier[0]); }
  ok(hi >= 4, `Datorbygge 4 år 2013: toppbyggen (tier[0] ${hi}) kommer in`);
  // varje år har byggen på nivå 1
  const fake = (y) => ({ year: y, progress: 0.5, careerTierCap: 2, stockFree: () => 0, shownFree: () => 0, eventMul: () => 1, eventVal: () => null, canSell: () => true, shop: {}, models: [] });
  const tom = [];
  for (let y = 1983; y <= LAST_YEAR; y++) { let n = 0; for (let i = 0; i < 20; i++) { const o = shop.generateOrder(fake(y), names); if (o && TEMPLATE[o.template] && TEMPLATE[o.template].tier[0] <= 2) n++; } if (n < 15) tom.push(y); }
  ok(!tom.length, `alla år 1983–${LAST_YEAR} har byggen för nivå 1 ${tom.length ? '(saknas: ' + tom.join(', ') + ')' : ''}`);
}
// felsökning och konsolreparation
{
  const g = fresh(1987);
  const stars = new Set();
  for (let i = 0; i < 200; i++) { const o = repairOrder(g, names); if (o) stars.add(o.repair.stars); }
  ok(Math.max(...stars) <= 2, `Felsökning 1: bara fel med ≤ 2★ (${[...stars].sort().join(',')})`);
  g.career.sxp.fel = 60; g.pay({ price: 900, tip: 0, bonus: 0, total: 900, xp: 0, stars: 3, kind: 'fel' });
  ok(g.career.skills.fel === 4 && g.careerRepairCap === 4, `Felsökning 4 (${g.career.skills.fel})`);
  const s2 = new Set();
  for (let i = 0; i < 300; i++) { const o = repairOrder(g, names); if (o) s2.add(o.repair.stars); }
  ok(s2.has(3), `Felsökning 4: svårare fel kommer in (${[...s2].sort().join(',')})`);
  ok(KA.diagMul(g) === 1.5, 'Felsökning 4: diagnosavgift ×1,5');
  // dricksen
  ok(KA.tipBonus(g, { repair: { fault: 'ram' } }) === 0.15 && KA.tipBonus(g, { template: 'doom' }) === 0, 'dricksbonus per bana (fel 4 = +15 %, bygg 1 = 0)');
  // konsoler: nivå 1 → bara svårighet 1, alla år med konsoler går
  g.fit.items.konsolbank = 1;
  const saknas = [];
  for (let y = 1983; y <= LAST_YEAR; y++) {
    if (!consolesFor(y).length) continue;
    g.startYear = y; g.xp = 0;
    let n = 0, maxD = 0;
    for (let i = 0; i < 12; i++) { const o = consoleRepairOrder(g, names); if (o) { n++; maxD = Math.max(maxD, o.consoleRepair.diff); } }
    if (!n || maxD > 1) saknas.push(`${y}:${n}/${maxD}`);
  }
  ok(!saknas.length, `Konsolreparation 1: konsolfel med svårighet 1 varje år ${saknas.join(' ')}`);
  g.career.sxp.konsol = 60; g.pay({ price: 900, tip: 0, bonus: 0, total: 900, xp: 0, stars: 3, kind: 'konsol' });
  g.startYear = 2008; g.xp = 0;
  let mx = 0; for (let i = 0; i < 200; i++) { const o = consoleRepairOrder(g, names); if (o) mx = Math.max(mx, o.consoleRepair.diff); }
  ok(consoleRepairLevel(g) === 4 && mx >= 3, `Konsolreparation 4 år 2008: svårare konsolfel (${mx})`);
}
// riktiga jobb: complete + pay räknar rätt bana, dricksen växer
{
  const g = fresh(1995);
  const o = { id: 1, customerId: 0, template: 'win95', items: [], reserved: [], chosen: {}, year: 1995 };
  g.orders.push(o);
  const p1 = g.complete(o, { stars: 3, time: 50, errors: 0, help: false });
  ok(p1.kind === 'bygg' && p1.pro === true, 'complete() märker utbetalningen med bana och proffsläge');
  ok(g.career.sxp.bygg === 6, `betalt (kunden borta → pay direkt) → Datorbygge +6 (${g.career.sxp.bygg})`);
  g.career.skills.bygg = 5;
  const o2 = { ...o, id: 2 }; g.orders.push(o2);
  const p2 = g.complete(o2, { stars: 3, time: 50, errors: 0, help: true });
  ok(p2.tip > p1.tip, `Datorbygge 5 ger mer dricks (${p1.tip} → ${p2.tip})`);
  const sale = { product: 'x' };
  ok(KA.careerKind(sale) === null && KA.careerKind({ consoleRepair: {} }) === 'konsol' && KA.careerKind({ repair: {} }) === 'fel' && KA.careerKind({ service: 'x' }) === 'fel', 'careerKind');
}
// sparning: färdigheterna följer med, äldre sparningar får dem ur det de gjort
{
  const g = fresh(1991);
  g.career.sxp.bygg = 44; g.career.skills.bygg = 3; g.save();
  const g2 = new Game(shop, { slot: 1991 });
  ok(g2.career.sxp.bygg === 44 && g2.career.skills.bygg === 3, 'sparning: karriären laddas tillbaka');
  const d = JSON.parse(localStorage.getItem(g.saveKey)); delete d.career; d.stats.served = 50; d.stats.konsolRep = 4; localStorage.setItem(g.saveKey, JSON.stringify(d));
  const g3 = new Game(shop, { slot: 1991 });
  ok(g3.career.skills.bygg === 4 && g3.career.skills.konsol === 2 && g3.career.skills.fel === 3, `äldre sparning utan karriär: nivåer ur statistiken (${JSON.stringify(g3.career.skills)})`);
  ok(d.v === 7, 'sparversionen är fortfarande 7');
}

// ---------- 2. Streak och dagens belöning ----------
{
  mem._ = {};
  const g = fresh(1991);
  const d1 = '2026-12-01';
  let r = KA.raknaDag(d1);
  ok(r.dagar === 1 && r.ny, 'dag 1: streak 1');
  ok(!KA.raknaDag(d1).ny, 'samma dag räknas inte två gånger');
  ok(KA.raknaDag('2026-12-02').dagar === 2, 'dag 2: streak 2');
  r = KA.raknaDag('2026-12-03');
  ok(r.dagar === 3 && r.firande === 3, 'dag 3: streak 3 och firande');
  // missad dag (4 dec): frysskyddet tar den
  ok(KA.streakNu('2026-12-05') === 3, 'missad dag: streaken lever (frysskydd redo)');
  r = KA.raknaDag('2026-12-05');
  ok(r.dagar === 4 && r.frys, `frysskyddet användes: streak ${r.dagar}`);
  ok(!KA.frysTillganglig('2026-12-07') && KA.frysTillganglig('2026-12-12'), 'frysskyddet räcker en dag per vecka');
  // ny missad dag samma vecka: streaken börjar om
  ok(KA.streakNu('2026-12-07') === 0, 'andra missade dagen samma vecka: streaken är bruten');
  r = KA.raknaDag('2026-12-07');
  ok(r.dagar === 1 && !r.frys, 'streaken börjar om på 1');
  ok(KA.streakBasta() === 4, 'bästa streaken sparas');
  ok(KA.streakBonus(1) === 0 && Math.abs(KA.streakBonus(5) - 0.4) < 1e-9 && KA.streakBonus(30) === 1, 'bonus +10 %/dag, högst +100 %');
  // dagens belöning
  mem._ = {};
  const money0 = g.money, L = KA.gavaLage(g, d1);
  ok(L.vantar && L.nasta === 0 && L.kort.length === 7, 'gåvan väntar: kort 1 av 7');
  let gv = KA.oppnaGava(g, d1);
  ok(gv && gv.belopp > 0 && g.money === money0 + gv.belopp && gv.belopp === L.kort[0].belopp, `dag 1: +${gv?.belopp} kr`);
  ok(KA.oppnaGava(g, d1) === null && !KA.gavaKlar(d1), 'samma dag: ingen gåva till');
  const beloppD2 = KA.gavaLage(g, '2026-12-02').kort[1].belopp;
  gv = KA.oppnaGava(g, '2026-12-02');
  ok(gv.i === 1 && gv.belopp === beloppD2 && beloppD2 > Math.round(900 * g.priceIdx / 50) * 50, `dag 2 med streakbonus (+10 %): ${gv.belopp} kr`);
  // missad dag: serien fortsätter, bara bonusen börjar om (3 och 4 dec missade, frysskydd tar bara en)
  gv = KA.oppnaGava(g, '2026-12-05');
  ok(gv.i === 2 && KA.streakNu('2026-12-05') === 1, 'två missade dagar: kort 3 kommer ändå, streaken börjar om');
  KA.oppnaGava(g, '2026-12-06');
  const deliv0 = g.deliveries.length;
  gv = KA.oppnaGava(g, '2026-12-07');
  ok(gv.i === 4 && gv.items && Object.keys(gv.items).length >= 1 && g.deliveries.length === deliv0 + 1 && g.deliveries.at(-1).gift, `dag 5: mysterielåda vid dörren (${Object.keys(gv.items || {}).length} sorters delar)`);
  ok(Object.keys(gv.items).every((id) => g.onSale(shop.part[id])), 'lådan har bara delar som säljs i år');
  const st0 = g.stats.stars;
  gv = KA.oppnaGava(g, '2026-12-08');
  ok(gv.i === 5 && g.stats.stars === st0 + 6, 'dag 6: +6 stjärnor (+1 rykte)');
  gv = KA.oppnaGava(g, '2026-12-09');
  ok(gv.i === 6 && gv.part && shop.part[gv.part].cat.match(/gpu|cpu/) && g.stats.stars === st0 + 18, `dag 7: museipjäsen ${shop.part[gv.part]?.name}`);
  gv = KA.oppnaGava(g, '2026-12-10');
  ok(gv.i === 0, 'efter dag 7 börjar korten om på dag 1');
  // firandet
  const m1 = g.money;
  const kr = KA.firaStreak(g, 7, '2026-12-10');
  ok(kr > 0 && g.money === m1 + kr && KA.firaStreak(g, 7, '2026-12-10') === 0, `firande vid 7 dagar: +${kr} kr, en gång`);
  // co-op-klient får inget
  const mir = new Game(shop, { mirror: true, startYear: 1991 }); mir.career = g.career;
  ok(KA.oppnaGava(mir, '2026-12-11') === null, 'i en kompis butik tas gåvan inte emot');
}

// ---------- 3. Uppdrag ----------
{
  mem._ = {};
  const g = fresh(1991), d = '2026-12-14';
  const u = KA.dagensUppdrag(g, d);
  ok(u.list.length === 3 && new Set(u.list.map((x) => x.id)).size === 3, `tre olika uppdrag: ${u.list.map((x) => x.id).join(', ')}`);
  ok(u.vecka && u.vecka.n > 0, `veckans uppdrag: ${u.vecka?.text}`);
  ok(JSON.stringify(KA.dagensUppdrag(g, d).list.map((x) => x.id)) === JSON.stringify(u.list.map((x) => x.id)), 'samma dag: samma uppdrag');
  ok(!u.list.some((x) => x.id === 'konsol'), 'utan konsolbänk: inget konsoluppdrag');
  // alla dagar en månad: konsol bara med bänk
  g.fit.items.konsolbank = 1;
  let medKonsol = 0;
  for (let i = 0; i < 40; i++) { mem._ = {}; if (KA.dagensUppdrag(g, KA.plusDagar('2027-01-01', i)).list.some((x) => x.id === 'konsol')) medKonsol++; }
  ok(medKonsol > 0, `med konsolbänk kommer konsoluppdrag (${medKonsol} av 40 dagar)`);
  // progress: tvinga fram kända uppdrag
  mem._ = {};
  KA.dagensUppdrag(g, d);
  const p = JSON.parse(mem.get('pixelverkstan_karriar'));
  p.uppdrag.list = [{ id: 'bygg', n: 3, har: 0, tagen: false }, { id: 'nojd', n: 3, har: 0, tagen: false }, { id: 'konsol', n: 1, har: 0, tagen: false }];
  p.vecka = { nr: KA.veckaAv(d), id: 'v_kunder', n: 3, har: 0, tagen: false };
  mem.set('pixelverkstan_karriar', JSON.stringify(p));
  const done = [];
  const real = KA.datumAv;
  const step = (ev) => done.push(...KA.uppdragFramsteg(g, ev, d));
  step({ typ: 'betalt', kind: 'bygg', stars: 3, total: 4000 });
  step({ typ: 'betalt', kind: 'bygg', stars: 2, total: 4000 });   // bryter raden
  step({ typ: 'betalt', kind: 'bygg', stars: 3, total: 4000 });
  let v = KA.dagensUppdrag(g, d);
  ok(v.list.find((x) => x.id === 'bygg').klar && done.includes('bygg'), 'Bygg 3 datorer: klart efter tre byggen');
  ok(v.list.find((x) => x.id === 'nojd').har === 1, `3 nöjda i rad: en tvåstjärnig bryter raden (${v.list.find((x) => x.id === 'nojd').har})`);
  ok(v.vecka.klar && done.includes('v_kunder'), 'veckans uppdrag räknas också');
  step({ typ: 'betalt', kind: 'konsol', stars: 3, total: 1000 });
  step({ typ: 'betalt', kind: 'fel', stars: 3, total: 1000 });
  v = KA.dagensUppdrag(g, d);
  ok(v.list.find((x) => x.id === 'nojd').klar && v.list.find((x) => x.id === 'konsol').klar, 'nöjda i rad och konsolen klara');
  ok(KA.uppdragVantar(g, d), 'prick: belöning väntar');
  const m0 = g.money, r = KA.hamtaUppdrag(g, 'bygg', d);
  ok(r && g.money === m0 + r.belopp && r.belopp > 0, `hämta: +${r?.belopp} kr`);
  ok(KA.hamtaUppdrag(g, 'bygg', d) === null, 'hämtas bara en gång');
  const s0 = g.stats.stars, rv = KA.hamtaUppdrag(g, 'vecka', d);
  ok(rv && rv.belopp > r.belopp && g.stats.stars === s0 + 6, `veckans: +${rv?.belopp} kr och +6 ⭐`);
  ok(KA.hamtaUppdrag(g, 'laga', d) === null, 'ett uppdrag man inte har går inte att hämta');
  // ny dag: nya uppdrag
  const nya = KA.dagensUppdrag(g, KA.plusDagar(d, 1));
  ok(nya.list.every((x) => x.har === 0 && !x.tagen), 'ny dag: nya uppdrag från noll');
  ok(KA.veckaAv('2026-12-14') === '2026-W51' && KA.veckaAv('2027-01-03') === '2026-W53' && KA.veckaAv('2027-01-04') === '2027-W01', 'ISO-veckor');
  // lådor räknas via game 'unpacked' (kopplas i ui-karriar) – här direkt
  mem._ = {}; KA.dagensUppdrag(g, d);
  const q = JSON.parse(mem.get('pixelverkstan_karriar')); q.uppdrag.list[0] = { id: 'lada', n: 2, har: 0, tagen: false }; mem.set('pixelverkstan_karriar', JSON.stringify(q));
  KA.uppdragFramsteg(g, { typ: 'lada' }, d); const dd = KA.uppdragFramsteg(g, { typ: 'lada' }, d);
  ok(dd.includes('lada'), 'Packa upp 2 lådor');
}

// ---------- 4. Medan du var borta ----------
{
  const g = fresh(1995);
  const now = Date.UTC(2026, 11, 13, 12);
  ok(KA.bortaBerakna(g, now, now - 9 * 60000) === null, 'under 10 minuter: inget');
  ok(KA.bortaBerakna(g, now, now - 3 * 3600000) === null, 'ingen personal, inga modeller: ingen ruta');
  g.staff = [{ id: 1, role: 'tekniker', lon: 4000, stats: { bygg: 3, service: 2, salj: 1 } }, { id: 2, role: 'saljare', lon: 3000, stats: { bygg: 1, service: 1, salj: 4 } }];
  const m0 = g.money;
  let r = KA.bortaBerakna(g, now, now - 30 * 3600000);
  ok(r && r.tak === 2 && r.h === 2 && r.capped, `Källarhålan: taket 2 h (borta 30 h) – ${JSON.stringify({ tak: r?.tak, h: r?.h })}`);
  ok(r.staffKr === Math.round((4000 * 2.5 + 3000 * 1.5) * 2 / 10) * 10 && g.money === m0 + r.staffKr, `personalen: +${r.staffKr} kr`);
  ok(r.next && r.next.name === 'Gatuplan' && r.next.h === 3, 'rutan visar att nästa lokal höjer taket');
  g.fit.items.lokal2 = 1; g.fit.items.lokal3 = 1;
  r = KA.bortaBerakna(g, now, now - 30 * 3600000);
  ok(r.tak === 4 && r.staffKr === Math.round((4000 * 2.5 + 3000 * 1.5) * 4 / 10) * 10, `Kvartersbutiken: taket 4 h (+${r.staffKr} kr)`);
  r = KA.bortaBerakna(g, now, now - 60 * 60000);
  ok(r.h === 1 && !r.capped, 'en timme borta: en timme räknas');
  ok(KA.bortaTak(g, 6) === 12 && KA.bortaTak(g, 8) === 16, 'taket per lokal (och fler lokaler efter Megastore)');
  // postorder: delarna dras ur lagret, åren står still
  const parts = shop.parts.filter((p) => g.onSale(p) && ['case', 'mb', 'cpu', 'ram', 'storage', 'psu', 'gpu'].includes(p.cat));
  const pick = ['case', 'mb', 'cpu', 'ram', 'storage', 'psu', 'gpu'].map((c) => parts.find((p) => p.cat === c).id);
  for (const id of pick) g.stock[id] = 5;
  g.models = [{ id: 1, name: 'Testa 1', state: 'sale', use: shop.models.USES[0].id, aud: shop.models.AUDS[0].id, year: g.year, parts: pick, price: 9000, hype: 1, sold: 0, earned: 0, lost: 0, review: { total: 30 } }];
  g.staff = [];
  const xp0 = g.xp;
  r = KA.bortaBerakna(g, now, now - 4 * 3600000);
  ok(r && r.postN > 0 && r.postN <= 5 && r.postKr > 0 && g.stock[pick[0]] === 5 - r.postN, `postorder: ${r?.postN} sålda (lagret räcker till 5), +${r?.postKr} kr`);
  ok(g.xp === xp0, 'åren går inte medan man är borta');
  ok(g._seenAtLoad === now && KA.bortaBerakna(g, now) === null, 'senast sedd flyttas fram (inget räknas två gånger)');
  const mir = new Game(shop, { mirror: true, startYear: 1991 }); mir.staff = g.staff; mir.career = g.career;
  ok(KA.bortaBerakna(mir, now, now - 3600000 * 5) === null, 'co-op-klienten räknar inget');
}

// ---------- 5. Nästa mål, glada ögonblick, lokalstegen, tidslinjen, startåren ----------
{
  mem._ = {};
  const g = fresh(1991);
  const goals = KA.nastaMal(g, { idag: '2026-12-14' });
  ok(goals.length >= 4 && goals.every((x, i) => i === 0 || goals[i - 1].frac >= x.frac), `nästa mål sorterade (${goals.length}): ${goals[0].text}`);
  ok(goals.some((x) => x.bana === 'tid' && /XP till 1992/.test(x.text)) && goals.some((x) => x.bana === 'brev' && /Datorbygge/.test(x.text)) && goals.some((x) => x.bana === 'lokal'), 'år, färdighet och lokal finns med');
  ok(!goals.some((x) => /Konsolreparation/.test(x.text)), 'ingen konsolbänk: Konsolreparation är inget mål än');
  ok(goals.find((x) => x.bana === 'brev').text === '≈3 byggen till nivå 2 i Datorbygge', `texten: ${goals.find((x) => x.bana === 'brev').text}`);
  const ev = [];
  g.on((t, d) => ev.push([t, d]));
  KA.kollaGlad(g);   // sätter utgångsläget
  ok(!ev.some(([t]) => t === 'glad'), 'första kollen firar inget');
  g.fit.items.lokal2 = 1;
  KA.kollaGlad(g);
  ok(ev.some(([t, d]) => t === 'glad' && d.orsak === 'lokal') && ev.some(([t, d]) => t === 'karriar' && d.typ === 'lokal' && /Gatuplan/.test(d.title)), 'ny lokal: glatt ögonblick + belöningsruta');
  ev.length = 0; KA.kollaGlad(g);
  ok(!ev.length, 'samma lokal firas inte igen');
  const rid = Object.keys(g.city.r)[0]; g.city.r[rid].passed = true; g.city.r[rid].passedYear = 1991;
  KA.kollaGlad(g);
  ok(ev.some(([t, d]) => t === 'glad' && d.orsak === 'omsprungen'), 'omsprungen konkurrent: glatt ögonblick');
  g.xp = 30 * 20; ev.length = 0; KA.kollaGlad(g);
  ok(ev.some(([t, d]) => t === 'glad' && d.orsak === 'niva'), `ny butiksnivå (${g.level}): glatt ögonblick`);
  // nytt år ger levelup → ui-karriar gör glad 'nytt_ar' (webbläsartestet prövar)
  const st = KA.lokalStege(g);
  ok(st.length === 9 && st[1].status === 'nu' && st[2].status === 'nasta' && st[5].status === 'last' && st[8].status === 'last' && st[0].status === 'klar', `lokalstegen: ${st.map((l) => l.status).join(',')}`);
  ok(st[2].cost === shop.fit.priceFor(shop.fit.ITEMS.find((i) => i.id === 'lokal3').cost, g.year) && st[5].borta === 12 && st[4].arcade, 'pris, tak och arkadrum');
  const s92 = KA.slapps(g, 1992);
  ok(s92.parts.length >= 4 && s92.parts[0].year === 1992 && s92.consoles.some((p) => /Super Nintendo|SNES/i.test(p.name)), `släpps 1992: ${s92.parts.length} delar, ${s92.consoles.map((p) => p.name).join(', ')}`);
  ok(KA.slapps(g, 1995).os.includes('Windows 95') && KA.slapps(g, 1993).events.some((e) => /DOOM/.test(e.title)), 'Windows 95 och DOOM på tidslinjen');
  ok(JSON.stringify(KA.startarUpplasta(shop.startYears)) === JSON.stringify(shop.startYears.map((y) => y.year)), 'webben: alla startår öppna');
  KA.laasUppAllaStartar(false);
  ok(JSON.stringify(KA.startarUpplasta(shop.startYears)) === '[1983]', 'utan köpet: bara 1983');
  KA.laasUppAllaStartar(true);
  ok(KA.startarUpplasta(shop.startYears).length === shop.startYears.length, 'köpet låser upp alla');
}
// restaurangen har ingen karriär
{
  const R = (await import('../js/shops/restaurang/index.js')).default;
  if (R.init) await R.init();
  const g = new Game(R, { fresh: true, startYear: 1975, slot: 1975 });
  ok(!KA.harKarriar(g) && g.careerTierCap === 5 && KA.nastaMal(g).length === 0, 'Hamburgerbaren: ingen karriär, inga spärrar');
}

console.log(`\nkarriar.mjs: ${oks} OK, ${fails} fel`);
process.exit(fails ? 1 : 0);

// Konsolreparation i Node: varje fel går att laga, reservdelarna finns att köpa de år felet
// förekommer, varje konsol har fel (och ett lätt fel varje år den kommer in), beställningar
// 1983–LAST_YEAR (2036) och att byggoperationerna tål att köras två gånger (co-op).
// node tools/konsolrep.mjs
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const K = await import('../js/shops/dator/konsolrep.js');
const { applyBuildOp, serializeBuild, deserializeBuild, starsFor } = await import('../js/core/build-ops.js');
const { ITEMS } = await import('../js/shops/dator/upgrades.js');
const { LAST_YEAR } = await import('../js/shops/dator/parts/canon.js');
await shop.init();

let bad = 0, checks = 0;
const fail = (...a) => { console.log('FEL', ...a); bad++; };
const ok = (cond, ...a) => { checks++; if (!cond) fail(...a); };
const items = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

// ---- data ----
ok(K.KFAULTS.length >= 25, 'för få fel', K.KFAULTS.length);
const ids = new Set();
for (const f of K.KFAULTS) {
  ok(!ids.has(f.id), 'dubblett', f.id); ids.add(f.id);
  ok(f.diff >= 1 && f.diff <= 5, f.id, 'svårighet utanför 1–5');
  ok(K.SPOTS[f.spot], f.id, 'okänd del', f.spot);
  ok(['lupp', 'multi'].includes(f.tool), f.id, 'okänt verktyg', f.tool);
  ok(f.say?.length && f.clue && f.cause && f.todo && f.tv, f.id, 'texter saknas');
  ok(f.fix?.length, f.id, 'ingen lagning');
  for (const shape of f.cons) {
    const k = K.KONSOL[shape];
    ok(k, f.id, 'okänd konsol', shape);
    if (!k) continue;
    const [a, b] = K.repairWindow(k);
    ok(Math.max(a, f.from) <= b, f.id, shape, `förekommer aldrig (från ${f.from}, konsolen ${a}–${b})`);
    ok(K.spotsOf(shape).includes(f.spot), f.id, shape, 'delen syns inte på kortet');
  }
  for (const opt of f.fix) for (const s of opt) {
    ok(['clean', 'replace', 'solder', 'reflow', 'reseat'].includes(s.a), f.id, 'okänd åtgärd', s.a);
    if (s.a === 'replace') {
      const p = K.RESERVDEL[s.part];
      ok(p, f.id, 'okänd reservdel', s.part);
      if (!p) continue;
      // delen ska gå att köpa varje år felet kan komma in
      for (const shape of f.cons) { const k = K.KONSOL[shape], [a, b] = K.repairWindow(k); const first = Math.max(a, f.from); ok(p.year <= first && p.until >= b, f.id, shape, `${p.id} finns ${p.year}–${p.until}, felet ${first}–${b}`); }
      ok(shop.part[p.id] && shop.part[p.id].cat === 'reservdel', p.id, 'inte i databasen');
    }
    const t = K.FIX_TOOLS[s.a];
    if (t?.item) { ok(items[t.item], f.id, 'verktyget finns inte i butiken', t.item); ok(items[t.item].year <= f.from, f.id, `${t.item} finns först ${items[t.item].year}`); }
  }
}
// varje konsolfamilj har fel, och varje år den kommer in finns ett lätt fel (nivå ≤ 2 = startnivån)
const fams = {};
for (const k of Object.values(K.KONSOL)) {
  const shape = k.look.shape, fs = K.KFAULTS.filter((f) => f.cons.includes(shape));
  ok(fs.length, shape, 'inga fel');
  ok(K.CONSOLE[shape], shape, 'ingen skruv/kort-info');
  fams[k.maker] = (fams[k.maker] || 0) + fs.length;
  const [a, b] = K.repairWindow(k);
  for (let y = a; y <= b; y++) ok(K.faultsFor(shape, y, 2).length, shape, y, 'inget fel med svårighet ≤ 2');
  const tool = K.screwToolOf(shape);
  if (tool.item) ok(items[tool.item] && items[tool.item].year <= a, shape, `${tool.item} finns inte ${a}`);
}
// reservdelar som inget fel använder
const used = new Set(K.KFAULTS.flatMap((f) => f.fix.flat().filter((s) => s.part).map((s) => s.part)));
for (const p of K.RESERVDELAR) ok(used.has(p.id), p.id, 'används inte av något fel');
ok(shop.cats.reservdel && shop.catOrder.includes('reservdel'), 'kategorin reservdel saknas hos grossisten');

// ---- varje fel lagas (alla alternativ), och fel åtgärd kostar ----
const mkGame = (y, has = {}) => ({ year: y, shop, fit: { items: has }, stockFree: () => 9, takeStock: () => true, emit() {} });
const all = { konsolbank: 1, gamebit: 1, triwing: 1, torx: 1, varmluft: 1 };
let lagade = 0;
for (const f of K.KFAULTS) for (const shape of f.cons) for (const [oi, opt] of f.fix.entries()) {
  const k = K.KONSOL[shape], y = Math.max(k.year, f.from);
  const o = K.consoleRepairOrder(mkGame(y, all), ['Test'], { console: shape, fault: f.id, level: 5 });
  if (!o) { fail(f.id, shape, y, 'ingen beställning'); continue; }
  o.id = 1;
  const b = K.makeConsoleBuild(o), op = (x) => applyBuildOp(shop, o, { t: 'kon', ...x });
  o.build = b;
  ok(K.konStage(o, b.kon) === 'test', f.id, 'börjar inte med test');
  op({ a: 'test', n: 1 }); op({ a: 'test', n: 1 });   // samma test två gånger (co-op) räknas en gång
  ok(b.kon.tests === 1 && b.kon.lastTest === f.tv, f.id, shape, 'testet visar inte symtomet', b.kon.lastTest);
  op({ a: 'lid', on: false });
  ok(b.kon.lid, f.id, 'locket gick av med skruvarna i');
  b.kon.screws.forEach((_, i) => op({ a: 'screw', i, v: false }));
  op({ a: 'lid', on: false });
  ok(!b.kon.lid && K.konStage(o, b.kon) === 'look', f.id, 'kom inte till letandet');
  op({ a: 'look', spot: f.spot, tool: f.tool === 'lupp' ? 'multi' : 'lupp' });
  ok(!b.kon.found, f.id, 'fel verktyg hittade felet');
  op({ a: 'look', spot: f.spot, tool: f.tool });
  ok(b.kon.found, f.id, 'rätt verktyg hittade inte felet');
  // en fel åtgärd (rengör en annan del) kostar tid och syns som felgrepp
  const other = K.spotsOf(shape).find((s) => s !== f.spot);
  const t0 = b.time;
  op({ a: 'fix', act: 'clean', spot: other, key: 'w1' }); op({ a: 'fix', act: 'clean', spot: other, key: 'w1' });
  ok(b.kon.wrong.length === 1 && b.time === t0 + K.WRONG_TIME, f.id, 'felgreppet räknades fel', b.kon.wrong.length);
  for (const [i, s] of opt.entries()) { op({ a: 'fix', act: s.a, spot: s.spot, ...(s.part ? { part: s.part } : {}), key: 'k' + i }); }
  ok(K.konFixed(o, b.kon), f.id, shape, 'alternativ', oi, 'lagade inte felet');
  ok(K.konStage(o, b.kon) === 'lidOn', f.id, 'nästa steg är inte locket');
  op({ a: 'test', n: 2 });
  ok(!b.kon.ok, f.id, 'gick att testa öppen');
  op({ a: 'lid', on: true });
  b.kon.screws.forEach((_, i) => op({ a: 'screw', i, v: true }));
  ok(K.konStage(o, b.kon) === 'retest', f.id, 'kom inte till omtestet');
  // co-op: hela bygget skickas till en kompis och tillbaka
  const copy = deserializeBuild(JSON.parse(JSON.stringify(serializeBuild(b))), shop);
  ok(JSON.stringify(copy.kon) === JSON.stringify(b.kon), f.id, 'kon följer inte med serializeBuild');
  op({ a: 'test', n: 3 });
  ok(b.kon.ok && b.kon.lastTest === 'ok' && K.konStage(o, b.kon) === 'done', f.id, shape, 'fungerar inte efter lagningen');
  ok(starsFor(o, b.kon.wrong.map(() => 'x')) <= 2, f.id, 'felgreppet kostade ingen stjärna');
  ok(shop.priceFor(o, {}) > 0 && shop.xpFor(o) > 0 && shop.feeFor(o) === shop.priceFor(o, {}), f.id, 'pris/XP');
  lagade++;
}

// ---- beställningar år för år ----
const perYear = [];
for (let y = 1983; y <= LAST_YEAR; y++) {
  const g = mkGame(y, { konsolbank: 1 });
  let n = 0;
  for (let i = 0; i < 30; i++) {
    const o = K.consoleRepairOrder(g, ['Test']);
    if (!o) { fail(y, 'ingen konsolreparation'); break; }
    const k = K.KONSOL[o.consoleRepair.console], f = K.KFAULT[o.consoleRepair.fault], [a, b] = K.repairWindow(k);
    ok(y >= a && y <= b, y, k.name, 'konsolen är inte tidsenlig');
    ok(y >= f.from && f.cons.includes(k.look.shape), y, f.id, 'felet passar inte');
    ok(f.diff <= 2, y, f.id, 'svårare än startnivån');
    ok(o.items[0].part === k.id && o.items[0].own, y, 'konsolen är inte kundens');
    n++;
  }
  perYear.push(n);
  // nivå 5 släpper in de svåra
  const hard = K.faultsFor('xbox360', 2008, 5).some((f) => f.diff >= 3);
  if (y === 2008) ok(hard, 'röda ringen saknas på nivå 5');
}
// nivån läses från spelet (Karriären), annars 2
ok(K.consoleRepairLevel({}) === 2 && K.consoleRepairLevel({ career: { skills: { konsol: 4 } } }) === 4, 'consoleRepairLevel');
// utan konsolbänk går den inte att ta emot (efterfrågantavlan) och kommer sällan
const o1 = K.consoleRepairOrder(mkGame(1995, {}), ['Test'], { console: 'snes' });
ok(K.consoleNeeds(mkGame(1995, {}), o1) && K.consoleNeeds(mkGame(1995, { konsolbank: 1 }), o1) && !K.consoleNeeds(mkGame(1995, { konsolbank: 1, gamebit: 1 }), o1), 'krav: konsolbänk + Gamebit för SNES');
ok(K.consoleRepairChance(mkGame(1995, {})) < 0.05 && K.consoleRepairChance(mkGame(1995, { konsolbank: 1 })) > 0.15, 'sannolikheten');
// personalen: tar bara jobbet när delen finns
const o2 = K.consoleRepairOrder(mkGame(1990, { konsolbank: 1 }), ['T'], { console: 'nes', fault: 'nes72', level: 5 });
ok(!K.staffOption({ ...mkGame(1990, { konsolbank: 1 }), stockFree: () => 0 }, o2) && K.staffOption(mkGame(1990, { konsolbank: 1 }), o2), 'teknikern och reservdelen');

console.log(`Fel: ${K.KFAULTS.length} · reservdelar: ${K.RESERVDELAR.length} · konsoler: ${Object.keys(K.KONSOL).length} · tillverkare: ${JSON.stringify(fams)}`);
console.log(`Lagade (fel × konsol × alternativ): ${lagade} · beställningar per år: ${perYear.reduce((s, n) => s + n, 0)} · kontroller: ${checks} · fel: ${bad}`);
process.exit(bad ? 1 : 0);

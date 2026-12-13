// Större affär: lokal 7–9 (Varuhuset, Kedjan, Imperiet) och filialerna (core/kedja.js).
//   node tools/storre-affar.mjs [url]   (url = http://localhost:8793/index.html; "-" hoppar över webbläsaren)
// Node: lokalerna går att köpa i ordning med sina krav (personal, butikschef, filialer), fler platser, jobb och
// anställda, filialerna drar in pengar och tar marknadsandel, taket per lokal, sparning och äldre sparningar,
// «medan du var borta» och Karriärens lokalstege. Webbläsaren: golvet i lokal 7–9 ritas, alla väntplatser går att
// nå, Karriärens Lokal-flik och Staden med filialer, och golvets tid per bildruta i Imperiet på telefonstorlek.
// Skärmdumpar tools/out/storre-*.png.
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const { Game } = await import('../js/core/game.js');
const F = await import('../js/shops/dator/upgrades.js');
const KE = await import('../js/core/kedja.js');
const KA = await import('../js/core/karriar.js');
const S = await import('../js/core/staff.js');
const { playerPull, cityShares } = await import('../js/core/rival.js');
const { PLANS, SLOT_SIZES } = await import('../js/core/floor-plans.js');
await shop.init();

let fails = 0, oks = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const fresh = (y = 2000) => { localStorage._ = {}; const g = new Game(shop, { fresh: true, startYear: y, slot: y }); g.tutorialStep = 99; return g; };
const anstall = (g, role = 'saljare', level = 1) => { const s = { ...S.makeCandidate(g, role), level, energy: 100, mood: 90 }; g.staff.push(s); return s; };

// ---------- 1. planlösningarna ----------
for (const n of [7, 8, 9]) {
  const p = PLANS[n];
  ok(p && p.slots.length === F.SLOTS_PER_LOKAL[n], `${F.LOKAL_NAME[n]}: ${p.slots.length} platser (${F.SLOTS_PER_LOKAL[n]})`);
  ok(p.slots.every((s) => s.size === SLOT_SIZES[s.i]), `${F.LOKAL_NAME[n]}: storlekarna stämmer`);
  ok(new Set(p.slots.map((s) => s.i)).size === p.slots.length, `${F.LOKAL_NAME[n]}: inga dubbla platser`);
}
ok(F.LOKAL_MAX === 9 && F.LOKAL_NAME[9] === 'Imperiet', 'nio lokaler');

// ---------- 2. köpa lokalerna i ordning ----------
const g = fresh(2000);
g.money = 5e7;
for (let n = 2; n <= 6; n++) ok(g.buyItem('lokal' + n), `köpt ${F.LOKAL_NAME[n]}`);
ok(g.lokal === 6, 'Megastore');
ok(!g.buyItem('lokal7'), `Varuhuset utan personal: ${F.kravFor(F.itemInfo('lokal7'), g.kravCtx())}`);
for (let i = 0; i < 4; i++) anstall(g, i % 2 ? 'tekniker' : 'saljare');
ok(g.buyItem('lokal7') && g.lokal === 7, 'Varuhuset köpt med fyra anställda');
ok(g.maxOrders === 5 && S.maxStaff(g) === 8, `Varuhuset: ${g.maxOrders} jobb samtidigt, ${S.maxStaff(g)} anställda`);
ok(!g.buyItem('lokal8'), `Kedjan utan butikschef: ${F.kravFor(F.itemInfo('lokal8'), g.kravCtx())}`);
g.staff[0].level = 2;
ok(g.buyItem('lokal8') && g.lokal === 8, 'Kedjan köpt när en anställd nått nivå 2');
ok(KE.filialMax(g) === 3, 'Kedjan rymmer tre filialer');
ok(!g.buyItem('lokal9'), `Imperiet utan filialer: ${F.kravFor(F.itemInfo('lokal9'), g.kravCtx())}`);

// ---------- 3. filialerna ----------
const pull0 = playerPull(g).total, share0 = cityShares(g).me.share;
const money0 = g.money, staff0 = g.staff.length;
const chef = g.staff[0];
ok(KE.openFilial(g, chef.id), 'första filialen öppnad');
ok(g.staff.length === staff0 - 1 && g.filialer[0].chef.name === chef.name, `${chef.name} flyttade ut som butikschef`);
ok(money0 - g.money === KE.filialCost(g), `filialen kostade ${KE.filialCost(g)} kr`);
ok(!KE.openFilial(g, g.staff[0].id), `utan fler chefer: «${KE.kanOppna(g)}»`);
g.staff[0].level = 2; g.staff[1].level = 3;
ok(KE.openFilial(g, g.staff[0].id) && KE.openFilial(g, g.staff[0].id), 'filial två och tre');
ok(KE.filialer(g).length === 3 && new Set(g.filialer.map((f) => f.plats)).size === 3, `tre filialer på olika platser (${g.filialer.map((f) => f.plats).join(', ')})`);
anstall(g, 'saljare', 2);
ok(!KE.openFilial(g, g.staff.at(-1).id), `Kedjan är full: «${KE.kanOppna(g)}»`);
const pull1 = playerPull(g);
ok(Math.abs(pull1.parts.filialer - 3 * KE.PULL_PER_FILIAL) < 1e-9 && pull1.total > pull0, `dragningskraft +${pull1.parts.filialer.toFixed(2)} (${pull0.toFixed(2)} → ${pull1.total.toFixed(2)})`);
const share1 = cityShares(g).me.share;
ok(share1 > share0, `marknadsandelen växte ${Math.round(share0 * 100)} % → ${Math.round(share1 * 100)} %`);
const m1 = g.money, net = KE.kedjaTick(g);
ok(net > 0 && g.money - m1 === net, `filialerna drog in ${net} kr den här månaden (${g.filialer.map((f) => KE.filialNetto(g, f)).join(' + ')})`);
{ const m2 = g.money; g.feeTick(); ok(g.money - m2 >= net - g.monthlyFees() - 1, 'feeTick betalar ut filialernas månad'); }
ok(g.buyItem('lokal9') && g.lokal === 9, 'Imperiet köpt med filialer');
ok(KE.filialMax(g) === 6 && g.maxOrders === 7 && S.maxStaff(g) === 12, `Imperiet: 6 filialer, ${g.maxOrders} jobb, ${S.maxStaff(g)} anställda`);
ok(F.kravFor(F.itemInfo('egenserie'), g.kravCtx()) === '', 'egen märkesserie går att köpa i Imperiet (efter grossistavtalet)');
// lokalstegen i Karriären
const st = KA.lokalStege(g);
ok(st.length === 9 && st[8].status === 'nu' && st[7].filialer === 3 && st[8].filialer === 6, `Karriärens lokalstege: ${st.map((l) => `${l.n}.${l.name}:${l.status}`).join(' ')}`);
{ const g2 = fresh(2000); g2.money = 5e7; for (let n = 2; n <= 6; n++) g2.buyItem('lokal' + n); const l7 = KA.lokalStege(g2)[6]; ok(l7.status === 'nasta' && /anställda/.test(l7.krav) && !l7.afford, `nästa steg visar kravet: «${l7.krav}»`); }
// medan du var borta: filialerna räknas
{ const before = g.money; g._seenAtLoad = Date.now() - 3 * 3600e3; const r = KA.bortaBerakna(g, Date.now()); ok(r && r.staffKr > 0 && g.money > before, `medan du var borta: +${r?.total} kr (personal + filialer)`); }
// sparning
g.save();
const g3 = new Game(shop, { startYear: 2000, slot: 2000 });
ok(g3.lokal === 9 && g3.filialer.length === 3 && g3.filialer[0].chef.name === g.filialer[0].chef.name, 'filialerna sparas och laddas');
{ const d = JSON.parse(localStorage.getItem('pixelverkstan_dator_2000')); delete d.filialer; localStorage.setItem('pixelverkstan_dator_2000', JSON.stringify(d)); const g4 = new Game(shop, { startYear: 2000, slot: 2000 }); ok(Array.isArray(g4.filialer) && g4.filialer.length === 0, 'äldre sparning utan filialer laddas'); }
// stäng en filial: chefen kommer tillbaka om det finns plats
{ const n0 = g.staff.length, id = g.filialer[0].id; ok(KE.closeFilial(g, id) && g.filialer.length === 2 && g.staff.length === n0 + 1, 'stängd filial: chefen tillbaka i huvudbutiken'); }
console.log(`\nNode: ${oks} OK, ${fails} FEL`);

// ---------- 4. webbläsaren ----------
const URL = process.argv[2] || 'http://localhost:8793/index.html';
if (URL !== '-') {
  const { createRequire } = await import('module');
  const fs = await import('fs');
  const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
  const { chromium } = require('playwright');
  const OUT = 'D:/GamesProjects/pixelverkstan/tools/out/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1376, height: 1032 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  await page.click('[data-shop="dator"]'); await page.click('[data-year="1983"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(600);
  await page.addStyleTag({ content: '#toasts{display:none!important} .kar-konfetti{display:none!important}' });
  const quiet = async () => { for (let i = 0; i < 8; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(100); } };
  const floorShot = async (name) => { const d = await page.evaluate(() => document.querySelector('#floor').toDataURL('image/png')); fs.writeFileSync(OUT + name, Buffer.from(d.split(',')[1], 'base64')); };
  await page.evaluate(() => {
    const g = PV.game; g.tutorialStep = 99; g.xp = (2021 - 1983) * 30; g.money = 9e6; g.spawnTimer = 9999;
    for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    g.career.mark = { lokal: 9, niva: 9, passed: 99 };
    for (let n = 2; n <= 6; n++) g.fit.items['lokal' + n] = 1;
    g.fit.items.oemavtal = 1;
    g.emit('fit'); g.emit('change');
  });
  for (const n of [7, 8, 9]) {
    const r = await page.evaluate(async (n) => {
      const g = PV.game; g.fit.items['lokal' + n] = 1; g.emit('fit'); g.emit('change');
      const S = await import('./js/core/staff.js');
      if (n >= 8 && !g.filialer.length) { for (let i = 0; i < 3; i++) { const s = { ...S.makeCandidate(g, 'saljare'), level: 2 }; g.staff.push(s); } const KE = await import('./js/core/kedja.js'); KE.openFilial(g, g.staff[0].id); KE.openFilial(g, g.staff[0].id); }
      await new Promise((res) => setTimeout(res, 700));
      const LY = await import('./js/core/floor-layout.js'), f = PV.floor;
      const bad = [];
      for (const s of LY.SPOTS) { const [tx, ty] = s.via || [s.x, s.y]; const path = LY.route(318, 176, tx, ty); let px = 318, py = 176, reach = true; for (const [x, y] of path) { if (!LY.clear(px, py, x, y)) { reach = false; break; } px = x; py = y; } if (!reach) bad.push(`${s.kind}${s.slot ?? ''}@${s.x},${s.y}`); }
      return { lokal: f.lokal, open: f.openSlots, units: f.unitList.length, bad, door: LY.route(206, 100, 318, 176).length > 0, props: (LY.PLAN.props || []).map((p) => p.kind) };
    }, n);
    ok(r.lokal === n && r.open === [0, 0, 0, 0, 0, 0, 0, 13, 14, 15][n] && r.units === r.open && !r.bad.length && r.door, `golvet i lokal ${n}: ${r.open} platser, prylar ${r.props.join(',')}${r.bad.length ? ' – onåbara: ' + r.bad.join(' ') : ''}`);
    await quiet();
    await floorShot(`storre-lokal-${n}.png`);
  }
  // inred Imperiet: montrar på alla platser och färdiga datorer
  const furnished = await page.evaluate(async () => {
    const g = PV.game, F = g.shop.fit, { SLOT_SIZES } = await import('./js/core/floor-plans.js');
    let n = 0;
    for (let i = 0; i < SLOT_SIZES.length; i++) {
      if (g.fit.slots[i]) continue;
      const opts = F.optionsFor(g.fit, i, SLOT_SIZES[i], g.year);
      const pref = [i === 3 || i === 11 ? 'unit:fardig' : null, i === 4 ? 'unit:tv' : null, i === 6 ? 'unit:spelhylla' : null].filter(Boolean);
      const small = SLOT_SIZES[i] === 'small' ? opts[(i * 7) % opts.length] : null;
      const o = opts.find((x) => pref.includes(x.id)) || small || opts.find((x) => x.kind === 'cat') || opts[0];
      if (o && g.buySlot(i, o.id)) n++;
    }
    for (const p of g.shop.onSale(g.year)) if (g.canSell(p) && Math.random() < 0.25) { g.stock[p.id] = 2; g.shown[p.id] = 2; }
    g.emit('fit'); g.emit('change');
    return n;
  });
  ok(furnished >= 10, `Imperiet inrett: ${furnished} platser`);
  await page.waitForTimeout(900); await quiet();
  await floorShot('storre-lokal-9-inrett.png');
  // Karriären: Lokal-fliken med filialerna
  await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'lokal')); await page.waitForTimeout(500);
  const kar = await page.evaluate(() => { const m = document.querySelector('#modal'); return { text: m?.innerText || '', fasader: m?.querySelectorAll('canvas.kar-fasad').length || 0 }; });
  ok(/Imperiet/.test(kar.text) && /Filialer/.test(kar.text) && kar.fasader === 9, `Karriärens Lokal-flik: 9 fasader och filialerna`);
  await page.evaluate(() => document.querySelector('.kar-filial-rubrik')?.scrollIntoView());
  await page.screenshot({ path: OUT + 'storre-karriar-lokal.png' });
  await page.evaluate(() => document.querySelector('.kar-lokaler')?.scrollIntoView());
  await page.screenshot({ path: OUT + 'storre-karriar-stege.png' });
  await quiet();
  // Staden
  await page.evaluate(async () => { const U = await import('./js/core/ui-staden.js'); U.openCity(PV.game); }); await page.waitForTimeout(500);
  const stad = await page.evaluate(() => document.querySelector('#modal')?.innerText || '');
  ok(/Dina filialer/.test(stad), 'Staden visar filialerna');
  await page.screenshot({ path: OUT + 'storre-staden.png' });
  await quiet();
  // telefon: golvet i Imperiet med kunder, tid per bildruta
  for (const [w, h] of [[812, 375], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(600);
    await page.evaluate(() => { const g = PV.game; g.customers = []; for (let i = 0; i < 9; i++) g.spawn(g.shop.generateOrder(g, ['A', 'B', 'C'])); });
    await page.waitForTimeout(3500);
    const perf = await page.evaluate(() => {
      const f = PV.floor, N = 240; let tu = 0, td = 0;
      for (let i = 0; i < N; i++) { let t0 = performance.now(); f.update(1 / 60); tu += performance.now() - t0; t0 = performance.now(); f.draw(); td += performance.now() - t0; }
      return { update: tu / N, draw: td / N, kunder: PV.game.customers.length };
    });
    console.log(`perf ${w}×${h} Imperiet: update ${perf.update.toFixed(3)} ms, draw ${perf.draw.toFixed(3)} ms, ${perf.kunder} kunder`);
    ok(perf.update + perf.draw < 8, `golvet i Imperiet på ${w}×${h}: ${(perf.update + perf.draw).toFixed(2)} ms per bildruta`);
    await page.screenshot({ path: OUT + `storre-mobil-${w}.png` });
  }
  console.log(errors.length ? errors.join('\n') : 'inga konsolfel');
  ok(!errors.length, 'inga fel i webbläsaren');
  await browser.close();
}
console.log(`\n${fails ? 'FEL' : 'ALLT GRÖNT'}: ${oks} OK, ${fails} FEL`);
process.exit(fails ? 1 : 0);

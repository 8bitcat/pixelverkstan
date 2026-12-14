// Årtiondenas kapitel (shops/dator/artionden.js + core/artionden.js): logiken i Node, sedan webbläsaren.
//   node tools/artionden.mjs [url]   (url = http://localhost:8793/index.html; "-" hoppar över webbläsaren)
// Prövar: ett spel från 1983 klarar varje mål i sitt eget årtionde genom spelets egna vägar (kundbyggen ur
// ordermallarna, försäljning över disk, konsolreparationer, lokaler, konkurrenter i staden, filialer); belöning
// per mål och per kapitel, pokalen, glada ögonblicket och «Nästa mål»; bara det som händer medan kapitlet pågår
// räknas; senare startår markerar tidigare kapitel som «före din tid»; ett missat årtionde stängs; sparningen.
// Webbläsaren: fliken Årtionden, pokalerna i skyltfönstret, kapitelrutan – tools/out/artionden-*.png.
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const { Game } = await import('../js/core/game.js');
const ART = await import('../js/core/artionden.js');
const KE = await import('../js/core/kedja.js');
const KA = await import('../js/core/karriar.js');
const S = await import('../js/core/staff.js');
const { composeBuild, templatesFor, TEMPLATE } = await import('../js/shops/dator/orders.js');
const { consoleRepairOrder } = await import('../js/shops/dator/konsolrep.js');
const { tickCity, cityBoard } = await import('../js/core/rival.js');
const { KAPITEL } = shop.artionden;
await shop.init();

let fails = 0, oks = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const fresh = (y = 1983) => { localStorage._ = {}; const g = new Game(shop, { fresh: true, startYear: y, slot: y }); g.tutorialStep = 99; g.stats.served = 5; return g; };
const setYear = (g, y) => { g.xp = (y - g.startYear) * 30; KA.kollaGlad(g); };
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const anstall = (g, n, level = 2) => { while (g.staff.length < Math.min(n, S.maxStaff(g))) g.staff.push({ ...S.makeCandidate(g, g.staff.length % 2 ? 'tekniker' : 'saljare'), level }); };

// ett kundbygge ur ordermallarna som passar målet, färdigt på bänken → complete (spelets egen väg)
function bygg(g, m) {
  for (let tries = 0; tries < 4000; tries++) {
    const tpls = m.tpl ? [TEMPLATE[m.tpl]] : templatesFor(g.year);
    const t = rnd(tpls);
    if (!t || g.year < t.years[0] || g.year > t.years[1]) return false;
    const parts = composeBuild(t, g.year, rnd);
    if (!parts || !ART.delMatch(m.del, parts)) continue;
    const o = { id: g.nextId++, customerId: -1, template: t.id, title: t.name, name: 'Test', items: parts.map((p) => ({ cat: p.cat, part: p.id })), year: g.year, reserved: parts.map((p) => p.id), chosen: {}, build: null };
    g.orders.push(o);
    g.complete(o, { stars: 3, help: true });
    return true;
  }
  return false;
}
// en kund köper över disk (accept → sale → betalt)
function salj(g, m) {
  const list = shop.parts.filter((p) => g.onSale(p) && (!m.product || p.id === m.product) && (!m.cat || p.cat === m.cat) && (!m.computer || p.computer) && ['konsol', 'fardig'].includes(p.cat));
  if (!list.length) return false;
  const p = list[0];
  g.fit.items.oemavtal = 1; g.stock[p.id] = (g.stock[p.id] || 0) + 1; g.shown[p.id] = g.stock[p.id];
  if (!g.fit.slots.some((s) => s?.unit === (p.cat === 'fardig' ? 'fardig' : 'tv'))) g.fit.slots[1] = { kind: 'unit', unit: p.cat === 'fardig' ? 'fardig' : 'tv', level: 0 };
  const o = { template: 'produkt', title: p.name, name: 'Test', msg: '', items: [{ cat: p.cat, part: p.id }], year: g.year, product: p.id, ...(p.cat === 'fardig' ? { fardig: true, price: p.pris } : {}) };
  const c = g.spawn(o); c.phase = 'queue';
  const r = g.accept(c);
  if (!r || r.id !== 'sale') return false;
  g.pay(c.payout, c); g.customers = g.customers.filter((x) => x !== c);
  return true;
}
// en trasig konsol (konsolrep.js) lagad på bänken
function laga(g, m) {
  g.fit.items.konsolbank = 1;
  const o0 = m.console || m.fault ? consoleRepairOrder(g, ['Test'], { console: m.console === '*' ? undefined : m.console, fault: m.fault, level: 9 }) : g.shop.repairOrder(g, ['Test']);
  if (!o0) return false;
  const o = { id: g.nextId++, customerId: -1, ...o0, reserved: [], chosen: {}, build: null };
  g.orders.push(o); g.complete(o, { stars: 3, help: true });
  return true;
}
// gå om en konkurrent: en välskött butik (rykte, personal, skyltar) och stadens kvartal som går
// (Datorhuset, full personal, skyltar och tre egna modeller i postorder – så ser en butik ut som går om en kedja)
function forbi(g, id) {
  lokal(g, g.year >= 2005 ? 6 : 5);
  g.stats.stars = Math.max(g.stats.stars, 6 * 20); anstall(g, 12, 1);
  for (const it of shop.fit.ITEMS) if (it.drag && it.group !== 'lokal' && it.year <= g.year && !it.needs) g.fit.items[it.id] = 1;
  while ((g.models || []).filter((m) => m.state === 'sale').length < 3) g.models.push({ id: g.nextId++, name: 'Test', state: 'sale', parts: [], review: { total: 32 }, hype: 1, year: g.year, sold: 0, earned: 0 });
  for (let i = 0; i < 400 && !g.city?.r?.[id]?.passed; i++) tickCity(g, 30);
  return !!g.city?.r?.[id]?.passed;
}
function lokal(g, n) {
  g.money = Math.max(g.money, 1e8);
  for (let k = 2; k <= n; k++) {
    if (g.fit.items['lokal' + k]) continue;
    const it = shop.fit.itemInfo('lokal' + k);
    if (it.year > g.year) return false;
    anstall(g, it.krav?.staff || 0, 1);
    if (it.krav?.chef && !g.staff.some((s) => s.level >= 2)) g.staff[0].level = 2;
    if (it.krav?.filialer) { while (KE.filialer(g).length < it.krav.filialer) { anstall(g, g.staff.length + 1, 2); if (!KE.openFilial(g, KE.chefKandidater(g)[0]?.id)) return false; } }
    if (!g.buyItem('lokal' + k)) return false;
  }
  return g.lokal >= n;
}
function filialer(g, n) { if (!lokal(g, 8)) return false; if (n > 3 && !lokal(g, 9)) return false; while (KE.filialer(g).length < n) { anstall(g, g.staff.length + 1, 2); if (!KE.openFilial(g, KE.chefKandidater(g)[0]?.id)) return false; } return true; }
function robot(g) { if (!lokal(g, 2)) return false; if ((g.staff || []).some((s) => s.robot)) return true; if (g.staff.length >= S.maxStaff(g)) g.staff.splice(g.staff.findIndex((s) => !s.robot && !s.job), 1); const c = S.candidatesFor(g).find((x) => x.robot); return !!c && !!S.hire(g, c.id) && g.staff.some((s) => s.robot); }
function storst(g) { filialer(g, 6); lokal(g, 9); g.stats.stars = 6 * 20; anstall(g, 12); for (let i = 0; i < 400 && cityBoard(g)?.me.rank !== 1; i++) tickCity(g, 30); return cityBoard(g)?.me.rank === 1; }

// ---------- 1. hela karriären från 1983 ----------
{
  const g = fresh(1983), ev = [];
  g.on((t, d) => ev.push([t, d]));
  g.money = 1e6;
  for (const K of KAPITEL) {
    const mid = Math.min(K.to, Math.max(K.from, K.from + 5));
    for (const m of K.mal) {
      // målet görs det år i årtiondet då det går (mallen/delen/konsolen finns), annars i mitten
      let done = false, yr = null;
      for (let y = K.from; y <= K.to && !done; y++) {
        setYear(g, y);
        const n = m.n || 1;
        let k = 0;
        for (let i = 0; i < n * 3 && k < n; i++) {
          const r = m.typ === 'bygg' ? bygg(g, m) : m.typ === 'salj' ? salj(g, m) : m.typ === 'laga' ? laga(g, m) : m.typ === 'lokal' ? lokal(g, m.n) : m.typ === 'forbi' ? forbi(g, m.rival) : m.typ === 'filialer' ? filialer(g, m.n) : m.typ === 'storst' ? storst(g) : m.typ === 'robot' ? robot(g) : false;
          if (!r) break;
          k++;
          if (['lokal', 'forbi', 'filialer', 'storst', 'robot'].includes(m.typ)) break;
        }
        KA.kollaGlad(g); ART.artKolla(g);
        done = !!g.career.art.done[m.id]; yr = y;
      }
      ok(done, `${K.name}: «${m.text}» klart ${yr}`);
    }
    setYear(g, K.to);
    ART.artKolla(g);
    ok(!!g.career.art.kap[K.id], `${K.name} är klart – pokal`);
    ok(ev.some(([t, d]) => t === 'glad' && d.orsak === 'kapitel' && d.kap === K.id), `glad { orsak: 'kapitel', kap: '${K.id}' }`);
    ok(ev.some(([t, d]) => t === 'karriar' && d.typ === 'kapitel' && d.kap === K.id), 'karriar-händelsen för kapitelrutan');
    setYear(g, mid);
  }
  ok(ART.trophiesFor(g).length === 6, `sex pokaler i skyltfönstret (${ART.trophiesFor(g).map((t) => t.id).join(', ')})`);
  ok(ART.artLista(g).every((K) => K.status === 'klar'), 'alla kapitel klara');
  // sparning
  g.save();
  const g2 = new Game(shop, { startYear: 1983, slot: 1983 });
  ok(Object.keys(g2.career.art.kap).length === 6 && Object.keys(g2.career.art.done).length === 36, 'kapitel och mål sparas och laddas');
}

// ---------- 2. belöningar och regler ----------
{
  const g = fresh(1983);
  const K = KAPITEL[0], m = K.mal.find((x) => x.typ === 'bygg' && !x.del && !x.tpl);
  setYear(g, 1984);
  const m0 = g.money;
  for (let i = 0; i < m.n; i++) bygg(g, m);
  const kr = shop.fit.priceFor(shop.artionden.MAL_BAS, g.year);
  ok(g.career.art.done[m.id] && g.money - m0 > kr * 0.9, `målet gav pengar (${g.money - m0} kr inklusive kunderna)`);
  // Nästa mål visar kapitlet
  const nm = KA.nastaMal(g).filter((x) => x.bana === 'kapitel');
  ok(nm.length >= 1 && /80-talet/.test(nm[0].text), `Nästa mål: «${nm[0]?.text}»`);
  // det som händer före kapitlet räknas inte för det
  const m90 = KAPITEL[1].mal.find((x) => x.id === '90-ps');
  ok(!(g.career.art.cnt[m90.id] > 0), '90-talets mål räknas inte på 80-talet');
  // ett årtionde som går utan alla mål stängs
  setYear(g, 1990); ART.artKolla(g);
  ok(ART.kapStatus(g, K) === 'stangd' && ART.kapStatus(g, KAPITEL[1]) === 'aktiv', '1990: 80-talet missat, 90-talet pågår');
  ok(!g.career.art.kap[K.id] && !ART.trophiesFor(g).length, 'ingen pokal för ett missat kapitel');
}

// ---------- 3. senare startår ----------
for (const [y, fore, aktiv] of [[1991, ['80'], '90'], [1999, ['80'], '90'], [2008, ['80', '90'], '00'], [2016, ['80', '90', '00'], '10'], [2021, ['80', '90', '00', '10'], '20']]) {
  const g = fresh(y), L = ART.artLista(g);
  ok(fore.every((id) => L.find((K) => K.id === id).status === 'fore') && L.find((K) => K.id === aktiv).status === 'aktiv', `start ${y}: ${L.map((K) => `${K.id}=${K.status}`).join(' ')}`);
  ok(L.filter((K) => K.status === 'fore').every((K) => K.mal.every((m) => m.har === 0)), `start ${y}: tidigare kapitel räknas som före din tid`);
}
// äldre sparning utan art
{ const g = fresh(1995); delete g.career.art; g.save(); const g2 = new Game(shop, { startYear: 1995, slot: 1995 }); ok(ART.artLista(g2).length === 6 && g2.career.art, 'äldre sparning utan kapitel laddas'); }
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
  await page.addStyleTag({ content: '#toasts{display:none!important}' });
  const quiet = async () => { for (let i = 0; i < 10; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(100); } };
  // 1996: 80-talet klart, 90-talet halvvägs
  await page.evaluate(() => {
    const g = PV.game; g.tutorialStep = 99; g.stats.served = 9; g.xp = (1996 - 1983) * 30; g.money = 200000; g.spawnTimer = 9999;
    for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    g.career.mark = { lokal: 3, niva: 9, passed: 99 };
    g.fit.items.lokal2 = g.fit.items.lokal3 = 1;
    const a = g.career.art ||= { cnt: {}, done: {}, kap: {} }; a.cnt ||= {}; a.done ||= {}; a.kap ||= {};
    for (const m of g.shop.artionden.KAPITEL[0].mal) a.done[m.id] = 1988;
    a.kap['80'] = 1989; a.done['90-kvarter'] = 1995; a.done['90-win95'] = 1996; a.cnt['90-ps'] = 3;
    g.emit('fit'); g.emit('change');
  });
  await page.waitForTimeout(800); await quiet();
  await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'kapitel')); await page.waitForTimeout(500);
  const t = await page.evaluate(() => ({ text: document.querySelector('#modal')?.innerText || '', pokaler: document.querySelectorAll('#modal canvas.kar-pokal').length }));
  ok(/Årtionden/.test(t.text) && /80-talet/.test(t.text) && /Pågår nu/.test(t.text) && t.pokaler === 6, `fliken Årtionden: 6 pokaler, 80-talet klart, 90-talet pågår`);
  await page.screenshot({ path: OUT + 'artionden-flik.png' });
  await page.evaluate(() => document.querySelector('.kar-upplasningar')?.scrollIntoView());
  await page.screenshot({ path: OUT + 'artionden-upplas.png' });
  await quiet();
  await page.setViewportSize({ width: 812, height: 375 }); await page.waitForTimeout(500);
  await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'kapitel')); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'artionden-flik-mini.png' });
  await quiet();
  await page.setViewportSize({ width: 1376, height: 1032 }); await page.waitForTimeout(400);
  // 90-talet klart: kapitelrutan, och två pokaler i skyltfönstret
  await page.evaluate(() => {
    const g = PV.game, A = g.career.art;
    for (const m of g.shop.artionden.KAPITEL[1].mal) { if (m.typ === 'bygg' || m.typ === 'salj' || m.typ === 'laga') A.cnt[m.id] = m.n; else A.done[m.id] = 1996; }
    g.city.r.elektrocity && (g.city.r.elektrocity.passed = true);
    PV.KA.kollaGlad(g);
  });
  await page.waitForTimeout(400);
  for (let i = 0; i < 20; i++) { const has = await page.evaluate(() => /90-talet är klart/.test(document.querySelector('#modal')?.innerText || '')); if (has) break; await page.keyboard.press('Escape'); await page.waitForTimeout(1300); }
  const box = await page.evaluate(() => document.querySelector('#modal')?.innerText || '');
  ok(/90-talet är klart/.test(box), 'kapitelrutan med pokalen');
  await page.screenshot({ path: OUT + 'artionden-kapitelruta.png' });
  await quiet();
  const tro = await page.evaluate(() => PV.game.shop.trophiesFor(PV.game).map((t) => t.id).join(','));
  ok(tro === '80,90', `pokaler i skyltfönstret: ${tro}`);
  await page.waitForTimeout(600);
  const d = await page.evaluate(() => document.querySelector('#floor').toDataURL('image/png'));
  fs.writeFileSync(OUT + 'artionden-pokaler.png', Buffer.from(d.split(',')[1], 'base64'));
  console.log(errors.length ? errors.join('\n') : 'inga konsolfel');
  ok(!errors.length, 'inga fel i webbläsaren');
  await browser.close();
}
console.log(`\n${fails ? 'FEL' : 'ALLT GRÖNT'}: ${oks} OK, ${fails} FEL`);
process.exit(fails ? 1 : 0);

// Färdigbyggda datorer (shops/dator/fardiga.js): logiken i Node och sedan i webbläsaren med skärmdumpar.
//   node tools/fardiga.mjs [url]      (url = http://localhost:8793/index.html som standard; "-" hoppar över webbläsaren)
// Prövar: modeller finns varje år 1983–LAST_YEAR (2036) och följer tiden (delarna säljs det året, nyare år = nyare processor),
// märkena är påhittade, marginalen är 16–30 % (pal × PAL_SKALA) och alltid lägre än ett eget bygge, kunderna vill ha dem (allt oftare
// med åren), grossistavtalet låses upp av Kvartersbutiken eller Datorbygge 3, montern, försäljningen över disk med
// jämförelsen, säljaren som säljer dem och den egna märkesserien. I webbläsaren: grossistens flik, montern på
// golvet, orderdialogen och Butikens lista med lås – skärmdumpar tools/out/fardiga-*.png.
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const { Game } = await import('../js/core/game.js');
const FA = await import('../js/shops/dator/fardiga.js');
const F = await import('../js/shops/dator/upgrades.js');
const { onSale } = await import('../js/shops/dator/parts/index.js');
const { LAST_YEAR } = await import('../js/shops/dator/parts/canon.js');
await shop.init();

let fails = 0, oks = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const fresh = (y = 1991) => { localStorage._ = {}; const g = new Game(shop, { fresh: true, startYear: y, slot: y }); g.tutorialStep = 99; return g; };
const all = shop.parts.filter((p) => p.cat === 'fardig');

// ---------- 1. modellerna ----------
ok(all.length >= 60, `${all.length} färdigbyggda modeller`);
const perYear = [];
for (let y = 1983; y <= LAST_YEAR; y++) { const n = all.filter((p) => p.year <= y && p.until >= y).length; perYear.push(n); ok(n >= 1, `${y}: ${n} modeller till salu`); }
console.log(`modeller per år: ${perYear.join(' ')}`);
// specen är riktiga delar som säljs det året
let bad = 0;
for (const p of all) for (const id of p.parts) { const d = shop.part[id]; if (!d || d.year > p.year || (d.until ?? 9999) < p.year) bad++; }
ok(bad === 0, `alla delar i specen säljs modellens år (${bad} fel)`);
// följer tiden: nyare modeller i samma serie har dyrare eller nyare processor
let tidOk = 0, tidN = 0;
for (const L of FA.LINES) {
  const ser = all.filter((p) => p.line === L.id).sort((a, b) => a.year - b.year);
  for (let i = 1; i < ser.length; i++) { tidN++; const a = shop.part[ser[i - 1].parts.find((id) => shop.part[id].cat === 'cpu')], b = shop.part[ser[i].parts.find((id) => shop.part[id].cat === 'cpu')]; if (b.year >= a.year) tidOk++; }
}
ok(tidOk / tidN > 0.9, `processorn blir nyare i serierna (${tidOk}/${tidN})`);
const first80 = all.find((p) => p.year === 1983), late = all.filter((p) => p.year >= 2024);
ok(first80 && /klon|hemdator/.test(first80.form), `1983: ${first80?.name} (${first80?.form})`);
ok(late.some((p) => p.form === 'gaming') && late.some((p) => p.form === 'laptop'), `2024+: gaming och laptop (${late.map((p) => p.name).slice(0, 4).join(', ')})`);
// påhittade märken – inga riktiga företag
const REAL = /\b(IBM|Compaq|Dell|HP|Hewlett|Packard|Apple|Acer|Lenovo|Asus|Toshiba|Commodore|Atari|Gateway|Alienware|Sony|Medion|Fujitsu|Packard Bell|Siemens)\b/i;
ok(!all.some((p) => REAL.test(p.brand) || REAL.test(p.name.split(' ').slice(0, 2).join(' '))), `påhittade märken: ${[...new Set(all.map((p) => p.brand))].join(', ')}`);
ok(all.every((p) => !/Monochrome Display and|undefined|NaN/.test(p.name + p.spec)), 'namn och spec utan trasiga bitar');
console.log('exempel:', all.filter((_, i) => i % 12 === 0).map((p) => `${p.year} ${p.name} – ${p.spec}`).join(' | '));

// ---------- 2. marginalen ----------
let lower = 0, minPal = 9, maxPal = 0, sumF = 0, sumE = 0;
for (const p of all) {
  const pal = p.pris / p.cost - 1; minPal = Math.min(minPal, pal); maxPal = Math.max(maxPal, pal);
  const j = FA.jamforelse(p, p.year, null, shop.part);
  if (j.vinst < j.eget) lower++;
  sumF += j.vinst; sumE += j.eget;
}
ok(minPal >= 0.15 && maxPal <= 0.31, `påslag ${Math.round(minPal * 100)}–${Math.round(maxPal * 100)} % (ska vara 16–30, docs/BALANS.md)`);
ok(lower === all.length, `färdigbyggd ger alltid mindre än eget bygge (${lower}/${all.length})`);
ok(sumF / sumE < 0.45, `i snitt ${Math.round((sumF / sumE) * 100)} % av vinsten på ett eget bygge`);
// eget bygge av samma delar: påslag 30 % + montering, alltså 40–60 % på delarna
const egetPal = all.map((p) => FA.jamforelse(p, p.year, null, shop.part).eget / p.delar);
console.log(`eget bygge: ${Math.round(Math.min(...egetPal) * 100)}–${Math.round(Math.max(...egetPal) * 100)} % på delarna; färdigbyggd: ${Math.round(minPal * 100)}–${Math.round(maxPal * 100)} %`);
// gammalt lager säljs med rabatt, egen märkesserie ger mer
{ const p = all.find((x) => x.year === 2000); ok(FA.fardigPris(p, p.until + 2) < p.pris, 'gammalt lager: lägre pris'); ok(FA.fardigPris(p, p.year, { items: { egenserie: 1 } }) > p.pris, 'egen märkesserie: högre pris'); }

// ---------- 3. kunderna ----------
ok(FA.andel(1983) < 0.05 && FA.andel(2026) > 0.3 && FA.andel(2005) > FA.andel(1990), `andelen ökar: 1983 ${Math.round(FA.andel(1983) * 100)} %, 2005 ${Math.round(FA.andel(2005) * 100)} %, 2026 ${Math.round(FA.andel(2026) * 100)} %`);
for (const [y, upplast] of [[1990, true], [2005, true], [2020, true], [2020, false]]) {
  const g = fresh(y); g.fit.items.lokal2 = g.fit.items.lokal3 = 1; if (upplast) g.fit.items.oemavtal = 1;
  let n = 0; const N = 2000;
  for (let i = 0; i < N; i++) { const o = shop.generateOrder(g, ['Test']); if (o?.fardig) n++; }
  ok(upplast ? n / N > FA.andel(y) * 0.5 : n / N > 0 && n / N < FA.andel(y) * 0.5, `${y}${upplast ? '' : ' utan avtal'}: ${Math.round((n / N) * 1000) / 10} % av kunderna vill ha en färdig dator`);
}

// ---------- 4. upplåsning, montern och försäljningen ----------
{
  const g = fresh(1995); g.money = 1e6;
  const it = F.itemInfo('oemavtal');
  ok(F.kravFor(it, g.kravCtx()) !== '', `utan Kvartersbutiken och Datorbygge 3: «${F.kravFor(it, g.kravCtx())}»`);
  ok(!g.buyItem('oemavtal'), 'grossistavtalet går inte att köpa i Källarhålan');
  g.career.skills.bygg = 3;
  ok(F.kravFor(it, g.kravCtx()) === '', 'Datorbygge 3 räcker');
  g.career.skills.bygg = 1; g.fit.items.lokal2 = g.fit.items.lokal3 = 1;
  ok(F.kravFor(it, g.kravCtx()) === '' && g.buyItem('oemavtal'), 'Kvartersbutiken räcker – avtalet köpt');
  const p = onSale(g.year).find((x) => x.cat === 'fardig');
  ok(!g.canSell(p), `utan monter: ${g.needFor(p)}`);
  const opts = F.optionsFor(g.fit, 1, 'medium', g.year);
  const o = opts.find((x) => x.id === 'unit:fardig');
  ok(!!o, 'montern «Färdiga datorer» finns bland platsernas val');
  ok(g.buySlot(1, 'unit:fardig'), 'montern köpt');
  ok(g.canSell(p) && g.buy(p.id, 3), `${p.name} köpt hos grossisten`);
  for (const d of g.deliveries) d.state = 'arrived'; for (const d of [...g.deliveries]) g.unpack(d.id, true);
  ok(g.shownFree(p.id) === 3, `tre i montern (${g.shownFree(p.id)})`);
  // en kund som vill ha just den
  const ord = { ...FA.fardigOrder(g, ['Lisa'], [p]), price: FA.fardigPris(p, g.year, g.fit) };
  const c = g.spawn(ord) || g.customers[g.customers.length - 1];
  c.phase = 'queue';
  const ev = []; g.on((t, d) => ev.push([t, d]));
  const money0 = g.money, res = g.accept(c);
  ok(res && res.id === 'sale', 'accept → sale (över disk, ingen skruvning)');
  const toast = ev.find(([t, d]) => t === 'toast' && /Färdigbyggd: \+/.test(d.text));
  ok(!!toast, `jämförelsen syns: «${toast?.[1].text}»`);
  ok(c.payout.price === ord.price && c.payout.fardig, `kunden betalar ${c.payout.price} kr`);
  g.pay(c.payout, c);
  ok(g.money - money0 >= c.payout.total && g.stats.fardigSold === 1, `betalt: +${g.money - money0} kr (kunden ${c.payout.total} kr, resten årtiondets mål), fardigSold = ${g.stats.fardigSold}`);
  ok(g.shownFree(p.id) === 2, 'en färre i montern');
  // säljaren tar emot nästa kund själv
  const S = await import('../js/core/staff.js');
  g.staff.push({ ...S.makeCandidate(g, 'saljare'), energy: 100, mood: 90 });
  const c2 = g.spawn({ ...ord, name: 'Kim' }) || g.customers[g.customers.length - 1]; c2.phase = 'queue'; c2.queuedAt = 0;
  for (let i = 0; i < 40 && c2.phase === 'queue'; i++) S.tickStaff(g, 0.5);
  ok(c2.phase === 'ready', `säljaren sålde en färdig dator (${c2.phase})`);
  // egen märkesserie: kräver Imperiet
  ok(F.kravFor(F.itemInfo('egenserie'), g.kravCtx()).includes('Imperiet'), 'egen märkesserie kräver Imperiet');
}
console.log(`\nNode: ${oks} OK, ${fails} FEL`);

// ---------- 5. webbläsaren ----------
const URL = process.argv[2] || process.env.PV_URL || 'http://localhost:8793/index.html';   // ?lang=en går också
if (URL !== '-') {
  const { createRequire } = await import('module');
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
  const quiet = async () => { for (let i = 0; i < 8; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); } };
  await page.addStyleTag({ content: '#toasts{display:none!important}' });
  // 1997: Kvartersbutiken, avtal, monter med tre modeller
  await page.evaluate(() => {
    const g = PV.game; g.tutorialStep = 99; g.xp = (1997 - 1983) * 30; g.money = 400000;
    for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    g.fit.items.lokal2 = g.fit.items.lokal3 = 1; g.career.mark = { lokal: 3, niva: 9, passed: 99 };
    g.buyItem('oemavtal'); g.buySlot(1, 'unit:fardig');
    const list = g.shop.onSale(g.year).filter((p) => p.cat === 'fardig');
    for (const p of list) { g.stock[p.id] = 2; g.shown[p.id] = 2; }
    g.emit('fit'); g.emit('change');
  });
  await page.waitForTimeout(900); await quiet();
  const floor = await page.evaluate(() => { const u = PV.floor?.units?.find?.((x) => x?.unit === 'fardig'); return { ok: !!u, shown: (u?.shownFardig || []).map((p) => p.name) }; });
  ok(floor.ok && floor.shown.length >= 2, `montern på golvet visar ${floor.shown.join(', ')}`);
  const data = await page.evaluate(() => document.querySelector('#floor').toDataURL('image/png'));
  (await import('fs')).writeFileSync(OUT + 'fardiga-golv.png', Buffer.from(data.split(',')[1], 'base64'));
  // grossistens flik
  await page.keyboard.press('g'); await page.waitForTimeout(500);
  const tab = await page.$('[data-cat="fardig"], [data-tab="fardig"]');
  if (tab) { await tab.click(); await page.waitForTimeout(400); }
  ok(!!tab, 'grossisten har en flik för färdiga datorer');
  await page.screenshot({ path: OUT + 'fardiga-grossist.png' });
  await quiet();
  // en kund i kön som vill ha en färdig dator: orderdialogen med jämförelsen
  await page.evaluate(() => {
    const g = PV.game, F = g.shop.fardiga, p = g.shop.onSale(g.year).filter((x) => x.cat === 'fardig').find((x) => g.shownFree(x.id) > 0);
    const o = { ...F.fardigOrder(g, ['Lisa'], [p]), price: F.fardigPris(p, g.year, g.fit) };
    g.customers = []; g.spawn(o); const c = g.customers[g.customers.length - 1]; c.phase = 'queue'; c.x = 318; c.y = 176;
    window.__c = c;
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => PV.floor.onCustomerClick(window.__c));
  await page.waitForTimeout(600);
  const tip = await page.evaluate(() => document.querySelector('#modal [data-fardig-jamf]')?.innerText || '');
  ok(/\+.*kr.*\+.*kr/.test(tip), `orderdialogen visar vinsten mot ett eget bygge («${tip.replace(/\s+/g, ' ').slice(0, 110)}»)`);
  await page.screenshot({ path: OUT + 'fardiga-order.png' });
  await quiet();
  // iPhone 13 mini liggande: orderdialogen och Butikens lista
  await page.setViewportSize({ width: 812, height: 375 }); await page.waitForTimeout(500);
  await page.evaluate(() => PV.floor.onCustomerClick(window.__c)); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'fardiga-order-mini.png' });
  await quiet();
  await page.setViewportSize({ width: 1376, height: 1032 });
  console.log(errors.length ? errors.join('\n') : 'inga konsolfel');
  ok(!errors.length, 'inga fel i webbläsaren');
  await browser.close();
}
console.log(`\n${fails ? 'FEL' : 'ALLT GRÖNT'}: ${oks} OK, ${fails} FEL`);
process.exit(fails ? 1 : 0);

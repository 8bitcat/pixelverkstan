// Parodinamnen i appen Computer Store Tycoon (js/shops/dator/parodi.js): inga riktiga varumärken i det spelaren ser.
//   1. webben (utan applage): alla märken i katalogen listas – varje märke ska ha en parodi eller stå som generiskt
//      ord (GENERISKA); webben har kvar de riktiga namnen
//   2. appläget: katalogen (delar + produkter: namn, märke, beskrivning) innehåller inget ord ur FORBJUDNA
//   3. appläget, genomspelning i flera epoker (1983 … 2021): kunder, beställningar, grossisten, lagret, butiken,
//      modeller, personal, staden, Karriären, byggvyn och speldatorns skärm – all text i DOM:en, på canvas (fillText)
//      och i pixeltypsnittet (pixfont/floor-pix/desk-screen) kontrolleras mot FORBJUDNA – också de färdigbyggdas
//      monter och en färdigbyggd order (spec ärver delarnas namn: GeForce → GeFarce)
//   node tools/parodi.mjs [bas=http://127.0.0.1:8786]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools', 'out');
fs.mkdirSync(OUT, { recursive: true });
const BAS = process.argv[2] || 'http://127.0.0.1:8786';
const P = await import('file:///' + path.join(ROOT, 'js', 'shops', 'dator', 'parodi.js').split(path.sep).join('/'));

let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
// samma ordgränser och versalregler som parodi.js
const BOK = 'A-Za-z0-9ÅÄÖåäöÉéØøÆæÜü';
const ESC = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const skiftad = (a) => (/^[A-Z0-9&.\- ]+$/.test(a) && a.replace(/[^A-Z]/g, '').length <= 4 && !/\s/.test(a)) || P.KANSLIGA.has(a);
const REGLER = P.FORBJUDNA.map((a) => ({ a, re: new RegExp(`(?<![${BOK}])${ESC(a)}(?![${BOK}])`, skiftad(a) ? '' : 'i') }));
const traffar = (text) => REGLER.filter((r) => r.re.test(text)).map((r) => r.a);
const sammanfatta = (lista) => { const m = new Map(); for (const { ord, var: v } of lista) { if (!m.has(ord)) m.set(ord, v); } return [...m].slice(0, 25).map(([o, v]) => `${o} («${v.slice(0, 70)}»)`).join('\n      '); };

const browser = await chromium.launch();

// ---------- 1. webben: märkeslistan ----------
{
  const page = await browser.newPage();
  await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
  await page.goto(`${BAS}/index.html`);
  await page.waitForSelector('.shop-pick');
  const r = await page.evaluate(async () => {
    const m = await import('./js/shops/dator/parts/index.js');
    const db = await m.loadParts();
    const { PRODUCTS } = await import('./js/shops/dator/products.js');
    const marken = {};
    // de färdigbyggda datorernas märken (shops/dator/fardiga.js) är påhittade från början och behöver ingen parodi
    const { LINES } = await import('./js/shops/dator/fardiga.js');
    const pahittade = new Set(LINES.map((l) => l.brand));
    // och Framtidens konsoler (pahittad: true, 2027–2036) likaså
    for (const p of [...db.parts, ...PRODUCTS]) if (p.brand && !p.pahittad && !(p.cat === 'fardig' && pahittade.has(p.brand))) marken[p.brand] = (marken[p.brand] || 0) + 1;
    return { marken, intel: db.parts.filter((p) => p.brand === 'Intel').length };
  });
  const alla = Object.keys(r.marken).sort();
  const utan = alla.filter((b) => P.parodiMarke(b) === b && !P.GENERISKA.has(b));
  console.log(`     ${alla.length} märken i katalogen (delar + produkter)`);
  ok(!utan.length, `varje märke har en parodi eller är ett generiskt ord${utan.length ? ': saknas ' + utan.map((b) => `${b} (${r.marken[b]})`).join(', ') : ''}`);
  ok(r.intel > 0, `webben har kvar de riktiga namnen (${r.intel} delar från Intel)`);
  fs.writeFileSync(path.join(OUT, 'parodi-marken.txt'), alla.map((b) => `${b}\t→ ${P.parodiMarke(b)}\t(${r.marken[b]})`).join('\n') + '\n');
  console.log('     tools/out/parodi-marken.txt');
  await page.close();
}

// ---------- 2 + 3. appläget ----------
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(() => {
  // allt som ritas med fillText (efter parodi.js-omskrivningen, som anropar den här)
  window.__canvasText = new Set();
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText, stroke = P.strokeText;
  P.fillText = function (t, ...r) { window.__canvasText.add(String(t)); return fill.call(this, t, ...r); };
  P.strokeText = function (t, ...r) { window.__canvasText.add(String(t)); return stroke.call(this, t, ...r); };
});
const page = await ctx.newPage();
const sidfel = [];
page.on('pageerror', (e) => sidfel.push(e.message));
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
await page.goto(`${BAS}/index.html?applage=app${process.env.PV_LANG ? '&lang=' + process.env.PV_LANG : ''}`);   // PV_LANG=en: appläget på engelska
await page.waitForFunction(() => window.PV?.game && PV.game.shop.parts?.length, null, { timeout: 30000 });
// alla startår öppna (i appen öppnas de av Karriären eller köpet «Alla startår»)
await page.evaluate(() => import('./js/core/karriar.js').then((m) => m.laasUppAllaStartar(true)));
// pixeltypsnittet: allt som ritas efter parodin
await page.evaluate(async () => {
  window.__pixText = new Set();
  const [pf, pa] = await Promise.all([import('./js/core/pixfont.js'), import('./js/shops/dator/parodi.js')]);
  pf.setTextFilter((s) => { const r = pa.parodi(s); window.__pixText.add(r); return r; });
});

// 2. katalogen
const db = await page.evaluate(async () => {
  const { PRODUCTS } = await import('./js/shops/dator/products.js');
  const rader = [];
  for (const p of [...PV.game.shop.parts, ...PRODUCTS]) for (const f of ['name', 'brand', 'desc', 'title', 'sub', 'spec']) if (typeof p[f] === 'string') rader.push(p[f]);   // spec: färdigbyggda datorer
  return rader;
});
const dbTraff = [];
for (const t of db) for (const o of traffar(t)) dbTraff.push({ ord: o, var: t });
ok(!dbTraff.length, `katalogen i appen: ${db.length} texter utan riktiga varumärken${dbTraff.length ? ':\n      ' + sammanfatta(dbTraff) : ''}`);

// 3. genomspelning
const sett = { dom: new Set() };
const samla = async () => { const t = await page.evaluate(() => [document.body.innerText, document.title, ...[...document.querySelectorAll('[title],[placeholder],[aria-label]')].map((e) => [e.title, e.placeholder, e.getAttribute('aria-label')].filter(Boolean).join(' '))].join('\n')); for (const r of t.split('\n')) if (r.trim()) sett.dom.add(r.trim()); };
const AR = [1983, 1991, 1999, 2008, 2016, 2021];
for (const ar of AR) {
  // nytt spel från startåret (via startskärmen: byt startår)
  await page.evaluate(() => { const m = document.querySelector('[data-h="menu"]'); if (m) m.click(); });
  await page.waitForSelector('#a-ar', { timeout: 15000 });
  await page.click('#a-ar');
  await page.waitForSelector(`[data-year="${ar}"]`);
  const reset = await page.$(`[data-reset="${ar}"]`);
  await page.click(`[data-year="${ar}"]`);
  await page.waitForFunction((y) => window.PV?.game?.startYear === y && document.body.dataset.screen === 'shop', ar, { timeout: 30000 });
  if (reset) console.log(`     (${ar} hade en sparning)`);
  await page.waitForTimeout(600);
  // förbi introt (de guidade kunderna kräver att man köper in först), spola fram tiden och ta emot kunderna
  await page.evaluate(() => { const g = PV.game, n = g.shop.tutorialCount || 0; if (g.tutorialStep < n) { g.tutorialStep = n; g.stats.served = Math.max(g.stats.served, n + 1); } g.money += 200000; });
  for (let varv = 0; varv < 6; varv++) {
    await page.evaluate(() => { for (let i = 0; i < 300; i++) { PV.game.update(0.05, { shopVisible: true }); PV.floor.update(0.05); } PV.floor.draw?.(); });
    await page.waitForTimeout(150);
    const c = await page.evaluate(() => { const c = PV.game.customers.find((x) => PV.floor.clickable?.(x)); if (!c) return false; PV.floor.onCustomerClick(c); return true; });
    if (c) { await page.waitForTimeout(250); await samla(); await page.evaluate(() => Promise.all([import('./js/core/ui.js'), import('./js/core/session.js')]).then(([u, s]) => { u.closeModal(); const c = PV.game.customers.find((x) => PV.floor.clickable?.(x)); if (c) s.runCommand(PV.game, 'accept', { customerId: c.id }, 'me'); })); await page.waitForTimeout(250); await samla(); }
  }
  // dialogerna
  const dialoger = await page.evaluate(() => Object.keys(PV.game.shop.cats || {}));
  for (const cat of dialoger) { await page.evaluate((c) => import('./js/core/ui.js').then((m) => m.openShop(PV.game, c)), cat); await page.waitForTimeout(120); await samla(); }
  for (const tab of ['platser', 'skylt', 'trivsel', 'lager', 'verkstad']) { await page.evaluate((t) => import('./js/core/ui.js').then((m) => { m.closeModal(); m.openFittings(PV.game, t); }), tab); await page.waitForTimeout(120); await samla(); }
  for (const f of ['openStock', 'openModels', 'openStaff', 'openCity', 'openNews']) { await page.evaluate((fn) => import('./js/core/ui.js').then((m) => { m.closeModal(); try { m[fn](PV.game); } catch (e) { /* inte i den här epoken */ } }), f); await page.waitForTimeout(150); await samla(); }
  // färdigbyggda datorer (shops/dator/fardiga.js): montern och en kund som vill köpa en – specen ärver delarnas namn
  const fardig = await page.evaluate(async () => {
    const g = PV.game, F = g.shop.fardiga, UI = await import('./js/core/ui.js');
    UI.closeModal();
    const list = g.shop.onSale(g.year).filter((p) => p.cat === 'fardig');
    if (!list.length || !F) return null;
    g.fit.items.oemavtal = 1;
    for (const p of list) { g.stock[p.id] = (g.stock[p.id] || 0) + 1; g.shown[p.id] = (g.shown[p.id] || 0) + 1; }
    UI.openShowcase(g, { cats: ['fardig'], title: 'Färdiga datorer' });
    return list.map((p) => `${p.name}: ${p.spec}`);
  });
  if (fardig) {
    await page.waitForTimeout(200); await samla();
    sett.fardig = [...(sett.fardig || []), ...fardig];
    if (ar === 1999) await page.screenshot({ path: path.join(OUT, `parodi-fardig-monter-${process.env.PV_LANG || 'sv'}.png`) });
    await page.evaluate(() => import('./js/core/ui.js').then((UI) => {
      UI.closeModal();
      const g = PV.game, F = g.shop.fardiga, p = g.shop.onSale(g.year).filter((x) => x.cat === 'fardig')[0];
      const o = { ...F.fardigOrder(g, ['Lisa'], [p]), price: F.fardigPris(p, g.year, g.fit) };
      const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c.patience = Infinity;
      PV.floor.onCustomerClick(c);
    }));
    await page.waitForTimeout(250); await samla();
    const fo = await page.evaluate(() => !!document.querySelector('#modal [data-fardig-jamf]'));
    if (fo) sett.fardigOrder = (sett.fardigOrder || 0) + 1;
    if (ar === 1999) await page.screenshot({ path: path.join(OUT, `parodi-fardig-order-${process.env.PV_LANG || 'sv'}.png`) });
  }
  await page.evaluate(() => import('./js/core/ui-karriar.js').then((m) => { import('./js/core/ui.js').then((u) => u.closeModal()); m.openKarriar(PV.game); }));
  await page.waitForTimeout(200); await samla();
  await page.evaluate(() => import('./js/core/ui.js').then((m) => m.closeModal()));
  // byggvyn: första beställningen
  const bygg = await page.evaluate(() => { const o = PV.game.orders.find((x) => !x.service && !x.consoleRepair); if (!o) return false; PV.openBuild(o); return true; });
  if (bygg) { await page.waitForTimeout(800); await samla(); await page.evaluate(() => import('./js/core/ui.js').then((m) => { document.querySelector('#modal .dlg-foot .btn')?.click(); m.closeModal(); })); await page.waitForTimeout(400); for (let i = 0; i < 20; i++) await page.evaluate(() => PV.build.frame?.(0.05)); await samla(); await page.screenshot({ path: path.join(OUT, `parodi-bygg-${ar}.png`) }); }
  // ut ur byggvyn och stäng rutor (som «Välj byggläge»)
  await page.evaluate(() => import('./js/core/ui.js').then((m) => { m.closeModal(); if (document.body.dataset.screen === 'build') { PV.build.hooks.onExit(); } m.closeModal(); }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, `parodi-butik-${ar}.png`) });
  console.log(`     ${ar}: ${sett.dom.size} DOM-rader, ${await page.evaluate(() => window.__canvasText.size)} canvastexter, ${await page.evaluate(() => window.__pixText.size)} pixeltexter`);
}
const canvas = await page.evaluate(() => [...window.__canvasText]);
const pix = await page.evaluate(() => [...window.__pixText]);
for (const [namn, lista] of [['DOM (dialoger, HUD, kunder)', [...sett.dom]], ['canvas (fillText)', canvas], ['pixeltypsnittet', pix]]) {
  const t = [];
  for (const rad of lista) for (const o of traffar(rad)) t.push({ ord: o, var: rad });
  ok(!t.length, `${namn}: ${lista.length} texter utan riktiga varumärken${t.length ? ':\n      ' + sammanfatta(t) : ''}`);
}
// de färdigbyggda: montern och en färdigbyggd order öppnades, och deras spec går genom parodin
const fTraff = [];
for (const rad of sett.fardig || []) for (const o of traffar(rad)) fTraff.push({ ord: o, var: rad });
ok((sett.fardig || []).length > 0 && sett.fardigOrder > 0 && !fTraff.length, `färdigbyggda: ${(sett.fardig || []).length} modeller i montern, ${sett.fardigOrder || 0} färdigbyggda ordrar, inga riktiga namn i spec${fTraff.length ? ':\n      ' + sammanfatta(fTraff) : ` (t.ex. «${(sett.fardig || [])[1]?.slice(0, 90)}»)`}`);
// exempel på det som syntes (så att det går att se att parodin faktiskt används)
const prov = [...sett.dom].filter((r) => /Intol|AMB|NVIDEA|Windoors|Macrosoft|IMB|Sonny|Nintenda|Samsong|Seegate/.test(r)).slice(0, 6);
ok(prov.length > 0, `parodinamnen syns i spelet:\n      ${prov.map((r) => r.slice(0, 90)).join('\n      ')}`);
ok(!sidfel.length, 'inga sidfel' + (sidfel.length ? ': ' + [...new Set(sidfel)].slice(0, 5).join(' | ') : ''));
fs.writeFileSync(path.join(OUT, 'parodi-sett.txt'), [...sett.dom, '--- canvas', ...canvas, '--- pixel', ...pix].join('\n'));
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

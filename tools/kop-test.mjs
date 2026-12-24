// Köpen i Computer Store Tycoon (core/kop.js, 💎 Extra i core/ui-app.js) med ett låtsat NativePurchases – inget går
// till Apple. Kontrollerar:
//   1. låsläget (window.__test.las): ett låst startår öppnar Extra med «Alla startår» markerad; köpet öppnar året
//   2. ett verktyg som inte kommit än (🏪 Butiken → Verkstad) öppnar Extra med Proffsverkstaden; köpet ger verktygen
//      och den snabbare budbilen
//   3. startkapitalet (förbrukningsvara) ger pengar i spelet som är öppet – en gång per transaktion
//   4. «Återställ köp» i en ny webbläsare: engångsköpen kommer tillbaka (Supporter → guldskylten i fönstret)
//   5. statistiken får händelsen kop
//   6. webben utan lås: allt upplåst, ingen 💎-knapp, inga låsta startår
//   7. framhävt köp (1.2): spelet öppnas från köpet på App Store-sidan → Extra på köpet och köpet startas direkt
//   node tools/kop-test.mjs [bas=http://127.0.0.1:8786]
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

let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const browser = await chromium.launch();

// låtsat NativePurchases: köp lyckas direkt, getPurchases ger det som står i window.__agt (för återställningen)
function lasLage(agt) {
  const S = 'io.eightbitcat.computerstoretycoon.';
  let n = 0;
  window.__kopt = [];
  window.__test = {
    las: true,
    plugg: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 39, currencyCode: 'SEK', priceString: /\.stor$/.test(id) ? '99,00 kr' : /\.liten$/.test(id) ? '29,00 kr' : /\.supporter$/.test(id) ? '49,00 kr' : '39,00 kr' })) }),
      purchaseProduct: async ({ productIdentifier }) => { window.__kopt.push(productIdentifier); return { productIdentifier, transactionId: 'tx' + (++n) + '-' + Date.now() }; },
      restorePurchases: async () => ({}),
      getPurchases: async () => ({ purchases: (agt || []).map((id, i) => ({ productIdentifier: S + id, transactionId: 'gammal' + i })) }),
      addListener: () => ({ remove() {} }),
    },
  };
}
async function nySida(agt, url = `${BAS}/index.html?applage=app`, fore = null) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  if (agt !== null) await ctx.addInitScript(lasLage, agt);
  if (fore) await ctx.addInitScript(fore);
  const page = await ctx.newPage();
  page.fel = [];
  page.stats = [];
  page.on('pageerror', (e) => page.fel.push(e.message));
  await page.route('https://stats.8bitcat.io/**', (r) => { page.stats.push(r.request().postData() || r.request().url()); r.fulfill({ status: 204, body: '' }); });
  await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));   // inga kompisanrop i köptestet
  await page.goto(url);
  await page.waitForFunction(() => window.PV?.game || document.querySelector('#a-spela') || document.querySelector('.shop-pick'), null, { timeout: 30000 });
  return { ctx, page };
}
const vantaPa = (page, sel) => page.waitForSelector(sel, { timeout: 10000 });
const kopKnapp = async (page, id) => { await page.click(`[data-kop="${id}"]`); await page.waitForSelector(`[data-rad="${id}"] .extra-ok, .toast`, { timeout: 8000 }); await page.waitForTimeout(300); };

// ---------- 1. låst startår ----------
{
  const { ctx, page } = await nySida([]);
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
  ok(await page.evaluate(() => PV.game.startYear === 1983), 'första starten: 1983 utan meny');
  await page.evaluate(() => document.querySelector('[data-h="menu"]').click());
  await vantaPa(page, '#a-ar');
  await page.click('#a-ar');
  await vantaPa(page, '[data-locked]');
  const lasta = await page.$$eval('[data-locked]', (b) => b.map((x) => +x.dataset.locked));
  ok(lasta.includes(1991) && lasta.length >= 3, `låsta startår i låsläget: ${lasta.join(', ')}`);
  await page.click('[data-locked="1991"]');
  await vantaPa(page, '.extra-dlg');
  ok(await page.$('.extra-rad.markerad[data-rad="allastartar"]') !== null, 'ett låst startår öppnar Extra med «Alla startår» markerad');
  await page.waitForFunction(() => /39,00/.test(document.querySelector('[data-kop="allastartar"]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
  const prisText = await page.textContent('[data-kop="allastartar"]');
  ok(/39,00\s?kr/.test(prisText), `Apples pris står på knappen (priceString): «${prisText.trim()}»`);
  // statistikens händelser fångas här (js/stats8.js skickar dem i klump senare)
  await page.evaluate(() => { window.__h = []; const s = window.stats8; if (s) { for (const k of ['h', 'butik', 'kopStart', 'kop', 'aterstall']) { const o = s[k].bind(s); s[k] = (...a) => { window.__h.push([k, ...a]); return o(...a); }; } } });
  ok(/Engångsköp – inga prenumerationer/.test(await page.textContent('.extra-dlg')), 'raden «Engångsköp – inga prenumerationer …» finns');
  await page.screenshot({ path: path.join(OUT, 'kop-last-ar-844x390.png') });
  await kopKnapp(page, 'allastartar');
  ok(await page.$('[data-rad="allastartar"] .extra-ok') !== null, 'efter köpet: «✓ Upplåst» på raden');
  await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn:last-child').click());
  await page.click('#a-ar');
  await vantaPa(page, '[data-year]');
  const lastaEfter = await page.$$eval('[data-locked]', (b) => b.length);
  ok(lastaEfter === 0, `efter «Alla startår»: inga låsta startår (${lastaEfter})`);
  await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn').click());

  // ---------- 2. låst verktyg → Proffsverkstaden ----------
  await page.click('#a-spela');
  await page.waitForFunction(() => window.PV?.game && document.body.dataset.screen === 'shop', null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => import('./js/core/ui.js').then((m) => { m.closeModal(); m.openFittings(PV.game, 'verkstad'); }));
  await vantaPa(page, '[data-appkop="proffsverkstad"]');
  const lasText = await page.textContent('[data-appkop="proffsverkstad"]');
  ok(/1990/.test(lasText), `låst verktyg visar köpet: «${lasText.trim()}»`);
  await page.screenshot({ path: path.join(OUT, 'kop-last-verktyg-844x390.png') });
  await page.click('[data-appkop="proffsverkstad"]');
  await vantaPa(page, '.extra-rad.markerad[data-rad="proffsverkstad"]');
  ok(true, 'låst verktyg öppnar Extra med Proffsverkstaden markerad');
  const fore = await page.evaluate(() => ({ items: { ...PV.game.fit.items }, mul: PV.game.budbilMul }));
  await kopKnapp(page, 'proffsverkstad');
  const efter = await page.evaluate(() => ({ items: { ...PV.game.fit.items }, mul: PV.game.budbilMul }));
  ok(!fore.items.skruvdragare && efter.items.skruvdragare && efter.items.testbank && efter.items.varmluft, 'Proffsverkstaden: skruvdragare, testbank och varmluft i spelet direkt (1983)');
  ok(efter.mul === 0.5, `Proffsverkstaden: budbilen kör dubbelt så fort (budbilMul ${efter.mul})`);
  const eta = await page.evaluate(() => { const g = PV.game, p = g.shop.parts.find((x) => g.onSale(x) && x.cost < 3000); const before = g.deliveries.length; g.money += 10000; g.buy?.(p.id, 1); const d = g.deliveries[g.deliveries.length - 1]; return d && g.deliveries.length > before ? Math.round((d.eta ?? d.t ?? 0) * 10) / 10 : null; });
  console.log(`     (en beställning från grossisten: ${eta} s kvar)`);

  // ---------- 3. startkapital ----------
  const pengar0 = await page.evaluate(() => PV.game.money);
  const belopp = await page.evaluate(() => import('./js/core/kop.js').then((m) => m.belopp(PV.game, 'startkapital-liten')));
  await kopKnapp(page, 'startkapital-liten');
  const pengar1 = await page.evaluate(() => PV.game.money);
  ok(Math.round(pengar1 - pengar0) === belopp && belopp > 0, `Startkapital (litet): +${belopp} kr i spelet (${pengar0} → ${pengar1})`);
  const dubbel = await page.evaluate(() => import('./js/core/kop.js').then((m) => { const tx = { productIdentifier: 'io.eightbitcat.computerstoretycoon.startkapital.liten', transactionId: 'samma-1' }; const a = m.bokfor(tx), b = m.bokfor(tx); return [!!a, !!b]; }));
  ok(dubbel[0] && !dubbel[1], 'samma transaktion bokförs bara en gång');
  await page.screenshot({ path: path.join(OUT, 'kop-extra-agt-844x390.png') });
  const h = await page.evaluate(() => window.__h || []);
  const kop = h.filter((n) => n[0] === 'kop');
  ok(kop.length >= 3 && kop.every((k) => /^io\.eightbitcat\./.test(k[1]) && k[2] > 0 && k[3] === 'SEK'), `statistiken fick kop med vara, pris och valuta vid varje köp (${JSON.stringify(kop)})`);
  ok(h.some((n) => n[0] === 'butik' && n[1]) && h.filter((n) => n[0] === 'kopStart').length >= kop.length, 'statistiken fick butik med plats och kopStart före köpen');
  ok(!page.fel.length, 'inga sidfel' + (page.fel.length ? ': ' + page.fel.join(' | ') : ''));
  await ctx.close();
}

// ---------- 4. återställ köp i en ny webbläsare ----------
{
  const { ctx, page } = await nySida(['proffsverkstad', 'supporter']);
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  const fore = await page.evaluate(() => import('./js/core/kop.js').then((m) => m.kopLage().kopt));
  // den tysta återställningen vid start kommer efter 3 s – tryck på knappen före
  await page.evaluate(() => import('./js/core/ui-app.js').then((m) => m.openInstallningar()));
  await vantaPa(page, '[data-i="aterstall"]');
  await page.click('[data-i="aterstall"]');
  await page.waitForTimeout(600);
  const efter = await page.evaluate(() => ({ kopt: JSON.parse(localStorage.getItem('pixelverkstan_kop')).kopt, guld: !!PV.game.fit.items.guldskylt, skruv: !!PV.game.fit.items.skruvdragare }));
  ok(!fore.length && efter.kopt.includes('proffsverkstad') && efter.kopt.includes('supporter'), `Återställ köp: ${efter.kopt.join(', ')}`);
  ok(efter.guld && efter.skruv, 'återställda köp syns i spelet (guldskylten och verktygen)');
  await page.evaluate(() => import('./js/core/ui.js').then((m) => m.closeModal()));
  // guldskylten sitter i skyltfönstret längst upp på golvet – större fönster så att HUD:en inte täcker den
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'kop-guldskylt-1280x900.png') });
  const guldPal = await page.evaluate(async () => { await import('./js/core/avatar.js'); const m = await import('./js/core/kop.js'); return m.har('supporter'); });
  ok(guldPal, 'Supporter är aktivt för avatarens guldfärger');
  ok(!page.fel.length, 'inga sidfel' + (page.fel.length ? ': ' + page.fel.join(' | ') : ''));
  await ctx.close();
}

// ---------- 6. webben: allt upplåst ----------
{
  const { ctx, page } = await nySida(null, `${BAS}/index.html`);
  await vantaPa(page, '.shop-pick');
  const r = await page.evaluate(() => import('./js/core/kop.js').then((m) => ({ alla: m.PRODUKTER.every((p) => m.ager(p.id)), las: m.medLas() })));
  ok(r.alla && !r.las, 'webben: alla köp räknas som upplåsta, inget lås');
  await page.click('[data-shop="dator"]');
  await vantaPa(page, '[data-year]');
  ok((await page.$$('[data-locked]')).length === 0, 'webben: inga låsta startår');
  await page.click('[data-year="1983"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  ok(await page.$('[data-h="extra"]') === null, 'webben: ingen 💎-knapp i HUD:en');
  ok(await page.evaluate(() => !PV.game.fit.items.skruvdragare && (PV.game.budbilMul || 1) === 1), 'webben: inga köpta saker i spelet');
  ok(!page.fel.length, 'inga sidfel' + (page.fel.length ? ': ' + page.fel.join(' | ') : ''));
  await ctx.close();
}

// ---------- 7. framhävt köp från App Store-sidan (Game Center-pluginens promoted(), core/kop.js startFramhavda) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(lasLage, []);
  await ctx.addInitScript(() => { window.__gcTest = { promoted: async () => ({ productId: 'io.eightbitcat.computerstoretycoon.proffsverkstad' }), addListener: () => ({ remove() {} }) }; });
  const page = await ctx.newPage(); const sidfel = []; page.on('pageerror', (e) => sidfel.push(e.message));
  await page.route('https://**/*', (r) => r.fulfill({ status: 503, body: '{}' }));
  await page.goto(`${BAS}/index.html?applage=app`);
  await page.waitForFunction(() => (window.__kopt || []).length > 0, null, { timeout: 20000 }).catch(() => {});
  const kopt = await page.evaluate(() => window.__kopt || []);
  ok(kopt.length === 1 && /proffsverkstad$/.test(kopt[0]), `framhävt köp startar köpet direkt: ${kopt.join(', ') || 'inget köp'}`);
  ok(await page.$('.extra-dlg [data-rad="proffsverkstad"]') !== null, 'framhävt köp öppnar Extra på Proffsverkstaden');
  await page.screenshot({ path: path.join(OUT, 'kop-framhavt-844x390.png') });
  ok(!sidfel.length, `framhävt köp: inga sidfel (${sidfel.join(' | ')})`);
  await ctx.close();
}

// ---------- 8. Tidsmaskinen (1.1.8): syns först när Apple har priset, köpet dubblar erfarenheten ----------
{
  // Apple har inget pris än (köpet granskas): raden syns inte
  const { ctx, page } = await nySida([], undefined, () => { const g = window.__test.plugg.getProducts; window.__test.plugg.getProducts = async (a) => { const r = await g(a); return { products: r.products.filter((p) => !/tidsmaskin/.test(p.identifier)) }; }; });
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
  await page.evaluate(() => import('./js/core/ui-app.js').then((m) => m.openExtra()));
  await vantaPa(page, '.extra-dlg');
  await page.waitForFunction(() => /39,00/.test(document.querySelector('[data-kop="robotpaket"]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
  ok(await page.$('[data-rad="tidsmaskin"]') === null, 'utan pris från Apple: Tidsmaskinen syns inte i Extra');
  ok(!page.fel.length, 'inga sidfel' + (page.fel.length ? ': ' + page.fel.join(' | ') : ''));
  await ctx.close();
}
{
  const { ctx, page } = await nySida([]);
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
  await page.evaluate(() => import('./js/core/ui-app.js').then((m) => m.openExtra()));
  await vantaPa(page, '[data-rad="tidsmaskin"]');
  await page.waitForFunction(() => /39,00/.test(document.querySelector('[data-kop="tidsmaskin"]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
  ok(/39,00/.test(await page.textContent('[data-kop="tidsmaskin"]')), 'med pris: Tidsmaskinen i Extra med Apples pris');
  ok(await page.$('[data-rad="tidsmaskin"] .extra-ikon img.pxi, [data-rad="tidsmaskin"] img.pxi') !== null, 'Tidsmaskinen har pixelikonen (timglaset)');
  await page.evaluate(() => document.querySelector('[data-rad="tidsmaskin"]').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT, 'kop-tidsmaskin-844x390.png') });
  const fore = await page.evaluate(() => ({ mul: PV.game.xpMul || 1, xp: PV.game.xpOf(10) }));
  await kopKnapp(page, 'tidsmaskin');
  const efter = await page.evaluate(() => ({ mul: PV.game.xpMul, xp: PV.game.xpOf(10) }));
  ok(fore.mul === 1 && efter.mul === 2 && Math.abs(efter.xp - fore.xp * 2) <= 1, `Tidsmaskinen: dubbel erfarenhet (xpOf(10) ${fore.xp} → ${efter.xp})`);
  ok(!page.fel.length, 'inga sidfel' + (page.fel.length ? ': ' + page.fel.join(' | ') : ''));
  await ctx.close();
}

await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

// Betygsfrågan i Computer Store Tycoon (core/betyg.js) med en låtsad InAppReview (window.__betygTest) – inget går till
// Apple. Kontrollerar reglerna: aldrig för en ny spelare (3 glada ögonblick eller 3 speldagar), bara i ett glatt
// ögonblick (game.emit('glad')), högst var 120:e dag, aldrig från knappen «Betygsätt» (den öppnar App Store på
// «Skriv ett omdöme»), och att statistiken får betyg_fragad.
//   node tools/betyg-test.mjs [bas=http://127.0.0.1:8786]
import { createRequire } from 'module';

const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const BAS = process.argv[2] || 'http://127.0.0.1:8786';

let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
await ctx.addInitScript(() => {
  window.__fragor = 0; window.__lankar = [];
  window.__betygTest = { requestReview: () => { window.__fragor++; return Promise.resolve(); } };
  window.__flerspelTest = (u) => window.__lankar.push(u);
});
const page = await ctx.newPage();
const sidfel = [];
page.on('pageerror', (e) => sidfel.push(e.message));
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
await page.goto(`${BAS}/index.html?applage=app`);
await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
await page.evaluate(() => { window.__h = []; const s = window.stats8; if (s) { const o = s.h.bind(s); s.h = (n) => { window.__h.push(n); return o(n); }; } });

const glad = async (orsak = 'nyttAr') => { await page.evaluate((o) => PV.game.emit('glad', { orsak: o }), orsak); await page.waitForTimeout(3000); return page.evaluate(() => window.__fragor); };
const lage = () => page.evaluate(() => JSON.parse(localStorage.getItem('pixelverkstan_betyg') || '{}'));

ok((await lage()).dagar === 1, `första speldagen räknas (${(await lage()).dagar})`);
ok(await glad() === 0, 'ny spelare, 1:a glada ögonblicket: ingen fråga');
ok(await glad('lokal') === 0, '2:a glada ögonblicket: ingen fråga');
ok(await glad('niva') === 1, '3:e glada ögonblicket: Apples ruta frågas (en gång)');
ok((await lage()).orsak === 'niva', `orsaken sparas (${(await lage()).orsak})`);
ok(await glad() === 1, 'direkt efter: ingen ny fråga (högst var 120:e dag)');
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pixelverkstan_betyg')); s.senast = Date.now() - 119 * 864e5; localStorage.setItem('pixelverkstan_betyg', JSON.stringify(s)); });
ok(await glad() === 1, 'efter 119 dagar: fortfarande ingen fråga');
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pixelverkstan_betyg')); s.senast = Date.now() - 121 * 864e5; localStorage.setItem('pixelverkstan_betyg', JSON.stringify(s)); });
ok(await glad() === 2, 'efter 121 dagar: en ny fråga');

// tre speldagar räcker också (utan glada ögonblick) – men frågan kommer ändå bara i ett glatt ögonblick
await page.evaluate(() => localStorage.setItem('pixelverkstan_betyg', JSON.stringify({ dagar: 3, glada: 0, dag: 'x' })));
await page.evaluate(() => PV.game.emit('change'));
await page.waitForTimeout(500);
ok(await page.evaluate(() => window.__fragor) === 2, 'tre speldagar men inget glatt ögonblick: ingen fråga');
ok(await glad('rival') === 3, 'tre speldagar + första glada ögonblicket: frågan ställs');

// knappen «Betygsätt» i inställningarna frågar aldrig Apples ruta – den öppnar App Store
await page.evaluate(() => import('./js/core/ui-app.js').then((m) => m.openInstallningar()));
await page.waitForSelector('[data-i="betyg"]');
await page.click('[data-i="betyg"]');
await page.waitForTimeout(400);
const lankar = await page.evaluate(() => window.__lankar);
ok(lankar.includes('https://apps.apple.com/app/id6846566603?action=write-review'), `«Betygsätt» öppnar ${lankar.join(', ')}`);
ok(await page.evaluate(() => window.__fragor) === 3, '«Betygsätt» ställer ingen ny fråga');
const h = await page.evaluate(() => window.__h);
ok(h.filter((n) => n === 'betyg_fragad').length === 3, `statistiken: betyg_fragad ×${h.filter((n) => n === 'betyg_fragad').length}`);
ok(!sidfel.length, 'inga sidfel' + (sidfel.length ? ': ' + sidfel.join(' | ') : ''));

await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

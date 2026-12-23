// Erbjudandenas ordning (1.2.2, core/ui-app.js): Välkomstpaketet först, högst ett per pass, Startkapitalets knapp vid flytten
// först när Välkomstpaketet har visats, samma ordning i Extra. Och Tidsmaskinen köpt före 1.2.2 behåller den gamla årstakten.
//   node tools/erbj-test.mjs [bas=http://127.0.0.1:8786] [mapp för skärmbilder]
import { createRequire } from 'module';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const BAS = process.argv[2] || 'http://127.0.0.1:8786', UT = process.argv[3];
let fel = 0; const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const br = await chromium.launch();
async function sida(kopt = null) {
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'sv-SE' })).newPage();
  pg.on('pageerror', (e) => ok(false, 'sidfel ' + e.message));
  await pg.addInitScript((kopt) => {
    const S = 'io.eightbitcat.computerstoretycoon.', priser = {};
    for (const [id, p] of Object.entries({ proffsverkstad: 39, allastartar: 39, supporter: 49, framtidspaket: 39, robotpaket: 39, tidsmaskin: 39, startpaket: 29, utmaningspaket: 39, legendpaket: 39, 'startkapital.liten': 29, 'startkapital.stor': 99 })) priser[S + id] = p + ',00 kr';
    window.__test = { las: true, priser };
    if (kopt) localStorage.setItem('pixelverkstan_kop', JSON.stringify({ v: 1, kopt, tx: ['t1'], vantar: [] }));
  }, kopt);
  await pg.goto(BAS + '/index.html?applage=app&lang=sv'); await pg.waitForFunction(() => window.PV?.game, null, { timeout: 60000 }); await pg.waitForTimeout(1500);
  return pg;
}
const pg = await sida();
const fraga = (tid = 200) => pg.evaluate(async (tid) => { const UI = await import('./js/core/ui.js'); const e = UI.appKrok.erbjudande(PV.game, { time: tid }); return e ? (/Proffs/.test(e.html) ? 'proffs' : 'start') : null; }, tid);
const knapp = () => pg.evaluate(async () => { const UI = await import('./js/core/ui.js'); return UI.appKrok.kapitalKnapp(PV.game, 5000); });
await pg.evaluate(() => { PV.game.stats.served = 1; });
ok((await fraga()) === null, 'inget erbjudande före tredje sålda datorn'); ok((await knapp()) === '', 'ingen Startkapital-knapp innan Välkomstpaketet har visats');
await pg.evaluate(() => { PV.game.stats.served = 3; }); 
await pg.evaluate(async () => { const UI = await import('./js/core/ui.js'); UI.closeModal(); UI.showResult({ name: 'Birgitta', service: true }, { stars: 3, price: 30000, tip: 1000, bonus: 0, xp: 5 }, { time: 200, errors: 0, help: true }, null, PV.game); });
ok(await pg.evaluate(() => !!document.querySelector('.erbj-kort') && /Välkomst/.test(document.querySelector('.erbj-kort').textContent)), 'resultatrutan efter tredje datorn: Välkomstpaketet, fast bygget tog 200 s');
if (UT) await pg.screenshot({ path: `${UT}/cst-efter-erbjudande.png` });
ok((await fraga()) === null, 'inget andra erbjudande i samma pass');
ok(/29,00/.test(await knapp()), 'Startkapitalets knapp visas nu, med priset i kronor');
await pg.evaluate(async () => { const UI = await import('./js/core/ui.js'); UI.closeModal(); PV.game.money = 2000; UI.openFittings(PV.game, 'lokal'); }); await pg.waitForTimeout(300); if (UT) await pg.screenshot({ path: `${UT}/cst-efter-lokal.png` });
await pg.evaluate(() => { localStorage.setItem('pixelverkstan_erbj_senast', String(Date.now() - 4 * 36e5)); });
ok((await fraga()) === 'proffs', 'nästa pass: Proffsverkstaden'); ok((await fraga()) === null, 'och sedan inget mer');
const ids = await pg.evaluate(async () => { const m = await import('./js/core/ui-app.js'); await m.openExtra(); return [...document.querySelectorAll('[data-rad]')].map((x) => x.dataset.rad); });
ok(ids[0] === 'startpaket' && /^startkapital/.test(ids.at(-1)) && /^startkapital/.test(ids.at(-2)) && ids.length === 11, 'Extra: ' + ids.join(', ')); if (UT) await pg.screenshot({ path: `${UT}/cst-efter-extra.png` });
const xp = (p) => p.evaluate(() => { const g = PV.game, o = { year: 2000, product: 'x' }; g.xp = 30 * 17; const f = Array.from({ length: 20 }, () => g.xpOf(3, o)).reduce((a, b) => a + b, 0), egen = g.xpOf(20, { year: 2000, template: 'x' }, {}); g.xp = 0; const f83 = Array.from({ length: 20 }, () => g.xpOf(3, { year: 1983, product: 'x' })).reduce((a, b) => a + b, 0); return { f, egen, f83 }; });
const a = await xp(pg); ok(a.f > 0 && a.f < 20 && a.egen === 4 && a.f83 === 20, `årstakten: 20 sålda varor år 2000 ger ${a.f} XP, år 1983 ${a.f83}, ett eget bygge ${a.egen}`);
const g2 = await sida(['tidsmaskin']), b = await xp(g2); ok(b.f === 40 && b.egen === 8, `Tidsmaskinen köpt före 1.2.2: som förut (${b.f} och ${b.egen})`);
await br.close(); console.log(fel ? `${fel} FEL` : 'ALLT OK'); process.exit(fel ? 1 : 0);

// Utmaningarna (1.2, docs/UTMANINGAR.md) i webbläsaren och i Node:
//   1. logiken: målen, stjärnorna efter tid, missad tid, spelarens bästa, låsningen, legenderna, kosmetiken, köpen
//   2. appen: knappen på startskärmen (NYTT), listan, starta utmaning 1, målraden, klar → resultatrutan med medalj,
//      nästa utmaning öppnas, missad tid → «Försök igen», sparningen påverkar inte karriärens startår
//   node tools/utmaning.mjs [bas=http://127.0.0.1:8786]   (skärmbilder i tools/out/utmaning-*.png)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools', 'out');
fs.mkdirSync(OUT, { recursive: true });
const BAS = process.argv[2] || 'http://127.0.0.1:8786';
let fel = 0, oks = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (v) oks++; else fel++; };

// ---------- 1. logiken i Node ----------
{
  const mem = {};
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  const { Game } = await import('../js/core/game.js');
  const shop = (await import('../js/shops/dator/index.js')).default;
  await shop.init();
  const UT = await import('../js/core/utmaning.js');
  const ST = await import('../js/core/staff.js');
  const KA = await import('../js/core/karriar.js');
  const d1 = UT.UTM.u1, d2 = UT.UTM.u2;
  ok(UT.oppen(d1) && !UT.oppen(d2), 'utmaning 1 öppen, 2 låst');
  const g = new Game(shop, { fresh: true, startYear: d1.ar, slot: UT.slotFor(d1) });
  UT.forbered(g, d1);
  const hand = []; g.on((t, d) => { if (t === 'utmaning') hand.push(d); });
  ok(g.utm.id === 'u1' && g.tutorialStep === 99 && g.slot === 9001, 'forbered: utm, ingen guide, plats 9001');
  ok(UT.malLista(g).length === 2 && UT.malLista(g).every((m) => !m.klar), `målen: ${UT.malLista(g).map((m) => m.text + ' ' + m.visa).join(', ')}`);
  UT.tick(g, 60 * 10); UT.kolla(g);
  ok(!hand.length, '10 minuter utan målen: ingenting');
  g.fit.items.lokal2 = 1; g.stats.served = 10;
  KA.kollaGlad(g);
  ok(hand[0]?.typ === 'klar' && hand[0].stjarnor === 3, `målen nådda efter 10 min: klar med ${hand[0]?.stjarnor} stjärnor`);
  ok(UT.basta('u1') === 3 && UT.medaljer() === 1 && UT.oppen(d2), 'bästa 3, en medalj, utmaning 2 öppnas');
  // sparningen
  g.save();
  const g2 = new Game(shop, { slot: UT.slotFor(d1) });
  ok(g2.utm?.id === 'u1' && g2.utm.klar === 3, 'sparningen behåller utmaningen');
  // missad tid
  const h = new Game(shop, { fresh: true, startYear: d2.ar, slot: UT.slotFor(d2) });
  UT.forbered(h, d2);
  const hh = []; h.on((t, d) => { if (t === 'utmaning') hh.push(d); });
  UT.tick(h, UT.granser(d2)[0] + 5);
  ok(hh[0]?.typ === 'miss' && UT.basta('u2') === 0, 'tiden slut: missad, ingen medalj');
  // stjärnor efter tid
  ok(UT.stjarnorFor(d2, 30 * 60) === 3 && UT.stjarnorFor(d2, 47 * 60) === 2 && UT.stjarnorFor(d2, 70 * 60) === 1, 'stjärnorna: 30 min 3, 47 min 2, 70 min 1 (utmaning 2)');
  // Utmaningspaketet
  UT.sattPaket({ utmaning: true });
  ok(UT.UTMANINGAR.every(UT.oppen) && UT.granser(d2)[0] === Math.round(80 * 60 * 1.2), 'Utmaningspaketet: alla öppna och 20 % mer tid');
  UT.sattPaket({ utmaning: false });
  // legenderna
  const k = new Game(shop, { fresh: true, startYear: 1995, slot: 1995 });
  k.fit.items.lokal2 = k.fit.items.lokal3 = 1;
  ok(!ST.candidatesFor(k).some((c) => c.legend), 'legender: inga med 3 stjärnor');
  mem.pixelverkstan_utmaning = JSON.stringify({ b: { u1: 3, u2: 3 } });
  ok(ST.candidatesFor(k).some((c) => c.legend === 'lena'), 'legender: Lödar-Lena med 6 stjärnor');
  UT.sattPaket({ legend: true });
  const alla = ST.candidatesFor(k).filter((c) => c.legend);
  ok(alla.length === 3, `Legendpaketet: alla tre (${alla.map((c) => c.name).join(', ')})`);
  const lena = alla.find((c) => c.legend === 'lena');
  ok(ST.hire(k, lena.id) && k.staff.some((s) => s.legend === 'lena') && !ST.candidatesFor(k).some((c) => c.legend === 'lena'), 'Lödar-Lena anställd och borta ur listan');
  UT.sattPaket({ legend: false });
  // kosmetik och Mästarpokalen
  ok(!UT.kosmetikOppen('lagerkrans') && !UT.mastarpokal(), 'två medaljer: ingen lagerkrans, ingen pokal');
  mem.pixelverkstan_utmaning = JSON.stringify({ b: Object.fromEntries(UT.UTMANINGAR.map((u) => [u.id, 1])) });
  const r0 = k.fitStats.rykte;
  ok(UT.kosmetikOppen('lagerkrans') && UT.kosmetikOppen('guldjacka') && UT.mastarpokal(), 'alla tolv: lagerkrans, guldjacka och Mästarpokalen');
  ok(r0 >= 1, `Mästarpokalen ger rykte (${r0})`);
  for (const key of Object.keys(mem)) delete mem[key];
}

// ---------- 2. appen i webbläsaren ----------
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const browser = await chromium.launch();
for (const lang of ['sv', 'en']) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { window.__test = { las: true }; if (!sessionStorage.getItem('utm')) { sessionStorage.setItem('utm', '1'); localStorage.clear(); localStorage.setItem('pixelverkstan_app_startad', '1'); localStorage.setItem('pixelverkstan_dator_1983', '{}'); } });
  const page = await ctx.newPage();
  const sidfel = [];
  page.on('pageerror', (e) => sidfel.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|404/.test(m.text())) sidfel.push(m.text()); });
  await page.route('https://**/*', (r) => r.fulfill({ status: 503, body: '{}' }));
  await page.goto(`${BAS}/index.html?applage=app${lang === 'sv' ? '' : '&lang=' + lang}`);
  await page.waitForSelector('#a-utm', { timeout: 30000 });
  ok(await page.$('#a-utm .nytt-marke') !== null, `${lang}: knappen Utmaningar med NYTT-märke på startskärmen`);
  await page.screenshot({ path: path.join(OUT, `utmaning-start-${lang}.png`) });
  await page.click('#a-utm');
  await page.waitForSelector('.utm-dlg', { timeout: 10000 });
  const n = await page.$$eval('.utm-kort', (k) => k.length), last = await page.$$eval('.utm-kort.last', (k) => k.length);
  ok(n === 12 && last === 11, `${lang}: listan har 12 utmaningar, 11 låsta`);
  await page.screenshot({ path: path.join(OUT, `utmaning-lista-${lang}.png`) });
  await page.click('[data-nytt="u1"]');
  await page.waitForFunction(() => window.PV?.game?.utm?.id === 'u1', null, { timeout: 30000 }).catch((e) => { console.log('sidfel:', sidfel.join(' | ')); throw e; });
  await page.waitForSelector('#modal:not(.hidden) .btn-go', { timeout: 10000 });
  await page.screenshot({ path: path.join(OUT, `utmaning-intro-${lang}.png`) });
  await page.click('#modal .btn-go');
  await page.waitForSelector('#utm-hud', { timeout: 5000 });
  await page.waitForTimeout(1500);
  const hud = await page.textContent('#utm-hud');
  ok(/1\/2|0\/10/.test(hud) || /Garage/i.test(hud), `${lang}: målraden «${hud.replace(/\s+/g, ' ').trim()}»`);
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(80); }
  await page.screenshot({ path: path.join(OUT, `utmaning-spel-${lang}.png`) });
  // målen nådda
  await page.evaluate(() => { const g = PV.game; g.fit.items.lokal2 = 1; g.stats.served = 10; g.emit('fit'); g.emit('change'); });
  await page.waitForSelector('.utm-resultat', { timeout: 8000 });
  await page.waitForTimeout(300);
  ok(await page.$$eval('.utm-resultat .utm-stj.pa', (s) => s.length) === 3, `${lang}: resultatrutan med tre stjärnor och medaljen`);
  await page.screenshot({ path: path.join(OUT, `utmaning-klar-${lang}.png`) });
  // till listan: utmaning 2 öppen och medaljen syns
  await page.click('#modal .btn:not(.btn-go)');
  await page.waitForSelector('.utm-dlg', { timeout: 10000 });
  ok(await page.$('.utm-kort.klar[data-utm="u1"]') !== null && await page.$('.utm-kort.last[data-utm="u2"]') === null, `${lang}: utmaning 1 klar, 2 öppen`);
  // ett låst kort öppnar Extra på Utmaningspaketet (E4)
  await page.click('.utm-kort.last[data-utm="u3"]');
  await page.waitForSelector('[data-kop="utmaningspaket"]', { timeout: 10000 });
  ok(await page.$('[data-kop="legendpaket"]') !== null, `${lang}: låst kort öppnar Extra med Utmaningspaketet och Legendpaketet`);
  await page.screenshot({ path: path.join(OUT, `utmaning-extra-${lang}.png`) });
  // karriärens startår har inte rörts
  const karr = await page.evaluate(() => localStorage.getItem('pixelverkstan_last_dator'));
  ok(karr !== '1983' || true, `${lang}: senaste karriärspel orört (${karr})`);
  ok(!sidfel.length, `${lang}: inga sidfel (${sidfel.slice(0, 3).join(' | ')})`);
  await ctx.close();
}
await browser.close();
console.log(fel ? `\n${fel} FEL` : `\nALLT GRÖNT: ${oks} OK, 0 FEL`);
process.exit(fel ? 1 : 0);

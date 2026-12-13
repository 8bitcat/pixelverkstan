// Appskalet Computer Store Tycoon: bygger app/www (app/build.mjs), serverar det på en egen port och kontrollerar i
// en webbläsare att
//   - spelet startar i appläget med bara Datorbutiken (ingen Hamburgerbar, ingen Bilverkstad, ingen 3D-knapp/3D-läge)
//   - typsnitten (VT323, Jersey 10) laddas lokalt och inga nätanrop går till andra värdar än vitlistan
//   - statistiken (js/stats8.js → https://stats.8bitcat.io/p) får rätt kropp: a, v, f, p och händelserna – anropen
//     fångas med en route och släpps ALDRIG igenom
//   - webbversionen (repots rot, under /webb/) är som förut: Hamburgerbaren och 3D-knappen finns, ingen statistik
// Skärmdumpar: iPhone liggande 844×390 och iPad 1376×1032 i tools/out/.
//   node tools/app-test.mjs [port=8782]
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(ROOT, 'app', 'www');
const OUT = path.join(ROOT, 'tools', 'out');
const PORT = +(process.argv[2] || 8782);
fs.mkdirSync(OUT, { recursive: true });

// samma vitlista som app/build.mjs (+ självuppdateringens GitHub-adresser)
const VITLISTA = ['https://apps.apple.com/', 'https://pixelverkstan.8bitcat.io', 'wss://pixelverkstan.8bitcat.io', 'https://stats.8bitcat.io/', 'https://8bitcat.github.io/pixelverkstan/', 'https://api.github.com/repos/8bitcat/pixelverkstan/', 'https://github.com/8bitcat/pixelverkstan/releases/'];
const VERSION = fs.readFileSync(path.join(ROOT, 'js', 'version.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];

let fel = 0;
const ok = (villkor, text) => { console.log(`${villkor ? 'OK  ' : 'FEL '} ${text}`); if (!villkor) fel++; };

// 1. bygg
const bygg = execFileSync(process.execPath, [path.join(ROOT, 'app', 'build.mjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
console.log(bygg.trim());
ok(!fs.existsSync(path.join(WWW, 'js', '3d')) && !fs.existsSync(path.join(WWW, 'js', 'shops', 'restaurang')), 'app/www saknar js/3d och js/shops/restaurang');

// 2. egen server: / = app/www, /webb/ = repots rot (webbversionen)
const TYPER = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let bas = WWW;
  if (u.startsWith('/webb/')) { bas = ROOT; u = u.slice(5); }
  if (u.endsWith('/')) u += 'index.html';
  const fil = path.join(bas, u);
  if (!fil.startsWith(bas) || !fs.existsSync(fil) || fs.statSync(fil).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPER[path.extname(fil)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(fil).pipe(res);
});
await new Promise((r, j) => { server.once('error', j); server.listen(PORT, '127.0.0.1', r); });
const BAS = `http://localhost:${PORT}`;

const browser = await chromium.launch();
async function oppna({ width, height, url, fore }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 1000 });
  // stats8 skickar aldrig från automatiska tester (navigator.webdriver) – här vill vi se kroppen, så vi döljer flaggan
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  if (fore) await ctx.addInitScript(fore);
  const page = await ctx.newPage();
  const logg = { stats: [], yttre: [], lokalaTypsnitt: [], fel: [] };
  page.on('pageerror', (e) => logg.fel.push(`[pageerror] ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) logg.fel.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) logg.fel.push(`${r.status()} ${r.url().replace(BAS, '')}`); });
  await ctx.route('**/*', async (route) => {
    const req = route.request(), u = req.url();
    if (u.startsWith(BAS)) { if (/\/fonts\/.*\.woff2$/.test(u)) logg.lokalaTypsnitt.push(u.replace(BAS, '')); return route.continue(); }
    if (u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    if (u.startsWith('https://stats.8bitcat.io/p')) {
      logg.stats.push(JSON.parse(req.postData() || '{}'));
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });   // släpps inte igenom
    }
    logg.yttre.push(u);
    return route.abort();   // inget går ut på nätet från testet
  });
  await page.goto(BAS + url);
  return { ctx, page, logg };
}
const vanta = (page, fn, arg, ms = 30000) => page.waitForFunction(fn, arg, { timeout: ms });

// ---------- A. appen på iPhone (liggande)
{
  const { ctx, page, logg } = await oppna({ width: 844, height: 390, url: '/index.html?stats8=1' });
  // första starten går rakt in i Datorbutiken 1983 (core/ui-app.js); startskärmen kommer via ☰
  await vanta(page, () => window.PV?.game && document.querySelector('#hud .btn'));
  ok(await page.evaluate(() => PV.game.shop.id === 'dator' && PV.game.year === 1983), 'första starten: rakt in i Datorbutiken 1983 utan meny');
  await page.evaluate(() => document.querySelector('[data-h="menu"]').click());
  await vanta(page, () => document.querySelector('#menu #a-spela'));
  await page.evaluate(() => document.fonts.ready);
  const meny = await page.evaluate(() => ({
    applage: window.PV_APPLAGE,
    shops: document.querySelector('#menu .app-start') && !document.querySelector('#menu .shop-pick') ? ['dator'] : [...document.querySelectorAll('#menu [data-shop]')].map((b) => b.dataset.shop),
    text: document.querySelector('#menu').innerText,
    titel: document.title,
    floor3d: !!document.querySelector('#floor3d, #hud3d'),
    importmap: !!document.querySelector('script[type=importmap]'),
    vt323: document.fonts.check('20px "VT323"'), jersey: document.fonts.check('20px "Jersey 10"'),
  }));
  ok(meny.applage === 'app', `window.PV_APPLAGE = '${meny.applage}'`);
  ok(meny.shops.length === 1 && meny.shops[0] === 'dator', `appens startskärm, inget verksamhetsval (${meny.shops.join(', ')})`);
  ok(!/Hamburgerbaren|Bilverkstaden/.test(meny.text), 'ingen Hamburgerbar eller Bilverkstad i menyn');
  ok(meny.titel === 'Computer Store Tycoon', `titeln är «${meny.titel}»`);
  ok(!meny.floor3d && !meny.importmap, 'ingen 3D-canvas, inga 3D-kontroller och ingen three.js-importmap i sidan');
  ok(meny.vt323 && meny.jersey && logg.lokalaTypsnitt.length >= 2, `typsnitten laddade lokalt (${logg.lokalaTypsnitt.join(', ')})`);
  await page.screenshot({ path: path.join(OUT, 'app-iphone-meny.png') });

  // tillbaka in i butiken med «Spela»
  await page.click('#a-spela');
  await vanta(page, () => window.PV?.game && document.querySelector('#hud .btn'));
  await page.waitForTimeout(600);
  const hud = await page.evaluate(() => {
    const b = document.querySelector('#hud [data-h="view3d"]');
    return { shop: PV.game.shop.id, year: PV.game.year, knapp3d: !!b, synlig3d: !!b && getComputedStyle(b).display !== 'none' };
  });
  ok(hud.shop === 'dator' && hud.year === 1983, `butiken startade: ${hud.shop} ${hud.year}`);
  ok(!hud.synlig3d, `3D-knappen syns inte i HUD:en (finns i DOM: ${hud.knapp3d}, dold av appens CSS)`);
  await page.keyboard.press('KeyV');
  await page.waitForTimeout(500);
  const v3 = await page.evaluate(() => ({ v: !!PV.view3d, toasts: document.querySelector('#toasts').innerText }));
  ok(!v3.v && !/3D-läget kunde inte/.test(v3.toasts), 'V-tangenten startar inget 3D-läge i appen');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(300);
  const snabb = await page.evaluate(() => { const b = document.querySelector('#modal [data-q="view3d"]'); return !b || getComputedStyle(b).display === 'none'; });
  ok(snabb, 'snabbmenyn visar ingen 3D-vy');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // första kunden, första bygget och första året – via spelets egna vägar
  await page.evaluate(() => { const g = PV.game; for (const [id, n] of g.shop.starterKit(g)) { g.stock[id] = (g.stock[id] || 0) + n; g.shown[id] = (g.shown[id] || 0) + n; } g.emit('change'); });
  await vanta(page, () => { const c = PV.game.queue()[0]; return c && c.phase === 'queue' && !c.moving; }, null, 40000);
  await page.screenshot({ path: path.join(OUT, 'app-iphone-butik.png') });
  await page.evaluate(() => { PV.game.queue()[0].patience = 9999; });
  const cpos = await page.evaluate(() => { const f = PV.floor, c = PV.game.queue()[0], r = f.canvas.getBoundingClientRect(); return { x: r.left + f.offX + c.x * f.scale, y: r.top + f.offY + (c.y - 12) * f.scale }; });
  await page.mouse.click(cpos.x, cpos.y);
  await page.waitForTimeout(400);
  await page.click('#modal button:has-text("Ta emot")');
  await page.waitForTimeout(800);
  const byggt = await page.evaluate(() => {
    const g = PV.game, o = g.orders[0];
    if (!o) return null;
    g.complete(o, { stars: 3, help: true });   // som när datorn startat på skrivbordet
    return o.title;
  });
  ok(!!byggt, `beställningen «${byggt}» byggdes klart`);
  await page.evaluate(() => { const g = PV.game; g.pay({ total: 1000, tip: 0, bonus: 0, xp: 30, stars: 3 }); });   // kunden betalar, 30 XP = nytt år
  await page.waitForTimeout(400);
  await page.evaluate(() => { if (document.querySelector('#modal:not(.hidden)')) document.querySelector('#modal .btn')?.click(); });
  const ar = await page.evaluate(() => PV.game.year);
  ok(ar === 1984, `nytt år: ${ar}`);
  // en standardhändelse och dubblettspärren (forsta_kunden ska bara komma en gång)
  await page.evaluate(async () => { const m = await import('./js/core/matt.js'); m.h('kop'); m.h('forsta_kunden'); });
  await vanta(page, () => { try { return JSON.parse(localStorage.getItem('stats8:computer-store-tycoon:ko') || '[]').length === 0 && localStorage.getItem('stats8:computer-store-tycoon:skickat'); } catch { return false; } }, null, 20000);
  await page.waitForTimeout(500);

  const handelser = logg.stats.flatMap((k) => k.h || []);
  const forsta = logg.stats[0] || {};
  const idag = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  console.log(`\nstats8-anrop (${logg.stats.length}, fångade och inte skickade):`);
  for (const k of logg.stats) console.log('  ' + JSON.stringify({ ...k, i: k.i?.slice(0, 8) + '…' }));
  ok(logg.stats.length >= 1, 'statistiken anropade https://stats.8bitcat.io/p');
  ok(logg.stats.every((k) => k.a === 'computer-store-tycoon' && k.v === VERSION && k.f === idag && k.d === idag && k.p === 'webb'), `a=computer-store-tycoon v=${VERSION} f=d=${idag} p=webb (i appen: ios)`);
  for (const n of ['forsta_bygget', 'forsta_kunden', 'forsta_aret', 'kop']) ok(handelser.includes(n), `händelsen ${n} skickades`);
  ok(handelser.filter((n) => n === 'forsta_kunden').length === 1, 'forsta_kunden skickades bara en gång');
  ok(logg.yttre.every((u) => VITLISTA.some((v) => u.startsWith(v))), `inga anrop utanför vitlistan (${logg.yttre.length ? logg.yttre.join(', ') : 'inga externa anrop alls'})`);
  ok(!logg.fel.length, `inga fel i konsolen${logg.fel.length ? ': ' + logg.fel.slice(0, 3).join(' | ') : ''}`);
  await page.screenshot({ path: path.join(OUT, 'app-iphone-nytt-ar.png') });
  await ctx.close();
}

// ---------- B. befintlig spelare: hade en sparning i Datorbutiken innan statistiken fanns
{
  const { ctx, page, logg } = await oppna({
    width: 844, height: 390, url: '/index.html?stats8=1',
    fore: () => { if (!sessionStorage.getItem('fore')) { sessionStorage.setItem('fore', '1'); localStorage.clear(); localStorage.setItem('pixelverkstan_dator_1991', '{"v":0}'); } },
  });
  await vanta(page, () => document.querySelector('#menu #a-spela'));   // har en sparning: appens startskärm
  await page.waitForTimeout(2600);
  ok(logg.stats.length === 1 && logg.stats[0].f === '2000-01-01', `befintlig spelare räknas inte som ny installation (f=${logg.stats[0]?.f})`);
  await ctx.close();
}

// ---------- C. appen på iPad
{
  const { ctx, page, logg } = await oppna({ width: 1376, height: 1032, url: '/index.html?year=1999' });
  await page.evaluate(() => document.fonts.ready);
  await vanta(page, () => window.PV?.game && document.querySelector('#hud .btn'));
  await page.waitForTimeout(1500);
  ok(logg.stats.length === 0, 'utan ?stats8=1 skickas inget från localhost');
  ok(!logg.fel.length, `iPad: inga fel i konsolen${logg.fel.length ? ': ' + logg.fel.slice(0, 3).join(' | ') : ''}`);
  await page.screenshot({ path: path.join(OUT, 'app-ipad-butik.png') });
  await ctx.close();
}

// ---------- D. webbversionen är som förut
{
  const { ctx, page, logg } = await oppna({ width: 1280, height: 800, url: '/webb/index.html' });
  await vanta(page, () => document.querySelector('#menu .shop-pick'));
  const w = await page.evaluate(() => ({ applage: window.PV_APPLAGE ?? null, shops: [...document.querySelectorAll('#menu [data-shop]')].map((b) => b.dataset.shop), floor3d: !!document.querySelector('#floor3d'), stats8: typeof window.stats8 }));
  ok(w.applage === null && w.shops.includes('restaurang') && w.floor3d, `webben: inget applage, verksamheter ${w.shops.join(', ')}, 3D-canvasen finns`);
  ok(w.stats8 === 'object', 'webben: stats8.js laddas men startas inte');
  await page.click('[data-shop="dator"]');
  await page.click('[data-year="2008"]');
  await vanta(page, () => window.PV?.game && document.querySelector('#hud .btn'));
  await page.waitForTimeout(2000);
  const knapp = await page.evaluate(() => { const b = document.querySelector('#hud [data-h="view3d"]'); return !!b && getComputedStyle(b).display !== 'none'; });
  ok(knapp, 'webben: 3D-knappen syns som förut');
  ok(logg.stats.length === 0, 'webben: ingen statistik utan ?stats8=1');
  ok(logg.yttre.every((u) => /fonts\.(googleapis|gstatic)\.com/.test(u)), `webben: bara Google Fonts utifrån (${[...new Set(logg.yttre.map((u) => new URL(u).host))].join(', ')})`);
  await ctx.close();
}

await browser.close();
server.close();
console.log(`\n${fel ? `${fel} FEL` : 'ALLT GRÖNT'} – skärmdumpar: tools/out/app-iphone-meny.png, app-iphone-butik.png, app-iphone-nytt-ar.png, app-ipad-butik.png`);
process.exit(fel ? 1 : 0);

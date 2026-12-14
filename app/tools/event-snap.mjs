// Bilder till App Store-händelsen «Framtiden öppnar» (app/tools/asc-event.mjs, 1.1): eventkortet 1920×1080 (kort.jpg)
// och detaljsidan 1080×1920 (sida.jpg) per språk. Kopia av imperium/app/tools/event-snap.mjs, anpassad till CST:
// appläget (app/www) i år 2033 med robotkollegan Skruvis, Holoskylten i fönstret och kunder i butiken. Detaljsidan är
// butiken ovanför fliken Samlingen (spelet är liggande, så sidan sätts ihop av två bilder med Pillow). Inga rubriker:
// App Store skriver händelsens namn på kortet.
//   node app/tools/event-snap.mjs [sv,en-US]   (kör node app/build.mjs först) → app/store/event/framtiden/<locale>/
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(APP, 'www');
const PW = process.env.PLAYWRIGHT || 'D:/Qisy/QISYFrontend/QISYFrontend-1/node_modules/playwright';
const { chromium } = createRequire(import.meta.url)(PW);
const SPRAK = { sv: 'sv', 'en-US': 'en' };
const valda = (process.argv[2] || Object.keys(SPRAK).join(',')).split(',');
const UT = path.join(APP, 'store', 'event', 'framtiden');

const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(WWW, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(path.normalize(WWW)) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYP[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
await new Promise((r) => srv.listen(0, r));
const BAS = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch();

for (const locale of valda) {
  const lang = SPRAK[locale];
  if (!lang) throw new Error(`okänt språk ${locale}`);
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BAS) ? r.continue() : r.abort()));
  await ctx.addInitScript(() => { try { localStorage.setItem('pixelverkstan_app_startad', '1'); } catch { /* */ } });
  const page = await ctx.newPage();
  const fel = [];
  page.on('pageerror', (e) => fel.push(e.message));
  await page.goto(`${BAS}/index.html?applage=app&lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.click('#a-spela');   // appens startskärm: Spela (1983), året sätts nedan
  await page.waitForFunction(() => window.PV?.game && document.querySelector('#hud .btn'), null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.addStyleTag({ content: '#toasts,#appmsg,.lara-bubbla,.lara{display:none!important}' });
  const tyst = async () => { for (let i = 0; i < 8; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(80); } };
  await tyst();
  await page.evaluate(async () => {
    const g = PV.game, FR = await import('./js/core/framtid.js'), S = await import('./js/core/staff.js');
    g.tutorialStep = 99; g.stats.served = 240; g.money = 480000; g.xp = (2033 - g.startYear) * 30;
    for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    for (const n of [2, 3, 4]) g.fit.items['lokal' + n] = 1;
    g.fit.items.holoskylt = 1;
    const f = FR.ensureFram(g); for (const id of ['p27', 'p28', 'p29', 'p30', 'p31', 'p32', 'p33', 'robot']) f.prot[id] = 2033;
    // robotkollegan Skruvis och en människa
    const c = S.candidatesFor(g).find((x) => x.robot === 'skruvis'); if (c) g.staff.push({ ...c });
    const m = S.candidatesFor(g).find((x) => !x.robot); if (m) g.staff.push({ ...m });
    // hyllorna fyllda med det som säljs i år
    for (const p of g.shop.parts.filter((x) => g.onSale(x)).slice(0, 60)) { g.stock[p.id] = 2; g.shown[p.id] = 2; }
    g.emit('fit'); g.emit('change');
  });
  await page.waitForTimeout(1200);
  await tyst();
  // kunder i butiken
  await page.evaluate(() => { const g = PV.game; g.spawnTimer = 0; for (let i = 0; i < 4; i++) { try { g.spawnCustomer?.(); } catch { /* */ } } });
  await page.waitForTimeout(6000);
  await tyst();
  const dir = path.join(UT, locale);
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, 'kort.jpg'), type: 'jpeg', quality: 92 });
  // detaljsidan: butiken överst, Samlingen under
  await page.screenshot({ path: path.join(dir, '_butik.png') });
  await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'samling'));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(dir, '_samling.png') });
  execFileSync('python', ['-X', 'utf8', path.join(APP, 'tools', 'event-sida.py'), dir], { stdio: 'inherit' });
  for (const f of ['_butik.png', '_samling.png']) fs.rmSync(path.join(dir, f));
  console.log(`${locale}: ${path.relative(process.cwd(), dir)} (kort.jpg, sida.jpg)${fel.length ? ' – sidfel: ' + fel[0] : ''}`);
  await ctx.close();
}
await browser.close();
srv.close();

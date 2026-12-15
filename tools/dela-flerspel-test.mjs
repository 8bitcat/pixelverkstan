// 📨 Delningen och 🎮 Fler spel i appen (Carl 2026-12-15 via tornet: «allt som delas till en kompis ska dela appens
// RIKTIGA App Store-länk»; «rutan ska läsa listan från https://appar.8bitcat.io/flerspel»).
//   1. Fler spel med nät: listan kommer från appar.8bitcat.io (spel som inte finns i den inbyggda listan syns), Apples
//      ikoner, appen själv saknas, ett tryck öppnar apps.apple.com.
//   2. Utan nät (appar.8bitcat.io svarar inte, inget sparat): den inbyggda reservlistan med appens egna ikoner.
//   3. Delningen (Bjud in, Dela koden i lobbyn och rummet): https://apps.apple.com/app/id6846566603 och koden i texten,
//      aldrig pixelverkstan.8bitcat.io eller 8bitcat.github.io.
//   node tools/dela-flerspel-test.mjs [bas=http://127.0.0.1:8786]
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
const LANK = 'https://apps.apple.com/app/id6846566603';

let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const browser = await chromium.launch();

async function sida({ natt = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: 'sv-SE' });
  await ctx.addInitScript(() => {
    window.__lankar = []; window.__flerspelTest = (u) => window.__lankar.push(u);
    window.__delat = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { window.__delat.push(d); } });
    localStorage.setItem('pixelverkstan_app_startad', '1');
  });
  const page = await ctx.newPage();
  const sidfel = [];
  page.on('pageerror', (e) => sidfel.push(e.message));
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
  if (!natt) {
    await page.route('https://appar.8bitcat.io/**', (r) => r.abort());
    await page.route('https://*.mzstatic.com/**', (r) => r.abort());
  }
  await page.goto(`${BAS}/index.html?applage=app`);
  await page.waitForSelector('#a-fler', { timeout: 30000 });
  return { ctx, page, sidfel };
}
const appar = (page) => page.evaluate(() => [...document.querySelectorAll('.flerspel-app')].map((b) => ({ id: b.dataset.app, namn: b.textContent.trim(), src: b.querySelector('img').src, w: b.querySelector('img').naturalWidth })));

// 1. med nät
{
  const { ctx, page, sidfel } = await sida();
  const svar = page.waitForResponse((r) => r.url().startsWith('https://appar.8bitcat.io/flerspel'), { timeout: 15000 }).catch(() => null);
  await page.click('#a-fler');
  const r = await svar;
  ok(r && r.ok(), `Fler spel frågar appar.8bitcat.io/flerspel (${r ? r.status() + ' ' + r.url() : 'inget anrop'})`);
  const fran = r ? (await r.json()).appar : [];
  await page.waitForFunction((n) => document.querySelectorAll('.flerspel-app img[src*="mzstatic.com"]').length >= Math.min(n, 1), fran.length, { timeout: 10000 }).catch(() => {});
  await page.waitForFunction(() => [...document.querySelectorAll('.flerspel-app img')].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
  const a = await appar(page);
  ok(a.length === fran.length && a.length > 0, `rutan visar serverns lista (${a.length} av ${fran.length})`);
  ok(a.every((x) => /mzstatic\.com/.test(x.src) && x.w > 0), 'Apples ikoner (mzstatic) laddas');
  ok(!a.some((x) => x.id === '6846566603' || /Computer Store/i.test(x.namn)), 'appen själv visas inte');
  await page.screenshot({ path: path.join(OUT, 'flerspel-server-844x390.png') });
  await page.click('.flerspel-app');
  const l = await page.evaluate(() => window.__lankar[0] || '');
  ok(/^https:\/\/apps\.apple\.com\/[a-z]{2}\/app\/id\d+\?pt=129555837&ct=computerstoretycoon-flerspel&mt=8$/.test(l), `ett tryck öppnar App Store: ${l}`);
  console.log('     ' + a.map((x) => x.namn).join(' | '));

  // 3. delningen
  const d = await page.evaluate(async () => {
    const m = await import('./js/core/ui-app.js');
    const at = (await import('./js/core/apptext.js')).T;
    window.__delat = [];
    const r1 = await m.delaApp(at.bjudText('ABC123'));
    const r2 = await m.delaApp(at.delaText('WXYZ'));
    return { r1, r2, delat: window.__delat };
  });
  ok(d.r1 === 'delad' && d.r2 === 'delad', `delningsrutan öppnas (${d.r1}, ${d.r2})`);
  ok(d.delat.length === 2 && d.delat.every((x) => x.url === LANK), `länken är App Store-länken: ${d.delat.map((x) => x.url).join(', ')}`);
  ok(/ABC123/.test(d.delat[0]?.text) && /WXYZ/.test(d.delat[1]?.text), `koden står i texten: «${d.delat[0]?.text}» / «${d.delat[1]?.text}»`);
  ok(!JSON.stringify(d.delat).match(/8bitcat\.io|github\.io/), 'ingen webbadress till 8bitcat.io eller github.io delas');
  // utan delningsruta: texten + länken kopieras
  const k = await page.evaluate(async () => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    let kopia = '';
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { kopia = t; } } });
    const m = await import('./js/core/ui-app.js');
    const r = await m.delaApp('Min kod: ABC123');
    return { r, kopia };
  });
  ok(k.r === 'kopierad' && k.kopia === `Min kod: ABC123 ${LANK}`, `utan delningsruta kopieras texten och länken: «${k.kopia}»`);
  ok(!sidfel.length, 'inga sidfel' + (sidfel.length ? ': ' + sidfel.join(' | ') : ''));
  await ctx.close();
}

// 2. utan nät
{
  const { ctx, page, sidfel } = await sida({ natt: false });
  await page.click('#a-fler');
  await page.waitForSelector('.flerspel-app img');
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => [...document.querySelectorAll('.flerspel-app img')].every((i) => i.complete), null, { timeout: 10000 }).catch(() => {});
  const a = await appar(page);
  ok(a.length >= 10 && a.every((x) => /assets\/flerspel\/\d+\.jpg$/.test(x.src) && x.w === 144), `utan nät: reservlistan med appens egna ikoner (${a.length} appar)`);
  ok(!a.some((x) => x.id === '6846566603'), 'utan nät: appen själv visas inte');
  await page.screenshot({ path: path.join(OUT, 'flerspel-utan-nat-844x390.png') });
  await page.click('.flerspel-app');
  const l = await page.evaluate(() => window.__lankar[0] || '');
  ok(/^https:\/\/apps\.apple\.com\/app\/id\d+\?pt=129555837&ct=computerstoretycoon-flerspel&mt=8$/.test(l), `utan nät: ett tryck öppnar App Store: ${l}`);
  ok(!sidfel.length, 'utan nät: inga sidfel' + (sidfel.length ? ': ' + sidfel.join(' | ') : ''));
  await ctx.close();
}

await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

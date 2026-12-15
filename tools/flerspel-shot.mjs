// 🎮 Fler spel (core/flerspel.js) i appläget: ett tryck från startskärmen, ikonerna ur assets/flerspel/, länkarna med
// kampanjkoden (pt/ct/mt), appen själv visas inte, appar som bara finns på svenska visas bara på svenska.
// Skärmdumpar: tools/out/flerspel-844x390.png och tools/out/flerspel-en-844x390.png (telefonens språk engelska).
//   node tools/flerspel-shot.mjs [bas=http://127.0.0.1:8786]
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

async function kor(sprak) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: sprak === 'sv' ? 'sv-SE' : 'en-US' });
  await ctx.addInitScript((s) => {
    window.__lankar = []; window.__flerspelTest = (u) => window.__lankar.push(u);
    localStorage.setItem('pixelverkstan_app_startad', '1');   // direkt till startskärmen
    if (s !== 'sv') document.addEventListener('DOMContentLoaded', () => { document.documentElement.lang = s; });
  }, sprak);
  const page = await ctx.newPage();
  const sidfel = [];
  page.on('pageerror', (e) => sidfel.push(e.message));
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
  // sedan 1.0.3 kommer listan från appar.8bitcat.io (tools/dela-flerspel-test.mjs) – här provas reservlistan utan nät
  await page.route('https://appar.8bitcat.io/**', (r) => r.abort());
  await page.goto(`${BAS}/index.html?applage=app`);
  await page.waitForSelector('#a-fler', { timeout: 30000 });
  await page.click('#a-fler');
  await page.waitForSelector('.flerspel-app img');
  await page.waitForFunction(() => [...document.querySelectorAll('.flerspel-app img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {});
  const r = await page.evaluate(() => ({
    appar: [...document.querySelectorAll('.flerspel-app')].map((b) => ({ id: b.dataset.app, namn: b.textContent.trim(), w: b.querySelector('img').naturalWidth })),
  }));
  ok(r.appar.length >= 10 && r.appar.every((a) => a.w === 144), `${sprak}: ${r.appar.length} appar med ikon (144 px)`);
  ok(!r.appar.some((a) => a.id === '6846566603'), `${sprak}: appen själv visas inte`);
  const baraSv = ['6821125548', '6842198520'];
  ok(sprak === 'sv' ? baraSv.every((id) => r.appar.some((a) => a.id === id)) : !r.appar.some((a) => baraSv.includes(a.id)), `${sprak}: de svenska apparna (Pixelskolan, Elprisprognos) ${sprak === 'sv' ? 'visas' : 'visas inte'}`);
  await page.screenshot({ path: path.join(OUT, `flerspel${sprak === 'sv' ? '' : '-' + sprak}-844x390.png`) });
  await page.click('.flerspel-app');
  const l = await page.evaluate(() => window.__lankar[0] || '');
  ok(/^https:\/\/apps\.apple\.com\/app\/id\d+\?pt=129555837&ct=computerstoretycoon-flerspel&mt=8$/.test(l), `${sprak}: ett tryck öppnar App Store med kampanjkoden: ${l}`);
  ok(!sidfel.length, `${sprak}: inga sidfel` + (sidfel.length ? ': ' + sidfel.join(' | ') : ''));
  console.log('     ' + r.appar.map((a) => a.namn).join(' | '));
  await ctx.close();
}
await kor('sv');
await kor('en');
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

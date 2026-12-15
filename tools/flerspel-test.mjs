// 🎮 Fler spel och delningen i appen (js/flerspel8.js → appar.8bitcat.io, core/flerspel.js). Kör mot appens kopia:
//   node app/build.mjs && python -m http.server 8825 --bind 127.0.0.1 --directory app/www
//   node tools/flerspel-test.mjs [bas=http://127.0.0.1:8825]
// Kontrollerar: listan kommer från servern (fler appar än den inbyggda, utan appen själv, länkarna har kampanjkoden),
// utan nät visas den inbyggda listan, och delningen ger App Store-länken med koden i texten.
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const BAS = (process.argv[2] || 'http://127.0.0.1:8825').replace(/\/$/, '');
let fel = 0;
const ok = (b, t) => { console.log(`${b ? 'OK  ' : 'FEL '} ${t}`); if (!b) fel++; };

const browser = await chromium.launch();
for (const natet of [true, false]) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: 'sv-SE' });
  if (!natet) await ctx.route('https://appar.8bitcat.io/**', (r) => r.abort());
  const page = await ctx.newPage();
  const sidfel = [];
  page.on('pageerror', (e) => sidfel.push(String(e.message || e)));
  // delningsrutan fångas i stället för att öppnas
  await page.addInitScript(() => { window.__delat = []; navigator.share = async (d) => { window.__delat.push(d); }; });
  await page.goto(`${BAS}/index.html?lang=sv`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  // testroboten går direkt in i butiken: rutan öppnas som knappen i menyn gör (core/ui-app.js)
  await page.evaluate(async () => { const UI = await import('/js/core/ui.js'); const F = await import('/js/core/flerspel.js'); F.openFlerspel(UI); });
  await page.waitForTimeout(natet ? 3500 : 6500);
  const lista = await page.evaluate(() => [...document.querySelectorAll('#modal .flerspel-app')].map((b) => ({ id: b.dataset.app, namn: b.querySelector('b')?.textContent, ikon: b.querySelector('img')?.src })));
  const tag = natet ? 'med nät' : 'utan nät';
  ok(lista.length > 0, `${tag}: ${lista.length} appar i Fler spel`);
  ok(!lista.some((a) => a.id === '6846566603'), `${tag}: appen själv visas inte`);
  if (natet) {
    ok(lista.length > 13 && lista.some((a) => /mzstatic\.com/.test(a.ikon)), `${tag}: listan kommer från appar.8bitcat.io (Apples ikoner)`);
    const lank = await page.evaluate(async () => (await window.flerspel8.hamta({ app: 'computerstoretycoon', bundle: 'io.eightbitcat.computerstoretycoon' }))[0]?.url || '');
    ok(/ct=computerstoretycoon-flerspel/.test(lank), `${tag}: länken har kampanjkoden (${lank.slice(0, 70)}…)`);
  } else {
    ok(lista.every((a) => /assets\/flerspel\//.test(a.ikon)), `${tag}: den inbyggda listan med appens egna ikoner`);
  }
  await page.screenshot({ path: path.join(ROOT, 'tools', 'out', `flerspel-${natet ? 'nat' : 'utan-nat'}.png`) });
  // delningen
  const delat = await page.evaluate(async () => { const m = await import('/js/core/flerspel.js'); const r = await m.delaApp('Spela med mig! Min kompiskod är ABC123.'); return { r, d: window.__delat.at(-1) }; });
  ok(delat.r === 'delad' && delat.d?.url === 'https://apps.apple.com/app/id6846566603' && /ABC123/.test(delat.d?.text || ''), `${tag}: delningen ger ${delat.d?.url} med koden i texten`);
  ok(!sidfel.length, `${tag}: inga sidfel${sidfel.length ? ' – ' + sidfel.slice(0, 2).join(' | ') : ''}`);
  await ctx.close();
}
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

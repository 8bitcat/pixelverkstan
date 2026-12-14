// Provar ett eller flera språk i webbläsaren (appläget): sidan laddar utan fel, rätt lang/dir på dokumentet,
// ingen svenska i det som visas (saknad översättning ska ge engelska) och en skärmbild per språk och vy.
// docs/SPRAK-1.2.md.
//
//   node tools/sprak-prov.mjs [base] [språk …]     t.ex. node tools/sprak-prov.mjs http://127.0.0.1:8796 de ja
// Skärmbilder: tools/out/sprak-<språk>-<vy>.png
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const OUT = path.join(ROOT, 'tools', 'out');
fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const BASE = (args[0] && /^https?:/.test(args[0]) ? args.shift() : 'http://127.0.0.1:8795').replace(/\/$/, '');
const SPRAK = args.length ? args : ['de', 'ja'];
const RTL = new Set(['ar', 'he']);
let fel = 0;
const ok = (b, t) => { console.log(`${b ? 'OK  ' : 'FEL '} ${t}`); if (!b) fel++; };
// svenska som syns: åäö i ord (inte i namn som Åke) räknas som en varning, sidfel som fel
const svenska = (t) => (t.match(/\b\w*[åäöÅÄÖ]\w*\b/g) || []).filter((w) => w.length > 2);

const browser = await chromium.launch();
for (const lang of SPRAK) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: lang });
  const page = await ctx.newPage();
  const sidfel = [];
  page.on('pageerror', (e) => sidfel.push(String(e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') sidfel.push(m.text()); });
  await page.goto(`${BASE}/index.html?applage=app&lang=${lang}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const doc = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir }));
  ok(doc.lang === lang, `${lang}: <html lang="${doc.lang}">`);
  ok(doc.dir === (RTL.has(lang) ? 'rtl' : 'ltr'), `${lang}: dir="${doc.dir}"`);
  await page.screenshot({ path: path.join(OUT, `sprak-${lang}-start.png`) });
  // pixelskyltarna: accenter byggs ur grundbokstaven, japanska tecken utan engelsk skylt ritas med DotGothic16
  const pix = await page.evaluate(async () => {
    const m = await import('/js/core/floor-pix.js');
    await document.fonts.load('16px "DotGothic16"', '漢字');
    return { fragor: m.textW(m.SMALL, '??'), accent: m.textW(m.SMALL, 'ÉÑ'), bas: m.textW(m.SMALL, 'EN'), kanji: m.textW(m.SMALL, '漢字') };
  });
  ok(pix.accent === pix.bas, `${lang}: pixeltypsnittet ritar É Ñ som E N med accent (bredd ${pix.accent} = ${pix.bas})`);
  ok(pix.kanji > pix.fragor * 2, `${lang}: pixeltypsnittet ritar 漢字 med DotGothic16 (bredd ${pix.kanji}, frågetecken ${pix.fragor})`);
  const sv = svenska(await page.evaluate(() => document.body.innerText));
  console.log(`     ${lang}: ord med åäö på startsidan: ${sv.length ? [...new Set(sv)].slice(0, 12).join(', ') : 'inga'}`);
  // in i spelet
  const spela = await page.$('#a-spela');
  if (spela) {
    await spela.click().catch(() => {});
    await page.waitForTimeout(2500);
    for (const s of ['.modal .btn', '#modal .btn']) { const b = await page.$(s); if (b) { await b.click().catch(() => {}); await page.waitForTimeout(600); break; } }
    await page.screenshot({ path: path.join(OUT, `sprak-${lang}-butik.png`) });
    const sv2 = svenska(await page.evaluate(() => document.body.innerText));
    console.log(`     ${lang}: ord med åäö i butiken: ${sv2.length ? [...new Set(sv2)].slice(0, 12).join(', ') : 'inga'}`);
  }
  ok(!sidfel.length, `${lang}: inga sidfel${sidfel.length ? ' – ' + sidfel.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

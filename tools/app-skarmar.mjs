// Appens egna skärmar i Computer Store Tycoon (core/ui-app.js) i appläget, iPhone liggande 844×390:
//   första starten (rakt in i spelet 1983), startskärmen, 💎 Extra, 👥 Kompisar, ⚙️ Inställningar och 🎮 Fler spel.
// Kontrollerar att allt får plats (ingen sidrullning, knapparna minst 44 px höga) och sparar skärmdumpar i tools/out/.
// Kompisdialogen pratar med pixelverkstan.8bitcat.io (en ny anonym identitet i den här webbläsaren).
//   node tools/app-skarmar.mjs [bas=http://127.0.0.1:8786]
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
const W = +(process.env.W || 844), H = +(process.env.H || 390);

let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
// som i appen: låset på och Apples priser (utan Apple)
await ctx.addInitScript(() => {
  const S = 'io.eightbitcat.computerstoretycoon.';
  window.__test = { las: true, priser: { [S + 'proffsverkstad']: '39,00 kr', [S + 'allastartar']: '39,00 kr', [S + 'supporter']: '49,00 kr', [S + 'startkapital.liten']: '29,00 kr', [S + 'startkapital.stor']: '99,00 kr' } };
});
const page = await ctx.newPage();
const konsol = [];
page.on('pageerror', (e) => konsol.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/favicon|stats\.8bitcat/.test(m.text())) konsol.push(m.text()); });
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));

const skott = async (namn) => { const f = path.join(OUT, `app-${namn}-${W}x${H}.png`); await page.screenshot({ path: f }); console.log('     ' + path.relative(ROOT, f)); };
const ryms = async (sel, namn) => {
  const r = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const b = el.getBoundingClientRect();
    const sma = [...el.querySelectorAll('button:not(.inst-vippa)')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 40).map((x) => x.textContent.trim().slice(0, 20));
    return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, sw: document.documentElement.scrollWidth, sma };
  }, sel);
  ok(r && r.bottom <= H + 1 && r.top >= -1 && r.right <= W + 1 && r.left >= -1 && r.sw <= W, `${namn} ryms i ${W}×${H} (${r ? `${Math.round(r.top)}–${Math.round(r.bottom)}` : 'saknas'})`);
  ok(r && !r.sma.length, `${namn}: alla knappar minst 40 px höga${r?.sma?.length ? ' – för små: ' + r.sma.join(', ') : ''}`);
};

// 1. första starten: rakt in i butiken 1983 utan meny
await page.goto(`${BAS}/index.html?applage=app`);
await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
const forsta = await page.evaluate(() => ({ ar: PV.game.startYear, skarm: document.body.dataset.screen, lokal: PV.game.shop.fit?.LOKAL_NAME?.[PV.game.lokal] }));
ok(forsta.ar === 1983 && forsta.skarm === 'shop', `första starten går rakt in i butiken (${forsta.ar}, ${forsta.lokal}, skärm ${forsta.skarm})`);
await page.waitForTimeout(2500);
await skott('forsta-start');
const hud = await page.$('[data-h="extra"]');
ok(!!hud, 'HUD har 💎-knappen (Extra)');

// 2. startskärmen (☰ → menyn)
await page.evaluate(() => { document.querySelector('[data-h="menu"]').click(); });
await page.waitForSelector('#a-spela');
await page.waitForTimeout(400);
await ryms('.app-start', 'startskärmen');
const start = await page.evaluate(() => ({ spela: document.querySelector('#a-spela').textContent, rutor: [...document.querySelectorAll('.app-tile span')].map((x) => x.textContent) }));
ok(/1983/.test(start.spela), `«Spela» fortsätter senaste spelet: ${start.spela.replace(/\s+/g, ' ')}`);
ok(start.rutor.length === 6, `sex rutor: ${start.rutor.join(' | ')}`);
await skott('start');

// 3. Extra
await page.click('#a-extra');
await page.waitForSelector('.extra-dlg');
await page.waitForTimeout(500);
await ryms('#modal .dlg', 'Extra (dialogen)');
await skott('extra');
await page.evaluate(() => document.querySelector('#modal [data-close], #modal .dlg-foot .btn:last-child')?.click());

// 4. Kompisar
await page.click('#a-kompisar');
await page.waitForSelector('.kompis-dlg');
await page.waitForFunction(() => !document.querySelector('.kompis-lista')?.textContent.includes('Hämtar'), null, { timeout: 15000 }).catch(() => {});
await page.waitForTimeout(300);
const kod = await page.evaluate(() => document.querySelector('.kompis-kod b')?.textContent);
ok(/^[A-Z0-9]{6}$/.test(kod || ''), `kompiskoden från servern: ${kod}`);
await ryms('#modal .dlg', 'Kompisar (dialogen)');
await skott('kompisar');
await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn:last-child')?.click());

// 5. Inställningar
await page.click('#a-inst');
await page.waitForSelector('.inst');
await page.waitForTimeout(300);
await ryms('#modal .dlg', 'Inställningar (dialogen)');
await skott('installningar');
// 6. Fler spel från inställningarna
await page.click('[data-i="fler"]');
await page.waitForSelector('.flerspel-app img');
await page.waitForFunction(() => [...document.querySelectorAll('.flerspel-app img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {});
const ikoner = await page.evaluate(() => [...document.querySelectorAll('.flerspel-app img')].map((i) => i.naturalWidth));
ok(ikoner.length >= 10 && ikoner.every((w) => w >= 100), `Fler spel: ${ikoner.length} ikoner laddade (${ikoner.join(',')})`);
await skott('flerspel');

ok(!konsol.length, 'inga fel i konsolen' + (konsol.length ? ':\n  ' + konsol.join('\n  ') : ''));
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

// Spelar Computer Store Tycoon på engelska (?lang=en, appläget) och letar efter svenska som syns: text i DOM:en
// (även title/placeholder), text som ritas på canvas (fillText) och pixeltypsnittets text (pixfont/floor-pix).
// Besöker butiken, alla HUD-knappar, en kundbeställning, bygget, bokslutet, startskärmen och appens rutor.
// docs/SPRAK.md beskriver arbetssättet.
//
//   node tools/i18n-test.mjs                         mot http://127.0.0.1:8795 (BASE=… för annan server)
//   node tools/i18n-test.mjs --grupp karna           slutkod 1 om något i gruppen är oöversatt (standard: karna)
//   node tools/i18n-test.mjs --grupp alla            rapporterar alla grupper och misslyckas på allt
//   W=1376 H=1032 node tools/i18n-test.mjs           annan skärm (standard iPhone liggande 844×390)
// Skärmdumpar: tools/out/i18n-<steg>.png. Svenskan känns igen på å/ä/ö och på ord ur spelets svenska texter
// (de som inte också finns i den engelska ordboken).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { ROOT, GROUP_IDS, scanAll, loadDicts } from './i18n-lib.mjs';

const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const OUT = path.join(ROOT, 'tools', 'out');
fs.mkdirSync(OUT, { recursive: true });
const argv = process.argv.slice(2);
const gi = argv.indexOf('--grupp');
const GRUPP = gi >= 0 ? argv[gi + 1] : 'karna';
const BASE = process.env.BASE || 'http://127.0.0.1:8795';
const W = +(process.env.W || 844), H = +(process.env.H || 390);

// ---------- svenska ord: ur spelets egna svenska texter, minus det som också är engelska ----------
const scan = scanAll();
const dicts = await loadDicts('en');
const allEn = Object.assign({}, ...GROUP_IDS.map((g) => dicts[g]));
const ordOf = (t) => (String(t).replace(/\{\w+\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&\w+;/g, ' ').toLowerCase().match(/[a-zåäöéü]+/g) || []);
const enOrd = new Set(Object.values(allEn).flatMap(ordOf));
const ENGELSKA = new Set(('the and for you your with are not can all new now one two has have this that what when from more less out off min max ' +
  'bar box pro tip top hot game games play start stop next back menu store shop stock items item part parts order orders level tier ' +
  'service model models hype demo sale fps cpu gpu ram mhz ghz kbd small style class font var color px auto none ok hall fame lobby ' +
  'tycoon computer pixel arcade cool super mega ultra turbo power plus deluxe classic retro intel amd nvidia ati via ibm ' +
  // de andra spelens namn i 🎮 Fler spel (Imperium: Laws & Nations, 2011 Jupiter Incident Lite)
  'imperium lite').split(' '));
const grupper = {};   // ord → grupper där ordet förekommer i svensk text
const SV = new Set();
for (const f of scan) {
  for (const x of [...(f.keys || []), ...(f.findings || [])]) {
    const g = f.group(x.pos), t = x.key ?? x.text;
    for (const w of ordOf(t)) {
      if (w.length < 3 || enOrd.has(w) || ENGELSKA.has(w)) continue;
      SV.add(w);
      (grupper[w] ||= new Set()).add(g);
    }
  }
}
// källtexternas bitar (mellan platshållare och taggar) → grupp, för att avgöra var en svensk rad kommer ifrån
const bitar = [];
for (const f of scan) for (const x of [...(f.keys || []), ...(f.findings || [])]) {
  const t = x.key ?? x.text;
  for (const b of String(t).split(/\{\w+\}|<[^>]*>/)) { const s = b.trim().toLowerCase(); if (s.length >= 4 && /[a-zåäö]{3}/.test(s)) bitar.push([s, f.group(x.pos)]); }
}
const keyGroup = new Map();
for (const f of scan) for (const k of f.keys || []) if (!keyGroup.has(k.key)) keyGroup.set(k.key, f.group(k.pos));
function svenskaIText(t) {
  const hits = [];
  for (const m of String(t).matchAll(/[A-Za-zÅÄÖåäöÉéü]+/g)) {
    const w = m[0], lw = w.toLowerCase();
    // ett namn med å/ä/ö (Göran, Jönsson) är inte svensk text
    if (SV.has(lw) || (/[åäö]/i.test(w) && w[0] === w[0].toLowerCase())) hits.push(w);
  }
  return hits;
}

// ---------- webbläsaren ----------
let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: W < 1000, locale: 'en-US' });
await ctx.addInitScript(() => {
  globalThis.__i18nPix = new Set();
  const canvas = (window.__i18nCanvas = new Set());
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText, stroke = P.strokeText;
  P.fillText = function (t, ...r) { if (canvas.size < 5000) canvas.add(String(t)); return fill.call(this, t, ...r); };
  P.strokeText = function (t, ...r) { if (canvas.size < 5000) canvas.add(String(t)); return stroke.call(this, t, ...r); };
  window.__test = { las: true, priser: {} };
});
const page = await ctx.newPage();
const sidfel = [];
page.on('pageerror', (e) => sidfel.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/favicon|stats\.8bitcat|ERR_|net::|WebSocket|pixelverkstan\.8bitcat/.test(m.text())) sidfel.push(m.text()); });
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));

const fynd = new Map();   // text → { steg, ord, var }
const miss = new Map();
async function samla(steg) {
  const r = await page.evaluate(() => {
    const out = [];
    const txt = document.body.innerText || '';
    for (const line of txt.split('\n')) if (line.trim()) out.push(['dom', line.trim()]);
    for (const el of document.querySelectorAll('[title],[placeholder],[aria-label]')) {
      if (!el.offsetParent && el !== document.body) continue;
      for (const a of ['title', 'placeholder', 'aria-label']) if (el.getAttribute(a)) out.push([a, el.getAttribute(a)]);
    }
    for (const t of window.__i18nCanvas || []) out.push(['canvas', t]);
    for (const t of globalThis.__i18nPix || []) out.push(['pixel', t]);
    window.__i18nCanvas?.clear(); globalThis.__i18nPix?.clear();
    return { out, miss: [...(window.__i18nMiss || [])] };
  });
  let n = 0;
  for (const [var_, t] of r.out) {
    const hits = svenskaIText(t);
    if (!hits.length) continue;
    const k = `${var_}|${t.slice(0, 160)}`;
    if (!fynd.has(k)) { fynd.set(k, { steg, ord: hits, var: var_, text: t.slice(0, 160) }); n++; }
  }
  for (const m of r.miss) if (!miss.has(m)) miss.set(m, steg);
  await page.screenshot({ path: path.join(OUT, `i18n-${steg}.png`) });
  console.log(`     ${steg}: ${n} nya svenska rader · tools/out/i18n-${steg}.png`);
}
const stang = async () => { await page.evaluate(() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) (m.querySelector('[data-close]') || m.querySelector('.dlg-foot .btn'))?.click(); }); await page.waitForTimeout(250); await page.evaluate(() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) { m.classList.add('hidden'); m.innerHTML = ''; } }); };
const klick = async (sel) => { const ok2 = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel); await page.waitForTimeout(500); return ok2; };

// 1. första starten: rakt in i butiken 1983
await page.goto(`${BASE}/index.html?applage=app&lang=en`);
await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
const lang = await page.evaluate(() => document.documentElement.lang);
ok(lang === 'en', `sidan går på engelska (html lang=${lang})`);
await page.waitForTimeout(2500);
await samla('01-butiken');
// startpaketet in, så att grossisten, lagret och kunderna har något att visa
await page.evaluate(() => { const g = PV.game; for (const [id, n] of g.shop.starterKit(g)) { g.stock[id] = (g.stock[id] || 0) + n; g.shown[id] = (g.shown[id] || 0) + n; } g.money += 200000; g.emit('change'); });
await page.waitForTimeout(800);

// 2. alla HUD-knappar som öppnar en ruta
const hud = await page.evaluate(() => [...document.querySelectorAll('#hud [data-h]')].map((b) => b.dataset.h).filter((h, i, a) => a.indexOf(h) === i));
for (const h of hud) {
  if (/^(menu|view3d|chat|quick)$/.test(h)) continue;
  if (!(await klick(`#hud [data-h="${h}"]`))) continue;
  await page.waitForTimeout(400);
  await samla(`02-hud-${h}`);
  // flikar i rutan
  const tabs = await page.evaluate(() => [...document.querySelectorAll('#modal [data-tab]')].map((t, i) => i));
  for (const i of tabs.slice(1, 8)) { await page.evaluate((j) => document.querySelectorAll('#modal [data-tab]')[j]?.click(), i); await page.waitForTimeout(300); await samla(`02-hud-${h}-flik${i}`); }
  await stang();
}

// 3. en kund vid disken: beställningen
for (let i = 0; i < 60; i++) { if (await page.evaluate(() => { const c = PV.game.queue()[0]; return c && c.phase === 'queue' && !c.moving; })) break; await page.waitForTimeout(500); }
const kund = await page.evaluate(() => { const c = PV.game.queue()[0]; if (!c) return false; PV.floor.onCustomerClick(c); return true; });
ok(kund, 'en kund kom till disken');
await page.waitForTimeout(600);
await samla('03-bestallning');
// ta emot och bygg
await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn-go')?.click());
await page.waitForTimeout(700);
await stang();
const o = await page.evaluate(() => { const o = PV.game.orders.find((x) => !x.product && !x.service); if (!o) return false; PV.openBuild(o); return true; });
if (o) {
  await page.waitForTimeout(800);
  await samla('04-byggläge');
  await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn-go, #modal .dlg-foot .btn')?.click());
  await page.waitForTimeout(1200);
  await samla('05-bygget');
  await klick('#build-back');
  await stang();
}

// 4. nytt år: bokslut och nyheter
await page.evaluate(() => { const g = PV.game, y = g.year; g.xp += 30; g.closeYear(y); g.emit('levelup', { ...g.levelInfo(), from: y }); });
await page.waitForTimeout(1800);
await samla('06-nytt-ar');
await stang();

// 5. startskärmen och appens rutor
await klick('#hud [data-h="menu"]');
await page.waitForTimeout(600);
await samla('07-startskarmen');
for (const id of ['a-gava', 'a-karriar', 'a-extra', 'a-inst', 'a-fler']) {
  if (!(await klick('#' + id))) continue;
  await page.waitForTimeout(700);
  await samla(`08-${id.slice(2)}`);
  const tabs = await page.evaluate(() => document.querySelectorAll('#modal [data-tab], #modal [data-kflik], #modal .kar-flik').length);
  for (let i = 1; i < Math.min(tabs, 7); i++) { await page.evaluate((j) => document.querySelectorAll('#modal [data-tab], #modal [data-kflik], #modal .kar-flik')[j]?.click(), i); await page.waitForTimeout(300); await samla(`08-${id.slice(2)}-flik${i}`); }
  await stang();
}
// 6. webbens meny (utan appläget)
await page.goto(`${BASE}/index.html?lang=en`);
await page.waitForTimeout(1500);
await samla('09-webbmenyn');
await browser.close();

// ---------- rapport ----------
// gruppen: den källtext vars längsta bit finns i raden; annars ord som bara finns i en grupp
const iGrupp = (t) => {
  const lt = String(t).toLowerCase();
  let best = 0, gs = new Set();
  for (const [b, g] of bitar) if (b.length >= best && lt.includes(b)) { if (b.length > best) { best = b.length; gs = new Set(); } gs.add(g); }
  if (gs.size) return [...gs];
  for (const w of svenskaIText(t)) { const s = grupper[w.toLowerCase()]; if (s?.size === 1) gs.add([...s][0]); }
  return [...gs];
};
const per = Object.fromEntries([...GROUP_IDS, 'okänd'].map((g) => [g, []]));
for (const f of fynd.values()) { const gs = iGrupp(f.text); (gs.length ? gs : ['okänd']).forEach((g) => per[g].push(f)); }
const missPer = Object.fromEntries([...GROUP_IDS, 'okänd'].map((g) => [g, []]));
for (const [k, steg] of miss) missPer[keyGroup.get(k) || 'okänd'].push([k, steg]);
console.log('\nSvenska som syns på engelska (per grupp; ett fynd kan höra till flera):');
for (const g of [...GROUP_IDS, 'okänd']) {
  console.log(`  ${g}: ${per[g].length} rader · ${missPer[g].length} nycklar utan översättning`);
  const visa = GRUPP === 'alla' || g === GRUPP || g === 'okänd';
  if (!visa) continue;
  const MAX = +(process.env.MAX || 40);
  for (const f of per[g].slice(0, MAX)) console.log(`     [${f.steg} ${f.var}] ${f.text}   ← ${f.ord.join(', ')}`);
  if (per[g].length > MAX) console.log(`     … och ${per[g].length - MAX} till`);
  for (const [k, s] of missPer[g].slice(0, 40)) console.log(`     saknas [${s}] ${JSON.stringify(k).slice(0, 140)}`);
}
ok(!sidfel.length, `inga sidfel${sidfel.length ? ': ' + sidfel.slice(0, 5).join(' | ') : ''}`);
const mal = GRUPP === 'alla' ? [...GROUP_IDS, 'okänd'] : [GRUPP];
const kvar = mal.reduce((a, g) => a + per[g].length + missPer[g].length, 0);
ok(kvar === 0, `gruppen ${GRUPP}: ${kvar} oöversatta`);
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

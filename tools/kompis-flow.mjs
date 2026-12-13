// Kompisar + spela ihop i appläget, två webbläsare mot den LIVE servern pixelverkstan.8bitcat.io (kompislistan och
// reläet för samarbetsläget). Koden kommer från den lokala servern (bas), så det är den nya klienten som testas:
//   1. Anna och Bosse öppnar 👥 Kompisar och får varsin kompiskod; Bosse lägger till Annas kod → kompisar åt båda håll
//   2. Anna börjar spela → Bosse ser «🟢 Spelar nu» och året/lokalen i listan
//   3. Anna startar ett rum från Kompisar → Bosse ser «▶ Gå med» på Anna i listan och går med därifrån
//   4. lobbyn (via reläet, inte MQTT) → gemensam butik → Bosse köper startpaketet, packar upp, tar emot kunden och
//      de bygger datorn ihop (chassit hos Anna syns hos Bosse och tvärtom)
//   5. städning: vänskapen tas bort på servern
// Skärmdumpar i tools/out/kompis-*.png.
//   node tools/kompis-flow.mjs [bas=http://127.0.0.1:8786]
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
const URL_APP = `${BAS}/index.html?applage=app`;

let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };
const browser = await chromium.launch();
const sidfel = [];
async function spelare(namn, farg) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => { localStorage.setItem('pixelverkstan_app_startad', '1'); });   // startskärmen direkt
  const page = await ctx.newPage();
  page.on('pageerror', (e) => sidfel.push(`[${namn}] ${e.message}`));
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.goto(URL_APP);
  await page.evaluate(async ([n, c]) => { const A = await import('./js/core/avatar.js'); A.saveAvatar({ ...A.loadAvatar(), name: n, color: c }); }, [namn, farg]);
  await page.reload();
  await page.waitForSelector('#a-kompisar', { timeout: 30000 });
  return page;
}
const stang = (p) => p.evaluate(() => import('./js/core/ui.js').then((m) => m.closeModal()));
const oppnaKompisar = async (p) => {
  await stang(p);
  await p.evaluate(() => import('./js/core/ui-app.js').then((m) => { m.openKompisar(); }));
  await p.waitForSelector('.kompis-dlg');
  await p.waitForFunction(() => !document.querySelector('.kompis-lista')?.textContent.includes('Hämtar'), null, { timeout: 20000 });
};
const avslut = async () => { console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT'); await browser.close(); process.exit(fel ? 1 : 0); };
process.on('unhandledRejection', async (e) => { ok(false, 'krasch: ' + String(e?.message || e).split('\n')[0]); await avslut(); });

const anna = await spelare('Anna', '#f5c542');
const bosse = await spelare('Bosse', '#ff7ab6');

// 1. kompiskoder och vänskap
await oppnaKompisar(anna);
const annasKod = await anna.textContent('.kompis-kod b');
await oppnaKompisar(bosse);
const bossesKod = await bosse.textContent('.kompis-kod b');
ok(/^[A-Z0-9]{6}$/.test(annasKod) && /^[A-Z0-9]{6}$/.test(bossesKod) && annasKod !== bossesKod, `kompiskoder från servern: Anna ${annasKod}, Bosse ${bossesKod}`);
await bosse.fill('#k-kod', annasKod);
await bosse.click('[data-k="lagg"]');
await bosse.waitForFunction(() => [...document.querySelectorAll('.kompis-rad b')].some((b) => b.textContent === 'Anna'), null, { timeout: 15000 });
ok(true, 'Bosse lade till Annas kod – Anna står i hans lista');
await oppnaKompisar(anna);
ok(await anna.evaluate(() => [...document.querySelectorAll('.kompis-rad b')].some((b) => b.textContent === 'Bosse')), 'Bosse står i Annas lista (åt båda hållen)');
await anna.screenshot({ path: path.join(OUT, 'kompis-lista-anna.png') });

// 2. Anna spelar → Bosse ser det
await stang(anna);
await anna.evaluate(() => import('./js/core/karriar.js').then((m) => m.laasUppAllaStartar(true)));
await anna.click('#a-spela');
await anna.waitForFunction(() => window.PV?.game && document.body.dataset.screen === 'shop', null, { timeout: 30000 });
await anna.waitForTimeout(1500);
let spelarNu = false;
for (let i = 0; i < 8 && !spelarNu; i++) {
  await oppnaKompisar(bosse);
  spelarNu = await bosse.evaluate(() => [...document.querySelectorAll('.kompis-rad.nu b')].some((b) => b.textContent === 'Anna'));
  if (!spelarNu) await bosse.waitForTimeout(2500);
}
const rad = await bosse.evaluate(() => [...document.querySelectorAll('.kompis-rad')].find((r) => r.querySelector('b')?.textContent === 'Anna')?.innerText.replace(/\s+/g, ' '));
ok(spelarNu, `Bosse ser att Anna spelar nu: «${rad}»`);
await bosse.screenshot({ path: path.join(OUT, 'kompis-spelar-nu-844.png') });

// 3. Anna startar ett rum från Kompisar (sparar sitt spel), Bosse går med från listan
await anna.evaluate(() => document.querySelector('[data-h="menu"]').click());
await anna.waitForSelector('#a-kompisar');
await oppnaKompisar(anna);
await anna.click('[data-k="vard"]');
await anna.click('[data-pick="0"]');
await anna.waitForSelector('[data-year="1991"]');
await anna.click('[data-year="1991"]');
await anna.waitForFunction(() => window.PV?.net?.code && document.querySelector('.room-code'), null, { timeout: 60000 });
const rum = await anna.evaluate(() => ({ kod: PV.net.code, typ: PV.net.constructor.name, st: PV.net.status() }));
ok(/^[A-Z]{4}$/.test(rum.kod) && rum.typ === 'Relay', `Anna öppnade rum ${rum.kod} via reläet (${rum.typ}, ${rum.st?.broker})`);
let gaMed = null;
for (let i = 0; i < 10 && !gaMed; i++) {
  await oppnaKompisar(bosse);
  gaMed = await bosse.evaluate(() => document.querySelector('[data-gamed]')?.dataset.gamed || null);
  if (!gaMed) await bosse.waitForTimeout(2500);
}
ok(gaMed === rum.kod, `Bosse ser «▶ Gå med» på Anna (rum ${gaMed})`);
await bosse.screenshot({ path: path.join(OUT, 'kompis-ga-med.png') });
await bosse.click('[data-gamed]');
await bosse.click('[data-pick="0"]');
await anna.waitForFunction(() => document.querySelectorAll('.lobby-player').length === 2, null, { timeout: 30000 });
await bosse.waitForFunction(() => document.querySelectorAll('.lobby-player').length === 2, null, { timeout: 30000 });
ok(await bosse.evaluate(() => PV.net.constructor.name === 'Relay'), 'Bosse är med i lobbyn via reläet – två spelare hos båda');
await anna.screenshot({ path: path.join(OUT, 'kompis-lobby.png') });

// 4. butiken och bygget ihop (som tools/coop.mjs)
await anna.click('#l-start');
for (const p of [anna, bosse]) await p.waitForFunction(() => window.PV?.game && document.body.dataset.screen === 'shop', null, { timeout: 30000 });
await bosse.waitForTimeout(1200);
const m0 = await Promise.all([anna.evaluate(() => PV.game.money), bosse.evaluate(() => PV.game.money)]);
ok(m0[0] === m0[1] && m0[0] > 0, `samma kassa hos båda (${m0[0]} kr)`);
await bosse.click('[data-h="shop"]'); await bosse.waitForSelector('[data-kit]'); await bosse.click('[data-kit]');
await anna.waitForFunction(() => PV.game.deliveries.length === 1, null, { timeout: 10000 });
await anna.waitForFunction(() => PV.game.deliveries[0]?.state === 'arrived', null, { timeout: 40000 });
await bosse.waitForFunction(() => PV.game.deliveries[0]?.state === 'arrived', null, { timeout: 10000 });
await stang(bosse);
await bosse.waitForTimeout(800);
const bpos = await bosse.evaluate(() => { const f = PV.floor, [x, y] = f.boxPos(0), r = f.canvas.getBoundingClientRect(); return { x: r.left + f.offX + x * f.scale, y: r.top + f.offY + (y - 10) * f.scale }; });
await bosse.mouse.click(bpos.x, bpos.y);
await bosse.waitForSelector('.box-label', { timeout: 10000 });
await bosse.click('button:has-text("Packa upp och ställ ut")');
await anna.waitForFunction(() => PV.game.deliveries.length === 0 && PV.game.hasShown(), null, { timeout: 10000 });
ok(true, 'Bosse köpte startpaketet och packade upp – Annas montrar fylldes');
await bosse.waitForFunction(() => PV.game.queue()[0]?.phase === 'queue', null, { timeout: 60000 });
await anna.waitForFunction(() => PV.game.queue()[0]?.phase === 'queue' && !PV.game.queue()[0].moving, null, { timeout: 60000 });
await bosse.waitForTimeout(800);
const cpos = await bosse.evaluate(() => { const f = PV.floor, c = PV.game.queue()[0], r = f.canvas.getBoundingClientRect(); return { x: r.left + f.offX + c.x * f.scale, y: r.top + f.offY + (c.y - 14) * f.scale }; });
await bosse.mouse.click(cpos.x, cpos.y);
await bosse.waitForSelector('button:has-text("Ta emot")', { timeout: 10000 });
await bosse.click('button:has-text("Ta emot")');
await anna.waitForFunction(() => PV.game.orders.length === 1, null, { timeout: 10000 });
ok(true, 'Bosse tog emot kunden – beställningen finns hos Anna');
await anna.evaluate(() => PV.openBuild(PV.game.orders[0]));
await anna.waitForTimeout(600);
if (await anna.$('button:has-text("Med hjälp")')) await anna.click('button:has-text("Med hjälp")');
await anna.waitForFunction(() => PV.build.b.help !== null, null, { timeout: 10000 });
await bosse.waitForTimeout(500);
await bosse.evaluate(() => PV.openBuild(PV.game.orders[0]));
await bosse.waitForFunction(() => PV.build.order && PV.build.b.help === true, null, { timeout: 10000 });
await anna.evaluate(() => { const v = PV.build, e = v.trayEntries().find((x) => x.part?.cat === 'case'); v.place(e, v.L.SLOT.case); });
await bosse.waitForFunction(() => !!PV.build.b.placed.case, null, { timeout: 10000 });
await bosse.evaluate(() => { const v = PV.build, e = v.trayEntries().find((x) => x.part?.cat === 'mb'); v.place(e, v.L.SLOT.mb); });
await anna.waitForFunction(() => !!PV.build.b.placed.mb, null, { timeout: 10000 });
ok(true, 'de bygger ihop: Annas chassi syns hos Bosse och Bosses moderkort hos Anna');
await anna.screenshot({ path: path.join(OUT, 'kompis-bygger-ihop-anna.png') });
await bosse.screenshot({ path: path.join(OUT, 'kompis-bygger-ihop-bosse.png') });

// 5. städning: vänskapen bort (identiteterna ligger kvar anonymt på servern)
const borta = await bosse.evaluate(async () => { const K = await import('./js/core/kompis.js'); const l = await K.kompisar(); for (const k of l) await K.taBort(k.pid); return (await K.kompisar()).length; });
ok(borta === 0, 'vänskapen borttagen på servern');
ok(!sidfel.length, 'inga sidfel' + (sidfel.length ? ':\n  ' + sidfel.join('\n  ') : ''));
await avslut();

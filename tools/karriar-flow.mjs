// Karriären i webbläsaren: HUD-knapparna, alla flikar, dagens belöning, uppdrag, en ny färdighetsnivå, glada ögonblick,
// «medan du var borta» (klockan ställs fram genom att senast sparad flyttas bakåt), 🎁 på startskärmen, låsta startår
// i appläget och telefonformatet. Skärmdumpar i tools/out/kar-flow-*.png (1376×1032 och 844×390).
//   node tools/karriar-flow.mjs [url]   (standard http://localhost:8785/index.html)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const URL = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:8785/index.html';
const OUT = 'D:/GamesProjects/pixelverkstan/tools/out/';
let fails = 0, oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (c) oks++; else fails++; };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1376, height: 1032 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()); });
const shot = (n) => page.screenshot({ path: OUT + n });
const dlgText = () => page.evaluate(() => document.querySelector('.dlg')?.textContent.replace(/\s+/g, ' ') || '');
const closeDlg = async () => { await page.evaluate(() => document.querySelector('#modal [data-close]')?.click()); await page.waitForTimeout(200); };
const money = () => page.evaluate(() => PV.game.money);

await page.goto(URL);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.reload(); await page.waitForTimeout(400);

// ---------- startskärmen ----------
const meny = await page.evaluate(() => ({ btn: !!document.querySelector('#m-gava'), prick: !!document.querySelector('#m-gava .kar-prick'), txt: document.querySelector('#m-gava')?.textContent.replace(/\s+/g, ' ') }));
ok(meny.btn && meny.prick, `startskärmen: 🎁 Dagens belöning med prick («${meny.txt}»)`);
await shot('kar-flow-0-meny.png');

await page.click('[data-shop="dator"]'); await page.click('[data-year="1991"]');
await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
await page.evaluate(() => { const g = PV.game; g.money = 60000; g.tutorialStep = 99; g.stats.served = 5; g.stats.stars = 6; for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id); g.customers = []; g.emit('change'); });
await page.waitForTimeout(300);
const glad = [];
await page.exposeFunction('__glad', (o) => glad.push(o));
await page.evaluate(() => PV.game.on((t, d) => { if (t === 'glad') window.__glad(d.orsak); }));

// ---------- HUD ----------
const hud = await page.evaluate(() => ({ kar: !!document.querySelector('#hud [data-h="karriar"].kar-btn'), chip: document.querySelector('#hud .kar-mal-chip')?.textContent.trim(), gava: !!document.querySelector('#hud [data-h="gava"]'), prick: !!document.querySelector('#hud [data-h="gava"] .kar-prick'), streak: (() => { const e = document.querySelector('#hud [data-h="gava"] small'); return e ? [...e.childNodes].map((n) => n.alt || n.textContent).join('') : null; })() }));   // 🔥 är en pixelikon (img alt) sedan 2026-12-13
ok(hud.kar && hud.gava, 'HUD: 🏆 Karriär och 🎁');
ok(!!hud.chip && hud.chip.length > 4, `HUD: nästa mål-chippet «${hud.chip}»`);
ok(hud.prick && hud.streak === '🔥1', `HUD: prick på 🎁 och streaken ${hud.streak}`);
await shot('kar-flow-1-hud.png');

// ---------- Karriären: alla flikar (tangenten C) ----------
await page.keyboard.press('KeyC'); await page.waitForSelector('.kar-dlg'); await page.waitForTimeout(300);
ok(await page.evaluate(() => /Nästa mål/.test(document.querySelector('.kar-nasta')?.textContent || '')), 'C öppnar Karriären med «Nästa mål» överst');
const TABS = { tid: async () => page.evaluate(() => ({ tl: !!document.querySelector('canvas.kar-tidslinje'), ar: document.querySelectorAll('.kar-ar').length, icons: document.querySelectorAll('.kar-ar canvas').length, t: document.querySelector('.kar-ar h4')?.textContent })),
  brev: async () => page.evaluate(() => ({ n: document.querySelectorAll('.kar-skill').length, pips: document.querySelectorAll('.kar-pips i.on').length, sig: !!document.querySelector('canvas.kar-sigill') })),
  lokal: async () => page.evaluate(() => ({ n: document.querySelectorAll('.kar-lokal').length, nu: document.querySelectorAll('.kar-lokal.nu').length, last: document.querySelectorAll('.kar-lokal.last').length, buy: !!document.querySelector('[data-lokalbuy]'), fasad: document.querySelectorAll('canvas.kar-fasad').length })),
  stad: async () => page.evaluate(() => ({ sky: !!document.querySelector('.kar-pane canvas.stad-sky'), rows: document.querySelectorAll('.kar-pane .stad-row').length })),
  uppdrag: async () => page.evaluate(() => ({ n: document.querySelectorAll('.kar-uppdrag').length })),
  gava: async () => page.evaluate(() => ({ n: document.querySelectorAll('.kar-kort').length, nu: document.querySelectorAll('.kar-kort.nu').length, take: !!document.querySelector('.dlg-foot .btn-go') })) };
const res = {};
for (const t of Object.keys(TABS)) {
  await page.evaluate((t) => document.querySelector(`.dlg [data-tab="${t}"]`).click(), t); await page.waitForTimeout(250);
  res[t] = await TABS[t]();
  await shot(`kar-flow-2-${t}-1376.png`);
}
ok(res.tid.tl && res.tid.ar === 3 && res.tid.icons >= 6 && /Släpps 1992/.test(res.tid.t), `Tidslinjen: banan, ${res.tid.ar} år framåt, ${res.tid.icons} nya delar med bild («${res.tid.t}»)`);
ok(res.brev.n === 3 && res.brev.pips === 3 && res.brev.sig, 'Verkstadsbrevet: tre färdigheter på nivå 1, sigillet');
ok(res.lokal.n === 9 && res.lokal.nu === 1 && res.lokal.last === 7 && res.lokal.buy && res.lokal.fasad === 9, `Lokalen: nio lokaler, nuvarande markerad, sju låsta, köpknapp (${JSON.stringify(res.lokal)})`);
ok(res.stad.sky && res.stad.rows >= 3, `Staden: gatan och topplistan (${res.stad.rows} rader)`);
ok(res.uppdrag.n === 4, 'Uppdrag: tre dagliga och ett i veckan');
ok(res.gava.n === 7 && res.gava.nu === 1 && res.gava.take, 'Belöning: sju kort, dagens markerat, «Ta emot!»');
// köpknappen leder till befintlig köpvy
await page.evaluate(() => document.querySelector('.dlg [data-tab="lokal"]').click()); await page.waitForTimeout(200);
await page.evaluate(() => document.querySelector('[data-lokalbuy]').click()); await page.waitForTimeout(250);
ok(/Lokalen|Lager & lokal/.test(await page.evaluate(() => document.querySelector('.dlg .tab.on')?.textContent || '')), 'Till köpet → Butiken, fliken Lokalen');
await closeDlg();

// ---------- Dagens belöning ----------
await page.evaluate(() => document.querySelector('#hud [data-h="gava"]').click()); await page.waitForSelector('.kar-kortrad');
const expect = await page.evaluate(() => PV.KA.gavaLage(PV.game).kort[0].belopp);
const m0 = await money();
await page.evaluate(() => document.querySelector('.dlg-foot .btn-go').click()); await page.waitForTimeout(250);
const box = await page.evaluate(() => ({ box: !!document.querySelector('.kar-dlg-box'), title: document.querySelector('.dlg h2')?.textContent, konf: !!document.querySelector('canvas.kar-konfetti') }));
ok(box.box && box.konf, `belöningsrutan med konfetti («${box.title}»)`);
ok((await money()) === m0 + expect, `dag 1: +${expect} kr i kassan`);
await shot('kar-flow-3-belonning.png');
await closeDlg(); await page.waitForTimeout(300);
ok(await page.evaluate(() => !document.querySelector('#hud [data-h="gava"] .kar-prick')), 'pricken på 🎁 är borta när gåvan är tagen');
await page.evaluate(() => document.querySelector('#hud [data-h="gava"]').click()); await page.waitForTimeout(200);
ok(/Kom tillbaka i morgon/.test(await dlgText()) && await page.evaluate(() => document.querySelectorAll('.kar-kort.tagen').length === 1), 'samma dag: «Kom tillbaka i morgon», kort 1 bockat');
await closeDlg();

// ---------- Uppdrag och en ny färdighetsnivå ----------
await page.evaluate(() => {
  const k = 'pixelverkstan_karriar', p = JSON.parse(localStorage.getItem(k));
  p.uppdrag.list = [{ id: 'bygg', n: 3, har: 0, tagen: false }, { id: 'salj', n: 9000, har: 0, tagen: false }, { id: 'lada', n: 2, har: 0, tagen: false }];
  localStorage.setItem(k, JSON.stringify(p));
});
await page.evaluate(() => { for (let i = 0; i < 3; i++) PV.game.pay({ price: 3000, tip: 200, bonus: 0, total: 3200, xp: 0, stars: 3, kind: 'bygg', pro: false }); });
await page.waitForTimeout(400);
// ✅ är en pixelikon i toasten sedan omritningen (js/core/pixikon.js) – tecknet står i bildens alt-text
const toasts = await page.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((t) => { const k = t.cloneNode(true); for (const i of k.querySelectorAll('img.pxi')) i.replaceWith(i.alt); return k.textContent; }));
ok(toasts.some((t) => /✅ Bygg 3 datorer/.test(t)), `toast när uppdraget är klart (${toasts.filter((t) => /✅/.test(t)).join(' | ')})`);
ok(await page.evaluate(() => !!document.querySelector('#hud [data-h="karriar"] .kar-prick')), 'prick på 🏆 när en belöning väntar');
// färdighetsrutan står i kö och visas en stund efter att förra dialogen stängts
await page.waitForSelector('.kar-dlg-box', { timeout: 5000 }).catch(() => {});
const fbox = await page.evaluate(() => ({ title: document.querySelector('.kar-dlg-box h2')?.textContent || '', txt: document.querySelector('.kar-dlg-box .kar-box-text')?.textContent || '' }));
ok(/Datorbygge nivå 2/.test(fbox.title) && /Spel- och multimediadatorer/.test(fbox.txt), `ny färdighetsnivå: «${fbox.title}» – ${fbox.txt}`);
await shot('kar-flow-4-fardighet.png');
await closeDlg();
await page.keyboard.press('KeyC'); await page.waitForSelector('.kar-dlg');
await page.evaluate(() => document.querySelector('.dlg [data-tab="uppdrag"]').click()); await page.waitForTimeout(200);
const claim = await page.evaluate(() => ({ btn: document.querySelector('[data-claim="bygg"]')?.textContent, salj: document.querySelector('.kar-uppdrag:nth-child(2) small')?.textContent }));
ok(!!claim.btn && /Hämta/.test(claim.btn), `uppdragsfliken: «${claim.btn}»`);
await shot('kar-flow-5-uppdrag.png');
const m1 = await money();
await page.evaluate(() => document.querySelector('[data-claim="bygg"]').click()); await page.waitForTimeout(250);
ok((await money()) > m1 && /Uppdraget klart/.test(await dlgText()), `Hämta: +${(await money()) - m1} kr och belöningsrutan`);
await closeDlg();
await page.keyboard.press('KeyC'); await page.waitForSelector('.kar-dlg');
await page.evaluate(() => document.querySelector('.dlg [data-tab="brev"]').click()); await page.waitForTimeout(200);
ok(await page.evaluate(() => document.querySelectorAll('.kar-pips i.on').length === 4), 'Verkstadsbrevet visar Datorbygge nivå 2');
await shot('kar-flow-6-brev-niva2.png');
await page.keyboard.press('KeyC'); await page.waitForTimeout(200);
ok(!(await page.evaluate(() => !!document.querySelector('.kar-dlg'))), 'C stänger Karriären igen');

// ---------- glada ögonblick: ny lokal och nytt år ----------
await page.evaluate(() => { PV.game.buyItem('lokal2'); }); await page.waitForSelector('.kar-dlg-box', { timeout: 5000 }).catch(() => {});
const lbox = await page.evaluate(() => document.querySelector('.kar-dlg-box h2')?.textContent || '');
ok(/Gatuplan/.test(lbox), `ny lokal: «${lbox}»`);
await shot('kar-flow-7-lokal.png');
// en genväg stänger firanderutan och gör sitt (S = Staden), rutans egen G gäller fortfarande rutan
await page.keyboard.press('KeyS'); await page.waitForTimeout(300);
ok(await page.evaluate(() => !!document.querySelector('.dlg .staden') && !document.querySelector('.kar-dlg-box')), 'S under firanderutan: rutan stängs och Staden öppnas');
await closeDlg();
await page.evaluate(() => { const g = PV.game; g.xp = Math.ceil((g.xp + 1) / 30) * 30 - 1; g.pay({ price: 900, tip: 0, bonus: 0, total: 900, xp: 5, stars: 3, kind: 'fel' }); });
await page.waitForTimeout(1600);
ok(['fardighet', 'lokal', 'nytt_ar'].every((o) => glad.includes(o)), `game.emit('glad'): ${[...new Set(glad)].join(', ')}`);
await closeDlg();

// ---------- medan du var borta: klockan fram tre timmar ----------
await page.evaluate(() => {
  const g = PV.game;
  g.staff = [{ id: 901, name: 'Test Teknik', role: 'tekniker', look: g.customers[0]?.look || null, stats: { bygg: 3, service: 2, salj: 1 }, energy: 100, mood: 80, xp: 0, level: 1, lon: 3000, year: g.year, job: null, progress: 0, course: null, jobs: 0, sales: 0 }];
  g.save();
  const d = JSON.parse(localStorage.getItem(g.saveKey)); d.career.seen = Date.now() - 3 * 3600 * 1000; localStorage.setItem(g.saveKey, JSON.stringify(d));
  const k = 'pixelverkstan_karriar', p = JSON.parse(localStorage.getItem(k)); p.gava.senast = '2000-01-01'; localStorage.setItem(k, JSON.stringify(p));
});
await page.evaluate(() => { window.onbeforeunload = null; });
const saved = await page.evaluate(() => localStorage.getItem(PV.game.saveKey));
await page.reload(); await page.evaluate((s) => { localStorage.setItem('pixelverkstan_dator_1991', s); sessionStorage.clear(); }, saved); await page.reload(); await page.waitForTimeout(400);
const meny2 = await page.evaluate(() => ({ prick: !!document.querySelector('#m-gava .kar-prick'), txt: document.querySelector('#m-gava')?.textContent.replace(/\s+/g, ' ') }));
ok(meny2.prick, `startskärmen: gåvan väntar igen («${meny2.txt}»)`);
// 🎁 på startskärmen: ett tryck öppnar butiken och dagens belöning
await page.click('#m-gava');
await page.waitForFunction(() => window.PV?.game && document.querySelector('.kar-borta'), null, { timeout: 30000 }); await page.waitForTimeout(300);
const borta = await page.evaluate(() => ({ txt: document.querySelector('.kar-borta')?.textContent.replace(/\s+/g, ' '), natt: !!document.querySelector('canvas.kar-natt'), money: PV.game.money }));
ok(/Personalen \(1\)/.test(borta.txt) && /\+22 500 kr/.test(borta.txt) && /högst 3 timmar/.test(borta.txt), `«Medan du var borta»: ${borta.txt.slice(0, 160)}`);
await shot('kar-flow-8-borta.png');
await closeDlg(); await page.waitForSelector('.kar-kortrad', { timeout: 5000 }).catch(() => {});
ok(await page.evaluate(() => !!document.querySelector('.kar-kortrad') && /Ta emot/.test(document.querySelector('.dlg-foot .btn-go')?.textContent || '')), 'sedan dagens belöning (från 🎁 på startskärmen)');
await shot('kar-flow-9-meny-gava.png');
await closeDlg();

// ---------- telefon 844×390 ----------
await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400);
await shot('kar-flow-10-telefon-hud.png');
const ph = await page.evaluate(() => { const b = [...document.querySelectorAll('#hud [data-h="karriar"], #hud [data-h="gava"]')].map((e) => e.getBoundingClientRect()); return { h: Math.min(...b.map((r) => r.height)), right: Math.max(...b.map((r) => r.right)) }; });
ok(ph.h >= 36 && ph.right <= 844, `telefon: HUD-knapparna ${Math.round(ph.h)} px höga och syns`);
await page.evaluate(() => document.querySelector('#hud [data-h="karriar"]').click()); await page.waitForSelector('.kar-dlg');
for (const t of ['tid', 'brev', 'lokal', 'stad', 'uppdrag', 'gava']) {
  await page.evaluate((t) => document.querySelector(`.dlg [data-tab="${t}"]`).click(), t); await page.waitForTimeout(200);
  const f = await page.evaluate(() => { const d = document.querySelector('.dlg').getBoundingClientRect(), tabs = [...document.querySelectorAll('.kar-tabs .tab')].map((e) => e.getBoundingClientRect().height); return { w: d.width, l: d.left, r: d.right, scroll: document.documentElement.scrollWidth, tab: Math.min(...tabs) }; });
  ok(f.l >= 0 && f.r <= 844 && f.scroll <= 844 && f.tab >= 36, `telefon ${t}: rutan ryms (${Math.round(f.l)}–${Math.round(f.r)} px), flikar ${Math.round(f.tab)} px`);
  await shot(`kar-flow-11-telefon-${t}.png`);
}
await closeDlg();
await page.setViewportSize({ width: 1376, height: 1032 });

// ---------- appläget: låsta startår ----------
const appUrl = URL + (URL.includes('?') ? '&' : '?') + 'applage=app';
await page.goto(appUrl); await page.waitForTimeout(400);
await page.click('#a-ar'); await page.waitForTimeout(300);   // appens startskärm (core/ui-app.js): byt startår
const lock = await page.evaluate(() => ({ locked: [...document.querySelectorAll('[data-locked]')].map((b) => +b.dataset.locked), open: [...document.querySelectorAll('[data-year]')].map((b) => +b.dataset.year) }));
ok(lock.open.includes(1983) && lock.locked.length >= 3 && !lock.locked.includes(1983), `appen: 1983 öppet, låsta ${lock.locked.join(', ')} (1991 har en sparning: ${lock.open.includes(1991)})`);
await page.evaluate(() => document.querySelector('[data-locked]').click()); await page.waitForTimeout(200);
ok(await page.evaluate(() => [...document.querySelectorAll('#toasts .toast')].some((t) => /låses upp/.test(t.textContent))), 'klick på ett låst år: besked om köpet');
await shot('kar-flow-12-startar-app.png');

ok(!errors.length, `inga fel i konsolen ${errors.slice(0, 4).join(' | ')}`);
console.log(`\nkarriar-flow.mjs: ${oks} OK, ${fails} fel`);
await browser.close();
process.exit(fails ? 1 : 0);

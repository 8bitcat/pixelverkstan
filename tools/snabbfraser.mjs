// Snabbfraser, namnfilter och blockering i samarbetsläget (App Store-riktlinje 1.2, 2026-12-13):
//   1. ingen fritext: panelen har bara färdiga fraser + pixelemojis, inget textfält någonstans
//   2. en fras går som nyckel och visas på MOTTAGARENS språk (värden svenska, Samos svenska, Ella engelska)
//   3. fritext eller okänd nyckel från en manipulerad klient visas inte (värden släpper inte igenom den)
//   4. Karriärens firanden (ny lokal, klart kapitel) syns hos gästerna, på gästens språk
//   5. Ella blockerar Samos: namnet blir «Blocked», hans fraser syns inte hos henne
//   6. värden blockerar Ella: hon åker ut och kommer inte in igen
//   7. namnfiltret: fula ord och konstiga tecken i namnet går inte fram
//   8. telefon liggande (812×375): panelen och Karriärens flikar (alla syns utan sidledsskroll, sv + en)
// Mot den riktiga signaleringen (reläet pixelverkstan.8bitcat.io, på webben MQTT som reserv).
//   node tools/snabbfraser.mjs [url=http://127.0.0.1:8811/index.html]   skärmdumpar tools/out/snabb-*.png
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/GamesProjects/pixelverkstan/tools/out/';
const URL = process.argv[2] || process.env.PV_URL || 'http://127.0.0.1:8811/index.html';
const sep = URL.includes('?') ? '&' : '?';
const browser = await chromium.launch();
const errors = [];
let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (c) oks++; else errors.push(m); };
const ctxs = [];
async function player(name, color, pid, lang = 'sv', vp = { width: 1180, height: 760 }) {
  const ctx = await browser.newContext({ viewport: vp });
  ctxs.push(ctx);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
  await page.goto(URL + sep + 'lang=' + lang);
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(async ([n, c, pid]) => { const A = await import(new URL('js/core/avatar.js', location.href).href); A.saveAvatar({ ...A.loadAvatar(), name: n, color: c }); if (pid) localStorage.setItem('pixelverkstan_pid', pid); }, [name, color, pid]);
  await page.reload(); await page.waitForTimeout(500);
  return page;
}
const join = async (p, code, lang) => {
  await p.goto(URL + sep + 'lang=' + lang + '&rum=' + code);
  await p.click('[data-pick="0"]');
};
const say = (page, name) => page.evaluate((n) => { const p = PV.floor.players.find((x) => x.name === n); return p?.say ? { text: p.say.text, emoji: p.say.emoji } : null; }, name);
const sayWait = (page, name, ms = 10000) => page.waitForFunction((n) => PV.floor.players.some((p) => p.name === n && p.say), name, { timeout: ms }).then(() => true, () => false);

// ---------- 7. namnfiltret (i sidan) ----------
const host = await player('Pappa', '#f5c542', 'pid-pappa', 'sv');
const nf = await host.evaluate(async () => {
  const A = await import('./js/core/avatar.js');
  return ['B1tch', 'Fanny', '<img src=x>Ola', 'Kalle_99!', 'Fitta'].map((n) => A.cleanAvatar({ name: n }).name);
});
ok(nf[0] === '' && nf[1] === 'Fanny' && nf[2] === 'img srcxOla' && nf[3] === 'Kalle99' && nf[4] === '', `namnfiltret: ${JSON.stringify(nf)}`);

// ---------- rummet: värd + Samos (sv) + Ella (en) ----------
await host.click('#m-coop'); await host.click('#c-host'); await host.click('[data-pick="0"]'); await host.click('[data-year="1991"]');
await host.waitForFunction(() => window.PV?.net?.code, null, { timeout: 30000 });
const code = await host.evaluate(() => PV.net.code);
ok(/^[A-Z]{4}$/.test(code), `rum ${code}`);
const samos = await player('Samos', '#ff7ab6', 'pid-samos', 'sv');
await join(samos, code, 'sv');
const ella = await player('Ella', '#8be36b', 'pid-ella', 'en');
await join(ella, code, 'en');
await host.waitForFunction(() => document.querySelectorAll('.lobby-player').length === 3, null, { timeout: 60000 });
ok(true, 'tre spelare i lobbyn');
ok(await host.evaluate(() => document.querySelectorAll('[data-blk]').length === 2), 'värden har 🚫 Blockera på de två andra (inte på sig själv)');
await host.screenshot({ path: OUT + 'snabb-0-lobby.png' });
await host.click('#l-start');
for (const k of [samos, ella]) await k.waitForFunction(() => window.PV?.game && !document.querySelector('#shop').classList.contains('hidden'), null, { timeout: 40000 });
await host.evaluate(() => { const g = PV.game; g.tutorialStep = 99; g.stats.served = 5; for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id); g.emit('change'); });
await host.waitForTimeout(1500);
for (const [i, k] of [samos, ella].entries()) await k.evaluate((i) => PV.floor.goTo(150 + i * 80, 230), i);

// ---------- 1. panelen ----------
await samos.keyboard.press('Enter');
await samos.waitForSelector('#chatbar:not(.hidden) [data-fras]');
const panel = await samos.evaluate(() => ({ fraser: document.querySelectorAll('#chatbar .chat-fras').length, emoji: document.querySelectorAll('#chatbar .chat-em canvas').length, input: document.querySelectorAll('#chatbar input, #chatbar textarea, #chat-input').length, inputs: [...document.querySelectorAll('input, textarea')].filter((e) => e.offsetParent).length }));
ok(panel.fraser >= 10 && panel.emoji >= 6 && panel.input === 0 && panel.inputs === 0, `panelen: ${panel.fraser} fraser, ${panel.emoji} pixelemojis, inget textfält (${JSON.stringify(panel)})`);
await samos.screenshot({ path: OUT + 'snabb-1-panel.png' });
// ---------- 2. fras som nyckel, på mottagarens språk ----------
await samos.click('#chatbar [data-fras="packa"]');
ok(await samos.evaluate(() => document.querySelector('#chatbar').classList.contains('hidden')), 'panelen stängs när frasen skickats');
ok(await sayWait(host, 'Samos') && await sayWait(ella, 'Samos'), 'värden och Ella ser Samos pratbubbla');
const hs = await say(host, 'Samos'), es = await say(ella, 'Samos');
ok(hs?.text === 'Kan du packa upp lådan?' && es?.text === 'Can you unpack the box?', `samma fras på var och ens språk: värden «${hs?.text}», Ella «${es?.text}»`);
const logg = await ella.evaluate(() => document.querySelector('#chatlog')?.innerText || '');
ok(/Samos/.test(logg) && /unpack the box/.test(logg), `chattloggen hos Ella: «${logg.replace(/\s+/g, ' ').trim()}»`);
// emoji: värden trycker 3 (siffergenväg = tredje frasen) och sedan en pixelemoji
await host.evaluate(() => document.querySelector('[data-h="chat"]').click());
await host.waitForSelector('#chatbar:not(.hidden)');
await host.click('#chatbar [data-fras="tumme"]');
ok(await sayWait(ella, 'Pappa'), 'Ella ser värdens bubbla');
const em = await say(ella, 'Pappa');
ok(em?.emoji === 'tumme', `pixelemojin kommer fram (${JSON.stringify(em)})`);
await ella.waitForTimeout(300);
await ella.screenshot({ path: OUT + 'snabb-2-bubblor-en.png' });
await host.screenshot({ path: OUT + 'snabb-2-bubblor-sv.png' });
await samos.keyboard.press('Enter'); await samos.waitForSelector('#chatbar:not(.hidden)');
await samos.keyboard.press('Digit1');
await host.waitForFunction(() => PV.floor.players.find((p) => p.name === 'Samos')?.say?.text === 'Hej!', null, { timeout: 10000 }).then(() => ok(true, 'siffran 1 skickar första frasen («Hej!»)'), () => ok(false, 'siffran 1 skickar första frasen'));

// ---------- 3. fritext och okänd nyckel från en manipulerad klient ----------
await ella.waitForFunction(() => PV.floor.players.find((p) => p.name === 'Samos')?.say?.text === 'Hi!', null, { timeout: 10000 }).catch(() => {});
for (const p of [host, ella]) await p.evaluate(() => { for (const x of PV.floor.players) x.say = null; document.querySelector('#chatlog').innerHTML = ''; });
await samos.evaluate(() => { PV.net.send({ t: 'chat', text: 'fritext från en gammal klient' }); PV.net.send({ t: 'chat', k: 'hittepa' }); PV.net.send({ t: 'chat', k: '<b>x</b>' }); });
await host.waitForTimeout(2500);
const fri = await Promise.all([host, ella].map((p) => p.evaluate(() => ({ say: PV.floor.players.find((x) => x.name === 'Samos')?.say || null, log: document.querySelector('#chatlog').innerText }))));
ok(fri.every((f) => !f.say && !f.log.trim()), `fritext och okända nycklar visas inte (${JSON.stringify(fri)})`);

// ---------- 4. Karriärens firanden hos gästerna ----------
await host.evaluate(() => { const g = PV.game; g.career.mark = { lokal: 1, niva: 99, passed: 99 }; g.fit.items.lokal2 = 1; g.emit('fit'); g.emit('change'); });
const box = async (p) => p.waitForSelector('#modal .kar-dlg-box', { timeout: 15000 }).then(() => p.evaluate(() => document.querySelector('#modal .dlg-head h2')?.textContent || ''), () => '');
const [bS, bE] = await Promise.all([box(samos), box(ella)]);
ok(/Välkommen till/.test(bS) && /Welcome to/.test(bE), `ny lokal firas hos gästerna: Samos «${bS}», Ella «${bE}»`);
await ella.screenshot({ path: OUT + 'snabb-3-firande-en.png' });
for (const p of [host, samos, ella]) await p.evaluate(() => { PV.KUI.tomKo(); document.querySelector('#modal .dlg-foot .btn')?.click(); });
await host.waitForTimeout(1500);
for (const p of [host, samos, ella]) await p.evaluate(() => { PV.KUI.tomKo(); document.querySelector('#modal .dlg-foot .btn')?.click(); });
const kap = await host.evaluate(() => { const A = PV.game.shop.artionden; const K = A.KAPITEL[0]; PV.game.emit('karriar', { typ: 'kapitel', kap: K.id, kr: 5000, title: A.AT.kapKlar(K.name), text: 'värdens text', ikon: '🏆' }); return K.id; });
const [kS, kE] = await Promise.all([box(samos), box(ella)]);
const kT = await ella.evaluate(() => document.querySelector('#modal .kar-box-text')?.textContent || '');
ok(kS && kE && kS !== kE && !/värdens text/.test(kT) && /5,000/.test(kT), `klart kapitel (${kap}) firas hos gästerna på deras språk: «${kS}» / «${kE}» – «${kT}»`);
ok(await ella.evaluate(() => !!document.querySelector('canvas.kar-konfetti')), 'konfettin syns hos gästen');
await ella.screenshot({ path: OUT + 'snabb-4-kapitel-en.png' });
for (const p of [host, samos, ella]) await p.evaluate(() => { PV.KUI.tomKo(); document.querySelector('#modal .dlg-foot .btn')?.click(); });
await host.waitForTimeout(800);

// ---------- 5. Ella blockerar Samos ----------
await ella.evaluate(() => document.querySelector('[data-h="room"]').click());
await ella.waitForSelector('#modal [data-blk]');
const blkBtn = await ella.evaluate(() => { const rad = [...document.querySelectorAll('#modal .lobby-player')].find((r) => r.querySelector('b')?.textContent === 'Samos'); return rad?.querySelector('[data-blk]')?.dataset.blk; });
await ella.click(`#modal [data-blk="${blkBtn}"]`);
await ella.click(`#modal [data-blk="${blkBtn}"]`);
await ella.waitForTimeout(400);
await ella.screenshot({ path: OUT + 'snabb-5-blockerad-en.png' });
const efter = await ella.evaluate(() => ({ list: [...document.querySelectorAll('#modal .lobby-player b')].map((b) => b.textContent), floor: PV.floor.players.map((p) => p.name).sort() }));
ok(efter.list.includes('Blocked') && !efter.list.includes('Samos') && efter.floor.includes('Blocked') && !efter.floor.includes('Samos'), `Ella ser «Blocked» i stället för Samos (${JSON.stringify(efter)})`);
await ella.evaluate(() => { import('./js/core/ui.js').then((u) => u.closeModal()); for (const p of PV.floor.players) p.say = null; document.querySelector('#chatlog').innerHTML = ''; });
await samos.keyboard.press('Enter'); await samos.waitForSelector('#chatbar:not(.hidden)'); await samos.click('#chatbar [data-fras="bra"]');
await sayWait(host, 'Samos');
await ella.waitForTimeout(1500);
const eSay = await ella.evaluate(() => ({ say: PV.floor.players.some((p) => p.say), log: document.querySelector('#chatlog').innerText }));
ok(!eSay.say && !eSay.log.trim(), `Samos fraser syns inte hos Ella (${JSON.stringify(eSay)}), men hos värden: «${(await say(host, 'Samos'))?.text}»`);
// efter en ny spelarlista från värden är Samos fortfarande blockerad hos Ella
await host.evaluate(() => PV.net.broadcast({ t: 'players', list: PV.coop.playerList() }));
await ella.waitForTimeout(800);
ok(await ella.evaluate(() => PV.coop.list.some((p) => p.name === 'Blocked' && p.blockerad) && !PV.coop.list.some((p) => p.name === 'Samos')), 'blockeringen står kvar när värden skickar en ny spelarlista');

// ---------- 6. värden blockerar Ella ----------
await host.evaluate(() => document.querySelector('[data-h="room"]').click());
await host.waitForSelector('#modal [data-blk]');
const eId = await host.evaluate(() => [...document.querySelectorAll('#modal .lobby-player')].find((r) => r.querySelector('b')?.textContent === 'Ella')?.querySelector('[data-blk]')?.dataset.blk);
await host.click(`#modal [data-blk="${eId}"]`); await host.click(`#modal [data-blk="${eId}"]`);
const ut = await ella.waitForFunction(() => document.body.dataset.screen === 'menu' && !window.PV.coop, null, { timeout: 15000 }).then(() => true, () => false);
ok(ut, 'Ella åker ut när värden blockerar henne');
await ella.screenshot({ path: OUT + 'snabb-6-utkastad-en.png' });
ok(await host.evaluate(() => !PV.floor.players.some((p) => p.name === 'Ella')), 'Ella är borta hos värden');
await join(ella, code, 'en');
await ella.waitForTimeout(6000);
const igen = await host.evaluate(() => PV.coop.playerList().map((p) => p.name));
ok(!igen.includes('Ella'), `Ella kommer inte in igen (värden ser ${igen.join(', ')})`);
await host.evaluate(() => import('./js/core/ui.js').then((u) => u.closeModal()));

// ---------- 8. telefon liggande: panelen och Karriärens flikar ----------
await samos.setViewportSize({ width: 812, height: 375 }); await samos.waitForTimeout(400);
await samos.keyboard.press('Enter'); await samos.waitForSelector('#chatbar:not(.hidden)');
const ph = await samos.evaluate(() => { const r = document.querySelector('#chatbar').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, sh: document.querySelector('#chatbar').scrollHeight, ch: document.querySelector('#chatbar').clientHeight }; });
ok(ph.top >= 0 && ph.bottom <= 375 && ph.left >= 0 && ph.right <= 812 && ph.sh <= ph.ch + 1, `panelen ryms på 812×375 utan att rulla (${JSON.stringify(ph)})`);
await samos.screenshot({ path: OUT + 'snabb-7-panel-812.png' });
await samos.keyboard.press('Escape');
ok(await samos.evaluate(() => document.querySelector('#chatbar').classList.contains('hidden')), 'Esc stänger panelen');
await browser.close();

// Karriärens flikar på telefon, sv och en (egen sida, eget spel)
const b2 = await chromium.launch();
for (const lang of ['sv', 'en']) {
  const page = await b2.newPage({ viewport: { width: 812, height: 375 }, hasTouch: true });
  page.on('pageerror', (e) => errors.push(`[flikar ${lang}] ${e.message}`));
  await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.goto(URL + sep + 'applage=app&lang=' + lang);
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 });
  await page.evaluate(() => { const g = PV.game; g.tutorialStep = 99; g.stats.served = 5; g.xp = 18 * 30; g.money = 2e6; g.fit.items.lokal2 = g.fit.items.lokal3 = 1; g.career.mark = { lokal: 9, niva: 99, passed: 99 }; PV.KUI.tomKo(); for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id); g.emit('change'); });
  await page.waitForTimeout(500);
  await page.evaluate(() => { PV.KUI.tomKo(); import('./js/core/ui.js').then((u) => u.closeModal()); });
  await page.waitForTimeout(300);
  await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'gava'));
  await page.waitForSelector('.kar-tabs .tab');
  const t = await page.evaluate(() => {
    const bar = document.querySelector('.kar-tabs'), dlg = bar.closest('.dlg').getBoundingClientRect();
    const tabs = [...bar.querySelectorAll('.tab')].map((b) => { const r = b.getBoundingClientRect(), k = b.querySelector('.tab-kort'); return { t: k?.textContent, l: Math.round(r.left), r: Math.round(r.right), klipp: k ? k.scrollWidth > k.clientWidth + 1 : true }; });
    return { n: tabs.length, scroll: getComputedStyle(bar).overflowX !== 'visible' && bar.scrollWidth > bar.clientWidth + 1, utanfor: tabs.filter((x) => x.l < dlg.left - 1 || x.r > dlg.right + 1).length, klippta: tabs.filter((x) => x.klipp).map((x) => x.t), tabs: tabs.map((x) => x.t) };
  });
  ok(t.n >= 6 && !t.scroll && !t.utanfor && !t.klippta.length, `Karriärens flikar på 812×375 (${lang}): ${t.n} st, ingen sidledsskroll, inget avklippt – ${t.tabs.join(' · ')}`);
  await page.screenshot({ path: OUT + `snabb-8-karriar-flikar-${lang}.png` });
  await page.close();
}
await b2.close();
console.log(errors.length ? `\n${errors.length} FEL:\n` + errors.join('\n') : `\nALLT GRÖNT: ${oks} OK`);
process.exit(errors.length ? 1 : 0);

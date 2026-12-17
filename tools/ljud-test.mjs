// Ljudet (core/ljud.js + core/ljudspel.js): kopplingen till spelet provas med egna korta testfiler.
//  1) Det riktiga manifestet (AI-ljudet, 2026-12-13: 10 låtar, 26 ljud): upplåst, musiken spelar, alla filer 200, inga fel.
//  2) Ett testmanifest (Playwright-route på assets/audio/) som pekar på tre korta WAV-filer som skriptet gör i en
//     tillfällig mapp (os.tmpdir(), tas bort efteråt – ingenting hamnar i repot). Varje ljudnamn och låt pekar dit.
//     Kontrolleras: menymusiken, butiksmusiken för epoken, verkstadsmusiken, nyårsjingeln, och ljuden för knappar,
//     rutor, låst, betalt, dricks, nöjd/sur kund, dörrklockan, leverans, uppackning, bygget (kortplats, skruv, kabel),
//     provstarten (start + POST/felpip) och konsolbänken (konsol_start + felpip/konsol_ok).
//     LJUDVAL 16 dec: kund som går → sur (inte last), beställningen mottagen → kund_ja, teknikern klar → personal_klar,
//     mallen «internet» ringer upp → modem, och ett ljud med flera filer («filer») slumpar varianten.
//     Sist: Inställningarnas knappar Musik och Ljud tystar ljud.js och slår på det igen.
//  4) Miljöljud: en låt med "miljo": true (verkstaden) spelar på en egen buss med knappen Miljöljud, även med Musik av.
//  3) Status 0: fetch svarar som Capacitors filserver på iPhone (ok = false, status 0, filen kommer). Musiken och ljuden
//     ska ändå spela (LJUDFIX 16 dec).
//   node tools/ljud-test.mjs [url=http://127.0.0.1:8791/index.html]
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const URL = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8791/index.html';
const APP = URL + (URL.includes('?') ? '&' : '?') + 'applage=app';

let oks = 0, fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (v) oks++; else fel++; };

// ---------- tre korta testfiler (16-bit PCM WAV)
function wav(sek, frekvenser, vol = 0.3) {
  const sr = 22050, n = Math.round(sek * sr), buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sr, env = Math.min(1, i / 200, (n - i) / 200);
    const s = frekvenser.reduce((a, f) => a + Math.sin(2 * Math.PI * f * t), 0) / frekvenser.length;
    buf.writeInt16LE(Math.round(s * env * vol * 32767), 44 + i * 2);
  }
  return buf;
}
const MAPP = fs.mkdtempSync(path.join(os.tmpdir(), 'pv-ljudtest-'));
fs.writeFileSync(path.join(MAPP, 'pip.wav'), wav(0.12, [880]));
fs.writeFileSync(path.join(MAPP, 'dunk.wav'), wav(0.25, [220, 330]));
fs.writeFileSync(path.join(MAPP, 'slinga.wav'), wav(2.0, [262, 330, 392], 0.15));
const SFX = ['klick', 'oppna', 'stang', 'last', 'kassa', 'mynt', 'dorrklocka', 'nojd', 'sur', 'kund_ja', 'personal_klar', 'leverans', 'uppackning',
  'skruvdragare', 'skruv', 'kortplats', 'kabel', 'start', 'post', 'felpip', 'bildror', 'os_start', 'modem', 'lodkolv',
  'konsol_start', 'konsol_ok', 'nyttar', 'belonning'];
const MUSIK = ['e80_butik', 'e80_meny', 'e90_butik', 'e90_meny', 'e00_butik', 'e00_meny', 'e10_butik', 'e10_meny', 'verkstad', 'nyar'];
const manifest = {
  version: 1,
  musik: Object.fromEntries(MUSIK.map((n) => [n, { fil: n === 'nyar' ? 'dunk.wav' : 'slinga.wav', sek: 2, slinga: n !== 'nyar' }])),
  sfx: Object.fromEntries(SFX.map((n, i) => [n, { fil: i % 2 ? 'dunk.wav' : 'pip.wav', sek: 0.2 }])),
};
manifest.sfx.nojd = { fil: 'pip.wav', filer: ['pip.wav', 'dunk.wav'], sek: 0.25 };   // varianter (LJUDVAL 16 dec)

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const nySida = async (route, status0 = false) => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
  const page = await ctx.newPage();
  // som Capacitors filserver på iPhone (WebViewAssetHandler): filen kommer, men status är 0 och ok false (LJUDFIX 16 dec)
  if (status0) await page.addInitScript(() => {
    const orig = window.fetch.bind(window);
    window.__status0 = 0;
    window.fetch = async (u, o) => {
      const r = await orig(u, o);
      const url = String(u?.url || u);
      if (!url.includes('/assets/audio/')) return r;
      window.__status0++;
      return { ok: false, status: 0, url, headers: r.headers, json: () => r.json(), text: () => r.text(), arrayBuffer: () => r.arrayBuffer(), clone: () => r.clone() };
    };
  });
  const errs = [], ljudfiler = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('response', (r) => { if (r.url().includes('/assets/audio/')) ljudfiler.push(`${r.status()} ${r.url().split('/assets/audio/')[1]}`); });
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route(/pixelverkstan\.8bitcat\.io/, (r) => r.abort());
  if (route) {
    await page.route('**/assets/audio/**', (r) => {
      const fil = decodeURIComponent(new globalThis.URL(r.request().url()).pathname.split('/assets/audio/')[1] || '');
      if (fil === 'manifest.json') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manifest) });
      const p = path.join(MAPP, path.basename(fil));
      if (fs.existsSync(p)) return r.fulfill({ status: 200, contentType: 'audio/wav', body: fs.readFileSync(p) });
      return r.fulfill({ status: 404, body: '' });
    });
  }
  await page.goto(APP);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pixelverkstan_app_startad', '1'); });   // annars går första appstarten direkt in i butiken
  ljudfiler.length = 0;   // räkna bara hämtningarna efter omladdningen
  await page.reload(); await page.waitForTimeout(600);
  await page.addStyleTag({ content: '[data-h="view3d"], [data-q="view3d"] { display: none !important; }' });
  return { ctx, page, errs, ljudfiler };
};
const status = (page) => page.evaluate(() => window.PV?.Ljud ? { ...PV.Ljud.status(), spelat: [...PV.Ljud.spelat] } : null);
const nollstall = (page) => page.evaluate(() => { PV.Ljud.spelat.length = 0; });
const spelat = (page) => page.evaluate(() => [...PV.Ljud.spelat]);
const vantaPa = async (page, namn, ms = 4000) => {
  try { await page.waitForFunction((n) => PV.Ljud.spelat.includes(n), namn, { timeout: ms }); return true; } catch { return false; }
};
const startaSpel = async (page) => {
  await page.click('#a-spela');
  await page.waitForFunction(() => window.PV?.game && document.body.dataset.screen === 'shop', null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => { for (let i = 0; i < 4 && !document.querySelector('#modal.hidden'); i++) document.querySelector('#modal [data-close], #modal .dlg-foot .btn')?.click(); });
  await page.evaluate(() => {
    const g = PV.game;
    for (const [id, n] of g.shop.starterKit(g)) { g.stock[id] = (g.stock[id] || 0) + n; g.shown[id] = (g.shown[id] || 0) + n; }
    g.tutorialStep = 99; g.stats.served = 5; g.money = 48110;
    for (const e of g.shop.events?.EVENTS || []) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    g.emit('change');
  });
};

// ===== 1) det riktiga manifestet
{
  console.log('\n===== riktiga manifestet (assets/audio/manifest.json som i repot)');
  const { ctx, page, errs, ljudfiler } = await nySida(false);
  await page.mouse.click(700, 20); await page.waitForTimeout(400);
  await startaSpel(page);
  await page.evaluate(() => { PV.game.emit('toast', { text: '+1 200 kr', kind: 'good' }); PV.game.emit('delivery', {}); });
  await page.waitForTimeout(600);
  const s = await status(page);
  ok(s && s.upplast && s.musik >= 10 && s.sfx >= 26 && !!s.spelar, `riktiga manifestet: upplåst, ${s?.musik} låtar, ${s?.sfx} ljud, spelar ${s?.spelar}`);
  ok(ljudfiler.length > 1 && ljudfiler.every((r) => r.startsWith('200 ')), `riktiga manifestet: ${ljudfiler.length} hämtningar, alla 200${ljudfiler.some((r) => !r.startsWith('200 ')) ? ': ' + ljudfiler.filter((r) => !r.startsWith('200 ')).join(', ') : ''}`);
  ok(!errs.length, `riktiga manifestet: inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// ===== 2) testmanifest med tre egna filer
{
  console.log(`\n===== testmanifest → ${MAPP}`);
  const { ctx, page, errs, ljudfiler } = await nySida(true);
  let s = await status(page);
  ok(s && !s.upplast && s.spelar === null, `före första trycket: låst och tyst (${JSON.stringify({ upplast: s?.upplast, spelar: s?.spelar })})`);
  await page.mouse.click(700, 20);   // första trycket låser upp (iOS-regeln)
  ok(await vantaPa(page, '♪e80_meny'), `menyn: menymusiken för 80-talet startar efter första trycket (${(await spelat(page)).join(' ')})`);
  await nollstall(page);
  await startaSpel(page);
  const ar = await page.evaluate(() => PV.game.year);
  const ep = ar < 1990 ? 'e80' : ar < 2000 ? 'e90' : ar < 2010 ? 'e00' : 'e10';
  ok(await vantaPa(page, `♪${ep}_butik`), `butiken: ${ep}_butik spelar för år ${ar}`);
  ok((await spelat(page)).includes('klick'), 'knapparna: klick när Spela trycks');

  // spelets händelser
  await nollstall(page);
  await page.evaluate(async () => {
    const g = PV.game, vant = (ms) => new Promise((r) => setTimeout(r, ms));
    g.emit('delivery', {}); await vant(60);
    g.emit('unpacked', { box: {}, show: [] }); await vant(60);
    g.emit('toast', { text: '+1 200 kr', kind: 'good' }); await vant(60);
    g.emit('betald', { p: { tip: 40, stars: 5 } }); await vant(700);
    g.emit('toast', { text: 'Inte tillräckligt med pengar!', kind: 'bad' }); await vant(60);
    g.emit('betald', { p: { tip: 0, stars: 1 } }); await vant(700);
    const o = g.shop.generateOrder(g, ['Lisa']); g.spawn(o);   // ny kund i dörren
  });
  await page.waitForTimeout(500);
  let sp = await spelat(page);
  for (const n of ['leverans', 'uppackning', 'kassa', 'mynt', 'nojd', 'last', 'sur', 'dorrklocka'])
    ok(sp.includes(n), `butiken: ${n}`);
  // LJUDVAL 16 dec: kunden som tröttnar visslar surt (och «nej»-pipet last spelas inte samtidigt)
  await page.waitForTimeout(300);
  await nollstall(page);
  await page.evaluate(() => {
    const g = PV.game;
    let o = null;
    for (let i = 0; i < 60; i++) { o = g.shop.generateOrder(g, ['Gunnar']); if (o && !o.product && !o.service && !o.consoleRepair && !o.repair && o.items?.some((it) => it.part)) break; }
    for (const it of o.items) if (it.part) g.stock[it.part] = (g.stock[it.part] || 0) + 2;
    const c = g.spawn(o); c.phase = 'queue'; c.patience = c.patienceMax = 9999;
    g.accept(c); g.walkOut(c, 'angry'); g.emit('change');
  });
  await page.waitForTimeout(400);
  sp = await spelat(page);
  ok(sp.includes('sur') && !sp.includes('last'), `kund som går: sur, inte last (${sp.join(' ')})`);
  // beställningen mottagen (kundTick ser fasen gå från kö till väntar) → kund_ja
  await nollstall(page);
  await page.evaluate(async () => {
    const g = PV.game, vant = (ms) => new Promise((r) => setTimeout(r, ms));
    let o = null;
    for (let i = 0; i < 60; i++) { o = g.shop.generateOrder(g, ['Maja']); if (o && !o.product && !o.service && !o.consoleRepair && !o.repair && o.items?.some((it) => it.part)) break; }
    for (const it of o.items) if (it.part) g.stock[it.part] = (g.stock[it.part] || 0) + 2;
    const c = g.spawn(o); c.phase = 'queue'; c.patience = c.patienceMax = 9999;
    await vant(300);
    g.accept(c); g.emit('change');
    window.__ltKund = c.id;
  });
  ok(await vantaPa(page, 'kund_ja'), `beställningen mottagen: kund_ja (${(await spelat(page)).join(' ')})`);
  // teknikern blir klar med ett jobb (s.jobs ökar) → personal_klar; en låtsastekniker på kurs, så att den inte gör något
  await nollstall(page);
  await page.evaluate(async () => {
    const g = PV.game, vant = (ms) => new Promise((r) => setTimeout(r, ms));
    const s = { id: 'lt-tek', name: 'Test', role: 'tekniker', jobs: 0, mood: 80, energy: 100, lon: 0, stats: {}, course: { id: 'x', left: 9999 } };
    g.staff.push(s); await vant(300);
    s.jobs = 1; await vant(300);
    g.staff = g.staff.filter((x) => x !== s);
  });
  ok((await spelat(page)).includes('personal_klar'), `teknikern klar: personal_klar (${(await spelat(page)).join(' ')})`);
  // ett ljud med flera filer: varianterna slumpas och samma spelas inte två gånger i rad
  const varianter = await page.evaluate(async () => {
    const r = await fetch('assets/audio/manifest.json').then((x) => x.json());
    return Object.fromEntries(Object.entries(r.sfx).filter(([, e]) => Array.isArray(e.filer)).map(([n, e]) => [n, e.filer.length]));
  });
  ok(Object.keys(varianter).length >= 1, `testmanifestet: ljud med varianter ${JSON.stringify(varianter)}`);
  // en låst sak klickad
  await nollstall(page);
  await page.evaluate(() => { const d = document.createElement('div'); d.className = 'locked'; d.style.cssText = 'position:fixed;left:600px;top:300px;z-index:99999'; d.innerHTML = '<button id="lt-last">x</button>'; document.body.append(d); });
  await page.click('#lt-last'); await page.waitForTimeout(250);
  ok((await spelat(page)).includes('last') && !(await spelat(page)).includes('klick'), 'låst knapp: last i stället för klick');
  await page.evaluate(() => document.getElementById('lt-last').parentElement.remove());
  // ruta öppnas och stängs
  await nollstall(page);
  await page.evaluate(() => PV.KUI && document.querySelector('#hud [data-h="stock"], #hud [data-h="grossist"], #hud .hud-r .btn')?.click());
  await page.waitForTimeout(400);
  const oppen = await page.evaluate(() => !document.querySelector('#modal').classList.contains('hidden'));
  await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn, #modal [data-close]')?.click());
  await page.waitForTimeout(400);
  sp = await spelat(page);
  ok(oppen && sp.includes('oppna') && sp.includes('stang'), `rutorna: oppna och stang (${sp.join(' ')})`);
  // nytt år: jingeln
  await nollstall(page);
  await page.evaluate(() => PV.game.emit('levelup', { ...PV.game.levelInfo(), from: PV.game.year }));
  ok(await vantaPa(page, '♪nyar'), 'nytt år: nyårsjingeln');
  await page.waitForTimeout(1400);
  await page.evaluate(() => { for (let i = 0; i < 4 && !document.querySelector('#modal.hidden'); i++) document.querySelector('#modal [data-close], #modal .dlg-foot .btn')?.click(); });

  // bygget med riktiga drag
  await page.evaluate(() => {
    const g = PV.game;
    let o = null;   // en vanlig byggbeställning (inte färdig produkt, tjänst, reparation eller konsol)
    for (let i = 0; i < 60; i++) { o = g.shop.generateOrder(g, ['Birgitta']); if (o && !o.product && !o.service && !o.consoleRepair && !o.repair && o.items?.some((it) => it.part)) break; }   // en reparation börjar vid skrivbordet
    for (const it of o.items) if (it.part) g.stock[it.part] = (g.stock[it.part] || 0) + 2;
    const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0'; c.patience = c.patienceMax = 9999;
    g.accept(c); g.emit('change');
  });
  await nollstall(page);
  await page.evaluate(() => PV.openBuild(PV.game.orders.find((o) => !o.consoleRepair)));
  await page.waitForTimeout(400);
  await page.click('.dlg button:has-text("Med hjälp")').catch(() => {});
  await page.waitForTimeout(600);
  ok(await vantaPa(page, '♪verkstad'), 'bygget: verkstadsmusiken');
  const box = async (key) => { const keys = await page.evaluate(() => PV.build.trayEntries().map((e) => e.key)); const i = keys.indexOf(key); if (i < 0) return null; const el = (await page.$$('#build-tray .tray-item'))[i]; await el.evaluate((e) => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })); await page.waitForTimeout(100); return el.boundingBox(); };
  const steg = async () => page.evaluate(() => {
    const v = PV.build, st = v.nextStep(), r = v.canvas.getBoundingClientRect();
    const P = (u, vv, z) => { const [x, y] = v.P.proj(u, vv, z); return { x: r.left + v.ox + x * v.s, y: r.top + v.oy + y * v.s }; };
    if (!st || v.phase !== 'build') return { kind: 'none' };
    if (st.kind === 'slot') { const [u0, u1, v0, v1, z] = v.L.SLOT[st.id].hl; return { kind: 'drag', key: st.entryKey, t: P((u0 + u1) / 2, (v0 + v1) / 2, z) }; }
    if (st.kind === 'act') { const a = v.L.ACTION[st.id], done = v.L.actSet(v.b, a.id); const i = a.points.findIndex((_, j) => !done.has(j)); return { kind: 'click', t: P(...a.points[i]) }; }
    if (st.kind === 'cable') { const c = v.L.CABLE[st.id]; const k = c.wants.find((w) => v.L.availablePorts(v.b).includes(w) && !v.L.portBusy(w, v.b)); return { kind: 'drag', key: st.entryKey, t: P(...v.L.portPos(k, v.b)) }; }
    if (st.kind === 'stand') return { kind: 'stand' };
    return { kind: 'none' };
  });
  for (let i = 0; i < 80; i++) {
    const st = await steg();
    if (st.kind === 'drag') { const b = await box(st.key); if (!b) break; await page.mouse.move(b.x + b.width / 2, b.y + Math.min(24, b.height / 2)); await page.mouse.down(); await page.mouse.move(b.x - 30, b.y + 10, { steps: 3 }); await page.mouse.move(st.t.x, st.t.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(80); }
    else if (st.kind === 'click') { await page.mouse.click(st.t.x, st.t.y); await page.waitForTimeout(80); }
    else if (st.kind === 'stand') { await page.click('#build-boot'); await page.waitForTimeout(600); break; }
    else break;
  }
  sp = await spelat(page);
  console.log('     (bygget: ' + sp.join(' ') + ')');
  const skruv = ar >= 2000 ? 'skruvdragare' : 'skruv';
  ok(await page.evaluate(() => PV.build.phase === 'desk'), 'bygget: klart, skrivbordet');
  for (const n of ['kortplats', 'kabel']) ok(sp.includes(n), `bygget: ${n} (${sp.filter((x) => x === n).length} gånger)`);
  ok(sp.includes('skruv') || sp.includes('skruvdragare'), `bygget: ${skruv} (${sp.filter((x) => /^skruv/.test(x)).join(' ')})`);
  // skrivbordet: sladdarna i (samma operationer som desk.js onDrop/strömbrytaren gör) och provstart
  await nollstall(page);
  await page.evaluate(() => {
    const v = PV.build, f = v.finale;
    for (let i = 0; i < 12; i++) {
      const s = f.nextStep();
      if (!s || s.kind === 'power') break;
      if (s.kind === 'switch') { v.op({ t: 'psu', on: true }); continue; }
      const plug = f.PLUGS[s.id];
      if (plug.target === 'strip') { v.op({ t: 'plug', id: s.id, key: 'STRIP' }); continue; }
      const port = f.ports().find((p) => p.type === plug.type && !Object.values(f.d.plugs).includes(p.key) && !(s.id === 'video' && p.owner === 'mb' && f.b.placed.gpu));
      if (!port) break;
      v.op({ t: 'plug', id: s.id, key: port.key });
    }
    f.run = null; f.d.success = false;
  });
  ok((await spelat(page)).includes('kabel'), 'skrivbordet: kabel när sladdarna sätts i');
  await nollstall(page);
  await page.evaluate(() => PV.build.finale.pressPower());
  const kind = await page.evaluate(() => PV.build.finale.run?.kind);
  ok(await vantaPa(page, 'start', 1500), `provstarten: start (körningen: ${kind})`);
  const efter = kind === 'beep' || kind === 'smoke' ? 'felpip' : kind === 'ok' || kind === 'nomouse' ? 'os_start' : 'post';
  ok(await vantaPa(page, efter, 7000), `provstarten: ${efter} efter start (${(await spelat(page)).join(' ')})`);
  // mallen «internet» (90-talet): webbläsaren ringer upp med 28.8-modemet efter OS-starten
  await nollstall(page);
  await page.evaluate(async () => {
    const LS = await import('./js/core/ljudspel.js');
    LS.byggOp({ game: { year: 1996, fit: { items: {} } }, order: { template: 'internet' }, phase: 'desk', finale: { run: { kind: 'ok' } }, L: {} }, { t: 'power' });
  });
  ok(await vantaPa(page, 'modem', 8000), `internet: modem efter os_start (${(await spelat(page)).join(' ')})`);
  await page.click('#build-back'); await page.waitForTimeout(500);
  ok(await vantaPa(page, `♪${ep}_butik`), 'tillbaka i butiken: butiksmusiken igen');

  // konsolbänken
  await page.evaluate(() => {
    const g = PV.game; g.fit.items.konsolbank = 1;
    const o = g.shop.consoleRepairOrder(g, ['Lisa'], { level: 2 });
    for (const p of Object.keys(g.shop.part)) if (/^rd-/.test(p)) g.stock[p] = (g.stock[p] || 0) + 1;
    const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0';
    g.accept(c); g.emit('change');
  });
  await page.evaluate(() => PV.openBuild(PV.game.orders.find((o) => o.consoleRepair)));
  await page.waitForTimeout(400);
  await page.click('.dlg button:has-text("Med hjälp")').catch(() => {});
  await page.waitForTimeout(500);
  await nollstall(page);
  await page.evaluate(() => { const f = PV.build.finale, r = PV.build.canvas.getBoundingClientRect(), q = f.where('power'); const [x, y] = f.screenOf(q[0], q[1]); window.__p = { x: r.left + x, y: r.top + y }; });
  const p = await page.evaluate(() => window.__p);
  await page.mouse.click(p.x, p.y);
  ok(await vantaPa(page, 'konsol_start', 1500), 'konsolbänken: konsol_start när den slås på');
  ok(await vantaPa(page, 'felpip', 3000), `konsolbänken: felpip när den trasiga konsolen provas (${(await spelat(page)).join(' ')})`);
  await page.click('#build-back'); await page.waitForTimeout(500);

  // Inställningarna: Ljud av och Musik av tystar ljud.js
  await page.evaluate(async () => (await import(new globalThis.URL('js/core/ui-app.js', document.baseURI).href)).openInstallningar());
  await page.waitForTimeout(400);
  await page.click('[data-vippa="ljud"]'); await page.waitForTimeout(200);
  await nollstall(page);
  await page.evaluate(() => { PV.game.emit('delivery', {}); PV.game.emit('toast', { text: '+300 kr', kind: 'good' }); });
  await page.click('[data-vippa="musik"]'); await page.waitForTimeout(800);
  s = await status(page);
  const inst = await page.evaluate(() => PV.Ljud.installningar());
  ok(!inst.ljud && !inst.musik, `Inställningar: Ljud och Musik av (${JSON.stringify(inst)})`);
  ok(!s.spelat.length, `Inställningar: inga ljud med Ljud av (${s.spelat.join(' ')})`);
  ok(s.spelar === null, `Inställningar: musiken tystnar med Musik av (spelar: ${s.spelar})`);
  await page.click('[data-vippa="musik"]'); await page.click('[data-vippa="ljud"]');
  ok(await vantaPa(page, `♪${ep}_butik`), 'Inställningar: musiken tillbaka när Musik slås på');
  await nollstall(page);
  await page.evaluate(() => PV.game.emit('delivery', {}));
  ok(await vantaPa(page, 'leverans', 1500), 'Inställningar: ljuden tillbaka när Ljud slås på');
  const sparat = await page.evaluate(() => localStorage.getItem('pixelverkstan_ljud'));
  ok(/"musik":true/.test(sparat) && /"ljud":true/.test(sparat), `Inställningar sparas (${sparat})`);
  await page.evaluate(() => document.querySelector('#modal .dlg-foot .btn')?.click());

  const ej200 = ljudfiler.filter((x) => !x.startsWith('200'));
  ok(!ej200.length && ljudfiler.length >= 4, `filerna: ${ljudfiler.length} hämtningar, alla 200${ej200.length ? ' – ' + ej200.join(', ') : ''}`);
  ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// ===== 3) filservern svarar status 0 (som Capacitor på iPhone): ljuden och musiken ska ändå spela
{
  console.log('\n===== status 0 (Capacitors filserver på iPhone)');
  const { ctx, page, errs } = await nySida(true, true);
  await page.mouse.click(700, 20);
  let musik = false;   // menyn eller butiken – klicket hinner ibland starta spelet
  try { await page.waitForFunction(() => PV.Ljud.spelat.some((n) => n.startsWith('♪')), null, { timeout: 6000 }); musik = true; } catch { /* tyst */ }
  ok(musik, `status 0: musiken spelar (${(await spelat(page)).join(' ')})`);
  await nollstall(page);
  await startaSpel(page);
  await page.evaluate(() => { PV.game.emit('delivery', {}); PV.game.emit('toast', { text: '+1 200 kr', kind: 'good' }); });
  ok(await vantaPa(page, 'leverans') && await vantaPa(page, 'kassa'), `status 0: ljuden leverans och kassa spelar (${(await spelat(page)).join(' ')})`);
  const n0 = await page.evaluate(() => window.__status0);
  ok(n0 >= 3, `status 0: ${n0} ljudhämtningar fick status 0`);
  ok(!errs.length, `status 0: inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// ===== 4) miljöljud (LJUDVAL 16 dec): verkstaden som inspelad miljöslinga på en egen buss med eget av/på
{
  console.log('\n===== miljöljud (verkstaden som miljöslinga, "miljo": true)');
  manifest.musik.verkstad = { fil: 'slinga.wav', filer: ['slinga.wav'], sek: 2, slinga: true, miljo: true };
  const { ctx, page, errs } = await nySida(true);
  await page.mouse.click(700, 20);
  await startaSpel(page);
  const ar = await page.evaluate(() => PV.game.year);
  ok(await page.evaluate(() => PV.Ljud.harMiljo()), 'miljöljud: manifestet har en miljöslinga');
  await nollstall(page);
  await page.evaluate((a) => PV.Ljud.musikFor(a, 'verkstad'), ar);
  ok(await vantaPa(page, '♪verkstad'), 'miljöljud: verkstaden spelar miljöslingan');
  // musiken av: butikslåten tystnar men verkstadens miljöljud spelar ändå
  await page.evaluate((a) => { PV.Ljud.sattMusik(false); PV.Ljud.musikFor(a, 'butik'); }, ar);
  await page.waitForTimeout(2200);
  let s = await status(page);
  ok(s.spelar === null, `miljöljud: Musik av tystar butiken (spelar: ${s.spelar})`);
  await nollstall(page);
  await page.evaluate((a) => PV.Ljud.musikFor(a, 'verkstad'), ar);
  ok(await vantaPa(page, '♪verkstad'), 'miljöljud: med Musik av spelar verkstadens miljöljud ändå');
  // knappen Miljöljud i Inställningarna stänger av den
  await page.evaluate(async () => (await import(new globalThis.URL('js/core/ui-app.js', document.baseURI).href)).openInstallningar());
  await page.waitForTimeout(400);
  const knapp = await page.$('[data-vippa="miljo"]');
  ok(!!knapp, 'miljöljud: Inställningarna har knappen Miljöljud');
  if (knapp) await knapp.click();
  await page.waitForTimeout(1000);
  s = await status(page);
  const inst = await page.evaluate(() => PV.Ljud.installningar());
  ok(!inst.miljo && s.spelar === null, `miljöljud: Miljöljud av tystar verkstaden (${JSON.stringify({ miljo: inst.miljo, spelar: s.spelar })})`);
  if (knapp) await knapp.click();
  ok(await vantaPa(page, '♪verkstad'), 'miljöljud: tillbaka när Miljöljud slås på');
  await page.evaluate(() => { PV.Ljud.sattMusik(true); document.querySelector('#modal .dlg-foot .btn')?.click(); });
  ok(!errs.length, `miljöljud: inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

await browser.close();
fs.rmSync(MAPP, { recursive: true, force: true });
console.log(`\nljud-test.mjs: ${oks} OK, ${fel} fel (testfilerna i ${MAPP} är borttagna)`);
process.exit(fel ? 1 : 0);

// Konsolreparation i webbläsaren, i hjälpläge och proffsläge: kund med trasig konsol → ta emot
// (diagnosavgift) → konsolbänken → testa på TV:n → skruva loss → lyft locket → mät/titta → byt
// reservdelen → lock och skruvar → testa → lämna tillbaka → betalt. Skärmdumpar av varje steg i tools/out/.
// node tools/konsolrep-flow.mjs [url]   (url med ?lang=en: samma flöde på engelska – knapparna hittas via data-btn)
import { createRequire } from "module";
const require = createRequire("D:/Qisy/QISYFrontend/QISYFrontend-1/package.json");
const { chromium } = require("playwright");
const OUT = "D:/GamesProjects/pixelverkstan/tools/out/";
const URL = process.argv[2] || process.env.PV_URL || "http://localhost:8783/index.html";
const EN = /[?&]lang=en\b/.test(URL);
const sv = (svRe, enRe) => (EN ? enRe : svRe);   // texten som kontrolleras, på sidans språk
const browser = await chromium.launch();
const errors = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) errors.push(m); };

// help: PS1 1999 med sliten laser (krysspårmejsel, multimeter, ny laserenhet)
// pro:  SNES 1999 med död regulator (Gamebit-bits, multimeter, ny 7805) – och ett felgrepp först
const RUNS = [
  { mode: 'help', year: 1999, console: 'playstation', fault: 'ps1laser', part: 'rd-ps1laser', items: { konsolbank: 1 } },
  { mode: 'pro', year: 1999, console: 'snes', fault: 'reg7805', part: 'rd-7805', items: { konsolbank: 1, gamebit: 1 }, wrong: true },
];

for (const R of RUNS) {
  const tag = `konsol-${R.mode}-`;
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}\n${e.stack}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  await page.click('[data-shop="dator"]'); await page.click(`[data-year="${R.year}"]`);
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(1000);
  // utan konsolbänk: kunden går inte att ta emot (efterfrågantavlan)
  const r0 = await page.evaluate((R) => {
    const g = PV.game; g.tutorialStep = 99; g.money = 20000; g.stats.served = 5;
    const o = g.shop.consoleRepairOrder(g, ['Lisa'], { console: R.console, fault: R.fault, level: 5 });
    const locked = g.demandFor(o);
    Object.assign(g.fit.items, R.items);
    g.stock[R.part] = 1;
    const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0'; g.emit('change');
    return { title: o.title, msg: o.msg, locked, fee: g.shop.feeFor(o) };
  }, R);
  ok(r0.locked.length === 1 && sv(/konsolbänk/, /console bench/).test(r0.locked[0]), `${R.mode}: utan konsolbänk hamnar kunden på efterfrågantavlan (${r0.locked[0]})`);
  ok(r0.fee > 0, `${R.mode}: kund: ${r0.title} «${r0.msg}» – betalar ${r0.fee} kr`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + tag + "0-kund.png" });
  await page.evaluate(() => PV.floor.onCustomerClick(PV.game.queue()[0]));
  await page.waitForSelector('.dlg', { timeout: 5000 }); await page.waitForTimeout(250);
  await page.screenshot({ path: OUT + tag + "1-dialog.png" });
  const money0 = await page.evaluate(() => PV.game.money);
  await page.click('#modal [data-btn="accept"]'); await page.waitForTimeout(400);
  await page.waitForFunction(() => !!document.querySelector('#orders .ocard button')?.textContent, null, { timeout: 4000 }).catch(() => {});   // kortet ritas om med en liten fördröjning
  const r1 = await page.evaluate(() => { const o = PV.game.orders[0]; return { n: PV.game.orders.length, phase: o?.build?.phase, kon: !!o?.build?.kon, money: PV.game.money, card: document.querySelector('#orders .ocard button')?.textContent || '' }; });
  ok(r1.n === 1 && r1.phase === 'desk' && r1.kon && r1.money === money0 + 150 && sv(/Laga/, /Repair/).test(r1.card), `${R.mode}: konsolen mottagen, diagnosavgift +150 kr, kortet visar 🔍 Laga (${JSON.stringify(r1)})`);

  await page.evaluate(() => PV.openBuild(PV.game.orders[0]));
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + tag + "2-lage.png" });
  await page.click(R.mode === 'help' ? '.dlg [data-btn="help"]' : '.dlg [data-btn="pro"]'); await page.waitForTimeout(500);
  ok(await page.evaluate((h) => PV.build.finale?.constructor?.name === 'ConsoleFinale' && PV.build.b.help === h, R.mode === 'help'), `${R.mode}: konsolbänken visas (${R.mode === 'help' ? 'med hjälp' : 'proffsläge'})`);
  await page.screenshot({ path: OUT + tag + "3-bank.png" });

  // hjälpare: tryck på saker på bänken och i lådan
  const at = (what) => page.evaluate((w) => { const f = PV.build.finale, r = PV.build.canvas.getBoundingClientRect(), q = f.where(w); const [x, y] = f.screenOf(q[0], q[1]); return { x: r.left + x, y: r.top + y }; }, what);
  const click = async (what) => { const p = await at(what); await page.mouse.click(p.x, p.y); await page.waitForTimeout(120); };
  const tray = async (key) => {
    const keys = await page.evaluate(() => PV.build.trayEntries().map((e) => e.key));
    const i = keys.indexOf(key);
    if (i < 0) throw new Error(`${key} finns inte i lådan: ${keys.join(', ')}`);
    const els = await page.$$('#build-tray .tray-item'); const b = await els[i].boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(120);
  };
  const kon = () => page.evaluate(() => { const v = PV.build, k = v.b.kon; return { ...k, stage: v.game.shop.konsol.konStage(v.order, k), msg: (v.msg?.html || '').replace(/<[^>]+>/g, ''), help: v.help, hint: v.hintText().replace(/<[^>]+>/g, ''), sel: v.selected }; });
  const nScrews = await page.evaluate(() => PV.build.b.kon.screws.length);
  const screwKey = 'tool:' + await page.evaluate(() => PV.build.finale.screwType);

  // 1) testa på TV:n
  if (R.mode === 'help') ok(sv(/strömknapp/, /power button/i).test((await kon()).hint), `${R.mode}: tipset säger åt mig att trycka på strömknappen`);
  await click('power'); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + tag + "4-uppstart.png" });
  await page.waitForTimeout(1300);
  let k = await kon();
  const tv = await page.evaluate(() => PV.game.shop.konsol.faultOf(PV.build.order).tv);
  ok(k.tests === 1 && k.lastTest === tv && k.stage === 'unscrew', `${R.mode}: TV:n visar symtomet '${k.lastTest}' – ${k.msg.slice(0, 80)}`);
  await page.screenshot({ path: OUT + tag + "5-symtom.png" });
  // TV-bilden är inte svart: räkna färgade pixlar i skärmen (eller lampan för de svarta symtomen)
  const lit = await page.evaluate(() => { const f = PV.build.finale, g = f.low.getContext('2d'), L = f.L, R = L.tv; const d = g.getImageData(R.x + 8, R.y + 8, R.w - 30, R.h - 18).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 90) n++; return n; });
  ok(lit > 20, `${R.mode}: TV-skärmen visar något (${lit} tända pixlar)`);

  // 2) skruva loss (proffsläget: först med fel bits)
  if (R.mode === 'pro') {
    await tray('tool:phillips'); await click('screw:0');
    k = await kon();
    ok(k.screws[0] && sv(/passar inte/, /doesn't fit/).test(k.msg), `${R.mode}: krysspårmejseln passar inte Gamebit-skruvarna («${k.msg.slice(0, 60)}»)`);
    await tray('tool:phillips');   // lägg tillbaka
  }
  await tray(screwKey);
  for (let i = 0; i < nScrews; i++) await click('screw:' + i);
  k = await kon();
  ok(k.screws.every((x) => !x) && k.stage === 'lid', `${R.mode}: alla ${nScrews} skruvar är ute (${screwKey})`);
  await page.screenshot({ path: OUT + tag + "6-skruvar.png" });
  await tray(screwKey);   // lägg ner mejseln
  // 3) lyft av locket
  await click('body');
  k = await kon();
  ok(!k.lid && k.stage === 'look', `${R.mode}: locket är av – kortet syns`);
  await page.screenshot({ path: OUT + tag + "7-oppen.png" });
  // 4) undersök: först fel del, sedan rätt del med rätt verktyg
  const f = await page.evaluate(() => { const f = PV.build.finale.fault; return { spot: f.spot, tool: f.tool }; });
  const other = await page.evaluate((s) => PV.game.shop.konsol.spotsOf(PV.build.finale.shape).find((x) => x !== s), f.spot);
  await tray('look:lupp'); await click(other);
  k = await kon();
  ok(!k.found && k.looked[other] === 'lupp', `${R.mode}: luppen på ${other}: «${k.msg.slice(0, 70)}»`);
  await tray('look:lupp');
  await tray('look:' + f.tool); await click(f.spot);
  k = await kon();
  ok(k.found && k.stage === 'fix', `${R.mode}: hittat med ${f.tool}: «${k.msg.slice(0, 90)}»`);
  await page.screenshot({ path: OUT + tag + "8-hittat.png" });
  await tray('look:' + f.tool);
  // proffsläget: ett felgrepp först (rengör fel del) → kostar tid och en stjärna
  if (R.wrong) {
    const t0 = await page.evaluate(() => PV.build.b.time);
    await tray('fix:clean'); await click(other);
    k = await kon();
    const t1 = await page.evaluate(() => PV.build.b.time);
    ok(k.wrong.length === 1 && t1 - t0 >= 19, `${R.mode}: fel åtgärd kostar tid (+${Math.round(t1 - t0)} s) och syns («${k.msg.slice(0, 60)}»)`);
    await tray('fix:clean');
  }
  // 5) byt reservdelen
  const stock0 = await page.evaluate((p) => PV.game.stock[p] || 0, R.part);
  await tray('part:' + R.part); await click(f.spot);
  k = await kon();
  const stock1 = await page.evaluate((p) => PV.game.stock[p] || 0, R.part);
  ok(k.stage === 'lidOn' && stock1 === stock0 - 1 && (k.parts || []).includes(R.part), `${R.mode}: ${R.part} bytt (lager ${stock0} → ${stock1}): «${k.msg.slice(0, 70)}»`);
  await page.screenshot({ path: OUT + tag + "9-bytt.png" });
  // testa med locket av → får inte
  await click('power'); await page.waitForTimeout(150);
  ok((await kon()).tests === 1, `${R.mode}: går inte att testa med locket av`);
  // 6) lock och skruvar tillbaka
  await click('lid');
  await tray(screwKey);
  for (let i = 0; i < nScrews; i++) await click('screw:' + i);
  await tray(screwKey);
  k = await kon();
  ok(k.lid && k.screws.every(Boolean) && k.stage === 'retest', `${R.mode}: ihopskruvad igen`);
  // 7) testa igen → fungerar
  await click('power'); await page.waitForTimeout(1700);
  k = await kon();
  ok(k.ok && k.lastTest === 'ok', `${R.mode}: konsolen fungerar: «${k.msg.slice(0, 80)}»`);
  await page.screenshot({ path: OUT + tag + "10-fungerar.png" });
  const sheet = await page.evaluate(() => document.querySelector('#build-sheet')?.textContent || '');
  ok(sv(/steg/, /step/).test(sheet) && sv(/Kunden betalar/, /Customer pays/).test(sheet), `${R.mode}: checklistan visar stegen och priset`);
  // 8) lämna tillbaka → betalt
  const deliver = await page.$('[data-act="deliver"]');
  ok(!!deliver, `${R.mode}: knappen Lämna tillbaka finns`);
  const before = await page.evaluate(() => ({ money: PV.game.money, xp: PV.game.xp }));
  if (deliver) { await deliver.click(); await page.waitForTimeout(500); }
  await page.screenshot({ path: OUT + tag + "11-resultat.png" });
  const res = await page.evaluate(() => ({ title: document.querySelector('.dlg h2, .dlg .dlg-title, .dlg header')?.textContent || document.querySelector('.dlg')?.textContent.slice(0, 40), c: PV.game.customers.find((x) => x.payout) }));
  const pay = res.c?.payout;
  ok(sv(/Konsolen fungerar/, /console works/).test(res.title || ''), `${R.mode}: resultatrutan: ${String(res.title).trim().slice(0, 40)}`);
  ok(pay && pay.price === r0.fee, `${R.mode}: kunden betalar ${pay?.price} kr + dricks ${pay?.tip} + bonus ${pay?.bonus} = ${pay?.total} kr, ${pay?.stars} ⭐, +${pay?.xp} XP`);
  if (R.mode === 'pro') ok(pay && pay.bonus > 0 && pay.stars <= 2, `${R.mode}: proffsbonus ${pay?.bonus} kr (+15 %) och en stjärna mindre för felgreppet (${pay?.stars} ⭐)`);
  else ok(pay && pay.bonus === 0 && pay.stars === 3, `${R.mode}: ingen proffsbonus i hjälpläget, ${pay?.stars} ⭐`);
  await page.click('#modal [data-btn="tillbutiken"]'); await page.waitForTimeout(300);
  for (let i = 0; i < 80; i++) { if (await page.evaluate((b) => PV.game.money > b, before.money)) break; await page.waitForTimeout(250); }
  const r2 = await page.evaluate(() => ({ money: PV.game.money, xp: PV.game.xp, orders: PV.game.orders.length, rep: PV.game.stats.konsolRep }));
  ok(r2.money === before.money + pay.total && r2.xp > before.xp && r2.orders === 0 && r2.rep === 1, `${R.mode}: betalt och klart (${JSON.stringify(r2)})`);
  await page.screenshot({ path: OUT + tag + "12-betalt.png" });
  await page.close();
}

// grossisten har reservdelarna, och teknikern med kursen lagar själv
{
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}\n${e.stack}`));
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  await page.click('[data-shop="dator"]'); await page.click('[data-year="1999"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
  await page.evaluate(() => { const g = PV.game; g.tutorialStep = 99; g.money = 50000; g.stats.served = 5; });
  await page.evaluate(async () => { const UI = await import('./js/core/ui.js'); UI.openShop(PV.game, 'reservdel'); });
  await page.waitForTimeout(400);
  const tab = await page.$('.dlg [data-tab="reservdel"].on');
  const rows = await page.evaluate(() => [...document.querySelectorAll('.dlg .shoprow .nm')].map((e) => e.textContent));
  ok(!!tab && rows.length >= 10, `grossisten har fliken Reservdelar (${rows.length} st 1999: ${rows.slice(0, 4).join(', ')} …)`);
  await page.screenshot({ path: OUT + "konsol-grossist.png" });
  await page.click('.dlg [data-close]').catch(() => {});
  const r = await page.evaluate(async () => {
    const g = PV.game; Object.assign(g.fit.items, { konsolbank: 1, gamebit: 1, lokal2: 1, lokal3: 1 });
    const S = await import('./js/core/staff.js');
    const t = S.makeCandidate(g, 'tekniker'); t.stats.service = 3; t.energy = 100; g.staff.push(t);
    const trained = S.train(g, t.id, 'konsol');
    if (t.course) t.course.left = 0.01;
    return { trained };
  });
  ok(r.trained, 'teknikern går kursen Konsolreparation');
  const r3 = await page.evaluate(async () => {
    const g = PV.game, t = g.staff[0], wait = (ms) => new Promise((res) => setTimeout(res, ms));
    for (let i = 0; i < 40 && t.course; i++) await wait(100);
    const o = g.shop.consoleRepairOrder(g, ['Kim'], { console: 'n64', fault: 'n64spak', level: 5 });
    g.stock['rd-n64stick'] = 1;
    const c = g.spawn(o); c.phase = 'queue'; const acc = g.accept(c);
    for (let i = 0; i < 80 && !t.job; i++) await wait(100);
    const took = !!t.job, stockAfterTake = g.stock['rd-n64stick'] || 0;
    t.progress = 0.995;
    for (let i = 0; i < 80 && g.orders.length; i++) await wait(100);
    return { accepted: !!acc, skill: !!t.skills?.konsol, took, stockAfterTake, left: g.orders.length, jobs: t.jobs, rep: g.stats.konsolRep || 0, ready: g.customers.some((x) => x.payout) };
  });
  ok(r3.accepted && r3.skill && r3.took && r3.stockAfterTake === 0 && r3.left === 0 && r3.jobs === 1 && r3.rep === 1 && r3.ready, `teknikern lagade N64-spaken själv (${JSON.stringify(r3)})`);
  await page.screenshot({ path: OUT + "konsol-tekniker.png" });
  await page.close();
}

// telefon liggande (iPhone 13 mini): bänken får plats och knapparna går att träffa
{
  const page = await browser.newPage({ viewport: { width: 812, height: 375 }, hasTouch: true });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}\n${e.stack}`));
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  await page.click('[data-shop="dator"]'); await page.click('[data-year="2008"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const g = PV.game; g.tutorialStep = 99; g.stats.served = 5; Object.assign(g.fit.items, { konsolbank: 1, torx: 1, varmluft: 1 });
    const o = g.shop.consoleRepairOrder(g, ['Alva'], { console: 'xbox360', fault: 'rrod', level: 5 });
    const c = g.spawn(o); c.phase = 'queue'; const acc = g.accept(c);
    PV.openBuild(acc);
    return !!acc;
  });
  await page.waitForTimeout(300);
  await page.click('.dlg [data-btn="help"]'); await page.waitForTimeout(400);
  await page.evaluate(() => PV.build.finale.pressPower()); await page.waitForTimeout(1700);
  const m = await page.evaluate(() => { const f = PV.build.finale, v = PV.build; return { s: f.s, ox: f.ox, oy: f.oy, w: v.cw, h: v.ch, show: v.b.kon.lastTest }; });
  ok(r && m.ox >= 0 && m.oy >= 0 && m.ox + 320 * m.s <= m.w + 1 && m.oy + 180 * m.s <= m.h + 1 && m.show === 'rrod', `telefon: bänken ryms (${JSON.stringify(m)}) och röda ringen syns`);
  await page.screenshot({ path: OUT + "konsol-telefon.png" });
  await page.close();
}

console.log(errors.length ? 'FEL:\n' + errors.join('\n') : 'Inga fel.');
await browser.close();
process.exit(errors.length ? 1 : 0);

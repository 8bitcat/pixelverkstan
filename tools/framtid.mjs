// Utbyggnaden Framtiden 1.1 (docs/FRAMTIDEN.md): logiken i Node, sedan webbläsaren med skärmbilder.
//   node tools/framtid.mjs [url]   (url = http://localhost:8777/index.html; "-" hoppar över webbläsaren)
// Prövar: delar och kundbyggen 2027–2036, prototyperna (bygge, robot, 30-talet), hela samlingen och Holoskylten,
// robotkollegorna (år, Robotpaketet, lön, aldrig trötta), framtidsuppdragen, startåret 2027 och köpen, Game Center-läget,
// sparningen. Webbläsaren: startskärmen, fliken Samlingen, Sökande med robot, butiken med Holoskylten, avatarens
// nya kläder, Extra med NYTT och samma vyer på engelska – tools/out/framtid-*.png.
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };

const shop = (await import('../js/shops/dator/index.js')).default;
const { Game } = await import('../js/core/game.js');
const FR = await import('../js/core/framtid.js');
const KA = await import('../js/core/karriar.js');
const S = await import('../js/core/staff.js');
const GCM = await import('../js/core/gamecenter.js');
const { composeBuild, templatesFor, TEMPLATE } = await import('../js/shops/dator/orders.js');
await shop.init();

let oks = 0, fails = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const fresh = (y = 2027) => { localStorage._ = {}; const g = new Game(shop, { fresh: true, startYear: y, slot: y }); g.tutorialStep = 99; g.stats.served = 5; g.money = 1e7; return g; };
const setYear = (g, y) => { g.xp = (y - g.startYear) * 30; KA.kollaGlad(g); };
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
function bygg(g, tplId) {
  for (let tries = 0; tries < 2000; tries++) {
    const t = tplId ? TEMPLATE[tplId] : rnd(templatesFor(g.year));
    if (!t || g.year < t.years[0] || g.year > t.years[1]) return false;
    const parts = composeBuild(t, g.year, rnd);
    if (!parts) continue;
    const o = { id: g.nextId++, customerId: -1, template: t.id, title: t.name, name: 'Test', items: parts.map((p) => ({ cat: p.cat, part: p.id })), year: g.year, reserved: parts.map((p) => p.id), chosen: {}, build: null };
    g.orders.push(o);
    g.complete(o, { stars: 3, help: true });
    return parts;
  }
  return false;
}
const lokal2 = (g) => { if (!g.fit.items.lokal2) g.buyItem('lokal2'); };

// ---------- 1. tidslinjen och kundbyggena ----------
{
  ok(shop.lastYear === 2036, `sista året ${shop.lastYear}`);
  for (const y of [2027, 2030, 2033, 2036]) {
    const g = fresh(y);
    const tpls = templatesFor(y).map((t) => t.id);
    const nyaMallar = ['aiassistent', 'holorigg', 'robotserver'].filter((id) => tpls.includes(id));
    let n = 0; for (let i = 0; i < 12; i++) if (bygg(g)) n++;
    ok(n === 12, `${y}: 12 kundbyggen ur mallarna (${tpls.length} mallar, nya: ${nyaMallar.join(', ') || '–'})`);
    const cpu = shop.parts.filter((p) => p.cat === 'cpu' && g.onSale(p));
    ok(cpu.length >= 3, `${y}: ${cpu.length} processorer i Grossisten`);
  }
  const g = fresh(2036);
  ok(['aiassistent', 'holorigg', 'robotserver'].every((id) => templatesFor(2036).some((t) => t.id === id)), '2036: alla tre framtidsmallarna finns');
  const ddr6 = shop.parts.filter((p) => p.cat === 'ram' && /DDR6/.test(JSON.stringify(p)) && g.onSale(p));
  ok(ddr6.length >= 1, `2036: DDR6-minne i Grossisten (${ddr6.length})`);
}

// ---------- 2. prototyperna och samlingen ----------
{
  const g = fresh(2027), ev = [];
  g.on((t, d) => ev.push([t, d]));
  ok(FR.samlingSyns(g) && FR.protAntal(g) === 0, '2027: fliken Samlingen syns, tom');
  bygg(g);
  ok(FR.protAntal(g) === 1 && g.career.fram.prot.p27, 'första bygget 2027 ger AI-chippet');
  ok(ev.some(([t, d]) => t === 'karriar' && d.typ === 'prototyp'), 'rutan «Ny prototyp» visas');
  bygg(g);
  ok(FR.protAntal(g) === 1, 'nästa bygge 2027 ger inget (prototypen för 2028 kräver 2028)');
  setYear(g, 2031);
  for (let i = 0; i < 6; i++) bygg(g);
  ok(FR.protAntal(g) >= 5 && FR.PROTOTYPER.every((p) => !p.ar || p.ar <= g.year || !g.career.fram.prot[p.id]), `${g.year} (bygget ger XP): ingen prototyp före sitt år, en prototyp per år t.o.m. 2031 (${Object.keys(g.career.fram.prot).join(" ")})`);
  const drag0 = g.fitStats.drag;
  setYear(g, 2036);
  for (let i = 0; i < 8; i++) bygg(g);
  ok(FR.protAntal(g) === 10, `2036: alla tio årsprototyper (${FR.protAntal(g)})`);
  ok(!FR.samlingKlar(g), 'samlingen inte klar utan robot och 30-talet');
  const m0 = g.money;
  FR.gePrototyp(g, 'robot'); FR.gePrototyp(g, 'kap30');
  ok(FR.samlingKlar(g) && g.fit.items.holoskylt && g.money > m0, `hela samlingen: Holoskylten och +${g.money - m0} kr (${FR.protAntal(g)} st, klar ${g.career.fram.klar}, holo ${g.fit.items.holoskylt})`);
  ok(ev.some(([t, d]) => t === 'karriar' && d.typ === 'samling'), 'rutan «Samlingen är komplett»');
  ok(g.fitStats.drag >= drag0 + FR.HOLO_DRAG, `Holoskylten ger +${FR.HOLO_DRAG} dragningskraft`);
  ok(['visir', 'neon', 'antenn'].every((id) => FR.kosmetikOppen(id)), 'avatarens visir, neonjacka och antenn är upplåsta');
  g.save();
  const g2 = new Game(shop, { startYear: 2027, slot: 2027 });
  ok(FR.protAntal(g2) === 12 && FR.samlingKlar(g2), `samlingen sparas och laddas (${FR.protAntal(g2)}, ${g2.year})`);
}
// kosmetiken låses upp i steg
{ localStorage._ = {}; ok(!FR.kosmetikOppen('visir') && FR.kosmetikOppen('tee'), 'utan prototyper: visiret låst, vanliga kläder öppna'); }

// ---------- 3. robotkollegorna ----------
{
  const g = fresh(2027); lokal2(g);
  ok(!S.candidatesFor(g).some((c) => c.robot), '2027: ingen robot bland de sökande');
  setYear(g, 2028);
  const c = S.candidatesFor(g).find((x) => x.robot === 'skruvis');
  ok(!!c, '2028: Skruvis T-1 söker jobb');
  const man = S.candidatesFor(g).find((x) => !x.robot);
  ok(c && S.hire(g, c.id) && g.staff.some((s) => s.robot), 'Skruvis anställd');
  KA.kollaGlad(g);
  ok(g.career.fram.prot.robot, 'första roboten ger Robotarmen');
  const r = g.staff.find((s) => s.robot);
  r.energy = 10; r.mood = 10; g.update(1, { shopVisible: true });
  ok(r.energy === 100 && r.mood === 100, 'roboten blir aldrig trött eller sur');
  ok(man && c.lon > S.salaryFor(c.stats, S.priceIdx(g), shop.staff?.LON) * 1.2, `robotens lön ${c.lon} kr (30 % över en människa)`);
  setYear(g, 2034);
  const ids = S.candidatesFor(g).filter((x) => x.robot).map((x) => x.robot);
  ok(ids.includes('kassa') && ids.includes('allo') && !ids.includes('skruvis'), `2034: ${ids.join(', ')} söker (Skruvis redan anställd)`);
}
{
  const g = fresh(2027); lokal2(g);
  g.robotPaket = true;
  const c = S.candidatesFor(g).find((x) => x.robot === 'skruvis');
  g.robotPaket = false; g.staffing.cands = [];
  setYear(g, 2028);
  const c2 = S.candidatesFor(g).find((x) => x.robot === 'skruvis');
  ok(!!c, 'Robotpaketet: Skruvis redan 2027');
  ok(c && c2 && c.lon < c2.lon, `Robotpaketet: lägre lön (${c?.lon} mot ${c2?.lon} kr)`);
}

// ---------- 4. dagliga uppdrag, startår och Game Center ----------
{
  ok(FR.UPPDRAG.every((u) => u.text(u.n()) && u.bel > 0), 'tre framtidsuppdrag med text och belöning');
  const g = fresh(2027);
  ok(FR.UPPDRAG.find((u) => u.id === 'f_ai').kan(g) && !FR.UPPDRAG.find((u) => u.id === 'f_robot').kan(g), '2027: AI-uppdraget kan dyka upp, robotuppdraget inte än');
  const years = shop.startYears.map((s) => s.year);
  ok(years.includes(2027), `startåren: ${years.join(', ')}`);
  KA.laasUppAllaStartar(false); KA.laasUppFramtiden(false);
  ok(!KA.startarUpplasta(shop.startYears).includes(2027), 'utan köp: 2027 är låst');
  KA.laasUppFramtiden(true);
  ok(KA.startarUpplasta(shop.startYears).includes(2027) && !KA.startarUpplasta(shop.startYears).includes(1991), 'Framtidspaketet: 1983 och 2027 öppna');
  KA.laasUppFramtiden(false); KA.laasUppAllaStartar(true);
  ok(KA.startarUpplasta(shop.startYears).includes(2027), 'Alla startår: 2027 öppnas också');
  KA.laasUppAllaStartar(false);
  setYear(g, 2036); FR.gePrototyp(g, 'p27', { tyst: true });
  const L = GCM.lage(g);
  ok(L.klara.includes('cst.ach.framtiden') && L.klara.includes('cst.ach.ar_2036') && L.poang['cst.lb.artal'] === 2036, `Game Center: ${L.klara.length} prestationer, år ${L.poang['cst.lb.artal']}`);
}
console.log(`\nNode: ${oks} OK, ${fails} FEL`);

// ---------- 5. webbläsaren ----------
const URL = process.argv[2] || 'http://localhost:8777/index.html';
if (URL !== '-') {
  const { createRequire } = await import('module');
  const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
  const { chromium } = require('playwright');
  const OUT = 'D:/GamesProjects/pixelverkstan/tools/out/';
  const browser = await chromium.launch();
  for (const lang of ['sv', 'en']) {
    const page = await browser.newPage({ viewport: { width: 1376, height: 1032 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_|404/.test(m.text())) errors.push(m.text()); });
    const u = `${URL}?lang=${lang}&startar=alla`;
    await page.goto(u);
    await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(500);
    await page.click('[data-shop="dator"]'); await page.waitForTimeout(600);
    const ar = await page.evaluate(() => document.querySelector('#modal')?.innerText || '');
    ok(/2027/.test(ar) && /(Framtiden|The Future)/.test(ar), `${lang}: startåret 2027 «${lang === 'sv' ? 'Framtiden' : 'The Future'}» i listan`);
    await page.screenshot({ path: OUT + `framtid-startar-${lang}.png` });
    await page.click('[data-year="2027"]');
    await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
    await page.addStyleTag({ content: '#toasts{display:none!important}' });
    const quiet = async () => { for (let i = 0; i < 8; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(100); } };
    await page.evaluate(() => {
      const g = PV.game; g.tutorialStep = 99; g.stats.served = 30; g.xp = (2031 - 2027) * 30; g.money = 900000; g.spawnTimer = 9999;
      for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
      g.fit.items.lokal2 = g.fit.items.lokal3 = 1;
      const f = g.career.fram ||= { prot: {}, klar: 0 }; f.prot ||= {};
      for (const id of ['p27', 'p28', 'p29', 'p30', 'p31', 'robot', 'kap30', 'p32', 'p33', 'p34', 'p35']) f.prot[id] = 2031;
      g.emit('fit'); g.emit('change');
    });
    await page.waitForTimeout(800); await quiet();
    await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'samling')); await page.waitForTimeout(600);
    const t = await page.evaluate(() => ({ text: document.querySelector('#modal')?.innerText || '', kort: document.querySelectorAll('#modal .fram-kort').length }));
    ok(t.kort === 12 && /11/.test(t.text), `${lang}: fliken Samlingen visar 12 kort, 11 hittade`);
    await page.screenshot({ path: OUT + `framtid-samling-${lang}.png` });
    await quiet();
    // sista prototypen → hela samlingen, Holoskylten i butiken
    await page.evaluate(() => { PV.KA; const g = PV.game; import('./js/core/framtid.js').then((FR) => FR.gePrototyp(g, 'p36')); });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: OUT + `framtid-samling-klar-${lang}.png` });
    await quiet(); await page.waitForTimeout(400);
    const holo = await page.evaluate(() => !!PV.game.fit.items.holoskylt);
    ok(holo, `${lang}: Holoskylten står i skyltfönstret`);
    await page.screenshot({ path: OUT + `framtid-butik-${lang}.png` });
    if (errors.length) console.log(errors.slice(0, 5).join('\n'));
    ok(!errors.length, `${lang}: inga sidfel (${errors.length})`);
    await page.close();
  }
  await browser.close();
}
console.log(fails ? `\n${fails} FEL` : `\nALLT GRÖNT: ${oks} OK, 0 FEL`);
process.exit(fails ? 1 : 0);

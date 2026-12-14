// Staden: konkurrerande datorbutiker (core/rival.js + shops/dator/konkurrenter.js).
//   node tools/staden.mjs [url] [--bara-sim]
// Del 1 (Node, sekunder): simulerar 1983→LAST_YEAR (2036) kvartal för kvartal med en låtsasbutik – konkurrenter uppstår och
//   försvinner, andelarna summerar till 100 %, en bra spelare går om alla (och slår ut några), en svag spelare får
//   fortfarande kunder, dragen går alltid att välja och kommer inte för tätt, gamla sparningar får en stad.
// Del 2 (webbläsare, url standard http://localhost:8784/index.html): Staden-rutan (knappen i HUD:en, S, snabbmenyn),
//   bokslutet vid nyår och nyheterna – med skärmdumpar i tools/out/staden-*.png.
import * as R from '../js/core/rival.js';
import * as C from '../js/shops/dator/konkurrenter.js';
import { LAST_YEAR } from '../js/shops/dator/parts/canon.js';

const args = process.argv.slice(2);
const URL = args.find((a) => a.startsWith('http')) || 'http://localhost:8784/index.html';
const SIM_ONLY = args.includes('--bara-sim');
let fails = 0, oks = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const LOKAL_NAME = [null, 'Källarhålan', 'Gatuplan', 'Kvartersbutiken', 'Hörnbutiken', 'Datorhuset', 'Megastore'];

// en deterministisk slump så att körningen blir likadan varje gång
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function makeGame(startYear, seed = 1) {
  const g = {
    shop: { id: 'dator', city: C, tutorialCount: 3, fit: { LOKAL_NAME }, staff: true, models: true },
    startYear, xp: 0, money: 1e9, tutorialStep: 99,
    stats: { served: 10, lost: 0, stars: 30, earned: 0 },
    staff: [], models: [], rykte: 0, lokal: 1, fitStats: { drag: 0 },
    events: { seen: [], active: [], pending: null, dyn: {} }, rival: null, city: null, ledger: null,
    toasts: [], evLog: [], random: rng(seed * 7 + 3),
    get year() { return Math.min(LAST_YEAR, this.startYear + Math.floor(this.xp / 30)); },
    emit(t, d) { if (t === 'toast') this.toasts.push(d.text); if (t === 'event') this.evLog.push({ y: this.year, id: d.id, ev: d }); },
    save() {},
    eventMul(key, sub = null) { let f = 1; for (const a of this.events.active) { const e = a.effect || {}, v = sub === null ? e[key] : e[key] && (e[key][sub] ?? e[key].all); if (typeof v === 'number') f *= v; } return f; },
  };
  g.ledger = { served: g.stats.served, lost: 0, stars: g.stats.stars, sold: 0 };
  R.initRival(g);
  return g;
}
// spelarens utveckling per år: 'bra' växer stadigt, 'svag' står still, 'medel' mittemellan
function play(g, kind) {
  const n = g.year - g.startYear;
  const P = { bra: { r: 1.6, l: 3, d: 1.5, s: 3, m: 4, avg: 2.8, lost: 0.03 }, medel: { r: 0.8, l: 6, d: 0.8, s: 6, m: 8, avg: 2.3, lost: 0.12 }, svag: { r: 0.15, l: 30, d: 0.2, s: 99, m: 99, avg: 1.7, lost: 0.35 } }[kind];
  g.rykte = Math.min(20, Math.floor(n * P.r));
  g.lokal = Math.min(6, 1 + Math.floor(n / P.l));
  g.fitStats.drag = Math.min(20, Math.floor(n * P.d));
  const want = Math.min(6, Math.floor(n / P.s));
  while (g.staff.length < want) g.staff.push({ id: g.staff.length + 100 + n, name: `Anna Test${g.staff.length}`, lon: 18000 });
  g.models = Array.from({ length: Math.min(3, Math.floor(n / P.m)) }, () => ({ state: 'sale' }));
  return P;
}
// välj i en händelse som spelet gör (game.chooseEvent i kortform)
function choose(g, policy) {
  const ev = g.events.dyn[g.events.pending];
  if (!ev) { g.events.pending = null; return; }
  const ch = policy === 'forsta' ? ev.choices.find((c) => !(c.cost > g.money)) : ev.choices.at(-1);
  g.money -= ch.cost || 0;
  const eff = ch.effect || {};
  if (eff.stars) g.stats.stars = Math.max(0, g.stats.stars + eff.stars);
  if (eff.staffQuit) g.staff = g.staff.filter((s) => s.id !== eff.staffQuit);
  const lasting = {}; for (const k of ['spawn', 'patience', 'products', 'hi', 'lo', 'diag', 'cats', 'price', 'sales', 'repair', 'bonus']) if (eff[k] !== undefined) lasting[k] = eff[k];
  g.events.seen.push(ev.id); g.events.pending = null;
  g.events.active.push({ id: ev.id, choice: ch.id, until: g.year + (ev.dur || 1) - 1, effect: lasting });
}
function simulate(startYear, kind, policy = 'forsta', seed = 1) {
  const g = makeGame(startYear, seed);
  const out = { g, years: [], maxOpen: 0, minOpen: 99, sumErr: 0, pctErr: 0, maxStrength: 0, minShare: 1, evPerYear: {}, bankrupt: [], everOpen: new Set(), passedAt: {} };
  const realRandom = Math.random; Math.random = g.random;   // tickCity/quarter slumpar via Math.random
  try {
    for (let y = startYear; y <= LAST_YEAR; y++) {
      for (let q = 0; q < 4; q++) {
        const P = play(g, kind);
        // ett kvartal: kunder, stjärnor och tappade
        g.stats.served += 3; g.stats.stars += Math.round(3 * P.avg); g.stats.lost += P.lost * 3 >= 1 || g.random() < P.lost * 3 ? 1 : 0;
        g.xp += 7.5;
        if (g.year !== y && y < LAST_YEAR) { /* nytt år nästa varv */ }
        for (let t = 0; t < 6; t++) {
          R.tickCity(g, 30, g.random);
          if (g.events.pending) choose(g, policy);
        }
        g.events.active = g.events.active.filter((a) => a.until >= g.year);
        const s = R.cityShares(g);
        const sum = s.me.share + s.rows.reduce((a, r) => a + r.share, 0);
        out.sumErr = Math.max(out.sumErr, Math.abs(sum - 1));
        const pct = R.percents([s.me.share, ...s.rows.map((r) => r.share)]);
        out.pctErr = Math.max(out.pctErr, Math.abs(pct.reduce((a, b) => a + b, 0) - 100));
        out.maxOpen = Math.max(out.maxOpen, s.rows.length); out.minOpen = Math.min(out.minOpen, s.rows.length);
        out.maxStrength = Math.max(out.maxStrength, g.rival.strength); out.minShare = Math.min(out.minShare, s.me.share);
        for (const r of s.rows) out.everOpen.add(r.id);
      }
      // nytt år: bokslut (ledger) som i game.closeYear
      const b = R.cityBoard(g);
      out.years.push({ y, rank: b.me.rank, of: b.of, pct: b.me.pct, open: b.rivalsOpen, next: b.next?.name || '–' });
      g.ledger = { served: g.stats.served, lost: g.stats.lost, stars: g.stats.stars, sold: 0 };
      if (g.year >= LAST_YEAR && y >= LAST_YEAR) break;
    }
  } finally { Math.random = realRandom; }
  for (const e of g.evLog) out.evPerYear[e.y] = (out.evPerYear[e.y] || 0) + 1;
  for (const d of C.RIVALS) { const st = g.city.r[d.id]; if (st?.why === 'konkurs') out.bankrupt.push(d.name); if (st?.passed) out.passedAt[d.id] = st.passedYear; }
  return out;
}

// ---------- 1) Data ----------
{
  const ids = new Set();
  for (const d of C.RIVALS) {
    ok(!ids.has(d.id), `unikt id ${d.id}`); ids.add(d.id);
    ok(C.PROFILES[d.profile], `${d.name}: profil ${d.profile}`);
    ok(d.profile !== 'specialist' || C.WAR[d.spec], `${d.name}: specialitet ${d.spec} har ett priskrig`);
    ok(d.base > 0 && d.peak >= d.base && /^#[0-9a-f]{6}$/i.test(d.color) && d.short && d.short.length <= 14, `${d.name}: styrka, färg och skylt`);
    ok(!/[&]/.test(d.short), `${d.name}: skylten går att skriva med pixeltypsnittet`);
  }
  for (let y = 1983; y <= LAST_YEAR; y++) {
    const n = C.RIVALS.filter((d) => !d.reserv && d.from <= y && (!d.until || y < d.until)).length;   // reserverna öppnar bara vid behov
    ok(n >= 3 && n <= 6, `${y}: ${n} butiker i staden (3–6)`);
  }
  for (const [y, want] of [[1983, ['radiohandel', 'postorderfirma']], [1995, ['datorkedja', 'varuhusets elektronikavdelning']], [2005, ['stormarknad', 'nätbutik']], [2018, ['nätjätte', 'e-sportbutik']]]) {
    const kinds = C.RIVALS.filter((d) => !d.reserv && d.from <= y && (!d.until || y < d.until)).map((d) => d.kind);
    ok(want.every((k) => kinds.includes(k)), `${y}: ${want.join(' + ')} finns (${kinds.join(', ')})`);
  }
}

// ---------- 2) Hela karriären 1983 → LAST_YEAR ----------
const bra = simulate(1983, 'bra', 'forsta', 1);
{
  const g = bra.g, b = R.cityBoard(g);
  console.log('Bra spelare från 1983:');
  for (const y of bra.years.filter((x) => x.y % 4 === 3 || x.y === LAST_YEAR)) console.log(`  ${y.y}: plats ${y.rank} av ${y.of}, ${y.pct} %, ${y.open} konkurrenter, nästa: ${y.next}`);
  console.log(`  gått om: ${Object.entries(bra.passedAt).map(([id, y]) => `${C.RIVAL[id].name} ${y}`).join(', ')}`);
  console.log(`  konkurs: ${bra.bankrupt.join(', ') || '–'}`);
  ok(bra.everOpen.size >= 10, `konkurrenter uppstår över epokerna (${bra.everOpen.size} st)`);
  ok(bra.sumErr < 1e-9, `andelarna summerar till 100 % (största fel ${bra.sumErr})`);
  ok(bra.pctErr === 0, 'heltalsprocenten summerar exakt till 100');
  ok(b.me.rank === 1 && !b.next, `bra spel: störst i staden ${LAST_YEAR} (plats ${b.me.rank}, ${b.me.pct} %)`);
  const all = C.RIVALS.filter((d) => g.city.r[d.id] && (d.until ? d.until : LAST_YEAR + 1) - d.from >= 3);
  ok(all.every((d) => g.city.r[d.id].passed), `bra spel: gått om alla (${all.filter((d) => !g.city.r[d.id].passed).map((d) => d.name).join(', ') || 'alla'})`);
  ok(bra.bankrupt.length >= 2, `bra spel slår ut konkurrenter (${bra.bankrupt.length})`);
  const firstPass = Math.min(...Object.values(bra.passedAt));
  ok(firstPass >= 1984 && firstPass <= 1992, `första konkurrenten går om man tidigt men inte direkt (${firstPass})`);
  ok(Object.keys(bra.passedAt).length >= 6, 'en i taget: många butiker att gå om över karriären');
  ok(Math.max(...Object.values(bra.evPerYear)) <= 3, `dragen kommer inte för tätt (högst ${Math.max(...Object.values(bra.evPerYear))} per år)`);
  ok(g.city.log.length > 5, `stadens logg fylls (${g.city.log.length})`);
  // trend och nästa-målet längs vägen
  const mid = simulate(1983, 'medel', 'sista', 2);
  const mb = R.cityBoard(mid.g);
  console.log(`Medelspelare 1983→${LAST_YEAR}: plats ${mb.me.rank} av ${mb.of}, ${mb.me.pct} %, gått om ${mb.passedCount}, nästa ${mb.next?.name || '–'}`);
  ok(mb.passedCount >= 2, `medelspel: går om några (${mb.passedCount})`);
  ok(mb.next ? mb.next.needs.length >= 2 && mb.next.needs.every((n) => n.icon && n.text) : true, `nästa att gå om har råd (${mb.next?.needs.map((n) => n.text).join(' | ')})`);
}
// ---------- 3) Svagt spel: andelen krymper men butiken lever ----------
{
  const sv = simulate(1983, 'svag', 'sista', 3);
  const b = R.cityBoard(sv.g);
  console.log(`Svag spelare 1983→${LAST_YEAR}: plats ${b.me.rank} av ${b.of}, ${b.me.pct} %, minsta andel ${(sv.minShare * 100).toFixed(1)} %, största styrka ${sv.maxStrength}`);
  ok(sv.bankrupt.length === 0, 'svagt spel slår inte ut någon');
  ok(sv.maxStrength <= 0.9, `kundflödet stryps aldrig helt (styrka ≤ 0,9: ${sv.maxStrength})`);
  ok(sv.minShare >= 0.02, `svagt spel behåller en andel (${(sv.minShare * 100).toFixed(1)} %)`);
  ok(Math.max(...Object.values(sv.evPerYear)) <= 3, 'svagt spel: dragen kommer inte för tätt');
  ok(b.next && b.next.needs.length >= 2, 'svagt spel: nästa mål med råd');
}
// ---------- 4) Andra startår ----------
for (const y0 of [1991, 1999, 2008, 2016, 2021, 2027]) {
  const s = simulate(y0, 'bra', 'forsta', y0);
  const b = R.cityBoard(s.g), first = s.years[0];
  console.log(`Bra spelare från ${y0}: start plats ${first.rank} av ${first.of} → ${LAST_YEAR} plats ${b.me.rank} av ${b.of} (${b.me.pct} %), gått om ${b.passedCount}`);
  ok(s.sumErr < 1e-9 && s.pctErr === 0, `${y0}: andelarna summerar`);
  ok(b.passedCount >= 1 && b.me.rank <= first.rank, `${y0}: bra spel klättrar (plats ${first.rank} → ${b.me.rank})`);
  ok(s.minOpen >= 1, `${y0}: staden är aldrig tom`);
}
// ---------- 5) Varje drag går att välja och är rimligt ----------
{
  const seen = new Map();
  for (let seed = 1; seed <= 12; seed++) for (const kind of ['bra', 'svag']) for (const e of simulate(1983 + (seed % 3) * 10, kind, seed % 2 ? 'forsta' : 'sista', seed).g.evLog) seen.set(e.ev.move + ':' + e.ev.rival, e.ev);
  const moves = new Set([...seen.values()].map((e) => e.move));
  console.log(`Drag som förekommit: ${[...moves].join(', ')} (${seen.size} varianter)`);
  for (const m of ['oppnar', 'priskrig', 'kampanj', 'filial', 'varvning', 'konkurs']) ok(moves.has(m), `draget ${m} förekommer`);
  for (const ev of seen.values()) {
    ok(/^rival:/.test(ev.id) && ev.choices.length >= 2, `${ev.id}: minst två val`);
    ok(ev.choices.some((c) => !c.cost && !c.need), `${ev.id}: ett val kostar inget`);
    for (const c of ev.choices) {
      const e = c.effect || {};
      ok((e.spawn ?? 1) >= 0.75 && (e.bonus ?? 0) >= -400 && Object.values(e.cats || {}).every((v) => v >= 0.5) && ['hi', 'lo', 'products'].every((k) => (e[k] ?? 1) >= 0.5), `${ev.id}/${c.id}: effekten är måttlig`);
      ok(!/\{\w+\}/.test(c.label + c.text + ev.title + ev.text), `${ev.id}/${c.id}: alla {fält} ifyllda`);
    }
  }
}
// ---------- 6) Gammal sparning (bara game.rival) och omladdning ----------
{
  const g = makeGame(1999, 5);
  g.city = null; g.rival = { strength: 0.6, stage: 1992, lastMove: 1998, t: 0 };
  R.ensureCity(g);
  const b = R.cityBoard(g);
  ok(g.city && b.rivalsOpen >= 4 && b.rows.some((r) => r.name === 'ElektroCity'), `gammal sparning 1999 får en stad (${b.rows.map((r) => r.name).join(', ')})`);
  ok(Object.values(g.city.r).every((st) => st.announced), 'det som redan hänt annonseras inte igen');
  const copy = JSON.parse(JSON.stringify(g.city));
  g.city = copy; R.ensureCity(g);
  ok(JSON.stringify(g.city) === JSON.stringify(copy), 'en sparad stad laddas oförändrad');
  // restaurangen och andra verksamheter utan stad: en ensam konkurrent som förut
  const h = makeGame(1999, 6); h.shop = { ...h.shop, city: null }; R.initRival(h);
  ok(h.city === null && h.rival && R.streetRival(h).name === 'ElektroCity', 'verksamhet utan stad: en konkurrent per era som förut');
  // nya butiker annonseras när de öppnar
  const k = makeGame(2000, 7); for (let i = 0; i < 8; i++) { k.xp += 7.5; R.tickCity(k, 30, k.random); }
  ok(k.evLog.some((e) => e.id.startsWith('rival:oppnar:kompletta')), `Kompletta.se öppnar 2001 med en händelse (${k.evLog.map((e) => e.id).join(', ')})`);
  ok(R.ordinal(1) === '1:a' && R.ordinal(2) === '2:a' && R.ordinal(3) === '3:e', 'ordningstal');
}
console.log(`Simulering: ${oks} OK, ${fails} fel.`);

// ---------- Del 2: i webbläsaren ----------
if (!SIM_ONLY) {
  const { createRequire } = await import('module');
  const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
  const { chromium } = require('playwright');
  const OUT = 'D:/GamesProjects/pixelverkstan/tools/out/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const bok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (c) oks++; else fails++; };
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  await page.click('[data-shop="dator"]'); await page.click('[data-year="1991"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
  await page.evaluate(() => { const g = PV.game; g.money = 300000; g.tutorialStep = 99; g.stats.served = 5; g.stats.stars = 6; for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id); g.buyItem('lokal2'); g.emit('change'); });
  await page.waitForTimeout(400);
  const c1 = await page.evaluate(() => ({ city: !!PV.game.city, n: Object.keys(PV.game.city?.r || {}).length, chip: document.querySelector('#hud [data-h="city"]')?.textContent || '' }));
  bok(c1.city && c1.n >= 4 && /🏙/.test(c1.chip), `staden finns 1991 (${c1.n} butiker), HUD-knappen: ${c1.chip.trim()}`);
  // S öppnar Staden
  await page.keyboard.press('KeyS'); await page.waitForSelector('.staden canvas', { timeout: 5000 }); await page.waitForTimeout(300);
  const c2 = await page.evaluate(() => {
    const d = document.querySelector('.dlg'), cv = d.querySelector('.staden canvas');
    const ctx = cv.getContext('2d'), px = ctx.getImageData(0, 0, cv.width, cv.height).data; let colors = new Set();
    for (let i = 0; i < px.length; i += 16) colors.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    return { title: d.querySelector('h2').textContent, rows: [...d.querySelectorAll('.stad-row')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()), next: d.querySelector('.stad-next')?.textContent.replace(/\s+/g, ' ').trim(), colors: colors.size, w: cv.width, hotkey: document.querySelector('#modal').dataset.hotkey };
  });
  bok(/Staden/.test(c2.title) && c2.rows.length >= 5 && c2.rows.some((r) => /Din butik/.test(r)), `Staden-rutan: ${c2.rows.length} rader – ${c2.rows.slice(0, 3).join(' / ')}`);
  bok(c2.colors >= 12 && c2.w >= 300, `skylinen är ritad i pixlar (${c2.colors} färger, ${c2.w} px bred)`);
  bok(/Nästa/.test(c2.next || '') && c2.hotkey === 'S', `nästa att gå om: ${c2.next}`);
  const pcts = c2.rows.map((r) => +(/(\d+) %/.exec(r)?.[1] || 0));
  bok(pcts.reduce((a, b) => a + b, 0) === 100, `topplistans andelar summerar till 100 (${pcts.join('+')})`);
  await page.screenshot({ path: OUT + 'staden-1-rutan.png' });
  await page.keyboard.press('KeyS'); await page.waitForTimeout(200);
  bok(await page.evaluate(() => !document.querySelector('.dlg')), 'S stänger rutan igen');
  // snabbmenyn har Staden
  await page.keyboard.press('KeyM'); await page.waitForSelector('[data-q="city"]'); await page.click('[data-q="city"]'); await page.waitForSelector('.staden canvas');
  bok(true, 'snabbmenyn öppnar Staden');
  await page.click('[data-close]');
  // ett drag: filial mitt emot ändrar skylten på gatan
  const f = await page.evaluate(async () => {
    const R = await import('./js/core/rival.js'); const g = PV.game;
    const before = R.streetRival(g).name;
    const id = Object.keys(g.city.r).find((k) => g.city.r[k].open && !g.shop.city.RIVAL[k].online && R.streetRival(g).id !== k);
    g.city.lastMove = g.year - 2; g.city.r[id].lastMove = g.year - 5;
    for (const k of Object.keys(g.city.r)) if (k !== id) g.city.r[k].lastMove = g.year;
    const prof = g.shop.city.PROFILES[g.shop.city.RIVAL[id].profile]; const keep = prof.moves; prof.moves = { filial: 1 };
    let i = 0; while (!g.events.pending && i++ < 50) { g.city.t = 30; R.tickCity(g, 0); }
    prof.moves = keep;
    return { before, after: R.streetRival(g).name, pending: g.events.pending, id };
  });
  await page.waitForSelector('.choice', { timeout: 10000 }); await page.waitForTimeout(1200);
  bok(/^rival:filial:/.test(f.pending || '') && f.after !== f.before, `filial mitt emot: skylten ${f.before} → ${f.after}`);
  await page.screenshot({ path: OUT + 'staden-2-filial.png' });
  await page.click('.choice'); await page.waitForTimeout(300);
  const sign = await page.evaluate(() => { const fl = PV.floor, r = fl.canvas.getBoundingClientRect(); return { x: r.left + fl.offX, y: r.top + fl.offY, width: 260 * fl.scale, height: 70 * fl.scale }; });
  await page.screenshot({ path: OUT + 'staden-3-skylt.png', clip: sign });
  // co-op: klienten får staden i econSnap och visar samma topplista som värden
  const co = await page.evaluate(async () => {
    const Co = await import('./js/core/coop.js'), G = await import('./js/core/game.js'), R = await import('./js/core/rival.js'), g = PV.game;
    g.city.t = 30; R.tickCity(g, 0);
    const m = new G.Game(g.shop, { mirror: true, startYear: g.startYear });
    Co.applyEcon(m, JSON.parse(JSON.stringify(Co.econSnap(g))));
    const a = R.cityBoard(g), b = R.cityBoard(m);
    return { a: a.rows.map((r) => `${r.id}:${r.pct}`).join(','), b: b?.rows.map((r) => `${r.id}:${r.pct}`).join(','), across: m.city?.across === g.city.across };
  });
  bok(co.a === co.b && co.across, `co-op: klientens topplista = värdens (${co.b})`);
  // bokslutet vid nyår: andel och placering
  await page.evaluate(() => { const g = PV.game; g.customers = []; g.xp = Math.ceil((g.xp + 1) / 30) * 30 - 1; const c = g.spawn(g.shop.generateOrder(g, ['Pia'])); c.phase = 'ready'; g.pay({ price: 9000, tip: 500, bonus: 0, total: 9500, xp: 30, stars: 3 }, c); });
  await page.waitForSelector('.bokslut', { timeout: 10000 }); await page.waitForTimeout(400);
  const bk = await page.evaluate(() => ({ text: document.querySelector('.bokslut')?.textContent.replace(/\s+/g, ' '), city: PV.game.years.at(-1).city }));
  bok(/Marknadsandel/.test(bk.text) && /Placering/.test(bk.text) && bk.city && bk.city.top.reduce((a, r) => a + r.pct, 0) <= 100, `bokslutet: ${bk.text.slice(0, 220)}`);
  await page.screenshot({ path: OUT + 'staden-4-bokslut.png' });
  await page.click('button:has-text("Grymt")'); await page.waitForTimeout(200);
  // nyheterna visar stadens skyltar
  await page.evaluate(() => { const g = PV.game; const id = Object.keys(g.events.dyn)[0]; g.events.active.push({ id, choice: 'x', until: 2005, effect: {} }); g.emit('change'); }); await page.waitForTimeout(300);
  await page.click('.news-chip'); await page.waitForSelector('.dlg'); await page.waitForTimeout(300);
  const nw = await page.evaluate(() => ({ sky: !!document.querySelector('.dlg .stad-news canvas'), txt: document.querySelector('.dlg .stad-news')?.textContent.replace(/\s+/g, ' ') }));
  bok(nw.sky && /Staden/.test(nw.txt || ''), `nyheterna visar staden: ${nw.txt?.slice(0, 120)}`);
  await page.screenshot({ path: OUT + 'staden-5-nyheter.png' });
  await page.click('.stad-news [data-city]'); await page.waitForSelector('.staden canvas'); await page.click('[data-close]');
  // telefonstorlek (iPhone 13 mini liggande)
  await page.setViewportSize({ width: 812, height: 375 }); await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#hud [data-h="city"]').click()); await page.waitForSelector('.staden canvas'); await page.waitForTimeout(300);
  const ph = await page.evaluate(() => { const d = document.querySelector('.dlg'), cv = d.querySelector('.staden canvas'); return { dw: d.getBoundingClientRect().width, cw: cv.getBoundingClientRect().width, scroll: document.documentElement.scrollWidth }; });
  bok(ph.cw <= ph.dw && ph.scroll <= 812, `telefon: skylinen ryms (${Math.round(ph.cw)} av ${Math.round(ph.dw)} px)`);
  await page.screenshot({ path: OUT + 'staden-6-telefon.png' });
  await page.click('[data-close]'); await page.setViewportSize({ width: 1400, height: 900 });
  // omladdning: staden sparas
  const saved = await page.evaluate(() => JSON.stringify(PV.game.city.r));
  await page.reload(); await page.click('[data-shop="dator"]'); await page.click('[data-year="1991"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
  const re = await page.evaluate(() => JSON.stringify(PV.game.city?.r));
  bok(re === saved, 'staden sparas och laddas');
  // gammal sparning utan staden
  await page.evaluate(() => { const k = PV.game.saveKey, d = JSON.parse(localStorage.getItem(k)); delete d.city; localStorage.setItem(k, JSON.stringify(d)); });
  await page.reload(); await page.click('[data-shop="dator"]'); await page.click('[data-year="1991"]');
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(800);
  const old = await page.evaluate(() => ({ n: Object.keys(PV.game.city?.r || {}).length, served: PV.game.stats.served }));
  bok(old.n >= 4 && old.served >= 5, `gammal sparning utan stad laddas och får en (${old.n} butiker)`);
  bok(!errors.length, errors.length ? 'fel i konsolen:\n' + errors.join('\n') : 'inga fel i konsolen');
  await browser.close();
}
console.log(`\n${oks} OK, ${fails} fel.`);
process.exit(fails ? 1 : 0);

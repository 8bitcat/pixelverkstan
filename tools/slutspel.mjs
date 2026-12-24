// Slutspelet: filialernas nivåer och de nya stadsdelarna, datormuseet, «Årets butik»-galan, e-sporten och Legend.
//   node tools/slutspel.mjs [url]   (url = http://127.0.0.1:8812/index.html; "-" hoppar över webbläsaren)
// Node: logiken i core/slutspel.js mot den riktiga motorn (köp, krav, pengar, poäng, galan även efter 2026, Legend,
// sparning, äldre sparningar, co-op-kommandona, Hamburgerbaren utan slutspel). Webbläsaren: Karriärens flik
// 👑 Imperiet, Lokalens Legend-steg och Årtiondenas slutspelskapitel på svenska och engelska och i appläget, på
// iPhone liggande (844×390) och dator. Skärmdumpar tools/out/slutspel-*.png.
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const resto = (await import('../js/shops/restaurang/index.js')).default;
const { Game } = await import('../js/core/game.js');
const KE = await import('../js/core/kedja.js');
const SL = await import('../js/core/slutspel.js');
const KA = await import('../js/core/karriar.js');
const S = await import('../js/core/staff.js');
const { COMMANDS } = await import('../js/core/session.js');
const { playerPull } = await import('../js/core/rival.js');
await shop.init();
const D = shop.slutspel;

let fails = 0, oks = 0;
const ok = (c, m) => { if (c) { oks++; if (process.env.VERBOSE) console.log('OK   ' + m); } else { fails++; console.log('FEL  ' + m); } };
const fresh = (y = 2005, slot = 'slut' + y) => { localStorage._ = {}; const g = new Game(shop, { fresh: true, startYear: y, slot }); g.tutorialStep = 99; return g; };
const chef = (g) => { const s = { ...S.makeCandidate(g, 'saljare'), level: 2, energy: 100, mood: 90 }; g.staff.push(s); return s; };
const events = [];
const lyssna = (g) => g.on((t, d) => { if (t === 'karriar' || t === 'slut') events.push({ t, ...d }); });

// ---------- 1. före Imperiet: allt är låst utom galan ----------
const g = fresh(2005);
lyssna(g);
g.money = 9e7;
ok(SL.harSlutspel(g) && !SL.harSlutspel({ shop: resto }), 'datorbutiken har slutspel, Hamburgerbaren inte');
ok(g.slut && g.slut.season === 0 && g.slut.galor.length === 0, 'ny butik: tomt slutspel, säsong 0');
for (let n = 2; n <= 6; n++) g.buyItem('lokal' + n);
ok(SL.galaMed(g) && !SL.museumOppet(g), 'Megastore: med på galan, museet stängt');
ok(!SL.museumKop(g, 'k-c64') && /Imperiet/.test(SL.kanKopaPjas(g, 'k-c64')), `museet kräver Imperiet («${SL.kanKopaPjas(g, 'k-c64')}»)`);
ok(!SL.esportSponsra(g, 'lan') && !SL.galaKampanj(g), 'e-sport och galakampanj kräver Imperiet');
// galan när året byts
{ const n0 = g.slut.galor.length, xp0 = g.xp; g.xp = (Math.floor(g.xp / 30) + 1) * 30; g.update(0.1, { shopVisible: true }); const ga = g.slut.galor.at(-1);
  ok(g.slut.galor.length === n0 + 1 && ga.ar === 2005 && ga.ribba === 45, `galan hålls när året byts: ${ga?.ar}, ${ga?.poang} poäng mot ribban ${ga?.ribba} → ${ga?.medalj || 'ingen pokal'}`);
  ok(events.some((e) => e.typ === 'gala'), 'galan firas (karriar-händelse)');
  g.update(0.1, { shopVisible: true }); ok(g.slut.galor.length === n0 + 1, 'samma år: ingen ny gala'); g.xp = xp0 + 30; }
// Varuhuset → Kedjan → Imperiet
for (let i = 0; i < 4; i++) chef(g);
ok(g.buyItem('lokal7') && g.buyItem('lokal8'), 'Varuhuset och Kedjan');
const priceImp = shop.fit.priceFor(320000, g.year);
for (let i = 0; i < 2; i++) KE.openFilial(g, chef(g).id);
ok(g.filialer.length === 2 && g.filialer.every((f) => f.niva === 1), 'två filialer på nivå 1');
ok(/Imperiet/.test(SL.kanUppgradera(g, g.filialer[0])), `nivåerna kommer i Imperiet («${SL.kanUppgradera(g, g.filialer[0])}»)`);
{ const m = g.money; ok(g.buyItem('lokal9') && g.lokal === 9 && m - g.money === priceImp, `Imperiet köpt för ${priceImp} kr (320 000 i 1990 års kronor)`); }

// ---------- 2. filialernas nivåer och de nya stadsdelarna ----------
for (let i = 0; i < 4; i++) KE.openFilial(g, chef(g).id);
ok(g.filialer.length === 6 && KE.filialMax(g) === 6 && /nivå 2/.test(KE.kanOppna(g)), `sex filialer, fullt: «${KE.kanOppna(g)}»`);
const f0 = g.filialer[0], b1 = KE.filialBrutto(g, f0), pull1 = playerPull(g).parts.filialer;
{ const m = g.money, c = SL.filialUppCost(g, f0); ok(SL.filialUpp(g, f0.id) && f0.niva === 2 && m - g.money === c, `filial nivå 2 för ${c} kr`); }
ok(Math.abs(KE.filialBrutto(g, f0) / b1 - 1.5) < 0.05, `nivå 2 ger ×1,5 i brutto (${b1} → ${KE.filialBrutto(g, f0)})`);
ok(playerPull(g).parts.filialer > pull1, `nivå 2 ger mer dragningskraft (${pull1.toFixed(2)} → ${playerPull(g).parts.filialer.toFixed(2)})`);
ok(!SL.stadsdelarOppna(g), 'stadsdelarna är stängda tills alla sex har nivå 2');
for (const f of g.filialer.slice(1)) SL.filialUpp(g, f.id);
ok(SL.stadsdelarOppna(g) && KE.filialMax(g) === 8 && KE.ledigaPlatser(g).map((p) => p.id).join() === 'flygplatsen,techparken', `alla på nivå 2 → nya stadsdelar: ${KE.ledigaPlatser(g).map((p) => p.name).join(', ')}, ${KE.filialMax(g)} filialer`);
ok(events.some((e) => e.t === 'slut' && e.typ === 'stadsdelar'), 'de nya stadsdelarna firas');
for (let i = 0; i < 2; i++) KE.openFilial(g, chef(g).id);
ok(g.filialer.length === 8 && !KE.ledigaPlatser(g).length, 'åtta filialer: Flygplatsen och Tech-parken');
{ const f = g.filialer[0]; ok(SL.filialUpp(g, f.id) && f.niva === 3 && !SL.filialUpp(g, f.id) && SL.kanUppgradera(g, f) === D.ST.filMax, 'nivå 3 = flaggskepp, sedan tar det stopp'); }
{ const fattig = fresh(2010, 'fattig'); fattig.money = 1e7; for (let n = 2; n <= 9; n++) { if (n === 7) for (let i = 0; i < 4; i++) chef(fattig); if (n === 9) for (let i = 0; i < 2; i++) KE.openFilial(fattig, chef(fattig).id); fattig.buyItem('lokal' + n); }
  fattig.money = 10; ok(fattig.lokal === 9 && !SL.filialUpp(fattig, fattig.filialer[0].id) && fattig.filialer[0].niva === 1 && fattig.money === 10, 'utan pengar: ingen utbyggnad, inget dras'); }

// ---------- 3. datormuseet ----------
const lista = SL.museumLista(g);
ok(lista.length === 4 && lista.every((s) => s.pjaser.length === 4), `fyra salar à fyra pjäser: ${lista.map((s) => s.name).join(', ')}`);
{ const x = SL.pjasInfo(g, 'k-c64'); ok(x.from === (shop.part['k-c64'].until ?? shop.part['k-c64'].year) + D.MUSEUM_ALDER && x.cost === shop.fit.priceFor(16000, g.year), `C64 är samlarobjekt från ${x.from}, kostar ${x.cost} kr`); }
{ const nu = SL.pjasInfo(g, 'gpu-leadtek-winfast-px8800-gtx-tdh'); ok(g.year < nu.from && !SL.museumKop(g, nu.id), `8800 GTX är inte klassisk än (${nu.from})`); }
{ const m = g.money, st0 = g.stats.stars; for (const id of ['k-atari2600', 'k-c64', 'k-amiga500', 'k-nes']) SL.museumKop(g, id);
  ok(SL.museumAntal(g) === 4 && g.stats.stars === st0 + D.SAL_STJARNOR && m > g.money, `salen Hemdatorerna komplett: +${D.SAL_STJARNOR} stjärnor`);
  ok(!SL.museumKop(g, 'k-c64'), 'samma pjäs går inte att köpa två gånger'); }
{ const m = g.money, n = SL.slutTick(g); ok(n > 0 && g.money === m + n, `museets entré: +${n} kr i månaden`); }

// ---------- 4. galan, kampanjen och e-sporten ----------
ok(SL.kanSponsra(g, 'final') !== '' && SL.kanSponsra(g, 'stad') !== '', 'Grand Final och stadsmästerskapet kräver turneringen före');
ok(SL.esportSponsra(g, 'lan') && !SL.esportSponsra(g, 'stad'), 'LAN-kväll sponsrad; en turnering per år');
{ const p = SL.galaPoang(g); ok(p.delar.esport === 8 && p.delar.museum === 8 && p.delar.filialer === g.filialer.reduce((n, f) => n + f.niva - 1, 0) * D.POANG.niva, `poängen: ${JSON.stringify(p.delar)} = ${p.total}`); }
{ const p0 = SL.galaPoang(g).total; ok(SL.galaKampanj(g) && SL.galaPoang(g).total === p0 + D.KAMPANJ.poang && !SL.galaKampanj(g), `galakampanj +${D.KAMPANJ.poang}, en gång per år`); }
{ const r = SL.galaRibba(g); ok(r === D.GALA_RIBBA.bas9, `ribban i Imperiet börjar om på ${r}`); }
g.xp = (Math.floor(g.xp / 30) + 1) * 30; g.update(0.1, { shopVisible: true });
{ const ga = g.slut.galor.at(-1); ok(ga.lokal === 9 && ga.poang > 0, `galan i Imperiet: ${ga.poang}/${ga.ribba} → ${ga.medalj || '–'}`); ok(SL.galaPoang(g).delar.kampanj === 0 && SL.galaPoang(g).delar.esport === 0, 'kampanjen och turneringen gäller bara året de köptes'); }
ok(SL.esportSponsra(g, 'stad'), 'nästa år: stadsmästerskapet');
g.xp += 30; g.update(0.1, { shopVisible: true });
ok(SL.esportSponsra(g, 'final') && g.slut.esport.at(-1).lag.length === 8 && g.slut.esport.at(-1).lag.includes(g.slut.esport.at(-1).vinnare), `Grand Final: ${g.slut.esport.at(-1).vinnare} vann bland ${g.slut.esport.at(-1).lag.length} lag`);

// ---------- 5. Legend ----------
ok(!SL.legendKlar(g), `inte Legend än (${SL.legendLista(g).filter((m) => m.klar).length}/6)`);
for (const f of g.filialer) while (SL.filialNiva(f) < 3) SL.filialUpp(g, f.id);
g.xp = (2016 - g.startYear) * 30; g.update(0.1, { shopVisible: true });
for (const s of SL.museumLista(g)) for (const x of s.pjaser) SL.museumKop(g, x.id);
ok(SL.museumAntal(g) === 16, 'museet fullt (2016)');
const nastaL = KA.nastaMal(g).find((x) => x.bana === 'legend');
ok(nastaL && nastaL.tab === 'imperiet', `Nästa mål visar Legend: «${nastaL?.text}»`);
{ let n = 0; while (!SL.legendKlar(g) && n++ < 20) { SL.galaKampanj(g); SL.esportSponsra(g, 'final'); g.xp += 30; g.update(0.1, { shopVisible: true }); }
  const guld = g.slut.galor.filter((x) => x.lokal >= 9 && x.medalj === 'guld').length;
  ok(SL.legendKlar(g) && guld >= 3, `Legend efter ${n} galor till (${guld} guld i Imperiet, ${g.slut.legend})`);
  ok(events.some((e) => e.typ === 'legend'), 'Legend firas'); }
ok(!KA.nastaMal(g).some((x) => x.bana === 'legend'), 'Nästa mål: inget Legend-mål när titeln är nådd');

// ---------- 6. galan efter sista året ----------
{ const g2 = fresh(1983, 'sent'); g2.money = 9e7; for (let n = 2; n <= 6; n++) g2.buyItem('lokal' + n);
  const LY = shop.lastYear || 2036;   // sista året (2036 sedan utbyggnaden Framtiden 1.1)
  g2.xp = (LY - 1983) * 30 + 29; g2.update(0.1, { shopVisible: true }); const n0 = g2.slut.galor.length;
  g2.xp += 1; g2.update(0.1, { shopVisible: true }); g2.xp += 30; g2.update(0.1, { shopVisible: true });
  ok(g2.year === LY && g2.slut.galor.length === n0 + 2 && g2.slut.galor.at(-2).ar === LY && g2.slut.galor.at(-1).ar === LY + 1, `efter ${LY} fortsätter galan: ${g2.slut.galor.slice(-2).map((x) => x.ar).join(', ')}`); }

// ---------- 7. sparning, äldre sparning, co-op ----------
g.save();
{ const g3 = new Game(shop, { startYear: 2005, slot: 'slut2005' });
  ok(g3.slut.legend === g.slut.legend && SL.museumAntal(g3) === 16 && g3.filialer.length === 8 && g3.filialer.every((f) => f.niva === 3) && g3.slut.galor.length === g.slut.galor.length && g3.slut.stadsdelar, 'slutspelet sparas och laddas (museet, nivåerna, galorna, stadsdelarna, Legend)'); }
{ const d = JSON.parse(localStorage.getItem(g.saveKey)); delete d.slut; for (const f of d.filialer) delete f.niva; localStorage.setItem(g.saveKey, JSON.stringify(d));
  const g4 = new Game(shop, { startYear: 2005, slot: 'slut2005' });
  ok(g4.slut && g4.slut.galor.length === 0 && g4.slut.season === Math.floor(g4.xp / 30) && g4.filialer.every((f) => f.niva === 1) && !g4.slut.stadsdelar, 'äldre sparning: tomt slutspel från säsongen man står på, filialerna nivå 1 (de nya stadsdelarna stängda)'); }
{ const g5 = fresh(2010, 'coop'); g5.money = 9e7; for (let n = 2; n <= 9; n++) { if (n === 7) for (let i = 0; i < 4; i++) chef(g5); if (n === 9) for (let i = 0; i < 2; i++) KE.openFilial(g5, chef(g5).id); g5.buyItem('lokal' + n); }
  ok(COMMANDS.filialUpp(g5, { id: g5.filialer[0].id }) && COMMANDS.museumKop(g5, { id: 'k-c64' }) && COMMANDS.galaKampanj(g5, {}) && COMMANDS.esportSponsra(g5, { id: 'lan' }), 'co-op: kommandona filialUpp, museumKop, galaKampanj och esportSponsra');
  const t = KA.karriarText(g5, { typ: 'gala', ar: 2010, medalj: 'silver', poang: 80, ribba: 90, title: 'x', text: 'y' });
  ok(t.title !== 'x' && /2010/.test(t.title), `co-op: galans firande skrivs om hos gästen («${t.title}»)`); }
// ---------- 8. Huvudkontoret ----------
{ const F = shop.fit, h = fresh(2010, 'hk'); h.money = 9e8;
  for (let n = 2; n <= 8; n++) { if (n === 7) for (let i = 0; i < 4; i++) chef(h); h.buyItem('lokal' + n); }
  for (let i = 0; i < 2; i++) KE.openFilial(h, chef(h).id);
  ok(!h.buyItem('hk-region-1') && F.hkNiva(h.fit, 'region') === 0, 'Huvudkontoret kräver Imperiet');
  h.buyItem('lokal9'); SL.museumKop(h, 'k-c64');
  ok(!h.buyItem('hk-region-2'), 'nivå 2 går inte före nivå 1');
  const f = h.filialer[0], brutto = KE.filialBrutto(h, f), mus = SL.museumIntakt(h), gala = SL.galaPoang(h).total, m = h.money, pris = F.priceFor(F.itemInfo('hk-region-1').cost, h.year);
  ok(COMMANDS.buyItem(h, { id: 'hk-region-1' }) !== false && F.hkNiva(h.fit, 'region') === 1 && m - h.money === pris, `nivå 1 köpt för ${pris} kr (co-op-kommandot)`);
  for (const a of F.HK) for (let n = F.hkNiva(h.fit, a.id) + 1; n <= F.HK_NIVAER; n++) h.buyItem(`hk-${a.id}-${n}`);
  ok(F.HK.every((a) => F.hkNiva(h.fit, a.id) === F.HK_NIVAER), `alla fyra avdelningar till nivå ${F.HK_NIVAER}`);
  ok(Math.abs(KE.filialBrutto(h, f) / brutto - (1 + F.hkVerkan(h.fit, 'region') / 100)) < 0.03, `filialerna +${F.hkVerkan(h.fit, 'region')} % (${brutto} → ${KE.filialBrutto(h, f)})`);
  ok(Math.abs(SL.museumIntakt(h) / mus - (1 + F.hkVerkan(h.fit, 'butik') / 100)) < 0.03, `museet +${F.hkVerkan(h.fit, 'butik')} % (${mus} → ${SL.museumIntakt(h)})`);
  ok(SL.galaPoang(h).total - gala === F.hkVerkan(h.fit, 'reklam'), `galan +${F.hkVerkan(h.fit, 'reklam')} poäng`);
  h.save(); const h2 = new Game(shop, { startYear: 2010, slot: 'hk' });
  ok(F.HK.every((a) => F.hkNiva(h2.fit, a.id) === F.HK_NIVAER), 'Huvudkontoret sparas och laddas'); }
console.log(`\nNode: ${oks} OK, ${fails} FEL`);

// ---------- 9. webbläsaren ----------
const URL = process.argv[2] || 'http://127.0.0.1:8812/index.html';
if (URL !== '-') {
  const { createRequire } = await import('module');
  const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
  const { chromium } = require('playwright');
  const OUT = process.env.OUT || 'D:/GamesProjects/pixelverkstan/tools/out/';
  const browser = await chromium.launch();
  const SV = /\b(och|för|nivå|Bygg ut|Ställ ut|Sponsra|Pågår|mål|Kommer|kräver|filialer|stjärnor|Årets|Galan|ribba|poäng|Juryn|Museet)\b/;
  for (const [lang, q, w, h] of [['sv', '', 844, 390], ['en', 'lang=en', 844, 390], ['app-sv', 'applage=app', 844, 390], ['app-en', 'applage=app&lang=en', 844, 390], ['sv-dator', '', 1376, 900]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(URL + (q ? '?' + q : ''));
    await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
    if (await page.$('#menu [data-shop="dator"]')) { await page.click('#menu [data-shop="dator"]'); await page.click('[data-year="1983"]'); }
    else if (await page.$('#menu #a-spela')) await page.click('#menu #a-spela');   // appens startskärm (core/ui-app.js)
    await page.waitForFunction(() => window.PV?.game && document.querySelector('#hud .btn'), null, { timeout: 30000 }); await page.waitForTimeout(500);
    await page.addStyleTag({ content: '#toasts{display:none!important} .kar-konfetti{display:none!important}' });
    const quiet = async () => { for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(80); } };
    await quiet();
    // en butik i Imperiet 2016 mitt i slutspelet: sex filialer (fyra på nivå 2, en flaggskepp), halva museet, några galor
    await page.evaluate(async () => {
      const g = PV.game, S = await import('./js/core/staff.js'), KE = await import('./js/core/kedja.js'), SL = await import('./js/core/slutspel.js');
      g.tutorialStep = 99; g.money = 9e7; g.spawnTimer = 9999; g.stats.served = 400; g.stats.lost = 20; g.stats.stars = 120;
      for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
      g.xp = (2005 - 1983) * 30; g.slut.season = Math.floor(g.xp / 30);
      for (let n = 2; n <= 9; n++) g.fit.items['lokal' + n] = 1;
      g.career.mark = { lokal: 9, niva: 9, passed: 99 };
      for (let i = 0; i < 6; i++) { const s = { ...S.makeCandidate(g, 'saljare'), level: 2 }; g.staff.push(s); KE.openFilial(g, s.id); }
      // galorna från Megastore och framåt (ribban och pokalerna)
      for (let i = 0; i < 12; i++) { g.xp += 30; SL.slutUpdate(g); }
      for (const [k, f] of g.filialer.entries()) { if (k < 4) SL.filialUpp(g, f.id); if (k === 0) SL.filialUpp(g, f.id); }
      for (const id of ['k-atari2600', 'k-c64', 'k-amiga500', 'k-nes', 'k-megadrive', 'cpu-intel-8088-4-77-mhz', 'a-pacman']) SL.museumKop(g, id);
      SL.esportSponsra(g, 'lan'); g.xp += 30; SL.slutUpdate(g); SL.esportSponsra(g, 'stad'); SL.galaKampanj(g);
      g.money = 3e6; g.emit('fit'); g.emit('change');
      PV.KUI.tomKo?.();
    });
    await quiet();
    const snap = async (name) => { await page.waitForTimeout(250); await page.screenshot({ path: OUT + `slutspel-${name}-${lang}.png` }); };
    await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'imperiet')); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const m = document.querySelector('#modal'), pane = m?.querySelector('.kar-pane-imperiet'), tabs = m?.querySelector('.kar-tabs');
      return { tabs: m ? m.querySelectorAll('.kar-tabs .tab').length : 0, on: m?.querySelector('.kar-tabs .tab.on')?.dataset.tab, scroll: tabs ? tabs.scrollWidth - tabs.clientWidth : 99, docScroll: document.documentElement.scrollWidth - innerWidth,
        canvases: pane ? pane.querySelectorAll('canvas.slut-cv').length : 0, knappar: pane ? pane.querySelectorAll('[data-slut-upp],[data-slut-pjas],[data-slut-esport],[data-slut-kampanj]').length : 0, text: pane?.innerText || '' };
    });
    ok(r.tabs === 9 && r.on === 'imperiet', `${lang}: fliken 👑 Imperiet öppen (${r.tabs} flikar)`);
    ok(r.scroll <= 1 && r.docScroll <= 1, `${lang} ${w}×${h}: flikarna utan sidledsskroll (${r.scroll}, sidan ${r.docScroll})`);
    ok(r.canvases === 5, `${lang}: fem ritningar (stadsdelar, huvudkontor, museum, pokalskåp, arkadrum) – ${r.canvases}`);
    ok(r.knappar >= 6, `${lang}: knappar för utbyggnad, museet och e-sporten (${r.knappar})`);
    if (lang.endsWith('en')) { const m = r.text.match(SV); ok(!m, `${lang}: ingen svenska i fliken${m ? ` («${m[0]}» i «${r.text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\n/g, ' ')}»)` : ''}`); }
    await snap('legend');
    for (const [sel, name] of [['[data-slut-stad], .kar-filial-rubrik', 'stadsdelar'], ['.slut-salar', 'museum'], ['.slut-gala', 'gala'], ['.kar-pane-imperiet .kar-filialer:last-child', 'esport']]) {
      await page.evaluate((sel) => { const els = document.querySelectorAll('#modal ' + sel.split(', ').join(', #modal ')); const el = sel.includes('rubrik') ? els[0] : els[els.length - 1]; el?.scrollIntoView({ block: 'start' }); }, sel);
      await snap(name);
    }
    // köp en pjäs och bygg ut en filial via knapparna
    const kop = await page.evaluate(async () => {
      const g = PV.game, n0 = Object.keys(g.slut.museum).length, b = document.querySelector('#modal [data-slut-pjas]:not([disabled])'); b?.click();
      await new Promise((r) => setTimeout(r, 200));
      const u = document.querySelector('#modal [data-slut-upp]:not([disabled])'), id = u ? +u.dataset.slutUpp : null, n1 = id ? g.filialer.find((f) => f.id === id).niva : 0; u?.click();
      await new Promise((r) => setTimeout(r, 200));
      return { museum: Object.keys(g.slut.museum).length - n0, niva: id ? g.filialer.find((f) => f.id === id).niva - n1 : 0, open: document.querySelector('#modal .kar-pane-imperiet') ? 1 : 0 };
    });
    ok(kop.museum === 1 && kop.niva === 1 && kop.open, `${lang}: knapparna köper en pjäs och bygger ut en filial, fliken ritas om`);
    // Lokalen: Legend-steget och filialernas knappar
    await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'lokal')); await page.waitForTimeout(400);
    const lok = await page.evaluate(() => ({ krona: document.querySelectorAll('#modal canvas.slut-krona').length, upp: document.querySelectorAll('#modal .kar-filial [data-slut-upp], #modal .kar-filial .kar-tag').length }));
    ok(lok.krona === 1 && lok.upp >= 6, `${lang}: Lokalen har Legend-steget och filialernas utbyggnad (${lok.upp})`);
    await page.evaluate(() => document.querySelector('#modal canvas.slut-krona')?.scrollIntoView({ block: 'center' }));
    await snap('lokal');
    // Årtionden: slutspelets kapitel sist (sju kapitel sedan 1.1 Framtiden lade till 30-talet)
    await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'kapitel')); await page.waitForTimeout(400);
    const kap = await page.evaluate(() => { const k = [...document.querySelectorAll('#modal .kar-kapitel')].at(-1); k?.scrollIntoView({ block: 'center' }); return { n: document.querySelectorAll('#modal .kar-kapitel').length, last: k?.innerText || '', krona: !!k?.querySelector('canvas.slut-pokal') }; });
    ok(kap.n === 7 && kap.krona, `${lang}: Årtionden har slutspelets kapitel sist (${kap.n} kapitel)`);
    await snap('kapitel');
    // galans firanderuta
    await quiet();
    // tillståndet ovan hoppade tolv galor framåt i Imperiet (ribban 140); som i ett vanligt spel räknas de tidigare galorna från Kedjan
    await page.evaluate(() => { const gl = PV.game.slut.galor; gl.forEach((x, i) => { if (i < gl.length - 1) x.lokal = 8; }); PV.game.xp += 30; }); await page.waitForTimeout(2500);
    const box = await page.evaluate(() => document.querySelector('#modal .dlg[data-kar-ko]')?.innerText || '');
    const sista = await page.evaluate(() => ({ g: PV.game.slut.galor.at(-1), n: PV.game.slut.galor.length, modal: document.querySelector('#modal')?.innerText?.slice(0, 80) || '', screen: PV.game.screen }));
    ok(/«/.test(box) || /Årets|Store of the Year/.test(box), `${lang}: galan visas som firanderuta («${box.split('\n')[0]}» ${JSON.stringify(sista)})`);
    await snap('gala-ruta');
    await quiet();
    console.log(errors.length ? errors.join('\n') : `${lang}: inga konsolfel`);
    ok(!errors.length, `${lang}: inga fel i webbläsaren`);
    await page.close();
  }
  await browser.close();
}
console.log(`\n${fails ? 'FEL' : 'ALLT GRÖNT'}: ${oks} OK, ${fails} FEL`);
process.exit(fails ? 1 : 0);

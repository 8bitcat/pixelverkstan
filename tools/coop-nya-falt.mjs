// Co-op: etapp 2:s nya fält följer med från värden till kompisen (econSnap → JSON → applyEcon på en spegel).
// Färdigbyggda (grossistavtalet, montern, lagret), filialerna, årtiondenas kapitel och restlagret i bokslutet.
//   node tools/coop-nya-falt.mjs
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const shop = (await import('../js/shops/dator/index.js')).default;
const { Game } = await import('../js/core/game.js');
const { econSnap, applyEcon } = await import('../js/core/coop.js');
const KE = await import('../js/core/kedja.js');
const { makeCandidate, hire } = await import('../js/core/staff.js');
await shop.init();
let fel = 0; const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };

const g = new Game(shop, { fresh: true, startYear: 1999, slot: 1999 }); g.tutorialStep = 99; g.money = 5e6;
g.career.mark = { lokal: 9, niva: 99, passed: 99 };
for (let n = 2; n <= 8; n++) g.fit.items['lokal' + n] = 1;
g.buyItem('oemavtal'); g.buySlot(1, 'unit:fardig');
const fp = shop.onSale(g.year).find((p) => p.cat === 'fardig'); g.stock[fp.id] = 3; g.shown[fp.id] = 2;
for (let i = 0; i < 3; i++) { const c = makeCandidate(g, 'saljare'); g.staffing.cands.push(c); hire(g, c.id); }
for (const s of g.staff) s.level = 2;
ok(KE.openFilial(g, g.staff[0].id, 'centrum'), 'värden öppnar en filial');
g.career.art.cnt.x = 3; g.career.art.kap['90'] = 1998;

const m = new Game(shop, { mirror: true, startYear: 1999 });
applyEcon(m, JSON.parse(JSON.stringify(econSnap(g))));
ok(m.lokal === 8, `kompisen ser lokal 8 (${m.lokal})`);
ok(!!m.fit.items.oemavtal && m.fit.slots[1]?.unit === 'fardig', 'kompisen ser grossistavtalet och montern för färdiga datorer');
ok(m.stock[fp.id] === 3 && m.shown[fp.id] === 2, 'kompisen ser de färdiga datorerna i lagret');
ok(m.filialer.length === 1 && m.filialer[0].plats === 'centrum' && m.filialer[0].chef?.name === g.filialer[0].chef.name, 'kompisen ser filialen och butikschefen');
ok(KE.kedjaNetto(m) === KE.kedjaNetto(g), `filialernas netto är detsamma (${KE.kedjaNetto(m)})`);
ok(m.career.art.kap['90'] === 1998 && m.career.art.cnt.x === 3, 'kompisen ser årtiondenas kapitel');
ok(m.staff.length === g.staff.length, `personalen (${m.staff.length})`);
// spegeln räknar inte själv: update() går tillbaka direkt, så filialerna betalar inte ut två gånger
const pengar = m.money; for (let i = 0; i < 200; i++) m.update(1, { shopVisible: true });
ok(m.money === pengar, 'spegeln kör ingen egen månad');
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

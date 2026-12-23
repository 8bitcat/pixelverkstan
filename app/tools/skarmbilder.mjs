// App Store-skärmbilderna till Computer Store Tycoon: spelet (app/www, appläget med parodinamn) körs i telefonens/
// plattans riktiga storlek och fotas, och varje bild får sedan en ram med en kort rubrik i spelets pixeltypsnitt
// (js/core/floor-pix.js, BIG 5×7) överst – mönstret från mobilfabriken/app/tools/ramar.mjs, men liggande.
//   iphone  6,3" liggande 2622×1206 (874×402 @3x) – "iPhone with Dynamic Island (medium display)"
//   ipad    13"  liggande 2752×2064 (1376×1032 @2x)
//   node app/tools/skarmbilder.mjs [iphone|ipad|alla] [--sprak en,sv] [--bara butik,bygg,…] [--port 8813] [--ram]
//     → råbilderna i app/out/skarmbilder/<språk>/<enhet>-<nr>-<id>.png (git ignorerar app/out)
//     → App Store-bilderna i app/store/skarmbilder/<språk>/iphone-<nr>.png och ipad-<nr>.png (asc-app.mjs bilder)
//   --ppo = bara scenerna till testet av produktsidan (framtid, samling → ppo-<enhet>-<id>.png, app/tools/asc-ppo.mjs)
//   --ram = rita bara om ramarna ur råbilderna (inget nytt foto) · --post ms = väntan efter strömknappen (POST-bilden)
// Scenerna (samma slump varje gång): 1 butiken 1997 (Megastore, kunder, montrar, personal), 2 bygget 2023 i chassit med
// kablar, 3 skrivbordet 1999 med POST-skärmen, 4 Xbax 360 med röda ringen öppen på konsolbänken, 5 Karriärens
// tidslinje 1997, 6 Staden 2004 med konkurrenterna. Konsolernas korta skyltar (NES, XBOX …) hålls utanför bild.
// Bilderna sparas som PNG utan alfakanal (RGB, färgtyp 2), som Apple vill ha.
// Scenerna sätts upp med spelets egna funktioner (PV.game, PV.openBuild, PV.KUI …) som i tools/*.mjs.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(APP, '..');
const WWW = path.join(APP, 'www');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const PORT = +opt('port', 8813);
const SPRAK = opt('sprak', 'en,sv').split(',');
const BARA = opt('bara', '') ? opt('bara', '').split(',') : null;
const ENHET = args.find((a) => ['iphone', 'ipad', 'alla'].includes(a)) || 'alla';
const BARA_RAM = args.includes('--ram');
const RA = path.join(APP, 'out', 'skarmbilder');
const UT = path.join(APP, 'store', 'skarmbilder');

const ENHETER = {
  iphone: { vp: [874, 402], dsf: 3, W: 2622, H: 1206 },
  ipad: { vp: [1376, 1032], dsf: 2, W: 2752, H: 2064 },
};

// ordningen är ordningen i App Store
const RUBRIKER = {
  butik: { en: 'GROW FROM A BASEMENT TO A MEGASTORE', sv: 'FRÅN KÄLLARHÅLA TILL MEGASTORE' },
  bygg: { en: 'BUILD PCS FROM 1983 TO TODAY', sv: 'BYGG DATORER FRÅN 1983 TILL IDAG' },
  skrivbord: { en: 'BOOT THEM UP AND FIND THE FAULTS', sv: 'STARTA DEM OCH HITTA FELEN' },
  konsol: { en: 'FIX BROKEN GAME CONSOLES', sv: 'LAGA TRASIGA TV-SPEL' },
  karriar: { en: 'LIVE THROUGH 40 YEARS OF TECH', sv: 'UPPLEV 40 ÅR AV TEKNIK' },
  staden: { en: 'BEAT THE RIVAL STORES IN TOWN', sv: 'SLÅ KONKURRENTERNA I STAN' },
  // bara i testet av produktsidan (PPO, app/tools/asc-ppo.mjs), variant A «Framtiden» – 1.1-innehåll
  framtid: { en: 'RUN YOUR STORE INTO THE 2030S', sv: 'TA BUTIKEN IN I 2030-TALET' },
  samling: { en: 'COLLECT 12 FUTURE PROTOTYPES', sv: 'SAMLA 12 FRAMTIDSPROTOTYPER' },
};

// ---------- scenerna (körs i sidan; g = PV.game) ----------
// varje scen stänger av handledningen och händelserutorna och ger gott om pengar

// en kund med en vanlig beställning: ta emot vid disken (bygget öppnas) och bygg med spelets egna steg (som tools/e2e.mjs)
async function nyBestallning(page, namn) {
  await page.evaluate((namn) => {
    const g = PV.game; g.tutorialStep = 99; g.money = 900000; g.spawnTimer = 9999;
    for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    for (const [id, n] of g.shop.starterKit(g)) { g.stock[id] = (g.stock[id] || 0) + n + 2; g.shown[id] = (g.shown[id] || 0) + n; }
    // ett vanligt bygge (inte reparation, konsol, tjänst eller färdig dator) – det dyraste av många förslag
    let o = null;
    for (let i = 0; i < 400; i++) {
      const x = g.shop.generateOrder(g, [namn]);
      if (!x || x.repair || x.consoleRepair || x.service || x.product || x.model || !(x.items || []).every((it) => it.part) || x.items.length < 6) continue;
      const v = (y) => y.items.length * 1e6 + (y.items.some((it) => it.cat === 'gpu') ? 5e5 : 0) + (y.price || 0);
      if (!o || v(x) > v(o)) o = x;
    }
    if (!o) throw new Error('hittade ingen byggbeställning');
    for (const m of g.missingFor(o)) g.stock[m.id] = (g.stock[m.id] || 0) + m.buy + 1;
    const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0'; c.patience = 9999; g.emit('change');
  }, namn);
  await page.waitForTimeout(500);
  await tyst(page);
  await page.evaluate(() => PV.floor.onCustomerClick(PV.game.queue()[0]));
  await page.waitForSelector('#modal [data-btn="accept"]', { timeout: 5000 });
  await page.click('#modal [data-btn="accept"]');
  await page.waitForTimeout(600);
  if (!(await page.evaluate(() => document.body.dataset.screen === 'build'))) await page.evaluate(() => PV.openBuild(PV.game.orders[0]));
  await page.waitForTimeout(600);
  if (await page.$('#modal .dlg [data-btn="help"]')) { await page.click('#modal .dlg [data-btn="help"]'); await page.waitForTimeout(500); }
}
// stopp: 'klar' = allt monterat och inkopplat i chassit, 'post' = startad på skrivbordet (väntar ms efter strömknappen)
async function bygg(page, stopp, vanta = 3000) {
  const box = async (key) => { const els = await page.$$('#build-tray .tray-item'); const keys = await page.evaluate(() => PV.build.trayEntries().map((e) => e.key)); const i = keys.indexOf(key); if (i < 0) return null; await els[i].evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' })); await page.waitForTimeout(120); return await els[i].boundingBox(); };
  const drag = async (key) => {
    const b = await box(key); if (!b) throw new Error('hittar inte ' + key + ' i lådan');
    const { t } = await steg();   // målet räknas om när lådan har rullats (sidan kan ha flyttat sig)
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(30, b.height / 2)); await page.mouse.down();
    await page.mouse.move(b.x + 40, b.y - 40, { steps: 3 }); await page.mouse.move(t.x, t.y, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(90);
  };
  const spar = [];
  const steg = () => page.evaluate(() => {
      const v = PV.build, st = v.nextStep(), r = v.canvas.getBoundingClientRect();
      const abs = (p) => ({ x: r.left + p[0], y: r.top + p[1] });
      const P = (u, vv, z) => { const [x, y] = v.P.proj(u, vv, z); return abs([v.ox + x * v.s, v.oy + y * v.s]); };
      if (!st) return { kind: 'none', phase: v.phase };
      if (v.phase === 'build') {
        if (st.kind === 'slot') { const [u0, u1, v0, v1, z] = v.L.SLOT[st.id].hl; return { kind: 'drag', key: st.entryKey, t: P((u0 + u1) / 2, (v0 + v1) / 2, z) }; }
        if (st.kind === 'act') { const a = v.L.ACTION[st.id], done = v.L.actSet(v.b, a.id); const i = a.points.findIndex((_, j) => !done.has(j)); return { kind: 'click', t: P(...a.points[i]) }; }
        if (st.kind === 'cable') { const c = v.L.CABLE[st.id]; const k = c.wants.find((w) => v.L.availablePorts(v.b).includes(w) && !v.L.portBusy(w, v.b)); return { kind: 'drag', key: st.entryKey, t: P(...v.L.portPos(k, v.b)) }; }
        if (st.kind === 'stand') return { kind: 'stand' };
      } else {
        const f = v.finale;
        if (st.kind === 'plug') {
          const plug = f.PLUGS[st.id];
          if (plug.target === 'strip') { const [x, y] = f.proj(...f.STRIP); return { kind: 'drag', key: st.entryKey, t: abs([x, y]) }; }
          const ports = f.ports().filter((p) => p.type === plug.type && !Object.values(f.d.plugs).includes(p.key) && (st.id !== 'video' || p.owner === (v.b.placed.gpu ? 'gpu' : 'mb')));
          const [x, y, w, h] = f.rearRect(ports[0]);
          return { kind: 'drag', key: st.entryKey, t: abs([x + w / 2, y + h / 2]) };
        }
        if (st.kind === 'switch') { const si = f.si, S = f.SWITCH; return { kind: f.era.at ? 'power' : 'click', t: abs([f.insetX + (S.x + S.w / 2) * si, f.insetY + (S.y + S.h / 2) * si]) }; }
        if (st.kind === 'power') return { kind: 'power', t: abs(f.powerButton()) };
      }
      return { kind: 'okand', st: JSON.stringify(st) };
    });
  for (let step = 0; step < 120; step++) {
    const s = await steg();
    spar.push(s.kind + (s.key ? ':' + s.key : ''));
    if (s.kind === 'none' || s.kind === 'okand') throw new Error('bygget fastnade: ' + JSON.stringify(s));
    if (s.kind === 'drag') await drag(s.key);
    else if (s.kind === 'click') { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(90); }
    else if (s.kind === 'stand') { if (stopp === 'klar') return; await page.click('#build-boot'); await page.waitForTimeout(500); }
    else if (s.kind === 'power') { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(vanta); return; }
  }
  throw new Error('bygget blev inte klart: ' + spar.slice(-8).join(' '));
}

// stänger rutor som spelet ställt i kö (galan, nytt år, karriären)
const tyst = async (page) => {
  await page.evaluate(() => { PV.KUI.tomKo?.(); });
  for (let i = 0; i < 5; i++) { if (!(await page.$('#modal:not(.hidden)'))) break; await page.keyboard.press('Escape'); await page.waitForTimeout(120); await page.evaluate(() => { PV.KUI.tomKo?.(); }); }
};
const SCENER = [
  {
    id: 'butik', ar: 1991,
    async fore(page) {
      await page.evaluate(async () => {
        const g = PV.game, S = await import('./js/core/staff.js'), F = g.shop.fit, { SLOT_SIZES } = await import('./js/core/floor-plans.js');
        g.tutorialStep = 99; g.money = 900000; for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
        g.xp = (1997 - 1991) * 30 + 12; g.stats.served = 260; g.stats.stars = 600;
        for (let n = 2; n <= 6; n++) g.fit.items['lokal' + n] = 1;
        g.career.mark = { lokal: 6, niva: 6, passed: 3 };
        g.emit('fit');
        for (let i = 0; i < SLOT_SIZES.length; i++) {
          if (g.fit.slots[i]) continue;
          const opts = F.optionsFor(g.fit, i, SLOT_SIZES[i], g.year);
          if (!opts.length) continue;
          const pref = [i === 6 ? 'unit:spelhylla' : null, i === 3 ? 'unit:fardig' : null].filter(Boolean);   // ingen TV-hörna (konsolskyltarna)
          const small = SLOT_SIZES[i] === 'small' ? opts[(i * 7) % opts.length] : null;
          const o = opts.find((x) => pref.includes(x.id)) || small || opts.find((x) => x.kind === 'cat') || opts[0];
          if (o) g.buySlot(i, o.id);
        }
        // konsolerna ställs inte ut: skyltarna under dem visar korta riktiga namn (NES, XBOX …)
        for (const p of g.shop.onSale(g.year)) if (g.canSell(p) && !/konsol|console/.test(p.cat) && Math.random() < 0.7) { g.stock[p.id] = 3; g.shown[p.id] = 3; }
        for (const r of ['tekniker', 'saljare', 'saljare', 'tekniker']) { const s = { ...S.makeCandidate(g, r), level: 2 }; g.staff.push(s); }
        g.emit('fit'); g.emit('change');
      });
      await page.waitForTimeout(800);
      await page.evaluate(() => { const g = PV.game; for (const n of ['Lisa', 'Ahmed', 'Kalle', 'Mia', 'Erik', 'Sara']) { let o; for (let i = 0; i < 50; i++) { o = g.shop.generateOrder(g, [n]); if (o && !o.product && !o.consoleRepair) break; } const c = g.spawn(o); c.phase = 'arriving'; c.patience = 9999; } });   // bara datorkunder (konsolskyltarna har riktiga korta namn)
      await page.waitForTimeout(3500);
      await tyst(page);
      // två beställningar som personalen jobbar med (korten till vänster), resten står i kön och tittar i montrarna
      await page.evaluate(() => { const g = PV.game; for (const c of g.queue().filter((c) => c.phase === 'queue').slice(0, 2)) g.accept(c); g.emit('change'); });
      await page.waitForTimeout(3500);
      await tyst(page);
    },
  },
  {
    id: 'bygg', ar: 2021,
    async fore(page) {
      await page.evaluate(() => { PV.game.xp = 2 * 30 + 5; });
      await nyBestallning(page, 'Alex');
      await bygg(page, 'klar');
      await page.waitForTimeout(600);
    },
  },
  {
    id: 'skrivbord', ar: 1999,
    async fore(page) {
      await nyBestallning(page, 'Jonna');
      await bygg(page, 'post', +opt('post', 1500));
    },
  },
  {
    id: 'konsol', ar: 2008,
    async fore(page) {
      await page.evaluate(() => {
        const g = PV.game; g.tutorialStep = 99; g.money = 90000; g.stats.served = 40; g.spawnTimer = 9999;
        for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
        for (const k of ['konsolbank', 'torx', 'gamebit', 'multimeter', 'lodstation', 'lupp']) g.fit.items[k] = 1;
        const o = g.shop.consoleRepairOrder(g, ['Lisa'], { console: 'xbox360', fault: 'rrod', level: 5 });
        for (const id of Object.keys(g.shop.part)) if (/^rd-/.test(id)) g.stock[id] = (g.stock[id] || 0) + 1;
        const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0'; c.patience = 9999; g.emit('change');
      });
      await page.waitForTimeout(500);
      await tyst(page);
      await page.evaluate(() => PV.floor.onCustomerClick(PV.game.queue()[0]));
      await page.waitForSelector('#modal [data-btn="accept"]', { timeout: 5000 });
      await page.click('#modal [data-btn="accept"]');
      await page.waitForTimeout(500);
      await page.evaluate(() => PV.openBuild(PV.game.orders[0]));
      await page.waitForTimeout(500);
      if (await page.$('#modal .dlg [data-btn="help"]')) { await page.click('#modal .dlg [data-btn="help"]'); await page.waitForTimeout(500); }
      const p = await page.evaluate(() => { const f = PV.build.finale, r = PV.build.canvas.getBoundingClientRect(), q = f.where('power'); const [x, y] = f.screenOf(q[0], q[1]); return { x: r.left + x, y: r.top + y }; });
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(2200);
      // skruva loss, lyft locket och mät på felet (som tools/konsolrep-flow.mjs)
      const at = (w) => page.evaluate((w) => { const f = PV.build.finale, r = PV.build.canvas.getBoundingClientRect(), q = f.where(w); const [x, y] = f.screenOf(q[0], q[1]); return { x: r.left + x, y: r.top + y }; }, w);
      const klick = async (w) => { const q = await at(w); await page.mouse.click(q.x, q.y); await page.waitForTimeout(140); };
      const lada = async (key) => {
        const i = await page.evaluate((k) => PV.build.trayEntries().map((e) => e.key).indexOf(k), key);
        if (i < 0) throw new Error(key + ' finns inte i lådan');
        const el = (await page.$$('#build-tray .tray-item'))[i];
        await el.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' })); await page.waitForTimeout(120);
        const b = await el.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(140);
      };
      const skruv = 'tool:' + await page.evaluate(() => PV.build.finale.screwType), n = await page.evaluate(() => PV.build.b.kon.screws.length);
      await lada(skruv); for (let i = 0; i < n; i++) await klick('screw:' + i); await lada(skruv);
      await klick('body');
      const fel = await page.evaluate(() => { const f = PV.build.finale.fault; return { spot: f.spot, tool: f.tool }; });
      await lada('look:' + fel.tool); await klick(fel.spot);
      await page.waitForTimeout(600);
    },
  },
  {
    id: 'karriar', ar: 1991,
    async fore(page, { enhet }) {
      await page.evaluate(async () => {
        const g = PV.game; g.tutorialStep = 99; g.money = 260000; g.spawnTimer = 9999;
        for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
        g.xp = (1997 - 1991) * 30 + 17; g.stats.served = 180; g.stats.stars = 420;
        for (let n = 2; n <= 4; n++) g.fit.items['lokal' + n] = 1;
        g.emit('fit'); g.emit('change');
      });
      await page.waitForTimeout(800);
      await tyst(page);
      await page.evaluate((flik) => PV.KUI.openKarriar(PV.game, flik), opt('kflik', 'tid'));
      await page.waitForTimeout(700);
      // telefonen: rulla ner till tidslinjen (målet och flikarna tar annars hela höjden); plattan visar allt
      if (enhet === 'iphone') await page.evaluate(() => document.querySelector('#modal .kar-pane')?.scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(300);
    },
  },
  {
    id: 'staden', ar: 1999,
    async fore(page) {
      await page.evaluate(async () => {
        const g = PV.game, S = await import('./js/core/staff.js'); g.tutorialStep = 99; g.money = 1400000; g.spawnTimer = 9999;
        for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
        g.xp = (2004 - 1999) * 30 + 10; g.stats.served = 520; g.stats.stars = 1500;
        for (let n = 2; n <= 6; n++) g.fit.items['lokal' + n] = 1;
        for (const r of ['tekniker', 'saljare', 'saljare', 'tekniker', 'saljare']) g.staff.push({ ...S.makeCandidate(g, r), level: 3 });
        g.emit('fit'); g.emit('change');
      });
      // låt staden räkna några år (konkurrenterna växer, lägger ner och du klättrar)
      await page.evaluate(async () => { const R = await import('./js/core/rival.js'), g = PV.game; for (let i = 0; i < 600; i++) R.tickCity(g, 1); });
      await page.waitForTimeout(600);
      await tyst(page);
      await page.evaluate(async () => { const U = await import('./js/core/ui-staden.js'); U.openCity(PV.game); });
      await page.waitForTimeout(700);
    },
  },
  // ---- scenerna nedan finns bara i PPO-testet (ppo: true → app/store/skarmbilder/<språk>/ppo-<enhet>-<id>.png)
  {
    id: 'framtid', ar: 2027, ppo: true,
    async fore(page) {
      await page.evaluate(async () => {
        const g = PV.game, S = await import('./js/core/staff.js'), F = g.shop.fit, { SLOT_SIZES } = await import('./js/core/floor-plans.js');
        g.tutorialStep = 99; g.money = 2400000; g.spawnTimer = 9999;
        for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
        g.xp = (2034 - 2027) * 30 + 12; g.stats.served = 900; g.stats.stars = 2400;
        for (let n = 2; n <= 6; n++) g.fit.items['lokal' + n] = 1;
        g.career.mark = { lokal: 6, niva: 6, passed: 3 };
        g.fit.items.holoskylt = 1;
        g.emit('fit');
        for (let i = 0; i < SLOT_SIZES.length; i++) {
          if (g.fit.slots[i]) continue;
          const opts = F.optionsFor(g.fit, i, SLOT_SIZES[i], g.year);
          if (!opts.length) continue;
          const pref = [i === 3 ? 'unit:fardig' : null].filter(Boolean);
          const small = SLOT_SIZES[i] === 'small' ? opts[(i * 7) % opts.length] : null;
          const o = opts.find((x) => pref.includes(x.id)) || small || opts.find((x) => x.kind === 'cat') || opts[0];
          if (o) g.buySlot(i, o.id);
        }
        for (const p of g.shop.onSale(g.year)) if (g.canSell(p) && !/konsol|console/.test(p.cat) && Math.random() < 0.7) { g.stock[p.id] = 3; g.shown[p.id] = 3; }
        // robotkollegorna (E2) och två människor
        g.staffing && (g.staffing.cands = []);
        for (const c of S.candidatesFor(g).filter((x) => x.robot)) S.hire(g, c.id);
        for (const r of ['saljare', 'tekniker']) g.staff.push({ ...S.makeCandidate(g, r), level: 3 });
        g.emit('fit'); g.emit('change');
      });
      await page.waitForTimeout(800);
      await page.evaluate(() => { const g = PV.game; for (const n of ['Lisa', 'Ahmed', 'Kalle', 'Mia', 'Erik', 'Sara']) { let o; for (let i = 0; i < 50; i++) { o = g.shop.generateOrder(g, [n]); if (o && !o.product && !o.consoleRepair) break; } const c = g.spawn(o); c.phase = 'arriving'; c.patience = 9999; } });
      await page.waitForTimeout(3500);
      await tyst(page);
      await page.evaluate(() => { const g = PV.game; for (const c of g.queue().filter((c) => c.phase === 'queue').slice(0, 2)) g.accept(c); g.emit('change'); });
      await page.waitForTimeout(3500);
      await tyst(page);
    },
  },
  {
    id: 'samling', ar: 2027, ppo: true,
    async fore(page, { enhet }) {
      await page.evaluate(() => {
        const g = PV.game; g.tutorialStep = 99; g.stats.served = 300; g.xp = (2033 - 2027) * 30 + 8; g.money = 900000; g.spawnTimer = 9999;
        for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
        for (let n = 2; n <= 4; n++) g.fit.items['lokal' + n] = 1;
        const f = g.career.fram ||= { prot: {}, klar: 0 }; f.prot ||= {};
        for (const id of ['p27', 'p28', 'p29', 'p30', 'p31', 'robot', 'kap30', 'p32', 'p33']) f.prot[id] = 2033;
        g.emit('fit'); g.emit('change');
      });
      await page.waitForTimeout(800);
      await tyst(page);
      await page.evaluate(() => PV.KUI.openKarriar(PV.game, 'samling'));
      await page.waitForTimeout(700);
      if (enhet === 'iphone') await page.evaluate(() => document.querySelector('#modal .kar-pane')?.scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(300);
    },
  },
];


// ---------- PNG utan alfa ----------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(typ, data) { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(typ), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); }
function pngRGB(w, h, rgb) {
  const rad = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { rad[y * (w * 3 + 1)] = 0; rgb.copy(rad, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rad, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- server: / = app/www, /__ram/ = ramsidan, /__ra/ = råbilderna ----------
const TYPER = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const srv = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u === '/__ram.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"></body>'); }
  let bas = WWW;
  if (u.startsWith('/__ra/')) { bas = RA; u = u.slice(5); }
  if (u.endsWith('/')) u += 'index.html';
  const fil = path.join(bas, u);
  if (!fil.startsWith(bas) || !fs.existsSync(fil) || fs.statSync(fil).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPER[path.extname(fil)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(fil).pipe(res);
});

if (!BARA_RAM && !args.includes("--byggd")) console.log(execFileSync(process.execPath, [path.join(APP, "build.mjs")], { encoding: 'utf8' }).trim().split('\n').at(-1));
await new Promise((r, j) => { srv.once('error', j); srv.listen(PORT, '127.0.0.1', r); });
const BAS = `http://127.0.0.1:${PORT}`;
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const browser = await chromium.launch();

let fel = 0;
const valda = SCENER.map((s, i) => ({ ...s, nr: i + 1 })).filter((s) => BARA ? BARA.includes(s.id) : args.includes('--ppo') ? s.ppo : !s.ppo);

// ---------- 1. fota ----------
if (!BARA_RAM) for (const sprak of SPRAK) for (const [enhet, E] of Object.entries(ENHETER)) {
  if (ENHET !== 'alla' && ENHET !== enhet) continue;
  fs.mkdirSync(path.join(RA, sprak), { recursive: true });
  for (const S of valda) {
    const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dsf, hasTouch: true, isMobile: enhet === 'iphone' });
    // samma slump varje gång (samma kunder, delar och personal på båda språken och enheterna)
    await ctx.addInitScript((fro) => { let a = fro >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, S.fro ?? 7);
    await ctx.addInitScript(() => {
      if (!sessionStorage.getItem('skarmbild')) { sessionStorage.setItem('skarmbild', '1'); localStorage.clear(); localStorage.setItem('pixelverkstan_app_startad', '1'); }
      Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => true });
    });
    await ctx.route('https://**/*', (r) => r.abort());   // inget går ut på nätet (statistik, kompisservern, uppdateringar)
    const page = await ctx.newPage();
    const sidfel = [];
    page.on('pageerror', (e) => sidfel.push(String(e.message || e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) sidfel.push(m.text()); });
    await page.goto(`${BAS}/index.html?startar=alla${sprak === 'sv' ? '' : '&lang=' + sprak}`);
    await page.waitForSelector('#a-ar', { timeout: 30000 });
    await page.click('#a-ar');
    await page.click(`[data-year="${S.ar}"]`);
    await page.waitForFunction(() => window.PV?.game && document.querySelector('#hud .btn'), null, { timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector('#toasts')?.innerText.includes('…'), null, { timeout: 30000 }).catch(() => {});
    await page.addStyleTag({ content: '#toasts{display:none!important} .kar-konfetti{display:none!important} #orders .ocard:not(:has(.btn)){display:none!important}' });
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(60); }
    try { await S.fore(page, { enhet, sprak }); } catch (e) { sidfel.push('scenen: ' + String(e.stack || e)); }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const fil = path.join(RA, sprak, `${enhet}-${S.nr}-${S.id}.png`);
    await page.screenshot({ path: fil });
    if (sidfel.length) fel++;
    console.log(`${sidfel.length ? '✗' : '✓'} foto ${sprak} ${enhet} ${S.nr} ${S.id}${sidfel.length ? '\n   ' + sidfel.slice(0, 4).join('\n   ') : ''}`);
    await ctx.close();
  }
}

// ---------- 2. ramar: natthimmel i stora pixlar, rubriken i spelets pixeltypsnitt överst och spelbilden under ----------
const LAYOUT = {
  iphone: { band: 0.2, sida: 70, botten: 46, maxK: 13, P: 12 },
  ipad: { band: 0.16, sida: 90, botten: 70, maxK: 16, P: 16 },
};
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.log('sidfel i ramen:', e.message); fel++; });
  await page.goto(`${BAS}/__ram.html`);
  for (const sprak of SPRAK) for (const [enhet, E] of Object.entries(ENHETER)) {
    if (ENHET !== 'alla' && ENHET !== enhet) continue;
    fs.mkdirSync(path.join(UT, sprak), { recursive: true });
    // samma rubrikstorlek på alla bilder i setet: den största som ryms för den längsta rubriken
    const maxK = await page.evaluate(async ({ E, L, rubriker }) => {
      const FP = await import('/js/core/floor-pix.js'), bandH = Math.round(E.H * L.band), R = Math.max(6, Math.round(E.W / 300));
      const maxW = E.W - 2 * L.sida, plats = bandH - 8 * R;
      return Math.min(L.maxK, ...rubriker.map((r) => Math.floor(Math.min(maxW / FP.textW(FP.BIG, r, 1), plats * 0.82 / (FP.BIG.h + 4)))));
    }, { E, L: LAYOUT[enhet], rubriker: SCENER.filter((S) => !S.ppo).map((S) => RUBRIKER[S.id][sprak] || RUBRIKER[S.id].en) });
    for (const S of valda) {
      const ra = `${enhet}-${S.nr}-${S.id}.png`;
      if (!fs.existsSync(path.join(RA, sprak, ra))) { console.log(`✗ saknar råbilden ${sprak}/${ra}`); fel++; continue; }
      const r = await page.evaluate(async ({ E, L, rubrik, src }) => {
        const FP = await import('/js/core/floor-pix.js');
        const im = await new Promise((ok, nej) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nej; i.src = src; });
        const c = document.createElement('canvas'); c.width = E.W; c.height = E.H;
        const x = c.getContext('2d');
        // bakgrund: natthimmel (ditherad övergång) med stjärnor, som spelets stad
        const P = L.P, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
        const F = [[60, 36, 80], [88, 46, 92], [128, 58, 100], [176, 84, 96], [232, 136, 92]];   // skymningen på startskärmen
        for (let py = 0; py < E.H; py += P) for (let px = 0; px < E.W; px += P) {
          const t = py / E.H, by = (BAY[(((py / P) & 3) << 2) | ((px / P) & 3)] + 0.5) / 16;
          x.fillStyle = `rgb(${F[Math.min(4, Math.floor(t * 4 + by * 0.9))]})`; x.fillRect(px, py, P, P);
        }
        let s = 11; const slump = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
        for (let n = 0; n < 90; n++) { const sx = Math.floor(slump() * E.W / P) * P, sy = Math.floor(slump() * E.H / P) * P; x.fillStyle = slump() > 0.7 ? '#fff0c8' : '#d8b0d8'; x.fillRect(sx, sy, P / 2, P / 2); }
        // spelbilden: så stor som får plats under rubriken, med pixelram och skugga
        const bandH = Math.round(E.H * L.band), ytaH = E.H - bandH - L.botten, ytaW = E.W - 2 * L.sida;
        const sk = Math.min(ytaH / im.height, ytaW / im.width), bw = Math.round(im.width * sk), bh = Math.round(im.height * sk);
        const bx = Math.round((E.W - bw) / 2), by = bandH + Math.round((ytaH - bh) / 2);
        const R = Math.max(6, Math.round(E.W / 300));
        x.fillStyle = '#2c1434'; x.fillRect(bx + 3 * R, by + 3 * R, bw, bh);
        x.fillStyle = '#5c3228'; x.fillRect(bx - 2 * R, by - 2 * R, bw + 4 * R, bh + 4 * R);
        x.fillStyle = '#e0a468'; x.fillRect(bx - 1.6 * R, by - 1.6 * R, bw + 3.2 * R, bh + 3.2 * R);
        x.fillStyle = '#5c3228'; x.fillRect(bx - R / 2, by - R / 2, bw + R, bh + R);
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
        x.drawImage(im, bx, by, bw, bh);
        // markisens rand under rubriken
        for (let k = 0, w = 6 * R; k * w < E.W; k++) { x.fillStyle = k % 2 ? '#fff8ec' : '#dc4840'; x.fillRect(k * w, by - 7 * R, w, 3 * R); x.fillStyle = k % 2 ? '#d8bc98' : '#982c38'; x.fillRect(k * w, by - 4 * R, w, R); }
        // rubriken: största heltalsskala som ryms på en rad (annars två), i guld med magenta skugga
        const textBild = (str, farg) => {
          const w = Math.max(1, FP.textW(FP.BIG, str, 1)), h = FP.BIG.h + 4;
          const t = document.createElement('canvas'); t.width = w; t.height = h + 3; const tx = t.getContext('2d'); tx.fillStyle = farg;
          FP.eachTextPixel(FP.BIG, str, 0, 3, 1, (px, py) => tx.fillRect(px, py, 1, 1));
          return t;
        };
        const plats = by - 2 * R - 6 * R, maxW = E.W - 2 * L.sida;
        let bast = null;
        for (let K = L.maxK; K >= 4 && !bast; K--) for (const n of [1, 2]) {
          const ord = rubrik.split(' '), rader = []; let rad = '';
          if (n === 1) rader.push(rubrik);
          else { const mitt = Math.ceil(ord.length / 2); rader.push(ord.slice(0, mitt).join(' '), ord.slice(mitt).join(' ')); }
          const radH = (FP.BIG.h + 4) * K;
          if (rader.every((r) => FP.textW(FP.BIG, r, 1) * K <= maxW) && rader.length * radH <= plats * 0.82) { bast = { K, rader, radH }; break; }
        }
        if (!bast) return { fel: 'rubriken ryms inte: ' + rubrik };
        const { K, rader, radH } = bast;
        let ty = Math.round((plats - rader.length * radH) / 2) + 2 * K;
        x.imageSmoothingEnabled = false;
        for (const rd of rader) {
          const guld = textBild(rd, '#f8cc48'), skugga = textBild(rd, '#5c2030');
          const w = guld.width * K, tx0 = Math.round(E.W / 2 - w / 2);
          x.drawImage(skugga, tx0 + K, ty - 3 * K + K, w, guld.height * K);
          x.drawImage(guld, tx0, ty - 3 * K, w, guld.height * K);
          ty += radH;
        }
        // RGB utan alfa till Node
        const d = x.getImageData(0, 0, E.W, E.H).data, rgb = new Uint8Array(E.W * E.H * 3);
        for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { rgb[j] = d[i]; rgb[j + 1] = d[i + 1]; rgb[j + 2] = d[i + 2]; }
        let bin = ''; for (let i = 0; i < rgb.length; i += 0x8000) bin += String.fromCharCode.apply(null, rgb.subarray(i, i + 0x8000));
        return { b64: btoa(bin), K, rader: rader.length };
      }, { E, L: { ...LAYOUT[enhet], maxK: Math.max(4, maxK) }, rubrik: RUBRIKER[S.id][sprak] || RUBRIKER[S.id].en, src: `/__ra/${sprak}/${ra}` });
      if (r.fel) { console.log(`✗ ram ${sprak} ${enhet} ${S.nr}: ${r.fel}`); fel++; continue; }
      const fil = path.join(UT, sprak, S.ppo ? `ppo-${enhet}-${S.id}.png` : `${enhet}-${S.nr}.png`);
      fs.writeFileSync(fil, pngRGB(E.W, E.H, Buffer.from(r.b64, 'base64')));
      console.log(`✓ ram ${sprak} ${enhet} ${S.nr} ${S.id}: rubrik K ${r.K}, ${r.rader} rad${r.rader > 1 ? 'er' : ''} → ${path.relative(ROOT, fil)}`);
    }
  }
  await page.close();
}

await browser.close(); srv.close();
console.log(`${fel ? '✗' : '✓'} klart${fel ? ` – ${fel} med fel` : ''}`);
process.exit(fel ? 1 : 0);

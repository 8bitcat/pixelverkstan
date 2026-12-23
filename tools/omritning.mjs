// Före- och efterbilder till omritningen: varje scen och skärm i telefonens mått.
//   node tools/omritning.mjs <mappen app/www> <fore|efter> [scen,scen|-]     VP=874x402x3 ändrar måttet
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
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
      await bygg(page, 'post', 1500);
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
      await page.evaluate((flik) => PV.KUI.openKarriar(PV.game, flik), 'tid');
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



const mata = async (page) => page.evaluate(() => { const g = PV.game; g.tutorialStep = 99; g.money = 900000; g.spawnTimer = 9999; for (const e of g.shop.events.EVENTS) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id); g.emit('change'); });
const lokal = (ar, L, n = 0) => async (page) => {
  await mata(page);
  await page.evaluate(async ([L, n]) => {
    const g = PV.game, S = await import('./js/core/staff.js'), F = g.shop.fit, { SLOT_SIZES } = await import('./js/core/floor-plans.js');
    for (let i = 2; i <= L; i++) g.fit.items['lokal' + i] = 1;
    g.emit('fit');
    for (let i = 0; i < SLOT_SIZES.length; i++) {
      if (g.fit.slots[i]) continue;
      const opts = F.optionsFor(g.fit, i, SLOT_SIZES[i], g.year); if (!opts.length) continue;
      const o = opts[(i * 7 + n) % opts.length]; try { g.buySlot(i, o.id); } catch {}
    }
    for (const p of g.shop.onSale(g.year)) if (g.canSell(p) && Math.random() < 0.7) { g.stock[p.id] = 3; g.shown[p.id] = 3; }
    if (L > 1) for (const r of ['tekniker', 'saljare']) g.staff.push({ ...S.makeCandidate(g, r), level: 2 });
    g.emit('fit'); g.emit('change');
  }, [L, n]);
  await page.waitForTimeout(500);
  await page.evaluate(() => { const g = PV.game; for (const n of ['Lisa', 'Ahmed', 'Kalle', 'Mia', 'Erik']) { const o = g.shop.generateOrder(g, [n]); if (!o) continue; const c = g.spawn(o); c.phase = 'arriving'; c.patience = 9999; } });
  await page.waitForTimeout(5500); await tyst(page);
};
const knapp = (sel, ar) => async (page) => { await lokal(ar, 3)(page); await page.evaluate((s) => document.querySelector(s)?.click(), sel); await page.waitForTimeout(900); };
const app = (sel) => async (page) => { await mata(page); await tyst(page); await page.evaluate(() => document.querySelector('[data-h="menu"]').click()); await page.waitForSelector('#a-spela'); await page.waitForTimeout(500); if (sel) { await page.evaluate((s) => document.querySelector(s)?.click(), sel); await page.waitForTimeout(900); } };
SCENER.push(
  { id: 'forsta', ar: 1983, async fore(page) { await page.waitForTimeout(2500); } },
  { id: 'kallare', ar: 1983, fore: lokal(1983, 1) }, { id: 'gatuplan', ar: 1991, fore: lokal(1991, 2) },
  { id: 'kvarter', ar: 1999, fore: lokal(1999, 3) }, { id: 'horn', ar: 2008, fore: lokal(2008, 4, 3) }, { id: 'datorhus', ar: 2021, fore: lokal(2021, 5, 1) },
  { id: 'start', ar: 1983, fore: app() }, { id: 'extra', ar: 1983, fore: app('#a-extra') }, { id: 'inst', ar: 1983, fore: app('#a-inst') }, { id: 'utmaningar', ar: 1983, fore: app('#a-utm') },
  ...['shop', 'stock', 'fit', 'staff', 'models', 'news', 'karriar', 'city'].map((k) => ({ id: 'hud-' + k, ar: 1999, fore: knapp(`[data-h="${k}"]`, 1999) })),
  { id: 'bygg83', ar: 1983, async fore(page) { await nyBestallning(page, 'Jonna'); await bygg(page, 'klar'); await page.waitForTimeout(500); } },
  { id: 'bygg99', ar: 1999, async fore(page) { await nyBestallning(page, 'Jonna'); await bygg(page, 'klar'); await page.waitForTimeout(500); } },
  { id: 'skriv83', ar: 1983, async fore(page) { await nyBestallning(page, 'Jonna'); await bygg(page, 'post', 6000); } },
  { id: 'skriv21', ar: 2021, async fore(page) { await nyBestallning(page, 'Alex'); await bygg(page, 'post', 6000); } },
  { id: 'kund', ar: 1991, async fore(page) { await lokal(1991, 2)(page); await page.evaluate(() => PV.floor.onCustomerClick(PV.game.queue()[0])); await page.waitForTimeout(700); } },
  { id: 'arkad', ar: 1991, async fore(page) { await lokal(1991, 5)(page); await page.evaluate(() => document.querySelector('[data-h="arcade"]')?.click()); await page.waitForTimeout(1500); } },
);

const args = process.argv.slice(2), BAS = args[0], SUFF = args[1], BARA = args[2] && args[2] !== '-' ? args[2].split(',') : null;
const [W, H, D] = (process.env.VP || '844x390x2').split('x').map(Number);
const OUT = process.env.UT || 'tools/out/omritning'; fs.mkdirSync(OUT, { recursive: true });
// browser.close() tar en minut på den här datorn: egen server som avslutas med taskkill på sin egen pid
const server = await chromium.launchServer({ args: ['--use-angle=d3d11'] });
const browser = await chromium.connect(server.wsEndpoint());
const valda = SCENER.filter((s) => !BARA || BARA.includes(s.id));
let fel = 0;
const kor = async (sc) => {
  const t0 = Date.now();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: D, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => {
    let s = 20261222; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const S = 'io.eightbitcat.computerstoretycoon.'; window.__test = { las: false, priser: { [S + 'proffsverkstad']: '39,00 kr', [S + 'allastartar']: '39,00 kr', [S + 'supporter']: '49,00 kr', [S + 'startkapital.liten']: '29,00 kr', [S + 'startkapital.stor']: '99,00 kr', [S + 'startpaket']: '49,00 kr' } };
  });
  const page = await ctx.newPage(); const konsol = [];
  page.on('pageerror', (e) => konsol.push(e.message));
  // filerna läses direkt från disken (BAS = mappen app/www) – ingen server, inget nät
  await ctx.route('**/*', async (r) => {
    const u = new URL(r.request().url()); if (u.hostname !== 'spel.test') return r.abort();
    const f = path.join(BAS, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: TYP[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  try {
    if (sc.id !== 'forsta') await page.addInitScript(() => localStorage.setItem('pixelverkstan_app_startad', '1'));
    await page.goto(`http://spel.test/index.html?applage=app&startar=alla`, { waitUntil: 'domcontentloaded' });
    if (sc.id !== 'forsta') { await page.waitForSelector('#a-ar', { timeout: 30000 }); await page.click('#a-ar'); await page.click(`[data-year="${sc.ar}"]`); }
    await page.waitForFunction(() => window.PV?.game && document.querySelector('#hud .btn'), null, { timeout: 30000 });
    await page.waitForTimeout(600);
    if (sc.id !== 'forsta') await tyst(page);
    await sc.fore(page, { enhet: 'iphone' });
  } catch (e) { fel++; console.log('FEL ' + sc.id + ' ' + e.message.split('\n')[0]); }
  await page.screenshot({ path: `${OUT}/${sc.id}-${SUFF}.png` });
  if (konsol.length) { fel++; console.log('KONSOL ' + sc.id + ' ' + konsol.slice(0, 2).join(' | ')); }
  await ctx.close(); console.log(sc.id, ((Date.now() - t0) / 1000).toFixed(1) + " s");
};
const ko = [...valda]; await Promise.all(Array.from({ length: Math.min(5, ko.length) }, async () => { while (ko.length) await kor(ko.shift()); }));
console.log(valda.length + ' scener, fel: ' + fel);
try { execFileSync('taskkill', ['/F', '/T', '/PID', String(server.process().pid)], { stdio: 'ignore' }); } catch { /* redan avslutad */ }
process.exit(fel ? 1 : 0);

// Spelar en hel beställning via riktiga klick/drag: montering, skruvar, kablar,
// skrivbord, inkoppling, start, leverans och betalning. node tools/e2e.mjs [prefix] [bredd] [höjd]
// PV_URL=http://127.0.0.1:<port>/index.html (porten, och gärna ?lang=en eller ?applage=app) · PV_LANG=en lägger till ?lang=en.
// Knapparna hittas via data-btn (språkoberoende), så testet går på svenska och engelska.
import { createRequire } from "module";
const require = createRequire("D:/Qisy/QISYFrontend/QISYFrontend-1/package.json");
const { chromium } = require("playwright");
const OUT = "D:/GamesProjects/pixelverkstan/tools/out/";
const [prefix = "e", W = "1400", H = "860"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: +W, height: +H } });
const errors = [];
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}\n${e.stack}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const url = new URL(process.env.PV_URL || "http://localhost:8777/index.html");
url.searchParams.set("year", "2024");
if (process.env.PV_LANG) url.searchParams.set("lang", process.env.PV_LANG);
await page.goto(url.href);
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(500);
await page.click('[data-shop="dator"]'); await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(300);
// butiken börjar tom: lägg in startpaketet direkt
await page.evaluate(() => { const g = PV.game; for (const [id, n] of g.shop.starterKit(g)) { g.stock[id] = (g.stock[id] || 0) + n; g.shown[id] = (g.shown[id] || 0) + n; } g.emit('change'); });
// vänta på första kunden och klicka på den i butiken
for (let i = 0; i < 80; i++) { if (await page.evaluate(() => { const c = PV.game.queue()[0]; return c && c.phase === 'queue' && !c.moving; })) break; await page.waitForTimeout(250); }
const cpos = await page.evaluate(() => { const f = PV.floor, c = PV.game.queue()[0], r = f.canvas.getBoundingClientRect(); return { x: r.left + f.offX + c.x * f.scale, y: r.top + f.offY + (c.y - 12) * f.scale }; });
await page.mouse.click(cpos.x, cpos.y); await page.waitForTimeout(400);
await page.screenshot({ path: OUT + prefix + "a-order.png" });
await page.click('#modal [data-btn="accept"]'); await page.waitForTimeout(500);

const box = async (key) => { const els = await page.$$('.tray-item'); const keys = await page.evaluate(() => PV.build.trayEntries().map((e) => e.key)); const i = keys.indexOf(key); return i >= 0 ? await els[i].boundingBox() : null; };
async function drag(key, t) {
  const b = await box(key);
  if (!b) throw new Error("hittar inte " + key);
  await page.mouse.move(b.x + b.width / 2, b.y + 30); await page.mouse.down();
  await page.mouse.move(b.x + 40, b.y - 40, { steps: 3 }); await page.mouse.move(t.x, t.y, { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(90);
}
let shots = 0;
for (let step = 0; step < 90; step++) {
  const s = await page.evaluate(() => {
    const v = PV.build, st = v.nextStep(), r = v.canvas.getBoundingClientRect();
    const abs = (p) => ({ x: r.left + p[0], y: r.top + p[1] });
    const P = (u, vv, z) => { const [x, y] = v.P.proj(u, vv, z); return abs([v.ox + x * v.s, v.oy + y * v.s]); };
    if (!st) return { kind: 'none', phase: v.phase, msg: v.msg?.html };
    if (v.phase === 'build') {
      if (st.kind === 'slot') { const [u0, u1, v0, v1, z] = v.L.SLOT[st.id].hl; return { kind: 'drag', key: st.entryKey, t: P((u0 + u1) / 2, (v0 + v1) / 2, z), label: st.label }; }
      if (st.kind === 'act') { const a = v.L.ACTION[st.id], done = v.L.actSet(v.b, a.id); const i = a.points.findIndex((_, j) => !done.has(j)); return { kind: 'click', t: P(...a.points[i]), label: st.label }; }
      if (st.kind === 'cable') { const c = v.L.CABLE[st.id]; const k = c.wants.find((w) => v.L.availablePorts(v.b).includes(w) && !v.L.portBusy(w, v.b)); return { kind: 'drag', key: st.entryKey, t: P(...v.L.portPos(k, v.b)), label: st.label }; }
      if (st.kind === 'stand') return { kind: 'stand' };
    } else {
      const f = v.finale;
      if (st.kind === 'plug') {
        const plug = f.PLUGS[st.id];
        if (plug.target === 'strip') { const [x, y] = f.proj(...f.STRIP); return { kind: 'drag', key: st.entryKey, t: abs([x, y]), label: st.id }; }
        const ports = f.ports().filter((p) => p.type === plug.type && !Object.values(f.d.plugs).includes(p.key) && (st.id !== 'video' || p.owner === (v.b.placed.gpu ? 'gpu' : 'mb')));
        const [x, y, w, h] = f.rearRect(ports[0]);
        return { kind: 'drag', key: st.entryKey, t: abs([x + w / 2, y + h / 2]), label: st.id };
      }
      if (st.kind === 'switch') { const si = f.si, S = f.SWITCH; return { kind: f.era.at ? 'power' : 'click', t: abs([f.insetX + (S.x + S.w / 2) * si, f.insetY + (S.y + S.h / 2) * si]), label: 'switch' }; }
      if (st.kind === 'power') return { kind: 'power', t: abs(f.powerButton()) };
    }
    return { kind: 'unknown', st };
  });
  if (s.kind === 'none' || s.kind === 'unknown') { console.log('slut:', JSON.stringify(s)); break; }
  if (s.kind === 'drag') await drag(s.key, s.t);
  else if (s.kind === 'click') { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(90); }
  else if (s.kind === 'stand') { await page.screenshot({ path: OUT + prefix + '1-built.png' }); await page.click('#build-boot'); await page.waitForTimeout(400); }
  else if (s.kind === 'power') {
    await page.screenshot({ path: OUT + prefix + '2-desk.png' });
    await page.mouse.click(s.t.x, s.t.y);
    await page.waitForTimeout(3000); await page.screenshot({ path: OUT + prefix + '3-post.png' });
    await page.waitForTimeout(4200); await page.screenshot({ path: OUT + prefix + '4-desktop.png' });
    break;
  }
  const err = await page.evaluate(() => PV.build.msg?.kind === 'err' ? PV.build.msg.html : null);
  if (err) console.log('FEL vid', s.label || s.kind, ':', err);
  if (step === 12 && !shots++) await page.screenshot({ path: OUT + prefix + '0-mid.png' });
}
const res = await page.evaluate(() => ({ msg: PV.build.msg?.html, errors: PV.build.b.errors, cables: [...PV.build.b.cables], phase: PV.build.phase }));
console.log(JSON.stringify(res));
const deliver = await page.$('[data-act="deliver"]');
await deliver.click(); await page.waitForTimeout(500);
await page.screenshot({ path: OUT + prefix + '5-result.png' });
const before = await page.evaluate(() => PV.game.money);
await page.click('#modal [data-btn="tillbutiken"]');
for (let i = 0; i < 80; i++) { if (await page.evaluate((b) => PV.game.money > b, before)) break; await page.waitForTimeout(250); }
await page.waitForTimeout(800);
await page.screenshot({ path: OUT + prefix + '6-paid.png' });
console.log('efter:', JSON.stringify(await page.evaluate(() => ({ money: PV.game.money, xp: PV.game.xp, step: PV.game.tutorialStep, served: PV.game.stats.served }))));
console.log(errors.join(String.fromCharCode(10)) || "inga fel");
await browser.close();

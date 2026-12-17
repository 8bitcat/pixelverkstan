// Felsökningsdisken i webbläsaren (shops/dator/faults.js, kind 'trasig'): för varje trasig del – minne, grafikkort,
// hårddisk, nätagg – tar man emot datorn, ser symptomet och pipkoden på bänken, öppnar datorn, tar ur den trasiga
// delen (den slängs), sätter i en ny ur lagret, kopplar om, startar och levererar. Kunden betalar för den nya delen.
// node tools/felsok.mjs [url]
import { createRequire } from "module";
import { fileURLToPath } from "url";
const require = createRequire("D:/Qisy/QISYFrontend/QISYFrontend-1/package.json");
const { chromium } = require("playwright");
const OUT = fileURLToPath(new URL("./out/", import.meta.url));
const URL0 = process.argv[2] || "http://localhost:8777/index.html";
const FALL = [
  { fault: "trasig_ram", year: 1999, slot: "ram", symptom: "långa pip", pip: 3 },
  { fault: "trasig_gpu", year: 2008, slot: "gpu", symptom: "ett långt och tre korta", pip: 4 },
  { fault: "trasig_disk", year: 1991, slot: "bay", symptom: "klickar", pip: 0 },
  { fault: "trasig_psu", year: 2016, slot: "psu", symptom: "inte ens fläkten", pip: 0 },
];
const browser = await chromium.launch();
const errors = [];
const ok = (c, m) => { console.log((c ? "OK   " : "FEL  ") + m); if (!c) errors.push(m); };

for (const F of FALL) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}\n${e.stack}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(URL0);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  await page.click('[data-shop="dator"]'); await page.click(`[data-year="${F.year}"]`);
  await page.waitForFunction(() => window.PV?.game, null, { timeout: 30000 }); await page.waitForTimeout(1000);
  // allt i lagret (en av varje), och en kund med just den trasiga delen
  const r0 = await page.evaluate((fault) => {
    const g = PV.game; g.tutorialStep = 99; g.money = 20000;
    Object.defineProperty(g, "careerRepairCap", { value: 9, configurable: true });   // alla svårighetsgrader (Verkstadsbrevet)
    for (const p of g.shop.parts) if (p.year <= g.year) g.stock[p.id] = 1;
    let o = null;
    for (let i = 0; i < 400 && !o; i++) { const t = g.shop.repairOrder(g, ["Samos"]); if (t && t.repair.fault === fault) o = t; }
    if (!o) return null;
    const c = g.spawn(o); c.phase = "queue"; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = "q0"; g.emit("change");
    return { title: o.title, msg: o.msg, fee: g.shop.feeFor(o) };
  }, F.fault);
  ok(!!r0, `${F.fault}: kund ${r0?.title} «${r0?.msg}»`);
  if (!r0) { await page.close(); continue; }
  await page.waitForTimeout(400);
  await page.evaluate(() => PV.floor.onCustomerClick(PV.game.queue()[0]));
  await page.waitForSelector(".dlg", { timeout: 5000 }); await page.waitForTimeout(200);
  await page.click('button:has-text("Ta emot jobbet")'); await page.waitForTimeout(400);
  await page.evaluate(() => PV.openBuild(PV.game.orders[0])); await page.waitForTimeout(500);
  const modeBtn = await page.$('button:has-text("Med hjälp")');
  if (modeBtn) { await modeBtn.click(); await page.waitForTimeout(400); }

  const box = async (key) => { const els = await page.$$(".tray-item"); const keys = await page.evaluate(() => PV.build.trayEntries().map((e) => e.key)); const i = keys.indexOf(key); return i >= 0 ? await els[i].boundingBox() : null; };
  async function drag(key, t) {
    const b = await box(key);
    if (!b) throw new Error("hittar inte " + key);
    await page.mouse.move(b.x + b.width / 2, b.y + 30); await page.mouse.down();
    await page.mouse.move(b.x + 40, b.y - 40, { steps: 3 }); await page.mouse.move(t.x, t.y, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(90);
  }
  const step = () => page.evaluate(() => {
    const v = PV.build, st = v.nextStep(), r = v.canvas.getBoundingClientRect();
    const abs = (p) => ({ x: r.left + p[0], y: r.top + p[1] });
    const P = (u, vv, z) => { const [x, y] = v.P.proj(u, vv, z); return abs([v.ox + x * v.s, v.oy + y * v.s]); };
    if (!st) return { kind: "none", phase: v.phase, msg: v.msg?.html };
    if (v.phase === "build") {
      if (st.kind === "slot") { const [u0, u1, v0, v1, z] = v.L.SLOT[st.id].hl; return { kind: "drag", key: st.entryKey, t: P((u0 + u1) / 2, (v0 + v1) / 2, z), label: st.label }; }
      if (st.kind === "act") { const a = v.L.ACTION[st.id], done = v.L.actSet(v.b, a.id); const i = a.points.findIndex((_, j) => !done.has(j)); return { kind: "click", t: P(...a.points[i]), label: st.label }; }
      if (st.kind === "cable") { const c = v.L.CABLE[st.id]; const k = c.wants.find((w) => v.L.availablePorts(v.b).includes(w) && !v.L.portBusy(w, v.b)); return { kind: "drag", key: st.entryKey, t: P(...v.L.portPos(k, v.b)), label: st.label }; }
      if (st.kind === "stand") return { kind: "stand" };
    } else {
      const f = v.finale;
      if (st.kind === "plug") {
        const plug = f.PLUGS[st.id];
        if (plug.target === "strip") { const [x, y] = f.proj(...f.STRIP); return { kind: "drag", key: st.entryKey, t: abs([x, y]), label: st.id }; }
        const ports = f.ports().filter((p) => p.type === plug.type && !Object.values(f.d.plugs).includes(p.key) && (st.id !== "video" || p.owner === (v.b.placed.gpu ? "gpu" : "mb")));
        if (!ports.length) return { kind: "unknown", st };
        const [x, y, w, h] = f.rearRect(ports[0]);
        return { kind: "drag", key: st.entryKey, t: abs([x + w / 2, y + h / 2]), label: st.id };
      }
      if (st.kind === "switch") { const si = f.si, S = f.SWITCH; return { kind: f.era.at ? "power" : "click", t: abs([f.insetX + (S.x + S.w / 2) * si, f.insetY + (S.y + S.h / 2) * si]), label: "switch" }; }
      if (st.kind === "power") return { kind: "power", t: abs(f.powerButton()) };
    }
    return { kind: "unknown", st };
  });
  // 1) koppla in och starta → symptomet (två försök, sedan visas orsaken)
  let symptom = null;
  for (let i = 0; i < 24 && !symptom; i++) {
    const s = await step();
    if (s.kind === "drag") await drag(s.key, s.t);
    else if (s.kind === "click") { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(90); }
    else if (s.kind === "power") {
      for (let k = 0; k < 2; k++) {
        await page.evaluate(() => { const f = PV.build.finale; if (f.era?.at && f.d.psuOn) { PV.build.op({ t: "psu", on: false }); PV.build.refresh(); } });
        const t = (await step()).t;
        await page.mouse.click(t.x, t.y);
        await page.waitForFunction(() => PV.build.finale.run?.done, null, { timeout: 15000 }); await page.waitForTimeout(300);
      }
      symptom = await page.evaluate(() => ({ kind: PV.build.finale.run?.kind, pip: PV.build.finale.run?.pip?.length || 0, msg: PV.build.msg?.html?.replace(/<[^>]+>/g, "") || "" }));
    } else { console.log("driver:", JSON.stringify(s)); break; }
  }
  await page.screenshot({ path: OUT + `felsok-${F.fault}-1-symptom.png` });
  ok(symptom && symptom.msg.includes(F.symptom) && symptom.pip === F.pip && /trasig/.test(symptom.msg), `${F.fault}: symptom ${symptom?.kind}, ${symptom?.pip} pip – ${symptom?.msg.slice(0, 120)}`);
  // 2) öppna datorn, ta ur den trasiga delen
  await page.click("#build-boot"); await page.waitForTimeout(400);
  const r1 = await page.evaluate((slot) => {
    const v = PV.build, gammal = v.b.placed[slot]?.id;
    v.remove(v.L.SLOT[slot]);
    const tray = v.partEntries().filter((e) => e.choice);
    return { gammal, ute: !v.b.placed[slot], slangd: !v.order.items.some((it) => it.part === gammal), val: tray.length, passar: tray.every((e) => v.L.canPlace(v.L.slotsFor(e.part).find((s) => s.id === slot) || v.L.SLOT[slot], e.part, v.b).ok), msg: v.msg?.html?.replace(/<[^>]+>/g, "") };
  }, F.slot);
  ok(r1.ute && r1.slangd && r1.val > 0 && r1.passar, `${F.fault}: trasig ${r1.gammal} slängd, ${r1.val} passande i lagret – «${r1.msg}»`);
  await page.screenshot({ path: OUT + `felsok-${F.fault}-2-oppen.png` });
  // 3) sätt i en ny och koppla om
  let fixed = false;
  for (let i = 0; i < 30; i++) {
    const s = await step();
    if (s.kind === "drag") await drag(s.key, s.t);
    else if (s.kind === "click") { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(90); }
    else if (s.kind === "stand") { await page.click("#build-boot"); await page.waitForTimeout(400); fixed = true; break; }
    else { console.log("driver:", JSON.stringify(s)); break; }
  }
  const ny = await page.evaluate((slot) => ({ id: PV.build.b.placed[slot]?.id, chosen: { ...PV.game.orders[0].chosen } }), F.slot);
  ok(fixed && ny.id && ny.id !== r1.gammal || (fixed && ny.id && Object.keys(ny.chosen).length), `${F.fault}: ny del ${ny.id} i, vald ur lagret ${JSON.stringify(ny.chosen)}`);
  // 4) starta → fungerar → leverera, och kunden betalar delen
  await page.evaluate(() => { const f = PV.build.finale; if (f.era?.at && f.d.psuOn) { PV.build.op({ t: "psu", on: false }); PV.build.refresh(); } });
  for (let i = 0; i < 8; i++) {
    const s = await step();
    if (s.kind === "drag") await drag(s.key, s.t);
    else if (s.kind === "click") { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(90); }
    else if (s.kind === "power") { await page.mouse.click(s.t.x, s.t.y); await page.waitForFunction(() => PV.build.finale.run?.done, null, { timeout: 15000 }); await page.waitForTimeout(300); break; }
    else { console.log("driver:", JSON.stringify(s)); break; }
  }
  const res = await page.evaluate(() => ({ kind: PV.build.finale.run?.kind, pris: PV.game.shop.priceFor(PV.game.orders[0], PV.game.orders[0].chosen) }));
  ok(res.kind === "ok" && res.pris > r0.fee, `${F.fault}: datorn fungerar, kunden betalar ${res.pris} kr (avgiften ${r0.fee} kr + delen)`);
  await page.screenshot({ path: OUT + `felsok-${F.fault}-3-fungerar.png` });
  await page.close();
}
console.log(errors.length ? "FEL:\n" + errors.join("\n") : "Inga fel.");
await browser.close();
process.exit(errors.length ? 1 : 0);

// Mobillayouten (core/mobil.js, css/mobil.css): butiken, grossisten, Karriären, bygget, skrivbordet och konsolbänken
// i fyra storlekar – iPhone 13 mini liggande 812×375, iPhone 844×390, iPad 1376×1032 och en dator 1400×860.
// På telefon kontrolleras att
//   - golvet tar minst 70 % av höjden och att HUD-kolumnerna inte ligger över det
//   - inga knappar ligger utanför skärmen eller i notchen (safe-area emuleras: 44 px på sidorna, 21 px nertill)
//   - knapparna är minst 44 px höga
//   - högst två besked (toasts) syns och att de inte täcker golvet eller arbetsytan (canvas)
//   - hjälpraden i bygget/konsolbänken ligger i toppraden och inte över arbetsytan
// På iPad och dator: HUD:en är en rad överst som förut, beskeden mitt i överkant.
// Skärmdumpar: tools/out/mobil-<storlek>-<vy>.png
//   node tools/mobil-layout.mjs [url=http://127.0.0.1:8791/index.html] [bara=mini,iphone,ipad,dator]
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/GamesProjects/pixelverkstan/tools/out/';
const URL = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8791/index.html';
const bara = (process.argv.find((a) => /^[a-z,]+$/.test(a)) || '').split(',').filter(Boolean);
const VIEWS = [
  { namn: 'mini', w: 812, h: 375, tel: true },
  { namn: 'iphone', w: 844, h: 390, tel: true },
  { namn: 'ipad', w: 1376, h: 1032 },
  { namn: 'dator', w: 1400, h: 860 },
].filter((v) => !bara.length || bara.includes(v.namn));
const SAFE = { left: 44, right: 44, bottom: 21, top: 0 };

let oks = 0, fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (v) oks++; else fel++; };
const browser = await chromium.launch();

for (const V of VIEWS) {
  console.log(`\n===== ${V.namn} ${V.w}×${V.h}`);
  const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: V.tel ? 2 : 1, hasTouch: !!V.tel, isMobile: !!V.tel });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route(/pixelverkstan\.8bitcat\.io/, (r) => r.abort());
  if (V.tel) {
    const cdp = await ctx.newCDPSession(page);
    try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: SAFE }); } catch (e) { console.log('(ingen safe-area-emulering: ' + e.message.split('\n')[0] + ')'); }
  }
  const skott = (vy) => page.screenshot({ path: `${OUT}mobil-${V.namn}-${vy}.png` });
  const app = URL + (URL.includes('?') ? '&' : '?') + 'applage=app';
  await page.goto(app);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(500);
  // som i appbygget (app/build.mjs): inget 3D-läge
  await page.addStyleTag({ content: '[data-h="view3d"], [data-q="view3d"] { display: none !important; }' });
  await page.click('#a-spela');
  await page.waitForFunction(() => window.PV?.game && document.body.dataset.screen === 'shop', null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => { for (let i = 0; i < 4 && !document.querySelector('#modal.hidden'); i++) document.querySelector('#modal [data-close], #modal .dlg-foot .btn')?.click(); });

  // ett spel en bit in: startpaketet framme, två beställningar, en kund i kön, Karriären och staden
  const st = await page.evaluate(() => {
    const g = PV.game;
    for (const [id, n] of g.shop.starterKit(g)) { g.stock[id] = (g.stock[id] || 0) + n; g.shown[id] = (g.shown[id] || 0) + n; }
    g.tutorialStep = 99; g.stats.served = 5; g.money = 48110;
    for (const e of g.shop.events?.EVENTS || []) if (!g.events.seen.includes(e.id)) g.events.seen.push(e.id);
    const kund = (namn) => {
      // en vanlig byggbeställning (inte färdig produkt, tjänst eller konsol) – slumpen får inte avgöra testet
      let o = null;
      for (let i = 0; i < 60; i++) { o = g.shop.generateOrder(g, [namn]); if (o && !o.product && !o.service && !o.consoleRepair && o.items?.some((it) => it.part)) break; }
      for (const it of o.items) if (it.part) { g.stock[it.part] = (g.stock[it.part] || 0) + 2; }
      const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0'; c.patience = c.patienceMax = 9999;
      return c;
    };
    const a = kund('Birgitta'); g.accept(a);
    const b = kund('Samos'); g.accept(b);
    kund('Lisa');
    g.emit('change');
    return { orders: g.orders.length, queue: g.queue().length };
  });
  ok(st.orders >= 1, `${V.namn}: spelet en bit in (${JSON.stringify(st)})`);
  await page.waitForTimeout(900);

  // ---------- butiken
  await page.evaluate(() => { for (const [t, k] of [['+34 040 kr (varav 300 kr dricks)', 'good'], ['Sälj för 3 000 kr – hämta i 🏆', 'good'], ['Birgitta tröttnade och gick!', 'bad']]) PV.game.emit('toast', { text: t, kind: k }); });
  await page.waitForTimeout(350);
  const butik = await page.evaluate(([W, H, S, tel]) => {
    const f = PV.floor, cr = f.canvas.getBoundingClientRect();
    const golv = { l: cr.left + f.offX, t: cr.top + f.offY, r: cr.left + f.offX + 512 * f.scale, b: cr.top + f.offY + 480 * f.scale };
    const rekt = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const synliga = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 2);
    const ut = [], notch = [], sma = [], pa = [];
    // i en rullbar kolumn (beställningarna) räknas bara den synliga delen
    const klipp = (el) => {
      const r = rekt(el);
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) {
          const q = p.getBoundingClientRect(), c = { l: Math.max(r.l, q.left), t: Math.max(r.t, q.top), r: Math.min(r.r, q.right), b: Math.min(r.b, q.bottom) };
          return c.r > c.l && c.b > c.t ? { ...c, w: r.w, h: r.h } : null;
        }
      }
      return r;
    };
    for (const b of synliga('#hud button, #hud .chip, #orders button')) {
      const r = klipp(b), t = (b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20);
      if (!r) continue;
      if (r.l < -1 || r.t < -1 || r.r > W + 1 || r.b > H + 1) ut.push(t);
      if (tel && (r.l < S.left - 0.5 || r.r > W - S.right + 0.5 || r.b > H - S.bottom + 0.5)) notch.push(t);
      if (tel && b.tagName === 'BUTTON' && r.h < 43.5) sma.push(`${t} ${Math.round(r.h)}`);
      if (over(r, golv) > 4) pa.push(t);
    }
    const toasts = synliga('#toasts .toast').map(rekt);
    const l = document.querySelector('#hud .hud-l'), hr = document.querySelector('#hud .hud-r');
    return {
      golv, golvAndel: (golv.b - golv.t) / H, golvBredd: (golv.r - golv.l) / W, ut, notch, sma, pa,
      toasts: toasts.length, toastPaGolv: toasts.reduce((s, r) => s + over(r, golv), 0),
      toastTop: toasts[0]?.t ?? null, hudL: getComputedStyle(l).display, hudH: document.getElementById('hud').getBoundingClientRect().height,
      kolumner: tel ? { l: rekt(l), r: rekt(hr) } : null, orders: rekt(document.getElementById('orders')),
      ordersPaGolv: over(rekt(document.getElementById('orders')), golv),
    };
  }, [V.w, V.h, SAFE, !!V.tel]);
  await skott('butik');
  if (V.tel) {
    ok(butik.golvAndel >= 0.7, `${V.namn} butiken: golvet ${Math.round(butik.golvAndel * 100)} % av höjden (${Math.round(butik.golv.r - butik.golv.l)}×${Math.round(butik.golv.b - butik.golv.t)} px)`);
    ok(!butik.pa.length && butik.ordersPaGolv < 4, `${V.namn} butiken: HUD-kolumnerna och beställningarna ligger bredvid golvet${butik.pa.length ? ': ' + butik.pa.join(' | ') : ''}`);
    ok(!butik.notch.length, `${V.namn} butiken: inga knappar i notchen/utanför safe-area${butik.notch.length ? ': ' + butik.notch.join(' | ') : ''}`);
    ok(!butik.sma.length, `${V.namn} butiken: knapparna minst 44 px höga${butik.sma.length ? ': ' + butik.sma.join(' | ') : ''}`);
    ok(butik.toasts <= 2 && butik.toasts >= 1 && butik.toastPaGolv < 4, `${V.namn} butiken: ${butik.toasts} besked syns (högst 2) och de täcker inte golvet (${Math.round(butik.toastPaGolv)} px²)`);
  } else {
    ok(butik.hudL === 'contents' && butik.hudH < 140 && butik.golv.t >= butik.hudH - 2, `${V.namn} butiken: HUD:en är en rad överst som förut (höjd ${Math.round(butik.hudH)}, golvet börjar ${Math.round(butik.golv.t)})`);
    ok(butik.toasts >= 3 && butik.toastTop < 120, `${V.namn} butiken: beskeden mitt i överkant som förut (${butik.toasts} st, ingen gräns)`);
  }
  ok(!butik.ut.length, `${V.namn} butiken: inga knappar utanför skärmen${butik.ut.length ? ': ' + butik.ut.join(' | ') : ''}`);
  await page.waitForTimeout(3200);

  // ---------- grossisten och Karriären
  const dialog = async (sel, vy) => {
    await page.evaluate((s) => document.querySelector(s)?.click(), sel);
    await page.waitForSelector('#modal .dlg', { timeout: 5000 }); await page.waitForTimeout(500);
    await skott(vy);
    const r = await page.evaluate(([W, H]) => { const d = document.querySelector('#modal .dlg').getBoundingClientRect(); const knappar = [...document.querySelectorAll('#modal .dlg-foot .btn, #modal .dlg-head .x')].map((b) => b.getBoundingClientRect()); return { inne: d.left >= -1 && d.top >= -1 && d.right <= W + 1 && d.bottom <= H + 1, fot: knappar.every((b) => b.bottom <= d.bottom + 1 && b.top >= d.top - 1 && b.height >= 39), n: knappar.length }; }, [V.w, V.h]);
    if (V.tel) ok(r.inne && r.fot, `${V.namn} ${vy}: rutan ryms på skärmen och dess ${r.n} knappar syns utan att rulla`);
    else ok(r.inne, `${V.namn} ${vy}: rutan ryms på skärmen (som förut)`);
    await page.evaluate(() => document.querySelector('#modal [data-close]')?.click() || document.querySelector('#modal .dlg-foot .btn:last-child')?.click());
    await page.waitForTimeout(300);
  };
  await dialog('#hud [data-h="shop"]', 'grossist');
  await dialog('#hud [data-h="karriar"]', 'karriar');
  await page.evaluate(() => { if (!document.querySelector('#modal.hidden')) document.querySelector('#modal [data-close]')?.click(); });

  // ---------- bygget
  const arbetsyta = async (vy, { toast = true } = {}) => {
    if (toast) await page.evaluate(() => PV.game.emit('toast', { text: '📦 Leveransen är framme – packa upp lådan!', kind: 'good' }));
    await page.waitForTimeout(300);
    const r = await page.evaluate(([W, H, S, tel]) => {
      const rekt = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
      const v = PV.build, board = rekt(v.canvas);
      // det som faktiskt ritas: bänken/skrivbordet/konsolbänken inom canvasen
      const f = v.finale, desk = v.phase === 'desk';
      let yta = board;
      if (desk && f?.screenOf) { const [x0, y0] = f.screenOf(0, 0), [x1, y1] = f.screenOf(320, 180); yta = { l: board.l + x0, t: board.t + y0, r: board.l + x1, b: board.t + y1 }; }
      else if (desk && f?.s) { yta = { l: board.l + f.ox, t: board.t + f.oy, r: board.l + f.ox + 840 * f.s, b: board.t + f.oy + 612 * f.s }; }
      const synliga = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 2);
      const guide = document.querySelector('#build-guide .guide');
      const toasts = synliga('#toasts .toast').map(rekt);
      const ut = [], notch = [], sma = [];
      for (const b of synliga('#build button, #build .tray-item')) {
        let q = rekt(b);
        const t = (b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20), rull = b.closest('#build-tray, #build-sheet');
        if (rull) {   // i lådan/beställningen (rullbara) räknas bara den synliga delen
          const c = rull.getBoundingClientRect(), k = { l: Math.max(q.l, c.left), t: Math.max(q.t, c.top), r: Math.min(q.r, c.right), b: Math.min(q.b, c.bottom) };
          if (k.r <= k.l || k.b <= k.t) continue;
          q = { ...k, w: q.w, h: q.h };
        }
        if (q.l < -1 || q.r > W + 1 || q.b > H + 1) ut.push(t);
        if (tel && (q.l < S.left - 0.5 || q.r > W - S.right + 0.5)) notch.push(t);
        if (tel && b.tagName === 'BUTTON' && !b.closest('#zoom-ctl') && q.h < 43.5) sma.push(`${t} ${Math.round(q.h)}`);
      }
      return {
        phase: v.phase, board, yta, ytaAndel: (yta.b - yta.t) / H, boardAndel: board.w * board.h / (W * H),
        guide: guide ? rekt(guide) : null, guidePaYta: guide ? over(rekt(guide), yta) : 0,
        toasts: toasts.length, toastPaYta: toasts.reduce((s, q) => s + over(q, board), 0), ut, notch, sma,
      };
    }, [V.w, V.h, SAFE, !!V.tel]);
    await skott(vy);
    if (V.tel) {
      ok(r.guidePaYta < 4, `${V.namn} ${vy}: hjälpraden täcker inte arbetsytan (${r.guide ? Math.round(r.guide.t) + '–' + Math.round(r.guide.b) + ' px' : 'ingen'})`);
      ok(r.toastPaYta < 4 && r.toasts <= 2, `${V.namn} ${vy}: beskeden (${r.toasts}) täcker inte arbetsytan`);
      ok(!r.notch.length, `${V.namn} ${vy}: inga knappar i notchen${r.notch.length ? ': ' + r.notch.join(' | ') : ''}`);
      ok(!r.sma.length, `${V.namn} ${vy}: knapparna minst 44 px${r.sma.length ? ': ' + r.sma.join(' | ') : ''}`);
      ok(r.board.h >= 0.78 * V.h && r.board.w >= 0.55 * V.w, `${V.namn} ${vy}: arbetsytan ${Math.round(r.board.w)}×${Math.round(r.board.h)} px (${Math.round(r.board.h / V.h * 100)} % av höjden, ${Math.round(r.board.w / V.w * 100)} % av bredden), det ritade ${Math.round(r.ytaAndel * 100)} % av höjden`);
    }
    ok(!r.ut.length, `${V.namn} ${vy}: inga knappar utanför skärmen${r.ut.length ? ': ' + r.ut.join(' | ') : ''}`);
    return r;
  };
  await page.evaluate(() => PV.openBuild(PV.game.orders.find((o) => !o.consoleRepair)));
  await page.waitForTimeout(400);
  await page.click('.dlg button:has-text("Med hjälp")').catch(() => {});
  await page.waitForTimeout(600);
  const lage = await page.evaluate(() => ({ skarm: document.body.dataset.screen, order: !!PV.build.order, orders: PV.game.orders.map((o) => o.title), modal: !document.querySelector('#modal').classList.contains('hidden') && document.querySelector('#modal .dlg-head')?.textContent }));
  if (lage.skarm !== 'build' || !lage.order) console.log('     (bygget öppnades inte: ' + JSON.stringify(lage) + ')');
  await arbetsyta('bygget');
  // tre steg med riktiga drag ur lådan
  const box = async (key) => { const keys = await page.evaluate(() => PV.build.trayEntries().map((e) => e.key)); const i = keys.indexOf(key); if (i < 0) return null; const el = (await page.$$('#build-tray .tray-item'))[i]; await el.evaluate((e) => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })); await page.waitForTimeout(100); return el.boundingBox(); };
  const steg = async () => page.evaluate(() => {
    const v = PV.build, st = v.nextStep(), r = v.canvas.getBoundingClientRect();
    const abs = (p) => ({ x: r.left + p[0], y: r.top + p[1] });
    const P = (u, vv, z) => { const [x, y] = v.P.proj(u, vv, z); return abs([v.ox + x * v.s, v.oy + y * v.s]); };
    if (!st) return { kind: 'none' };
    if (v.phase === 'build') {
      if (st.kind === 'slot') { const [u0, u1, v0, v1, z] = v.L.SLOT[st.id].hl; return { kind: 'drag', key: st.entryKey, t: P((u0 + u1) / 2, (v0 + v1) / 2, z) }; }
      if (st.kind === 'act') { const a = v.L.ACTION[st.id], done = v.L.actSet(v.b, a.id); const i = a.points.findIndex((_, j) => !done.has(j)); return { kind: 'click', t: P(...a.points[i]) }; }
      if (st.kind === 'cable') { const c = v.L.CABLE[st.id]; const k = c.wants.find((w) => v.L.availablePorts(v.b).includes(w) && !v.L.portBusy(w, v.b)); return { kind: 'drag', key: st.entryKey, t: P(...v.L.portPos(k, v.b)) }; }
      if (st.kind === 'stand') return { kind: 'stand' };
    }
    return { kind: 'desk' };
  });
  let gjort = 0;
  for (let i = 0; i < 80; i++) {
    const s = await steg();
    if (s.kind === 'drag') { const b = await box(s.key); if (!b) break; await page.mouse.move(b.x + b.width / 2, b.y + Math.min(24, b.height / 2)); await page.mouse.down(); await page.mouse.move(b.x - 30, b.y + 10, { steps: 3 }); await page.mouse.move(s.t.x, s.t.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(80); }
    else if (s.kind === 'click') { await page.mouse.click(s.t.x, s.t.y); await page.waitForTimeout(80); }
    else if (s.kind === 'stand') { await page.click('#build-boot'); await page.waitForTimeout(600); break; }
    else break;
    gjort++;
    if (gjort === 4) await arbetsyta('bygget-mitt', { toast: false });
  }
  ok(await page.evaluate(() => PV.build.phase === 'desk'), `${V.namn}: bygget klart med riktiga drag ur lådan (${gjort} steg) – skrivbordet`);
  await page.waitForTimeout(500);
  await arbetsyta('skrivbordet');
  if (V.tel) {
    // beställningen fälls ut och in
    await page.click('#sheet-toggle'); await page.waitForTimeout(400);
    const oppen = await page.evaluate(() => ({ open: document.querySelector('#build-sheet').classList.contains('open'), w: document.querySelector('#build-sheet').getBoundingClientRect().width, steg: document.querySelectorAll('#build-sheet .step').length, cw: PV.build.cw }));
    await skott('skrivbordet-lista');
    ok(oppen.open && oppen.w > 200 && oppen.steg > 3 && oppen.cw > 300, `${V.namn}: beställningen fälls ut (${Math.round(oppen.w)} px, ${oppen.steg} steg, arbetsytan ${oppen.cw} px bred)`);
    await page.click('#sheet-toggle'); await page.waitForTimeout(300);
  }
  await page.click('#build-back'); await page.waitForTimeout(400);

  // ---------- konsolbänken
  const kon = await page.evaluate(() => {
    const g = PV.game; g.fit.items.konsolbank = 1;
    const o = g.shop.consoleRepairOrder(g, ['Lisa'], { level: 2 });
    if (!o) return null;
    for (const p of Object.keys(g.shop.part)) if (/^rd-/.test(p)) g.stock[p] = (g.stock[p] || 0) + 1;
    const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0';
    const ok = g.accept(c); g.emit('change');
    return { title: o.title, ok: !!ok, n: g.orders.filter((x) => x.consoleRepair).length };
  });
  ok(kon && kon.n === 1, `${V.namn}: konsolkund mottagen (${JSON.stringify(kon)})`);
  await page.evaluate(() => PV.openBuild(PV.game.orders.find((o) => o.consoleRepair)));
  await page.waitForTimeout(400);
  await page.click('.dlg button:has-text("Med hjälp")').catch(() => {});
  await page.waitForTimeout(500);
  await page.evaluate(() => { PV.game.emit('toast', { text: 'Lisa lämnar in sin Atori 2600. Diagnosavgift +150 kr.', kind: 'good' }); PV.game.emit('toast', { text: 'Konsolen ligger på konsolbänken – tryck på 🔍 Laga.', kind: 'good' }); });
  const kb = await arbetsyta('konsolbank');
  if (V.tel) ok(kb.ytaAndel >= 0.6, `${V.namn} konsolbänken: bänken ${Math.round(kb.yta.r - kb.yta.l)}×${Math.round(kb.yta.b - kb.yta.t)} px (${Math.round(kb.ytaAndel * 100)} % av höjden)`);
  // tryck på strömknappen: konsolen testas på TV:n
  await page.evaluate(() => { const f = PV.build.finale, r = PV.build.canvas.getBoundingClientRect(), q = f.where('power'); const [x, y] = f.screenOf(q[0], q[1]); window.__p = { x: r.left + x, y: r.top + y }; });
  const p = await page.evaluate(() => window.__p);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(1600);
  await arbetsyta('konsolbank-tv', { toast: false });
  await page.click('#build-back'); await page.waitForTimeout(400);

  ok(!errs.length, `${V.namn}: inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

await browser.close();
console.log(`\nmobil-layout.mjs: ${oks} OK, ${fel} fel – skärmdumpar tools/out/mobil-*.png`);
process.exit(fel ? 1 : 0);

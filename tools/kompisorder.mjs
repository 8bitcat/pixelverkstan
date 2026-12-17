// Kompisbeställningar i appen, två spelare (s6): Anna skickar en kund från sin butik till kompisen Bosse, Bosse får
// kunden i kön, bygger datorn och får betalt, och Anna får sin del. Servern körs i minnet (server/src/kompisar.js)
// och nås via Playwrights route – inget går ut på nätet. node tools/kompisorder.mjs [appens adress, t.ex. http://127.0.0.1:18799]
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { KompisLogik } from '../server/src/kompisar.js';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const BAS = (process.argv[2] || 'http://127.0.0.1:18799').replace(/\/$/, '');
const SERVER = 'https://pixelverkstan.8bitcat.io';

const m = new Map(), kopia = (v) => (v === undefined ? undefined : structuredClone(v));
const lager = {
  async get(k) { return Array.isArray(k) ? new Map(k.filter((x) => m.has(x)).map((x) => [x, kopia(m.get(x))])) : kopia(m.get(k)); },
  async put(k, v) { if (typeof k === 'string') m.set(k, kopia(v)); else for (const [a, b] of Object.entries(k)) m.set(a, kopia(b)); },
  async delete(k) { if (Array.isArray(k)) { for (const x of k) m.delete(x); return; } return m.delete(k); },
};
const L = new KompisLogik(lager, {});
const anrop = async (vag, data) => (await L.svara(new Request(SERVER + vag, { method: 'POST', body: JSON.stringify(data) }))).json();
const spelare = async (namn) => { const r = await anrop('/spelare', { namn, sprak: 'sv' }); return { pid: r.pid, hemlig: r.hemlig, kod: r.kod, namn }; };
const anna = await spelare('Anna'), bosse = await spelare('Bosse');
await anrop('/bjud', { ...anna, kod: bosse.kod });

const fel = [];
const ok = (c, t) => { console.log((c ? 'OK   ' : 'FEL  ') + t); if (!c) fel.push(t); };
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
async function oppna(id) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript((idj) => { if (!localStorage.getItem('pixelverkstan.kompis')) localStorage.setItem('pixelverkstan.kompis', idj); }, JSON.stringify(id));
  await ctx.route('**/*', async (route) => {
    const req = route.request(), u = req.url();
    if (u.startsWith(BAS) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    if (u.startsWith(SERVER)) {
      const res = await L.svara(new Request(u, { method: req.method(), body: req.method() === 'POST' ? req.postData() : undefined, headers: { 'cf-connecting-ip': id.namn } }));
      return route.fulfill({ status: res.status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: await res.text() });
    }
    if (u.startsWith('https://stats.8bitcat.io')) return route.fulfill({ status: 204, body: '' });
    return route.abort();
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fel.push(`[${id.namn}] ${e.message}`));
  await page.goto(BAS + '/index.html');
  await page.waitForFunction(() => window.PV?.game && document.querySelector('#hud .btn'), null, { timeout: 30000 });
  // guiden klar, allt i lagret – och via startskärmen, så att kompislistan hämtas (core/ui-app.js renderStart)
  await page.evaluate(() => { const g = PV.game; g.tutorialStep = 99; if (g.lara) g.lara.klar = true; for (const p of g.shop.parts) if (p.year <= g.year) g.stock[p.id] = 2; g.emit('change'); });
  await page.evaluate(() => document.querySelector('[data-h="menu"]').click());
  await page.waitForFunction(() => document.querySelector('#menu #a-spela'), null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  await page.click('#a-spela');
  await page.waitForFunction(() => window.PV?.game && document.querySelector('#hud .btn'), null, { timeout: 30000 });
  await page.evaluate(() => { for (let i = 0; i < 6; i++) document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go, #modal:not(.hidden) [data-close]')?.click(); PV.KUI?.tomKo?.(); });
  return { ctx, page };
}

const A = await oppna(anna), B = await oppna(bosse);
// Anna: en byggkund vid disken
const kund = await A.page.evaluate(() => {
  const g = PV.game; g.customers = []; g.spawnTimer = 9999;
  let o = null; for (let i = 0; i < 80 && !o; i++) { const t = g.shop.generateOrder(g, ['Kim']); if (t && t.template && !t.product && !t.repair && !t.consoleRepair && !t.service && !t.model && !t.fardig) o = t; }
  const c = g.spawn(o); c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c._tkey = 'q0'; c.patience = 9999; g.emit('change');
  return { id: c.id, tpl: o.template, title: o.title, money: g.money };
});
await A.page.evaluate(() => PV.floor.onCustomerClick(PV.game.queue()[0]));
await A.page.waitForSelector('#modal:not(.hidden) .dlg', { timeout: 5000 });
const knapp = await A.page.$('#modal button:has-text("Skicka till en kompis")');
ok(!!knapp && await knapp.isVisible(), `Anna: knappen «Skicka till en kompis» syns för ${kund.title}`);
await A.page.screenshot({ path: OUT + 'kompisorder-1-kund.png' });
await knapp?.click();
await A.page.waitForSelector('#modal [data-skicka]', { timeout: 8000 }).catch(() => {});
await A.page.waitForTimeout(500);
await A.page.screenshot({ path: OUT + 'kompisorder-2-valj.png' });
const rader = await A.page.$$eval('#modal .kompis-rad b', (els) => els.map((e) => e.textContent));
ok(rader.includes('Bosse'), `Anna: kompislistan visar ${rader.join(', ')}`);
await A.page.click(`#modal [data-skicka="${bosse.pid}"]`);
await A.page.waitForTimeout(800);
const efter = await A.page.evaluate((id) => { const c = PV.game.customers.find((x) => x.id === id); return { fas: c?.phase, mood: c?.mood, lost: PV.game.stats.lost || 0, skickade: PV.game.stats.kompisSkickade, toast: document.querySelector('#toasts')?.innerText || '' }; }, kund.id);
ok(efter.fas === 'leaving' && efter.mood === 'happy' && !efter.lost && efter.skickade === 1, `Anna: kunden går glad till Bosse (${JSON.stringify({ ...efter, toast: undefined })})`);
const ib = await anrop('/ordrar', bosse);
ok(ib.in.length === 1 && ib.in[0].fran === 'Anna' && ib.in[0].tpl === kund.tpl, `servern: Bosses inkorg ${JSON.stringify(ib.in)}`);

// Bosse: kunden kommer in i kön inom en halv minut
await B.page.waitForFunction(() => PV.game.customers.some((c) => c.order?.kompis), null, { timeout: 45000 }).catch(() => {});
const bk = await B.page.evaluate(() => { const c = PV.game.customers.find((x) => x.order?.kompis); return c ? { id: c.id, namn: c.name, fran: c.order.kompis.fran, msg: c.order.msg, tpl: c.order.template } : null; });
ok(bk && bk.fran === 'Anna' && bk.namn === 'Kim' && /Anna skickade mig hit/.test(bk.msg), `Bosse: ${bk?.namn} kommer från ${bk?.fran} – «${bk?.msg?.slice(0, 70)}»`);
ok(!(await anrop('/ordrar', bosse)).in.length, 'servern: kunden är tagen (levereras inte igen)');
// Bosse tar emot och bygger klart (tre stjärnor)
const bosseBetalt = await B.page.evaluate(async (id) => {
  const g = PV.game, c = g.customers.find((x) => x.id === id);
  c.phase = 'queue'; c.x = 318; c.y = 176; c._fl = true; c._path = []; c.patience = 9999;
  const o = g.accept(c);
  if (!o || !o.kompis) return { fel: 'accept' };
  const fore = g.money + g.customers.reduce((s, x) => s + (x.payout?.total || 0), 0);
  g.complete(o, { stars: 3, help: false, time: 60, warnings: [] });
  await new Promise((r) => setTimeout(r, 1500));
  return { pris: o.payout?.total, stars: o.payout?.stars };
}, bk?.id);
ok(bosseBetalt.pris > 0 && bosseBetalt.stars === 3, `Bosse: byggde datorn, kunden betalar ${bosseBetalt.pris} kr`);
const ia = await anrop('/ordrar', anna);
ok(ia.klara.length === 1 && ia.klara[0].stj === 3 && ia.klara[0].till === 'Bosse', `servern: Annas beställning klar ${JSON.stringify(ia.klara)}`);

// Anna: får sin del vid nästa synk
await A.page.waitForFunction((m0) => PV.game.money > m0, kund.money, { timeout: 45000 }).catch(() => {});
const del = await A.page.evaluate((m0) => ({ plus: PV.game.money - m0, toast: document.querySelector('#toasts')?.innerText || '' }), kund.money);
await A.page.screenshot({ path: OUT + 'kompisorder-3-del.png' });
ok(del.plus > 0 && /Bosse byggde datorn åt Kim/.test(del.toast), `Anna: +${del.plus} kr – «${del.toast.split('\n').find((t) => /Bosse/.test(t)) || ''}»`);
const ia2 = await anrop('/ordrar', anna);
ok(!ia2.klara.length && ![...m.keys()].some((k) => k.startsWith('o:')), 'servern: posten är hämtad och borta');

console.log(fel.length ? `\nFEL:\n${fel.join('\n')}` : '\nALLT GRÖNT');
await browser.close();
process.exit(fel.length ? 1 : 0);

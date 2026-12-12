// Konsolbänken för alla konsoler: stängd (med symtomet på TV:n) och öppen (med felets del).
// Sparar tools/out/konsol-galleri-<n>.png (4 konsoler per bild) och kontrollerar att
// konsolen syns (tillräckligt många pixlar skiljer sig från tom matta). node tools/konsol-galleri.mjs [url]
import { createRequire } from "module";
const require = createRequire("D:/Qisy/QISYFrontend/QISYFrontend-1/package.json");
const { chromium } = require("playwright");
const OUT = "D:/GamesProjects/pixelverkstan/tools/out/";
const URL = process.argv[2] || "http://localhost:8783/index.html";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1320, height: 1500 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
await page.goto(URL);
const res = await page.evaluate(async () => {
  const A = await import('./js/shops/dator/konsol-art.js');
  const K = await import('./js/shops/dator/konsolrep.js');
  const shapes = Object.keys(K.KONSOL), S = 2, per = 4, out = [];
  document.body.innerHTML = '';
  for (let p = 0; p * per < shapes.length; p++) {
    const list = shapes.slice(p * per, p * per + per);
    const c = document.createElement('canvas'); c.width = A.LW * S * 2 + 6; c.height = list.length * (A.LH * S + 4);
    c.id = 'g' + p; c.style.display = 'block'; document.body.append(c);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height); ctx.imageSmoothingEnabled = false;
    list.forEach((shape, i) => {
      const k = K.KONSOL[shape], f = K.KFAULTS.find((x) => x.cons.includes(shape)), y = k.year + 2;
      for (const open of [false, true]) {
        const low = document.createElement('canvas'); low.width = A.LW; low.height = A.LH;
        const g = low.getContext('2d'), L = A.benchLayout(shape), n = K.CONSOLE[shape].screws;
        const kon = { screws: Array(n).fill(!open), lid: !open, looked: {}, done: [], wrong: [] };
        A.drawBench(g, L, { shape, look: k.look, kind: L.kind, year: y, conYear: k.year, kon, t: 1.3, show: open ? null : f.tv, boot: 4, hints: [], open, spots: K.spotsOf(shape), fixedSpots: new Set(), faultSpot: f.spot, faultCue: 'smuts', screwType: K.CONSOLE[shape].screw, fault: f.id });
        // hur mycket av konsolen syns (pixlar i kroppens ruta som inte är mattan)
        const d = g.getImageData(L.body.x, L.body.y, L.body.w, L.body.h).data; let lit = 0;
        for (let j = 0; j < d.length; j += 4) if (Math.abs(d[j] - 0x3d) + Math.abs(d[j + 1] - 0x5f) + Math.abs(d[j + 2] - 0x6e) > 40) lit++;
        out.push({ shape, open, cover: lit / (L.body.w * L.body.h) });
        ctx.drawImage(low, open ? A.LW * S + 6 : 0, i * (A.LH * S + 4), A.LW * S, A.LH * S);
      }
      ctx.fillStyle = '#fff'; ctx.font = '16px monospace'; ctx.fillText(`${k.name} – ${f.id}`, 8, i * (A.LH * S + 4) + 18);
    });
  }
  return { out, pages: Math.ceil(shapes.length / per) };
});
for (let p = 0; p < res.pages; p++) await (await page.$('#g' + p)).screenshot({ path: OUT + `konsol-galleri-${p + 1}.png` });
const thin = res.out.filter((r) => r.cover < 0.6);
console.log(`Konsoler: ${res.out.length / 2} · bilder: ${res.pages} · tunnast: ${res.out.sort((a, b) => a.cover - b.cover).slice(0, 3).map((r) => `${r.shape}${r.open ? ' öppen' : ''} ${Math.round(r.cover * 100)} %`).join(', ')}`);
if (thin.length) errors.push('för lite syns av: ' + thin.map((r) => r.shape + (r.open ? ' (öppen)' : '')).join(', '));
console.log(errors.length ? 'FEL:\n' + errors.join('\n') : 'Inga fel.');
await browser.close();
process.exit(errors.length ? 1 : 0);

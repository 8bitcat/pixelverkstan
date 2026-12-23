// Prestationsbilderna för Game Center (1024 × 1024 PNG utan alfa), omritade 2026-12-23: spelets egna pixelikoner
// (js/core/pixikon.js) på en tavla i trä och mässing, 32 × 32 bildpunkter förstorade ×32. Ingen text, bara siffror.
//   node app/tools/gamecenter-rita.mjs      → app/store/gamecenter/<id>.png (ersätter gamecenter-bilder.py)
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), UT = path.join(ROT, 'app', 'store', 'gamecenter');
// id → [ikon, bakgrund, siffra, extra ikon]
const BILDER = {
  forsta_kunden: ['kund', 'gron'], kunder_100: ['personal', 'bla', '100'], kunder_1000: ['staden', 'lila', '1000'], ur_kallaren: ['hus', 'gron'],
  megastore: ['butik', 'bla'], imperiet: ['krona', 'lila'], artionde: ['karriar', 'rod'], alla_artionden: ['karriar', 'lila', '6'], ar_2000: ['skarm', 'rod', '2000'],
  framtiden: ['ufo', 'natt'], ar_2036: ['timglas', 'natt', '2036'], robot: ['robot', 'turkos'], samlingen: ['album', 'natt'], legend: ['stjarna', 'natt'],
  miljonar: ['pengar', 'gron'], svit_7: ['kalender', 'turkos', '7'], utm_forsta: ['flagga', 'rod'], utm_guld: ['medaljG', 'bla'], utm_alla: ['medaljG', 'rod', '12'],
  utm_36: ['stjarna', 'bla', '36'], utm_legend: ['handslag', 'turkos'],
};
const KOD = `
import * as P from '/js/core/pixikon.js';
const B = ${JSON.stringify(BILDER)};
const F = { gron: ['#b0dc84', '#84c068', '#5c9c58'], bla: ['#a4ccf0', '#74a8e0', '#5080c0'], lila: ['#d4b4f0', '#ac84d8', '#805cb4'], rod: ['#f8b494', '#e88470', '#c45c5c'], turkos: ['#a8e8d8', '#6cc8bc', '#449c9c'], natt: ['#8c5ca4', '#643c84', '#442864'] };
const S = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 6: '111100111101111', 7: '111001010010010' };
const ut = {};
for (const [id, [ikon, farg, tal]] of Object.entries(B)) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const r = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); }, [l, m, d] = F[farg];
  r(0, 0, 32, 32, '#7c4630'); r(0, 0, 32, 1, '#e0a468'); r(0, 0, 1, 32, '#c88850'); r(0, 31, 32, 1, '#4a2a26'); r(31, 0, 1, 32, '#5c3428'); r(1, 1, 30, 1, '#b87a48'); r(1, 1, 1, 30, '#a06840');
  r(2, 2, 28, 28, '#c48428'); r(2, 2, 28, 1, '#fff0a0'); r(2, 2, 1, 28, '#f8cc48'); r(3, 29, 27, 1, '#8c5c20'); r(29, 3, 1, 27, '#a86c20'); r(3, 3, 26, 26, '#4a2a3a');
  for (let j = 4; j < 28; j++) for (let i = 4; i < 28; i++) { const a = Math.atan2(j - 14.5, i - 15.5), q = Math.hypot(i - 15.5, j - 14.5); r(i, j, 1, 1, q < 9 ? l : Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 ? m : d); }
  const y = tal ? 4 : 7, img = new Image(); img.src = P.ikonUrl(ikon); await img.decode();
  if (!tal) { r(10, 23, 12, 1, d); r(12, 24, 8, 1, d); }
  x.drawImage(img, 8, y);
  if (tal) { const w = tal.length * 4 - 1, x0 = Math.round((32 - w) / 2); r(x0 - 2, 20, w + 4, 8, '#4a2a3a'); r(x0 - 1, 20, w + 2, 7, '#fff8ec'); r(x0 - 1, 26, w + 2, 1, '#e4ccac'); [...tal].forEach((t, k) => [...S[t]].forEach((b, n) => b === '1' && r(x0 + k * 4 + (n % 3), 21 + Math.floor(n / 3), 1, 1, '#982c38'))); }
  const s = document.createElement('canvas'); s.width = s.height = 1024; const y2 = s.getContext('2d'); y2.imageSmoothingEnabled = false; y2.drawImage(c, 0, 0, 1024, 1024); ut[id] = s.toDataURL().split(',')[1];
}
window.ut = ut;`;
const srv = await chromium.launchServer(), b = await chromium.connect(srv.wsEndpoint()), sida = await b.newPage();
sida.on('pageerror', (e) => console.log('FEL', e.message));
await sida.route('**/*', async (rt) => {
  const u = new URL(rt.request().url());
  if (u.pathname === '/') return rt.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script type="module" src="/prov.js"></script>' });
  if (u.pathname === '/prov.js') return rt.fulfill({ contentType: 'text/javascript', body: KOD });
  try { rt.fulfill({ contentType: 'text/javascript', body: await readFile(path.join(ROT, u.pathname)) }); } catch { rt.fulfill({ status: 404, body: '' }); }
});
await sida.goto('http://spel.test/'); await sida.waitForFunction('window.ut', null, { timeout: 30000 });
const ut = await sida.evaluate(() => window.ut);
for (const [id, d] of Object.entries(ut)) await writeFile(path.join(UT, id + '.png'), Buffer.from(d, 'base64'));
// Apple vill ha PNG utan alfakanal
execFileSync('python', ['-c', "import sys,glob\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+'/*.png'): Image.open(f).convert('RGB').save(f)", UT]);
console.log(Object.keys(ut).length, 'bilder →', UT);
try { spawnSync('taskkill', ['/PID', String(srv.process().pid), '/T', '/F']); } catch { /* redan stängd */ }
process.exit(0);

// Provark för ritkoden: figurer, porträtt, ikoner och maskiner i 4× utan att starta spelet.
// node tools/figurark.mjs <ut.png> <folk|ikoner|modul-uttryck.js>
import { createRequire } from 'node:module';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { spawnSync } from 'node:child_process';
const [ut, vad] = process.argv.slice(2), rot = process.cwd();
const TYP = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json' };
const FOLK = `
import { makeLook, drawPerson, portrait, SHOPKEEPER } from '/js/core/people.js';
let s = 7; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
const c = document.createElement('canvas'); c.width = 330; c.height = 230; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
x.fillStyle = '#dcaa6c'; x.fillRect(0, 0, 330, 230);
const L = [SHOPKEEPER, ...Array.from({ length: 11 }, () => makeLook(rng))];
L.forEach((l, i) => { const px = 16 + i * 27; drawPerson(x, px, 44, l, 'down', 0); drawPerson(x, px, 90, l, 'right', 1); drawPerson(x, px, 136, l, 'up', 0); });
L.slice(0, 4).forEach((l, i) => x.drawImage(portrait(l), 4 + i * 82, 142, 70, 84));
c.style.width = 330 * 4 + 'px'; c.style.imageRendering = 'pixelated'; document.body.append(c); window.klar = 1;`;
const IKONER = `
import * as P from '/js/core/pixikon.js';
const rot = document.createElement('div'); rot.id = 'modal'; rot.style.cssText = 'display:grid;grid-template-columns:repeat(12,96px);gap:8px;background:#f4e8d0;padding:12px;font:13px monospace;color:#2a1c1e';
document.body.append(rot);
for (const n of Object.keys(P.IKONER)) { const d = document.createElement('div'); d.innerHTML = '<img style="width:80px;image-rendering:pixelated;display:block" src="' + P.ikonUrl(n) + '">' + n; rot.append(d); }
window.klar = 1;`;
const kod = vad === 'folk' ? FOLK : vad === 'ikoner' ? IKONER : await readFile(vad, 'utf8');
const srv = await chromium.launchServer(), b = await chromium.connect(srv.wsEndpoint()), sida = await b.newPage({ viewport: { width: 1330, height: 930 } });
sida.on('pageerror', (e) => console.log('FEL', e.message)); sida.on('console', (m) => m.type() === 'error' && console.log('KONSOL', m.text()));
await sida.route('**/*', async (r) => {
  const u = new URL(r.request().url());
  if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="module" src="/prov.js"></script>' });
  if (u.pathname === '/prov.js') return r.fulfill({ contentType: 'text/javascript', body: kod });
  try { r.fulfill({ contentType: TYP[extname(u.pathname)] || 'application/octet-stream', body: await readFile(join(rot, decodeURIComponent(u.pathname))) }); } catch { r.fulfill({ status: 404, body: '' }); }
});
await sida.goto('http://spel.test/'); await sida.waitForFunction('window.klar', null, { timeout: 15000 }).catch(() => console.log('blev inte klar'));
await sida.screenshot({ path: ut }); console.log(ut);
try { spawnSync('taskkill', ['/PID', String(srv.process().pid), '/T', '/F']); } catch { /* redan stängd */ }
process.exit(0);

// Granskningsbilderna till köpen i App Store Connect: spelets 💎 Extra-ruta i appläget (?applage=app) med ett låtsat
// NativePurchases (priserna som i StoreKit, inget går till Apple), en bild per köp med det köpet markerat.
// iPhone 5,5" liggande: 736×414 @3 = 2208×1242, JPEG → app/iap/<köp-id>.jpg (asc-iap.mjs laddar upp dem).
// Egen statisk server på port 8792 (stoppas när skriptet är klart). Kontrollerar att varje bild har rätt mått, att
// den markerade raden syns helt och att priset står på knappen.
//   node app/tools/kop-bilder.mjs            → sista raden ALLT GRÖNT eller N FEL
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const APPMAPP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(APPMAPP, '..');
const UT = path.join(APPMAPP, 'iap');
fs.mkdirSync(UT, { recursive: true });
const PORT = +process.env.PORT || 8792;   // PORT=… när 8792 är upptagen
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname.replace(/^\/$/, '/index.html')));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r, f) => { srv.once('error', f); srv.listen(PORT, '127.0.0.1', r); });
const BAS = `http://127.0.0.1:${PORT}`;

const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const browser = await chromium.launch();
let fel = 0;
const ok = (v, t) => { console.log(`${v ? 'OK  ' : 'FEL '} ${t}`); if (!v) fel++; };

// låtsat StoreKit med samma priser som i App Store Connect (asc-iap.mjs)
function lasLage() {
  window.__test = {
    las: true,
    plugg: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, priceString: /\.stor$/.test(id) ? '99,00 kr' : /\.(liten|startpaket)$/.test(id) ? '29,00 kr' : /\.supporter$/.test(id) ? '49,00 kr' : '39,00 kr' })) }),
      purchaseProduct: async () => { throw new Error('inga köp i bildskriptet'); },
      restorePurchases: async () => ({}),
      getPurchases: async () => ({ purchases: [] }),
      addListener: () => ({ remove() {} }),
    },
  };
}
const ctx = await browser.newContext({ viewport: { width: 736, height: 414 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
await ctx.addInitScript(lasLage);
const page = await ctx.newPage();
const sidfel = [];
page.on('pageerror', (e) => sidfel.push(e.message));
await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('https://pixelverkstan.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '{}' }));
await page.goto(`${BAS}/index.html?applage=app`);
await page.waitForFunction(() => window.PV?.game && document.body.dataset.screen === 'shop', null, { timeout: 60000 });
await page.waitForTimeout(1500);
const ids = await page.evaluate(() => import('./js/core/kop.js').then((m) => m.PRODUKTER.map((p) => p.id)));
ok(ids.length === 11, `elva köp i kop.js (1.2: Utmaningspaketet och Legendpaketet, 1.1.8: Tidsmaskinen): ${ids.join(", ")}`);
for (const id of ids) {
  await page.evaluate((id) => Promise.all([import('./js/core/ui.js'), import('./js/core/ui-app.js')]).then(([U, A]) => { U.closeModal(); return A.openExtra(id); }), id);
  await page.waitForFunction((id) => /kr/.test(document.querySelector(`[data-kop="${id}"]`)?.textContent || ''), id, { timeout: 8000 }).catch(() => {});
  await page.evaluate((id) => document.querySelector(`[data-rad="${id}"]`)?.scrollIntoView({ block: 'center' }), id);
  await page.waitForTimeout(500);
  const r = await page.evaluate((id) => {
    const rad = document.querySelector(`[data-rad="${id}"]`), b = rad?.getBoundingClientRect(), kropp = rad?.closest('.dlg-body')?.getBoundingClientRect();
    return { markerad: rad?.classList.contains('markerad'), pris: document.querySelector(`[data-kop="${id}"]`)?.textContent.trim(), helt: !!b && b.top >= Math.max(0, kropp.top) - 1 && b.bottom <= Math.min(innerHeight, kropp.bottom) + 1 };
  }, id);
  const png = path.join(UT, `${id}.png`), jpg = path.join(UT, `${id}.jpg`);
  await page.screenshot({ path: png });
  execFileSync('python', ['-c', 'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nim.save(sys.argv[2], quality=90)\nprint(im.size[0], im.size[1])', png, jpg]);
  fs.rmSync(png);
  const [w, h] = execFileSync('python', ['-c', 'import sys\nfrom PIL import Image\nprint(*Image.open(sys.argv[1]).size)', jpg]).toString().trim().split(' ').map(Number);
  ok(r.markerad && r.helt && /\d+,00\s?kr/.test(r.pris || '') && w === 2208 && h === 1242, `${id}: ${w}×${h}, markerad ${r.markerad}, hela raden syns ${r.helt}, pris «${r.pris}» → app/iap/${id}.jpg`);
}
ok(!sidfel.length, 'inga sidfel' + (sidfel.length ? ': ' + sidfel.join(' | ') : ''));
await browser.close();
srv.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

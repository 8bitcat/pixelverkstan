// Självuppdatering i App Store-appen Computer Store Tycoon (Capacitor + @capgo/capacitor-updater i manuellt läge) –
// samma väg som Smartphone Empire (mobilfabriken/js/core/appuppdatering.js): appen hämtar en ny spelversion i
// bakgrunden och byter till den vid NÄSTA start. Sparningen (localStorage) ligger kvar, den hör till appen och inte
// paketet.
//
//   1. version.json på webben (https://8bitcat.github.io/pixelverkstan/version.json, GitHub Pages från main) säger
//      vilken version som gäller.
//   2. Är den nyare än den som körs (js/version.js) hämtas kontrollsumman (sha256) från GitHub-releasen v<V> – Capgo
//      kräver den – och paketet computerstoretycoon-<V>.zip laddas ner (app/paket.mjs bygger och laddar upp det).
//   3. next({ id }) väljer paketet vid nästa start. Appen går aldrig bakåt.
// Ett nytt paket måste svara med notifyAppReady inom 15 s (app/capacitor.config.json appReadyTimeout), annars rullar
// Capgo tillbaka till det förra. Det görs när spelets meny (eller butiken) har ritats.
// På webben och i testerna gör modulen ingenting.
import { VERSION } from '../version.js';

const UPD = (() => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.CapacitorUpdater || null : null; } catch { return null; } })();
const WEBB = 'https://8bitcat.github.io/pixelverkstan/version.json';
const ZIPNAMN = (v) => `computerstoretycoon-${v}.zip`;
const PAKET = (v) => `https://github.com/8bitcat/pixelverkstan/releases/download/v${v}/${ZIPNAMN(v)}`;
const RELEASE = (v) => `https://api.github.com/repos/8bitcat/pixelverkstan/releases/tags/v${v}`;
export const nyare = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

async function kontrollsumma(v) {
  const r = await fetch(RELEASE(v), { cache: 'no-store' });
  if (!r.ok) return null;
  const a = (await r.json()).assets?.find((x) => x.name === ZIPNAMN(v));
  const m = /^sha256:([0-9a-f]{64})$/.exec(a?.digest || '');
  return m ? m[1] : null;
}

async function leta() {
  try {
    const r = await fetch(WEBB + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.json()).version;
    if (!v || !nyare(v, VERSION)) return;
    const lista = (await UPD.list())?.bundles || [];
    let paket = lista.find((b) => b.version === v && b.status !== 'error');
    if (!paket) {
      const checksum = await kontrollsumma(v);
      if (!checksum) return;   // releasen eller paketet finns inte än – försök vid nästa start
      paket = await UPD.download({ url: PAKET(v), version: v, checksum });
    }
    if (paket?.id) await UPD.next({ id: paket.id });
  } catch (e) { console.warn('appuppdatering:', e?.message || e); }
}

// startas från main.js; klar() säger när spelet har ritat sin första skärm (menyn eller butiken)
export function startaAppuppdatering(klar) {
  if (!UPD) return;
  const t0 = performance.now();
  const iv = setInterval(() => {
    let ok = false;
    try { ok = !!klar(); } catch { /* inte än */ }
    if (ok) { clearInterval(iv); try { UPD.notifyAppReady(); } catch { /* ok */ } setTimeout(leta, 3000); }
    else if (performance.now() - t0 > 14000) clearInterval(iv);
  }, 200);
}

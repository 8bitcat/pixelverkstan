// 🔗 Djuplänkar i Computer Store Tycoon: computerstoretycoon://… öppnar appen på rätt ställe (URL-schemat står i
// app/ios/App/App/Info.plist). Förlaga: mobilfabriken/js/core/djuplank.js.
//   computerstoretycoon://kompis/<KOD6>   kompislistan, och koden läggs till som kompis (inbjudan /k/<kod> på servern)
//   computerstoretycoon://rum/<KOD4>      gå med i kompisens rum (samarbetsläget via pixelverkstan.8bitcat.io)
//   computerstoretycoon://gava            dagens belöning      ://spela  fortsätt i butiken     ://extra  köpen
//   computerstoretycoon://kompisar        kompislistan         ://karriar  Karriären            ://flerspel
//   computerstoretycoon://utmaningar      Utmaningarna (1.2, notisen 105 och serverpushen)
// Capacitors App-tillägg: 'appUrlOpen' när appen redan kör, getLaunchUrl() när länken startade den. På webben gör
// ?lank=rum/ABCD (eller ?kompis=KOD6) samma sak; ?rum=ABCD tar main.js som förut. Notiser bär { lank } (notiser.js).
import { kodUrLank } from './kompis.js';

export const MAL = ['kompis', 'rum', 'gava', 'spela', 'extra', 'kompisar', 'karriar', 'flerspel', 'installningar', 'utmaningar'];
// url → { mal, kod } eller null
export function tolka(url) {
  const s = String(url || '').trim();
  if (!s) return null;
  const k = /\/k\/([A-Za-z0-9]{6})\b/.exec(s);
  if (k) return { mal: 'kompis', kod: kodUrLank(k[1]) };
  const m = /^(?:[a-z][a-z0-9+.-]*:\/\/|\/?)([a-z]+)(?:\/([A-Za-z0-9]+))?/i.exec(s);
  if (!m) return null;
  const mal = m[1].toLowerCase();
  if (!MAL.includes(mal)) return null;
  if (mal === 'kompis') { const kod = kodUrLank(m[2] || ''); return kod ? { mal, kod } : { mal: 'kompisar' }; }
  if (mal === 'rum') { const kod = String(m[2] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); return kod.length === 4 ? { mal, kod } : null; }
  return { mal };
}

const plugin = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.App || null : null; } catch { return null; } };
// oppna({ mal, kod }) gör jobbet (ui-app.js)
export function djuplankInit(oppna) {
  const kor = (url, ms) => { const t = tolka(url); if (t) setTimeout(() => oppna(t), ms); return t; };
  const P = plugin();
  if (P) {
    try { P.addListener('appUrlOpen', (e) => kor(e?.url, 300))?.catch?.(() => {}); } catch { /* ok */ }
    try { P.getLaunchUrl?.().then((r) => { if (r?.url) kor(r.url, 900); }).catch(() => {}); } catch { /* ok */ }
  }
  try {
    const q = new URLSearchParams(location.search);
    const l = q.get('lank') || (q.get('kompis') ? 'kompis/' + q.get('kompis') : null);
    if (l) kor(l, 900);
  } catch { /* ok */ }
}

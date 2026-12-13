// 🚫 Blockera (App Store-riktlinje 1.2): spelare man inte vill se. Sparas bara på den här enheten (localStorage).
//   spelare   co-op: spelarens pid (hello.pid, samma webbläsare/telefon). Fraser och namn döljs, värden släpper inte in.
//   kompisar  kompislistan: serverns pid (+ kod). Tas bort åt båda hållen och läggs aldrig till igen (kompis.js filtrerar).
const NYCKEL = 'pixelverkstan_blockerade';
let lagring = null;
export function sattLagring(l) { lagring = l; }   // testerna
const store = () => lagring || (typeof localStorage !== 'undefined' ? localStorage : null);
function las() {
  try { const o = JSON.parse(store()?.getItem(NYCKEL) || 'null'); if (o && typeof o === 'object') return { spelare: o.spelare || {}, kompisar: o.kompisar || {} }; } catch { /* trasig */ }
  return { spelare: {}, kompisar: {} };
}
function skriv(o) { try { store()?.setItem(NYCKEL, JSON.stringify(o)); } catch { /* privat läge */ } }

export function blockeraSpelare(pid, namn = '') {
  if (!pid) return;
  const o = las(); o.spelare[String(pid)] = String(namn || '').slice(0, 16); skriv(o);
}
export const spelareBlockerad = (pid) => !!pid && String(pid) in las().spelare;

export function blockeraKompis(pid, { namn = '', kod = '' } = {}) {
  if (!pid) return;
  const o = las(); o.kompisar[String(pid)] = { namn: String(namn || '').slice(0, 16), kod: String(kod || '') }; skriv(o);
}
export const kompisBlockerad = (pid) => !!pid && String(pid) in las().kompisar;
export const kodBlockerad = (kod) => !!kod && Object.values(las().kompisar).some((k) => k.kod && k.kod === String(kod).toUpperCase());

export function blockerade() {
  const o = las();
  return [...Object.entries(o.spelare).map(([id, namn]) => ({ typ: 'spelare', id, namn })), ...Object.entries(o.kompisar).map(([id, k]) => ({ typ: 'kompis', id, namn: k.namn }))];
}
export function avblockera(typ, id) {
  const o = las();
  delete (typ === 'kompis' ? o.kompisar : o.spelare)[String(id)];
  skriv(o);
}

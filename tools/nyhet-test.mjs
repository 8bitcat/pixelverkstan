// Test av serverns nyhetspush (server/src/kompisar.js nyhet, E6 1.1 + 1.2) med en låtsaslagring, en låtsasklocka och
// en låtsas-APNs (fetch fångas). Kör: node tools/nyhet-test.mjs
import crypto from 'crypto';
import { KompisLogik, NYHETER, NYHET_VANTA_MS } from '../server/src/kompisar.js';

let fel = 0, oks = 0;
const ok = (v, t) => { if (v) { oks++; console.log('OK  ', t); } else { fel++; console.log('FEL ', t); } };

class Lager {
  constructor() { this.m = new Map(); }
  async get(k) { return this.m.get(k); }
  async put(k, v) { this.m.set(k, JSON.parse(JSON.stringify(v))); }
  async delete(k) { this.m.delete(k); }
  async list({ prefix }) { return new Map([...this.m].filter(([k]) => k.startsWith(prefix))); }
}
const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const env = { APNS_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }), APNS_KEY_ID: 'TEST', TEAM_ID: 'TEST', APNS_HOST: 'https://apns.test' };
const skickat = [];
globalThis.fetch = async (url, o) => { skickat.push({ url, ...JSON.parse(o.body) }); return new Response('', { status: 200 }); };

let nu = Date.UTC(2026, 11, 20);
const L = new Lager(), K = new KompisLogik(L, env, () => nu);
const tok = (i) => 'ab'.repeat(32) + String(i).padStart(2, '0');
// a: slutade före 1.1 · b: fick 1.1-nyheten och slutade sedan · c: spelar (sedd nyss)
await L.put('p:a', { tok: tok(1), sp: 'sv', sedd: nu - 30 * 864e5 });
await L.put('p:b', { tok: tok(2), sp: 'en', sedd: nu - 30 * 864e5, ny11: nu - 20 * 864e5 });
await L.put('p:c', { tok: tok(3), sp: 'sv', sedd: nu });

// 1) App Store visar 1.1: bara 1.1 är aktiv, väntar två dagar
let butik = '1.1';
let r = await K.nyhet({ lookup: async () => butik });
ok(r.aktiv === '1.1' && !r.sista && r.vantar === 'tid', `1.1 i butiken: aktiv 1.1, väntar (${JSON.stringify(r)})`);
nu += NYHET_VANTA_MS + 1000;
r = await K.nyhet({ lookup: async () => butik });
ok(r.aktiv === '1.1' && r.skickade === 1 && skickat[0]?.aps.alert.title.includes('Ny värld'), `1.1: en notis (a), b har redan fått den, c spelar (${r.skickade})`);
ok(skickat[0]?.lank === 'spela', '1.1: länken spela');

// 2) 1.2 kommer ut: 1.2 blir aktiv, och alla som inte spelat sedan dess ska få «Nya utmaningar!» efter två dagar
butik = '1.2'; skickat.length = 0;
r = await K.nyhet({ lookup: async () => butik });
ok(r.aktiv === '1.2' && r.sista && r.vantar === 'tid', `1.2 i butiken: aktiv 1.2 (sista), väntar`);
nu += NYHET_VANTA_MS + 1000;
r = await K.nyhet({ lookup: async () => butik });
ok(r.skickade === 3 && skickat.every((s) => s.lank === 'utmaningar'), `1.2: alla tre (ingen har spelat sedan 1.2) med länken utmaningar (${r.skickade})`);
ok(skickat.some((s) => s.aps.alert.title === '🏁 Nya utmaningar!') && skickat.some((s) => s.aps.alert.title === '🏁 New challenges!'), '1.2: på mottagarens språk');
r = await K.nyhet({ lookup: async () => butik });
ok(r.forsok === 0 && r.sista, '1.2: ingen får den två gånger, alarmet kan sluta');
ok(NYHETER.at(-1).version === '1.2', 'NYHETER slutar med 1.2');

console.log(fel ? `\n${fel} FEL` : `\nALLT GRÖNT: ${oks} OK, 0 FEL`);
process.exit(fel ? 1 : 0);

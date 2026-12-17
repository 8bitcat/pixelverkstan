// Computer Store Tycoon – kompisar och push. Ett enda Durable Object (Kompisar, namnet 'alla') håller alla spelares
// kompiskoder, namn, butiksläge och pushkoder i sin lagring (SQLite på gratisnivån). Reläet (Rum i index.js) rörs inte.
//
// Identitet: { pid, hemlig, kod }. pid (20 hex) och hemlig (32 hex) väljer servern första gången; hemligheten lämnas
// bara ut då och sparas här som SHA-256. kod = sex tecken (KOD_TECKEN) att ge en kompis, eller länken /k/<kod>.
// Alla förfrågningar är POST med JSON och svaret är { ok: true, … } eller { ok: false, fel }.
//   /spelare    { pid?, hemlig?, namn, sprak, token? }  → { pid, hemlig (bara ny), kod, namn }   skapar eller uppdaterar.
//               Okänd pid/hemlig ger en ny identitet (t.ex. efter /glom).
//   /status     { pid, hemlig, lage }                    → { notiser }   lage = { ar, lokal, butik, rykte, pengar, spelar, rum }
//               «senast sedd» sätts nu. Börjar man spela (spelar: true och var inte «spelar nu») får kompisarna notisen.
//   /oppnat     { pid, hemlig, rum }                     → { notiser }   man har öppnat ett rum (fyra bokstäver): rummet
//               syns hos kompisarna och de får notisen.
//   /bjud       { pid, hemlig, kod }                     → { kompis }    kompisar åt båda hållen direkt. fel: kod, egen, full
//   /kompisar   { pid, hemlig }                          → { kod, kompisar: [{ pid, kod, namn, spelarNu, sedd, lage }] }
//   /ta-bort    { pid, hemlig, kompis }                  tar bort kompisskapet åt båda hållen
//   /blockera   { pid, hemlig, kompis }                  tar bort åt båda hållen och spärrar: den blockerade kan inte
//               lägga till en igen (/bjud svarar fel 'kod', som om koden inte fanns). Bjuder man själv in en blockerad
//               spelare hävs spärren. (App Store-riktlinje 1.2)
//   /registrera { pid, hemlig, token, sprak? }           telefonens pushkod (hex från APNs), token: null tar bort den
//   /glom       { pid, hemlig }                          tar bort allt om spelaren
// Kompisbeställningar (1.1.7, s6): man skickar en kund som vill ha en dator till en kompis butik. Kompisen bygger den,
// får betalt av kunden, och den som skickade får sin del (räknas i appen) när datorn är byggd.
//   /order-skicka { pid, hemlig, kompis, tpl, kund, ar } → { id }   fel: kompis, orderfull (kompisens inkorg), ordermanga
//   /ordrar       { pid, hemlig }                        → { in: [{ id, fran, tpl, kund, ar }], klara: [{ id, till, stj, utg }], ute }
//   /order-ta     { pid, hemlig, id }                    mottagaren tar in kunden (levereras inte igen)
//   /order-klar   { pid, hemlig, id, stj }               mottagaren är klar: stj 1–3 = byggd, 0 = kunden gick
//   /order-hamta  { pid, hemlig, ids }                   den som skickade har fått sin del: posterna tas bort
//   En kund som inte är klar på ORDER_MS räknas som klar med utg: true (den som skickade får veta det).
//   Lagringen: o:<id> = { id, f, t, fn, tn, tpl, kund, ar, s, tagen, klar, stj, utg }, och p:<pid>.oi / .ou = [id].
//   GET /k/<kod>                                         inbjudningssidan (djuplänk + App Store)
// Notisen «{namn} spelar Computer Store Tycoon nu – hjälp till i butiken» går högst en gång per kompis och NOTIS_MS,
// inte till den som själv spelar just nu, och bara om Apple tog emot den räknas den. Död pushkod (410, BadDeviceToken,
// Unregistered) tas bort direkt.
// Lagringen: p:<pid> = { h, n, sp, kod, tok, v: [pid], b: [pid] (blockerade), lage, sedd, np: { pid: t } }, k:<kod> = pid, t:<pushkod> = pid.
// Inget annat sparas: ingen e-post, ingen plats, ingen IP-adress. Hastighetsgränserna ligger bara i minnet.
import { skickaPush } from './apns.js';
import { text, APPNAMN, APPSTORE, SCHEMA, SPRAKEN } from './texter.js';
import { rensaNamn } from '../../js/core/namnfilter.js';   // samma namnfilter som appen (bokstäver, siffror, inga fula ord)

export const KOD_TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // inga I, O, 0, 1
export const KOD_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const PID_RE = /^[0-9a-f]{20}$/, HEM_RE = /^[0-9a-f]{32}$/, TOKEN_RE = /^[0-9a-f]{64,200}$/i, RUM_RE = /^[A-Z]{4}$/;
export const MAX_KOMPISAR = 50;
export const MAX_BLOCKERADE = 200;
export const SPELAR_MS = 3 * 60 * 1000;          // «spelar nu» = sedd senare än så
export const NOTIS_MS = 2 * 3600 * 1000;         // högst en notis per kompis och så lång tid
const SPARA_SEDD_MS = 2 * 60 * 1000;             // «senast sedd» skrivs till lagringen högst så här ofta (annars i minnet)
const MAXKROPP = 4000;
const MIN = 60 * 1000, TIMME = 60 * MIN;
// «Ny värld öppen!» (nyhet ovan)
export const NYHET_VANTA_MS = 48 * TIMME, NYHET_MAX = 400;
// en nyhet per version; den nyaste som App Store visar skickas (den som slutat spela får bara den senaste).
// 1.1 behåller sina gamla nycklar (nyhet:fran, r.ny11) så att det som redan är skickat inte skickas igen.
export const NYHETER = [
  { version: '1.1', fran: 'nyhet:fran', flagga: 'ny11', rubrik: 'nyVarldRubrik', text: 'nyVarld', lank: 'spela', grupp: 'nyhet-11' },
  { version: '1.2', fran: 'nyhet:fran:1.2', flagga: 'ny12', rubrik: 'nyUtmRubrik', text: 'nyUtm', lank: 'utmaningar', grupp: 'nyhet-12' },
];
export const NYHET_VERSION = NYHETER[NYHETER.length - 1].version;
export const jamforVersion = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
export async function appVersionIStore() {
  const r = await fetch(`https://itunes.apple.com/lookup?id=6846566603&country=se&_=${Date.now()}`);
  return (await r.json())?.results?.[0]?.version || null;
}
export const GRANS = { ip: [1200, TIMME], ny: [10, TIMME], bjud: [20, TIMME], order: [30, TIMME] };
export const MAX_ORDER_IN = 5, MAX_ORDER_UT = 5, ORDER_MS = 3 * 24 * TIMME;
const TPL_RE = /^[a-z0-9_-]{1,32}$/i, OID_RE = /^[0-9a-f]{16}$/;

const STYRTECKEN = /[\u0000-\u001f\u007f-\u009f\u200b\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff<>]/g;
const rentText = (nm) => (typeof nm === 'string' ? nm.normalize('NFC').replace(STYRTECKEN, '').trim().slice(0, 16).replace(/[\ud800-\udbff]$/, '').trim() : '');
export function rentNamn(nm, reserv = '') { return rensaNamn(rentText(nm), 16, '') || reserv; }
const ren = (v, n) => rentText(String(v ?? '')).slice(0, n);
const tal = (v, min, max, heltal = true) => { const x = Number(v); if (!Number.isFinite(x)) return min; const y = Math.min(max, Math.max(min, x)); return heltal ? Math.round(y) : y; };
export function rentLage(l) {
  l = l && typeof l === 'object' ? l : {};
  return {
    ar: tal(l.ar, 1970, 2100), lokal: ren(l.lokal, 24), butik: ren(l.butik, 24), rykte: tal(l.rykte, 0, 1000),
    pengar: tal(l.pengar, 0, 12), spelar: l.spelar !== false, rum: RUM_RE.test(String(l.rum ?? '')) ? l.rum : null,
  };
}

export const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const tvattaKod = (k) => String(k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const sprakOk = (s) => (SPRAKEN.includes(s) ? s : null);
export const nyKod = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => KOD_TECKEN[x % 32]).join('');
const html = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Logiken, utan Cloudflare: lager = Durable Objects lagring (get, put, delete; get och put tar också flera nycklar),
 * env = { APNS_KEY, APNS_KEY_ID, TEAM_ID, TOPIC, APNS_HOST }, klocka för testerna.
 */
export class KompisLogik {
  constructor(lager, env = {}, klocka = () => Date.now()) {
    this.lager = lager; this.env = env; this.nu = klocka;
    this.sedd = new Map();                       // pid → senast sedd (minnet; lagringen får den högst var SPARA_SEDD_MS)
    this.hinkar = new Map();
  }

  tillat(nyckel, [max, ms]) {
    const nu = this.nu();
    if (this.hinkar.size > 20000) for (const [k, h] of this.hinkar) if (h.slut <= nu) this.hinkar.delete(k);
    let h = this.hinkar.get(nyckel);
    if (!h || h.slut <= nu) { h = { n: 0, slut: nu + ms }; this.hinkar.set(nyckel, h); }
    if (h.n >= max) return false;
    h.n++;
    return true;
  }

  async svara(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const vag = new URL(req.url).pathname;
    const km = /^\/k\/([A-Za-z0-9]{6})\/?$/.exec(vag);
    if (req.method === 'GET' && km) return this.sida(km[1].toUpperCase(), req);
    if (req.method !== 'POST') return svar({ ok: false, fel: 'adress' }, 404);
    const ip = req.headers.get('cf-connecting-ip') || 'lokal';
    if (!this.tillat('ip:' + ip, GRANS.ip)) return svar({ ok: false, fel: 'manga' }, 429);
    const kropp = await req.text();
    if (kropp.length > MAXKROPP) return svar({ ok: false, fel: 'stor' }, 413);
    let d; try { d = JSON.parse(kropp); } catch { return svar({ ok: false, fel: 'json' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'json' }, 400);
    if (vag === '/spelare') return this.spelare(d, ip);
    const jag = await this.auth(d);
    if (!jag) return svar({ ok: false, fel: 'nyckel' }, 403);
    switch (vag) {
      case '/status': return this.status(jag, d);
      case '/oppnat': return this.oppnat(jag, d);
      case '/bjud': return this.bjud(jag, d);
      case '/kompisar': return this.kompisar(jag);
      case '/ta-bort': return this.taBort(jag, d);
      case '/blockera': return this.blockera(jag, d);
      case '/registrera': return this.registrera(jag, d);
      case '/glom': return this.glom(jag);
      case '/order-skicka': return this.orderSkicka(jag, d);
      case '/ordrar': return this.ordrar(jag);
      case '/order-ta': return this.orderTa(jag, d);
      case '/order-klar': return this.orderKlar(jag, d);
      case '/order-hamta': return this.orderHamta(jag, d);
      default: return svar({ ok: false, fel: 'adress' }, 404);
    }
  }

  async auth(d) {
    const pid = String(d.pid ?? ''), hem = String(d.hemlig ?? '');
    if (!PID_RE.test(pid) || !HEM_RE.test(hem)) return null;
    const r = await this.lager.get('p:' + pid);
    return r && r.h === (await sha(hem)) ? { pid, r } : null;
  }
  spara(jag) { return this.lager.put('p:' + jag.pid, jag.r); }

  async spelare(d, ip) {
    let jag = d.pid ? await this.auth(d) : null, hemlig;
    if (!jag) {
      if (!this.tillat('ny:' + ip, GRANS.ny)) return svar({ ok: false, fel: 'manga' }, 429);
      let kod = '';
      for (let i = 0; i < 8 && !kod; i++) { const k = nyKod(); if (!(await this.lager.get('k:' + k))) kod = k; }
      if (!kod) return svar({ ok: false, fel: 'kod' }, 503);
      hemlig = hex(16);
      jag = { pid: hex(10), r: { h: await sha(hemlig), n: 'Kompis', sp: 'en', kod, tok: null, v: [], lage: null, sedd: 0, np: {} } };
      await this.lager.put('k:' + kod, jag.pid);
    }
    jag.r.n = rentNamn(d.namn, jag.r.n || 'Kompis');
    jag.r.sp = sprakOk(d.sprak) || jag.r.sp || 'en';
    if (d.token !== undefined) await this.sattToken(jag, d.token);
    await this.spara(jag);
    return svar({ ok: true, pid: jag.pid, hemlig, kod: jag.r.kod, namn: jag.r.n });
  }

  // vem spelar nu: sedd nyligen och inte sagt att den slutat
  seddAv(pid, r) { return Math.max(this.sedd.get(pid) || 0, r.sedd || 0); }
  spelarNu(pid, r) { return !!r.lage && r.lage.spelar !== false && this.nu() - this.seddAv(pid, r) < SPELAR_MS; }
  offentlig(pid, r) {
    const nu = this.spelarNu(pid, r);
    const l = r.lage ? { ...r.lage, rum: nu ? r.lage.rum : null } : null;
    return { pid, kod: r.kod, namn: r.n, spelarNu: nu, sedd: this.seddAv(pid, r) || null, lage: l };
  }
  async kompisarAv(jag) {
    const nycklar = jag.r.v.map((p) => 'p:' + p);
    const poster = nycklar.length ? await this.lager.get(nycklar) : new Map();
    const ut = [];
    for (const p of jag.r.v) { const r = poster.get('p:' + p); if (r) ut.push({ pid: p, r }); }
    if (ut.length !== jag.r.v.length) { jag.r.v = ut.map((x) => x.pid); await this.spara(jag); }
    return ut;
  }
  // markera sedd; skriv till lagringen bara om läget ändrats eller det var länge sedan
  async sett(jag, nyttLage) {
    const nu = this.nu(), andrat = nyttLage && JSON.stringify(nyttLage) !== JSON.stringify(jag.r.lage);
    if (this.sedd.size > 50000) for (const [p, t] of this.sedd) if (nu - t > SPELAR_MS) this.sedd.delete(p);
    this.sedd.set(jag.pid, nu);
    if (nyttLage) jag.r.lage = nyttLage;
    if (andrat || nu - (jag.r.sedd || 0) > SPARA_SEDD_MS) { jag.r.sedd = nu; await this.spara(jag); }
  }

  async status(jag, d) {
    const forut = this.spelarNu(jag.pid, jag.r), lage = rentLage(d.lage);
    if (lage.rum === null && jag.r.lage?.rum && d.lage && !('rum' in d.lage)) lage.rum = jag.r.lage.rum;   // rummet står kvar om det inte nämns
    await this.sett(jag, lage);
    let notiser = { forsok: 0, skickade: 0 };
    if (lage.spelar && !forut) notiser = await this.notis(jag, lage.rum);
    return svar({ ok: true, spelarNu: this.spelarNu(jag.pid, jag.r), notiser });
  }

  async oppnat(jag, d) {
    const rum = String(d.rum ?? '');
    if (!RUM_RE.test(rum)) return svar({ ok: false, fel: 'rum' }, 400);
    const lage = { ...(jag.r.lage || rentLage({})), spelar: true, rum };
    await this.sett(jag, lage);
    return svar({ ok: true, notiser: await this.notis(jag, rum) });
  }

  async bjud(jag, d) {
    const kod = tvattaKod(d.kod);
    if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' }, 400);
    if (kod === jag.r.kod) return svar({ ok: false, fel: 'egen' }, 400);
    if (!this.tillat('bjud:' + jag.pid, GRANS.bjud)) return svar({ ok: false, fel: 'manga' }, 429);
    const pid = await this.lager.get('k:' + kod), r = pid ? await this.lager.get('p:' + pid) : null;
    if (!r) return svar({ ok: false, fel: 'kod' }, 404);
    if ((r.b || []).includes(jag.pid)) return svar({ ok: false, fel: 'kod' }, 404);   // den andra har blockerat en
    if ((jag.r.b || []).includes(pid)) jag.r.b = jag.r.b.filter((p) => p !== pid);   // man bjuder själv in: spärren hävs
    const ny = !jag.r.v.includes(pid);
    if (ny) {
      if (jag.r.v.length >= MAX_KOMPISAR || r.v.length >= MAX_KOMPISAR) return svar({ ok: false, fel: 'full' }, 409);
      jag.r.v.push(pid);
      if (!r.v.includes(jag.pid)) r.v.push(jag.pid);
      await this.lager.put({ ['p:' + jag.pid]: jag.r, ['p:' + pid]: r });
      // den andra får veta det (räknas inte mot spelar-notisens gräns)
      if (r.tok && r.tok !== jag.r.tok) await this.push({ pid, r }, jag, 'ny', null);
    }
    return svar({ ok: true, ny, kompis: this.offentlig(pid, r) });
  }

  async kompisar(jag) {
    const lista = await this.kompisarAv(jag);
    const ut = lista.map((k) => this.offentlig(k.pid, k.r));
    ut.sort((a, b) => (b.spelarNu - a.spelarNu) || ((b.sedd || 0) - (a.sedd || 0)));
    return svar({ ok: true, kod: jag.r.kod, namn: jag.r.n, kompisar: ut });
  }

  async taBort(jag, d) {
    const pid = String(d.kompis ?? '');
    if (!PID_RE.test(pid)) return svar({ ok: false, fel: 'kompis' }, 400);
    const r = await this.lager.get('p:' + pid);
    jag.r.v = jag.r.v.filter((p) => p !== pid);
    const ut = { ['p:' + jag.pid]: jag.r };
    if (r) { r.v = r.v.filter((p) => p !== jag.pid); ut['p:' + pid] = r; }
    await this.lager.put(ut);
    return svar({ ok: true });
  }

  async blockera(jag, d) {
    const pid = String(d.kompis ?? '');
    if (!PID_RE.test(pid) || pid === jag.pid) return svar({ ok: false, fel: 'kompis' }, 400);
    const r = await this.lager.get('p:' + pid);
    jag.r.v = jag.r.v.filter((p) => p !== pid);
    jag.r.b = [...(jag.r.b || []).filter((p) => p !== pid), pid].slice(-MAX_BLOCKERADE);
    if (jag.r.np) delete jag.r.np[pid];
    const ut = { ['p:' + jag.pid]: jag.r };
    if (r) { r.v = r.v.filter((p) => p !== jag.pid); if (r.np) delete r.np[jag.pid]; ut['p:' + pid] = r; }
    await this.lager.put(ut);
    return svar({ ok: true });
  }

  async sattToken(jag, token) {
    const ny = token == null || token === '' ? null : String(token).toLowerCase();
    if (ny !== null && !TOKEN_RE.test(ny)) return false;
    if (jag.r.tok === ny) return true;
    if (jag.r.tok) await this.lager.delete('t:' + jag.r.tok);
    if (ny) {
      const annan = await this.lager.get('t:' + ny);                 // samma telefon hade en annan identitet förut
      if (annan && annan !== jag.pid) { const r = await this.lager.get('p:' + annan); if (r && r.tok === ny) { r.tok = null; await this.lager.put('p:' + annan, r); } }
      await this.lager.put('t:' + ny, jag.pid);
    }
    jag.r.tok = ny;
    return true;
  }
  async registrera(jag, d) {
    if (!(await this.sattToken(jag, d.token))) return svar({ ok: false, fel: 'token' }, 400);
    const sp = sprakOk(d.sprak); if (sp) jag.r.sp = sp;
    await this.spara(jag);
    return svar({ ok: true });
  }

  async glom(jag) {
    for (const k of await this.kompisarAv(jag)) { k.r.v = k.r.v.filter((p) => p !== jag.pid); await this.lager.put('p:' + k.pid, k.r); }
    if (jag.r.tok) await this.lager.delete('t:' + jag.r.tok);
    await this.lager.delete(['p:' + jag.pid, 'k:' + jag.r.kod]);
    this.sedd.delete(jag.pid);
    return svar({ ok: true });
  }

  // ---------- Kompisbeställningar (s6) ----------
  // posterna för en lista id; gamla (inte klara på ORDER_MS) blir klara med utg, och borttagna försvinner ur listan
  async orderPoster(ids) {
    const nyc = (ids || []).map((id) => 'o:' + id), m = nyc.length ? await this.lager.get(nyc) : new Map(), nu = this.nu(), ut = [], andrade = {};
    for (const id of ids || []) {
      const o = m.get('o:' + id);
      if (!o) continue;
      if (!o.klar && nu - o.s > ORDER_MS) { o.klar = nu; o.stj = 0; o.utg = true; andrade['o:' + id] = o; }
      ut.push(o);
    }
    if (Object.keys(andrade).length) await this.lager.put(andrade);
    return ut;
  }
  async orderSkicka(jag, d) {
    const pid = String(d.kompis ?? ''), tpl = String(d.tpl ?? '');
    if (!PID_RE.test(pid) || !jag.r.v.includes(pid)) return svar({ ok: false, fel: 'kompis' }, 400);
    if (!TPL_RE.test(tpl)) return svar({ ok: false, fel: 'tpl' }, 400);
    if (!this.tillat('order:' + jag.pid, GRANS.order)) return svar({ ok: false, fel: 'manga' }, 429);
    const r = await this.lager.get('p:' + pid);
    if (!r || (r.b || []).includes(jag.pid) || !(r.v || []).includes(jag.pid)) return svar({ ok: false, fel: 'kompis' }, 400);
    const ute = (await this.orderPoster(jag.r.ou)).filter((o) => !o.klar);
    if (ute.length >= MAX_ORDER_UT) return svar({ ok: false, fel: 'ordermanga' }, 409);
    const inne = (await this.orderPoster(r.oi)).filter((o) => !o.klar);
    if (inne.length >= MAX_ORDER_IN) return svar({ ok: false, fel: 'orderfull' }, 409);
    const o = { id: hex(8), f: jag.pid, t: pid, fn: jag.r.n, tn: r.n, tpl, kund: rentNamn(d.kund, 'Kund'), ar: tal(d.ar, 1970, 2100), s: this.nu(), tagen: 0, klar: 0, stj: 0 };
    jag.r.ou = [...(jag.r.ou || []).filter((id) => id !== o.id), o.id].slice(-20);
    r.oi = [...(r.oi || []), o.id].slice(-20);
    await this.lager.put({ ['o:' + o.id]: o, ['p:' + jag.pid]: jag.r, ['p:' + pid]: r });
    if (r.tok && r.tok !== jag.r.tok) await this.push({ pid, r }, jag, 'order', null).catch(() => {});
    return svar({ ok: true, id: o.id });
  }
  async ordrar(jag) {
    const inn = await this.orderPoster(jag.r.oi), ut = await this.orderPoster(jag.r.ou);
    // inkorgen behåller bara det som inte är klart; utkorgen det som inte är hämtat
    const oi = inn.filter((o) => !o.klar).map((o) => o.id), ou = ut.map((o) => o.id);
    if (oi.join() !== (jag.r.oi || []).join() || ou.join() !== (jag.r.ou || []).join()) { jag.r.oi = oi; jag.r.ou = ou; await this.spara(jag); }
    return svar({
      ok: true,
      in: inn.filter((o) => !o.klar && !o.tagen).map((o) => ({ id: o.id, fran: o.fn, tpl: o.tpl, kund: o.kund, ar: o.ar })),
      tagna: inn.filter((o) => !o.klar && o.tagen).map((o) => o.id),
      klara: ut.filter((o) => o.klar).map((o) => ({ id: o.id, till: o.tn, tpl: o.tpl, kund: o.kund, stj: o.stj, utg: !!o.utg })),
      ute: ut.filter((o) => !o.klar).length,
    });
  }
  async egenOrder(jag, d, falt) {
    const id = String(d.id ?? '');
    if (!OID_RE.test(id)) return null;
    const o = await this.lager.get('o:' + id);
    return o && o[falt] === jag.pid ? o : null;
  }
  async orderTa(jag, d) {
    const o = await this.egenOrder(jag, d, 't');
    if (!o || o.klar) return svar({ ok: false, fel: 'order' }, 404);
    if (!o.tagen) { o.tagen = this.nu(); await this.lager.put('o:' + o.id, o); }
    return svar({ ok: true });
  }
  async orderKlar(jag, d) {
    const o = await this.egenOrder(jag, d, 't');
    if (!o) return svar({ ok: false, fel: 'order' }, 404);
    if (!o.klar) {
      o.klar = this.nu(); o.stj = tal(d.stj, 0, 3);
      jag.r.oi = (jag.r.oi || []).filter((id) => id !== o.id);
      await this.lager.put({ ['o:' + o.id]: o, ['p:' + jag.pid]: jag.r });
      const r = o.stj ? await this.lager.get('p:' + o.f) : null;
      if (r?.tok && r.tok !== jag.r.tok) await this.push({ pid: o.f, r }, jag, 'orderKlar', null).catch(() => {});
    }
    return svar({ ok: true });
  }
  async orderHamta(jag, d) {
    const ids = (Array.isArray(d.ids) ? d.ids : []).map(String).filter((id) => OID_RE.test(id)).slice(0, 20);
    const poster = ids.length ? await this.lager.get(ids.map((id) => 'o:' + id)) : new Map();
    const bort = ids.filter((id) => { const o = poster.get('o:' + id); return o && o.f === jag.pid && o.klar; });
    if (bort.length) {
      await this.lager.delete(bort.map((id) => 'o:' + id));
      jag.r.ou = (jag.r.ou || []).filter((id) => !bort.includes(id));
      await this.spara(jag);
    }
    return svar({ ok: true, hamtade: bort.length });
  }

  // notisen «spelar nu» till kompisarna: bara de som har en pushkod, inte själva spelar nu, och inte fått en på NOTIS_MS
  async notis(jag, rum) {
    const nu = this.nu(), np = jag.r.np || (jag.r.np = {});
    for (const [p, t] of Object.entries(np)) if (nu - t >= NOTIS_MS) delete np[p];
    const till = (await this.kompisarAv(jag)).filter((k) => k.r.tok && k.r.tok !== jag.r.tok && !np[k.pid] && !this.spelarNu(k.pid, k.r));
    const resultat = await Promise.all(till.map((k) => this.push(k, jag, 'spelar', rum)));
    let skickade = 0;
    till.forEach((k, i) => { if (resultat[i].status === 200) { np[k.pid] = nu; skickade++; } });
    await this.spara(jag);
    return { forsok: till.length, skickade, svar: resultat.map((s) => s.reason || s.status) };
  }
  async push(till, fran, slag, rum) {
    const s = await skickaPush(this.env, till.r.tok, {
      title: APPNAMN, body: text(till.r.sp, slag, { namn: fran.r.n }),
      data: { lank: slag.startsWith('order') ? 'spela' : 'kompis', kod: fran.r.kod, rum: rum || null }, grupp: 'kompis-' + fran.pid,
    });
    if (s.glom) {
      await this.lager.delete('t:' + till.r.tok);
      const r = await this.lager.get('p:' + till.pid);
      if (r) { r.tok = null; await this.lager.put('p:' + till.pid, r); }
      till.r.tok = null;
    }
    return s;
  }

  // Nyheten (1.1 «Ny värld öppen!», 1.2 «Nya utmaningar!», E6): en gång till spelare med push som inte har spelat sedan
  // versionen kom ut. Körs av alarmet nedan. Första gången App Store visar versionen sparas tiden (N.fran); efter två
  // dagar (så att telefonerna hunnit uppdatera) får de som inte setts sedan dess en notis, högst NYHET_MAX per körning.
  // Svaret: { aktiv: version eller null, sista: true när den nyaste nyheten är den aktiva }.
  async nyhet({ lookup = appVersionIStore, nyheter = NYHETER } = {}) {
    const nu = this.nu();
    let N = null, fran = null, butik;
    for (let i = nyheter.length - 1; i >= 0 && !N; i--) {
      let f = await this.lager.get(nyheter[i].fran);
      if (!f) {
        if (butik === undefined) butik = await lookup().catch(() => null);
        if (!butik || jamforVersion(butik, nyheter[i].version) < 0) continue;
        f = nu; await this.lager.put(nyheter[i].fran, f);
      }
      N = nyheter[i]; fran = f;
    }
    const sista = N === nyheter[nyheter.length - 1];
    if (!N) return { ok: true, aktiv: null, sista, vantar: butik || 'okänd' };
    if (nu - fran < NYHET_VANTA_MS || typeof this.lager.list !== 'function') return { ok: true, aktiv: N.version, sista, fran, vantar: 'tid' };
    let forsok = 0, skickade = 0;
    for (const [k, r] of await this.lager.list({ prefix: 'p:' })) {
      if (forsok >= NYHET_MAX) break;
      if (!r || !r.tok || r[N.flagga] || Math.max(this.sedd.get(k.slice(2)) || 0, r.sedd || 0) >= fran) continue;
      forsok++;
      const s = await skickaPush(this.env, r.tok, { title: text(r.sp, N.rubrik), body: text(r.sp, N.text), data: { lank: N.lank }, grupp: N.grupp, giltig: 24 * 3600 });
      if (s.status === 200) { r[N.flagga] = nu; skickade++; await this.lager.put(k, r); }
      else if (s.glom) { await this.lager.delete('t:' + r.tok); r.tok = null; await this.lager.put(k, r); }
    }
    return { ok: true, aktiv: N.version, sista, fran, forsok, skickade };
  }

  // GET /k/<kod>: inbjudningssidan i spelets pixelstil. Har man appen öppnar djuplänken den, annars App Store.
  async sida(kod, req) {
    const pid = KOD_RE.test(kod) ? await this.lager.get('k:' + kod) : null, r = pid ? await this.lager.get('p:' + pid) : null;
    const sp = /^sv\b/i.test(req.headers.get('accept-language') || '') ? 'sv' : (r?.sp === 'sv' ? 'sv' : 'en');
    const t = (k, v) => html(text(sp, k, v)), oppna = `${SCHEMA}://kompis/${kod}`;
    const sida = `<!doctype html><html lang="${sp}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${html(APPNAMN)} – ${t('sidaRubrik')}</title>
<meta property="og:title" content="${html(APPNAMN)}"><meta property="og:description" content="${r ? t('sidaBjuder', { namn: r.n }) : t('sidaRubrik')}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=VT323&family=Jersey+10&display=swap" rel="stylesheet">
<style>
:root{--bg:#14101f;--kort:#221a35;--kant:#3c2f5c;--text:#f2ecff;--dim:#a99cc8;--gul:#ffd23f;--gron:#3ddc84;--bla:#4aa8ff}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:var(--bg);color:var(--text);font:22px/1.25 VT323,monospace;display:flex;align-items:center;justify-content:center;padding:24px 16px;
background-image:linear-gradient(rgba(255,255,255,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.03) 1px,transparent 1px);background-size:8px 8px}
.kort{width:100%;max-width:440px;background:var(--kort);border:4px solid var(--kant);box-shadow:0 0 0 4px #000,8px 8px 0 4px #000;padding:22px 18px;text-align:center}
h1{font:400 40px/1 'Jersey 10',VT323,monospace;margin:0 0 4px;color:var(--gul);letter-spacing:1px;text-shadow:3px 3px 0 #000}
.rubrik{color:var(--dim);margin:0 0 16px}.bjuder{font-size:26px;margin:8px 0 14px}
.kod{display:flex;gap:6px;justify-content:center;margin:6px 0 18px}.kod span{width:44px;height:54px;display:grid;place-items:center;font:400 38px 'Jersey 10',VT323,monospace;background:#000;color:var(--gul);border:3px solid var(--kant)}
a.knapp{display:block;min-height:48px;margin:10px 0;padding:10px 14px;font:400 28px 'Jersey 10',VT323,monospace;text-decoration:none;color:#06140b;background:var(--gron);border:3px solid #000;box-shadow:inset -4px -4px 0 rgba(0,0,0,.25),4px 4px 0 #000}
a.knapp.bla{background:var(--bla);color:#04101f}.hjalp{color:var(--dim);font-size:19px;margin:14px 0 0}
</style>
<div class="kort">
<h1>${html(APPNAMN)}</h1><p class="rubrik">${t('sidaRubrik')}</p>
${r ? `<p class="bjuder">${t('sidaBjuder', { namn: r.n })}</p><p class="rubrik">${t('sidaKod')}</p>
<div class="kod">${kod.split('').map((c) => `<span>${html(c)}</span>`).join('')}</div>
<a class="knapp" href="${oppna}">▶ ${t('sidaOppna')}</a>` : `<p class="bjuder">${t('sidaOkand')}</p>`}
<a class="knapp bla" href="${APPSTORE}">⬇ ${t('sidaHamta')}</a>
<p class="hjalp">${t('sidaHjalp')}</p>
</div>
${r ? `<script>if(/iPhone|iPad|iPod/.test(navigator.userAgent))setTimeout(function(){location.href=${JSON.stringify(oppna)}},400)</script>` : ''}
</html>`;
    return new Response(sida, { status: r ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
}

// Nyheten körs av ett alarm var 6:e timme (gratis, till skillnad från fler cron-jobb). Alarmet sätts av första anropet
// efter driftsättningen och sätter sedan nästa själv; det slutar när den NYASTE nyheten är skickad till alla
// (nyhet:klar:<version>). En ny version i NYHETER startar alltså alarmet igen vid nästa driftsättning.
export const NYHET_VARV_MS = 6 * TIMME;
export class Kompisar {
  constructor(state, env) { this.state = state; this.logik = new KompisLogik(state.storage, env); }
  async fetch(req) {
    if (new URL(req.url).pathname === '/intern/nyhet') return svar(await this.logik.nyhet());   // bara inifrån (index.js scheduled)
    try { if (!(await this.state.storage.get('nyhet:klar:' + NYHET_VERSION)) && !(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + 60 * 1000); } catch { /* inga alarm (test) */ }
    return this.logik.svara(req);
  }
  async alarm() {
    const r = await this.logik.nyhet().catch((e) => ({ ok: false, fel: String(e) }));
    console.log('nyhet', JSON.stringify(r));
    if (r.ok && r.sista && r.forsok === 0) { await this.state.storage.put('nyhet:klar:' + NYHET_VERSION, Date.now()); return; }   // alla som ska ha den nyaste har fått den
    await this.state.storage.setAlarm(Date.now() + NYHET_VARV_MS);
  }
}

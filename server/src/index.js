// Computer Store Tycoon (Pixelverkstan) – egen server på https://pixelverkstan.8bitcat.io (Cloudflare Worker).
//   wss://pixelverkstan.8bitcat.io/rum/ABCD?roll=vard|gast&id=<id>&nyckel=<nyckel>   reläet för samarbetsläget
//   GET  /rum/ABCD                     rumsannonsen: { finns, gaster, max } (lobbyn kan fråga innan den ansluter)
//   POST /spelare, /status, /oppnat, /bjud, /kompisar, /ta-bort, /blockera, /registrera, /glom   kompisar + push (kompisar.js)
//   POST /order-skicka, /ordrar, /order-ta, /order-klar, /order-hamta                           kompisbeställningar (kompisar.js)
//   GET  /k/<kod>                      inbjudningssidan
// Klienterna: js/core/relay.js (samma gränssnitt som Net i js/core/net.js) och js/core/kompis.js.
//
// ---------------------------------------------------------------- reläet (ett Durable Object per rumskod)
// En värd + högst MAX_GASTER gäster. Servern väljer ingenting i spelet: den skickar bara vidare.
// Klient → server: en ram = huvud (JSON) + '\n' + meddelandet (JSON, skickas vidare oläst):
//   värden  {"a":"alla","utom"?:id} · {"a":"en","till":id} · {"a":"kasta","id":id} (koppla bort en gäst) ·
//           {"a":"stang"} (värden stänger rummet)
//   gästen  {} (allt går till värden)
//   båda    texten 'ping' → 'pong' (svaras utan att väcka objektet; håller anslutningen och visar att den lever)
// Server → klient (JSON):
//   {t:'_hej', roll, gaster:[id] (värden), vard: bool (gästen), ater: bool}   anslutningen är klar
//   {t:'_nej', fel:'ingen'|'full'|'upptagen'|'trasig'}                       anslutningen nekas och stängs
//   {t:'_d', f: id|'host', m}       ett meddelande (f = avsändaren; värden heter alltid 'host')
//   {t:'_in', id} / {t:'_ut', id}   till värden: en gäst kom / gick
//   {t:'_vardborta'} / {t:'_vardin'} till gästerna: värdens uppkoppling tappades / är tillbaka
//   {t:'_vardut'}                   till gästerna: värden har stängt rummet (eller kom inte tillbaka)
//   {t:'_kastad'}                   till en gäst: värden kopplade bort dig
// Tappad uppkoppling (stängd med annan kod än 1000/1001, eller tyst i DOD_MS): platsen hålls i NAD_MS. Kommer samma
// id med samma nyckel tillbaka märker de andra inget, och det som skickades till den under tiden (KO_MAX) kommer fram.
// Kommer den inte tillbaka: gäst → '_ut' till värden; värd → '_vardut' till alla och rummet töms.
import { Kompisar, CORS } from './kompisar.js';
export { Kompisar };

const MAX_GASTER = 4, MAXLANGD = 900000, NAD_MS = 25000, DOD_MS = 40000, KOLL_MS = 15000, KO_MAX = 300;
const ID_RE = /^[A-Za-z0-9]{4,16}$/, NYCKEL_RE = /^[A-Za-z0-9]{8,40}$/;
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
const KOMPISVAGAR = new Set(['/spelare', '/status', '/oppnat', '/bjud', '/kompisar', '/ta-bort', '/blockera', '/registrera', '/glom',
  '/order-skicka', '/ordrar', '/order-ta', '/order-klar', '/order-hamta']);   // kompisbeställningar (s6)

export default {
  async fetch(req, env) {
    const vag = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const m = /^\/rum\/([A-Z]{4})\/?$/.exec(vag);
    if (m) return env.RUM.get(env.RUM.idFromName(m[1])).fetch(req);
    if (KOMPISVAGAR.has(vag) || /^\/k\/[A-Za-z0-9]{6}\/?$/.test(vag)) return env.KOMPISAR.get(env.KOMPISAR.idFromName('alla')).fetch(req);
    if (vag === '/' || vag === '') return json({ ok: true, app: 'pixelverkstan', namn: 'Computer Store Tycoon', tjanster: ['rum', 'kompisar'], v: 1 });
    return json({ ok: false, fel: 'adress' }, 404);
  },
  // cron (wrangler.toml [triggers]): «Ny värld öppen!» till spelare som slutat (kompisar.js nyhet)
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(env.KOMPISAR.get(env.KOMPISAR.idFromName('alla')).fetch('https://intern/intern/nyhet').then((r) => r.text()).then((t) => console.log('nyhet', t)));
  },
};

export class Rum {
  constructor(state) {
    this.state = state;
    this.ko = new Map();                             // 'roll:id' → ramar som väntar på en tappad anslutning (minnet)
    try { state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch { /* lokalt */ }
  }
  info(ws) { try { return ws.deserializeAttachment() || {}; } catch { return {}; } }
  aktiva() { return this.state.getWebSockets().filter((w) => { const i = this.info(w); return i.roll && !i.ut; }); }
  vard() { return this.aktiva().find((w) => this.info(w).roll === 'vard') || null; }
  gast(id) { return this.aktiva().find((w) => { const i = this.info(w); return i.roll === 'gast' && i.id === id; }) || null; }
  gaster() { return this.aktiva().filter((w) => this.info(w).roll === 'gast'); }
  async borta() { return (await this.state.storage.get('borta')) || {}; }
  skicka(ws, s) { try { ws.send(typeof s === 'string' ? s : JSON.stringify(s)); return true; } catch { return false; } }
  slang(ws, kod, varfor) { try { ws.serializeAttachment({ ...this.info(ws), ut: true }); } catch { /* stängd */ } try { ws.close(kod, varfor); } catch { /* stängd */ } }
  koa(nyckel, ram) { let k = this.ko.get(nyckel); if (!k) this.ko.set(nyckel, (k = [])); if (k.length < KO_MAX) k.push(ram); }
  tom(nyckel, ws) { const k = this.ko.get(nyckel); this.ko.delete(nyckel); for (const r of k || []) this.skicka(ws, r); }
  async larm() { if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + KOLL_MS); }
  async rensa() { this.ko.clear(); await this.state.storage.deleteAlarm(); await this.state.storage.deleteAll(); }

  async fetch(req) {
    const url = new URL(req.url);
    const b = await this.borta(), bortaVard = Object.values(b).find((x) => x.roll === 'vard');
    if (req.headers.get('Upgrade') !== 'websocket') {
      const gaster = this.gaster().length + Object.values(b).filter((x) => x.roll === 'gast').length;
      return json({ ok: true, finns: !!(this.vard() || bortaVard), gaster, max: MAX_GASTER });
    }
    const roll = url.searchParams.get('roll') === 'vard' ? 'vard' : 'gast';
    const id = url.searchParams.get('id') || '', nyckel = url.searchParams.get('nyckel') || '';
    const [klient, server] = Object.values(new WebSocketPair());
    const nej = (fel) => { server.accept(); server.send(JSON.stringify({ t: '_nej', fel })); server.close(4000, fel); return new Response(null, { status: 101, webSocket: klient }); };
    if (!ID_RE.test(id) || !NYCKEL_RE.test(nyckel) || id === 'host') return nej('trasig');

    if (roll === 'vard') {
      const gammal = this.vard(), gi = gammal && this.info(gammal);
      if (gi && (gi.id !== id || gi.nyckel !== nyckel)) return nej('upptagen');
      if (!gi && bortaVard && (bortaVard.id !== id || bortaVard.nyckel !== nyckel)) return nej('upptagen');
      const ater = !!(gi || bortaVard);
      if (gammal) this.slang(gammal, 4001, 'ersatt');
      if (bortaVard) { delete b['vard:' + id]; await this.state.storage.put('borta', b); }
      this.state.acceptWebSocket(server);
      server.serializeAttachment({ roll, id, nyckel, in: Date.now() });
      const gaster = [...this.gaster().map((w) => this.info(w).id), ...Object.values(b).filter((x) => x.roll === 'gast').map((x) => x.id)];
      this.skicka(server, { t: '_hej', roll, gaster, ater });
      if (ater) { this.tom('vard:' + id, server); for (const g of this.gaster()) this.skicka(g, { t: '_vardin' }); }
      await this.larm();
      return new Response(null, { status: 101, webSocket: klient });
    }

    const v = this.vard();
    if (!v && !bortaVard) return nej('ingen');
    const gammal = this.gast(id), bg = b['gast:' + id];
    if (gammal && this.info(gammal).nyckel !== nyckel) return nej('upptagen');
    if (bg && bg.nyckel !== nyckel) return nej('upptagen');
    const ater = !!(gammal || bg);
    if (!ater && this.gaster().length + Object.values(b).filter((x) => x.roll === 'gast').length >= MAX_GASTER) return nej('full');
    if (gammal) this.slang(gammal, 4001, 'ersatt');
    if (bg) { delete b['gast:' + id]; await this.state.storage.put('borta', b); }
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ roll, id, nyckel, in: Date.now() });
    this.skicka(server, { t: '_hej', roll, vard: !!v, ater });
    if (ater) this.tom('gast:' + id, server);
    else if (v) this.skicka(v, { t: '_in', id });   // är värden borta får den gästen i '_hej' när den kommer tillbaka
    await this.larm();
    return new Response(null, { status: 101, webSocket: klient });
  }

  async webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAXLANGD) return;
    const jag = this.info(ws);
    if (!jag.roll || jag.ut) return;
    const nl = text.indexOf('\n');
    if (nl < 0) return;
    let h; try { h = JSON.parse(text.slice(0, nl)); } catch { return; }
    const kropp = text.slice(nl + 1);
    if (kropp[0] !== '{') return;
    if (jag.roll === 'gast') {
      const ram = `{"t":"_d","f":${JSON.stringify(jag.id)},"m":${kropp}}`;
      const v = this.vard();
      if (v) this.skicka(v, ram);
      else for (const x of Object.values(await this.borta())) if (x.roll === 'vard') this.koa('vard:' + x.id, ram);
      return;
    }
    // värden
    if (h.a === 'stang') return this.stang();
    if (h.a === 'kasta') {
      const g = this.gast(String(h.id));
      if (g) { this.skicka(g, { t: '_kastad' }); this.slang(g, 1000, 'kastad'); }
      const b = await this.borta();
      if (b['gast:' + h.id]) { delete b['gast:' + h.id]; await this.state.storage.put('borta', b); }
      this.ko.delete('gast:' + h.id);
      return;
    }
    const ram = `{"t":"_d","f":"host","m":${kropp}}`;
    if (h.a === 'en') {
      const g = this.gast(String(h.till));
      if (g) this.skicka(g, ram);
      else if ((await this.borta())['gast:' + h.till]) this.koa('gast:' + h.till, ram);
      return;
    }
    if (h.a === 'alla') {
      for (const g of this.gaster()) if (this.info(g).id !== h.utom) this.skicka(g, ram);
      for (const x of Object.values(await this.borta())) if (x.roll === 'gast' && x.id !== h.utom) this.koa('gast:' + x.id, ram);
    }
  }

  // värden går: alla gäster får veta det och rummet töms
  async stang() {
    for (const w of this.state.getWebSockets()) {
      const i = this.info(w);
      if (i.roll === 'gast' && !i.ut) this.skicka(w, { t: '_vardut' });
      if (!i.ut) this.slang(w, 1000, 'stangt');
    }
    await this.rensa();
  }

  // en anslutning är borta: avsiktligt (1000/1001) → direkt; annars hålls platsen i NAD_MS
  async borte(ws, kod) {
    const i = this.info(ws);
    if (!i.roll || i.ut) return;
    try { ws.serializeAttachment({ ...i, ut: true }); } catch { /* stängd */ }
    if (kod === 1000 || kod === 1001) {
      if (i.roll === 'vard') return this.stang();
      const v = this.vard();
      if (v) this.skicka(v, { t: '_ut', id: i.id });
      this.ko.delete('gast:' + i.id);
      return this.kollaTomt();
    }
    const b = await this.borta();
    b[i.roll + ':' + i.id] = { roll: i.roll, id: i.id, nyckel: i.nyckel, t: Date.now() };
    await this.state.storage.put('borta', b);
    if (i.roll === 'vard') for (const g of this.gaster()) this.skicka(g, { t: '_vardborta' });
    await this.larm();
  }
  async kollaTomt() {
    if (!this.aktiva().length && !Object.keys(await this.borta()).length) await this.rensa();
  }
  async webSocketClose(ws, kod) {
    try { ws.close(kod === 1005 || kod === 1006 || kod === 1015 ? 1000 : kod); } catch { /* redan stängd */ }
    await this.borte(ws, kod);
  }
  async webSocketError(ws) { await this.borte(ws, 1006); }

  // var KOLL_MS: tysta anslutningar (inget 'ping' på DOD_MS) räknas som tappade; platser som hållits för länge släpps
  async alarm() {
    const nu = Date.now();
    for (const w of this.aktiva()) {
      const i = this.info(w);
      let senast = i.in || 0;
      try { const t = this.state.getWebSocketAutoResponseTimestamp(w); if (t) senast = Math.max(senast, t.getTime()); } catch { /* lokalt */ }
      if (nu - senast > DOD_MS) { await this.borte(w, 4004); try { w.close(4004, 'tyst'); } catch { /* stängd */ } }
    }
    const b = await this.borta();
    let andrat = false;
    for (const [nyckel, x] of Object.entries(b)) {
      if (nu - x.t < NAD_MS) continue;
      delete b[nyckel]; andrat = true; this.ko.delete(nyckel);
      if (x.roll === 'vard') return this.stang();
      const v = this.vard();
      if (v) this.skicka(v, { t: '_ut', id: x.id });
    }
    if (andrat) await this.state.storage.put('borta', b);
    if (this.aktiva().length || Object.keys(b).length) await this.state.storage.setAlarm(Date.now() + KOLL_MS);
    else await this.rensa();
  }
}

// Samarbetsläget via vår egen server (wss://pixelverkstan.8bitcat.io/rum/<KOD>) i stället för de publika
// MQTT-mäklarna i net.js. Klassen Relay har EXAKT samma gränssnitt som Net (js/core/net.js), så bytet är en rad i
// main.js:  import { Relay as Net, cleanCode } from './core/relay.js';
//   on(type, fn(msg, from)) · async host(wanted?) → kod · async join(kod) · code · role ('host'|'client'|null) · id
//   send(msg) (gäst → värd) · sendTo(id, msg) · broadcast(msg, except?) (värd → gäster) · drop(id) · close()
//   lastRecv · hostConn (sann för en ansluten gäst) · conns (värden: id → {id, send}) · status() · stats
// Händelser utöver spelets egna meddelanden (msg.t): värden får 'peer-join' och 'peer-leave' ({}, id), gästen får
// 'host-leave' ({}) när värden stänger rummet, inte kommer tillbaka eller kopplar bort en, och alla får 'status'.
//
// Tappas uppkopplingen (mobilnät, telefonen somnar) ansluter Relay igen själv med samma id och nyckel: servern håller
// platsen i ~25 s och de andra märker inget. Viktiga meddelanden (allt utom tick/pos/cur/ping) kommer alltid fram, i
// ordning och bara en gång: varje länk (värd ↔ gäst) numrerar dem, mottagaren kvitterar ('ack') och ber om det som
// saknas ('igen', också direkt efter en återanslutning), och avsändaren sparar det okvitterade (LOGG_MAX) och skickar
// om det. Flyktiga meddelanden skickas högst var VOL_MS (det senaste vinner) och tappas när anslutningen är nere.
// Meddelandet på nätet: { s: { <mottagarens id>: nummer }, d: <spelets meddelande> } ({ d } för flyktiga) eller
// kontroll { k: 'ack', n } / { k: 'igen', fran, svar }. Serverns protokoll står överst i server/src/index.js.
import { $t } from './i18n.js';

const HOST = 'pixelverkstan.8bitcat.io';
export const SERVER_WS = 'wss://' + HOST;
const VOLATILE = new Set(['tick', 'pos', 'cur', 'ping']);   // får tappas, nästa kommer strax
const VOL_MS = 60;            // högst så ofta per flyktig typ och mottagare (resten slås ihop till det senaste)
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const TAKT_MS = 1000, PING_VAR = 5, TYST_MS = 15000, OPPNA_MS = 8000;
const LOGG_MAX = 3000;        // okvitterade meddelanden per länk som sparas för omsändning
const IGEN_MS = 3000, HOPPA_MS = 10000;   // lucka: be om det saknade igen efter 3 s; ge upp och gå vidare efter 10 s
const ATER_MS = [300, 1000, 2000, 3000, 5000, 5000, 8000, 10000, 10000, 10000];   // gästen ger upp efter sista (~55 s)

// Spelartexterna samlade (lätta att översätta)
export const TEXT = {
  via: 'via servern',
  ater: $t('återansluter …'),
  vardBorta: $t('värden återansluter …'),
  nat: $t`Ingen kontakt med servern (${HOST}). Kolla internet och försök igen.`,
  kodLangd: $t('Rumskoden har fyra bokstäver.'),
  ingen: (kod) => $t`Hittar inget rum med koden ${kod}. Är värdens butik igång?`,
  full: $t('Rummet är fullt (värden och fyra kompisar).'),
  upptagen: $t('Kunde inte gå med i rummet just nu. Försök igen.'),
  inget: $t('Kunde inte skapa ett rum just nu. Försök igen.'),
};

const rnd = (n, abc = LETTERS) => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
export const makeCode = () => rnd(4);
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const decode = (s) => { try { return JSON.parse(s); } catch { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fel = (msg, kod) => Object.assign(new Error(msg), { fel: kod });
// lokala prov kan peka om servern med ?relay=ws://localhost:8787 (bara från localhost)
function serverUrl() {
  try {
    const q = new URLSearchParams(location.search).get('relay');
    if (q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^wss?:\/\//.test(q)) return q.replace(/\/$/, '');
  } catch { /* inte i en webbläsare */ }
  return SERVER_WS;
}

export class Relay {
  constructor(opts = {}) {
    this.url = opts.url || serverUrl();
    this.role = null;        // 'host' | 'client' | null
    this.code = null;
    this.myId = rnd(8, ALNUM);
    this.nyckel = rnd(24, ALNUM);   // visar för servern att en återanslutning är samma spelare
    this.conns = new Map();  // värden: id → { id, send }
    this.hostConn = null;    // gästen: { send } när den är med
    this.handlers = {};
    this.closed = false;
    this.over = false;       // gästen: rummet är slut, anslut inte igen
    this.lastRecv = Date.now();
    this.ws = null; this.uppe = false; this.vardBorta = false;
    this.hord = 0; this.tries = 0; this.aterPagar = false; this.varvet = 0;
    this.vol = new Map();
    this.lankar = new Map(); // motpartens id → { n, logg, in, vant, gapT, igenT, ackat }
    this.stats = { sent: 0, recv: 0, resent: 0, dups: 0, skipped: 0, reconnects: 0, sentT: {}, recvT: {} };
    this.onWake = () => { if (!this.closed && !this.over && this.role && !this.isOpen()) { this.tries = 0; this.kick(); } };
  }
  on(type, fn) { (this.handlers[type] ||= []).push(fn); return this; }
  emit(type, msg, from) { for (const fn of this.handlers[type] || []) { try { fn(msg, from); } catch (e) { console.error(e); } } }
  get id() { return this.role === 'host' ? 'host' : this.myId; }
  get broker() { return this.role ? HOST : null; }
  isOpen() { return this.uppe && this.ws?.readyState === 1; }
  status() {
    if (!this.role) return null;
    return { broker: HOST, mode: !this.uppe ? TEXT.ater : this.vardBorta ? TEXT.vardBorta : TEXT.via };
  }
  changed() { this.emit('status', this.status()); }

  // ---------- Anslutningen ----------
  open(roll) {
    return new Promise((resolve, reject) => {
      const u = `${this.url}/rum/${this.code}?roll=${roll}&id=${this.myId}&nyckel=${this.nyckel}`;
      let ws, klar = false;
      try { ws = new WebSocket(u); } catch { reject(fel(TEXT.nat, 'nat')); return; }
      const gammal = this.ws; this.ws = ws;
      if (gammal && gammal !== ws) { gammal.onclose = gammal.onmessage = null; try { gammal.close(4100, 'igen'); } catch { /* stängd */ } }
      const timer = setTimeout(() => { if (klar) return; klar = true; ws.onclose = null; try { ws.close(4100, 'tid'); } catch { /* */ } reject(fel(TEXT.nat, 'nat')); }, OPPNA_MS);
      ws.onmessage = (e) => {
        if (this.ws !== ws) return;
        this.hord = Date.now();
        if (e.data === 'pong') return;
        const m = typeof e.data === 'string' ? decode(e.data) : null;
        if (!m) return;
        if (!klar) {
          if (m.t === '_hej') { klar = true; clearTimeout(timer); this.hej(m); resolve(m); return; }
          if (m.t === '_nej') { klar = true; clearTimeout(timer); ws.onclose = null; reject(fel(this.nejText(m.fel), m.fel)); return; }
        }
        this.frame(m);
      };
      ws.onclose = () => {
        if (!klar) { klar = true; clearTimeout(timer); reject(fel(TEXT.nat, 'nat')); return; }
        if (this.ws === ws) this.tappad();
      };
      ws.onerror = () => { /* onclose kommer */ };
    });
  }
  nejText(f) { return f === 'ingen' ? TEXT.ingen(this.code) : f === 'full' ? TEXT.full : f === 'upptagen' ? TEXT.upptagen : TEXT.nat; }

  hej(m) {
    const forsta = !this.uppeNagonGang;
    this.uppe = true; this.uppeNagonGang = true; this.tries = 0; this.hord = Date.now();
    if (this.role === 'host') {
      if (!m.ater) this.lankar.clear();                     // nytt rum (eller rummet hann tömmas): allt börjar om
      // gästerna enligt servern (de som gick under tiden → peer-leave, nya → peer-join)
      const dar = new Set(m.gaster || []);
      for (const id of [...this.conns.keys()]) if (!dar.has(id)) { this.conns.delete(id); this.lankar.delete(id); this.emit('peer-leave', {}, id); }
      for (const id of dar) if (!this.conns.has(id)) this.addConn(id);
      if (m.ater) for (const id of this.conns.keys()) this.kontrollTill(id, { k: 'igen', fran: this.lank(id).in + 1 });
    } else {
      if (!forsta && !m.ater) { this.slut(); return; }      // platsen hann släppas: värden har redan tagit bort oss
      this.vardBorta = !m.vard;
      this.hostConn ||= { send: (msg) => this.send(msg) };
      if (m.ater) this.kontrollTill('host', { k: 'igen', fran: this.lank('host').in + 1 });
    }
    this.startaTakt();
    this.changed();
  }
  addConn(id) {
    if (this.conns.has(id)) return;
    this.lankar.delete(id);
    this.conns.set(id, { id, send: (msg) => this.sendTo(id, msg) });
    this.emit('peer-join', {}, id);
    this.changed();
  }
  frame(m) {
    switch (m.t) {
      case '_d':
        this.stats.recv++;
        if (this.role === 'host') { if (this.conns.has(m.f)) this.motta(m.m, m.f); }
        else this.motta(m.m, 'host');
        return;
      case '_in': if (this.role === 'host') this.addConn(String(m.id)); return;
      case '_ut': if (this.role === 'host' && this.conns.delete(m.id)) { this.lankar.delete(m.id); this.emit('peer-leave', {}, m.id); this.changed(); } return;
      case '_vardborta': this.vardBorta = true; this.changed(); return;
      case '_vardin': this.vardBorta = false; this.changed(); return;
      case '_vardut': case '_kastad': this.slut(); return;
    }
  }

  // ---------- Länkarna: nummer, kvittens, omsändning ----------
  lank(id) {
    let l = this.lankar.get(id);
    if (!l) this.lankar.set(id, (l = { n: 0, logg: [], in: 0, vant: new Map(), gapT: 0, igenT: 0, ackat: 0 }));
    return l;
  }
  huvudTill(id) { return this.role === 'host' ? { a: 'en', till: id } : {}; }
  kontrollTill(id, k) { this.ut(this.huvudTill(id), k); }
  motta(body, from) {
    if (!body || typeof body !== 'object') return;
    if (body.k) return this.kontroll(body, from);
    const s = body.s?.[this.id];
    if (s === undefined) return this.deliver(body.d, from);
    const l = this.lank(from);
    if (s <= l.in || l.vant.has(s)) { this.stats.dups++; return; }
    if (s !== l.in + 1) {                                    // lucka: vänta in det saknade och be om det
      l.vant.set(s, body.d);
      if (!l.gapT) { l.gapT = Date.now(); this.begar(from, l); }
      return;
    }
    l.in = s; this.deliver(body.d, from);
    this.tom(from, l);
  }
  tom(from, l) {
    while (l.vant.has(l.in + 1)) { const d = l.vant.get(l.in + 1); l.vant.delete(++l.in); this.deliver(d, from); }
    if (!l.vant.size) l.gapT = 0;
  }
  begar(from, l) { l.igenT = Date.now(); this.kontrollTill(from, { k: 'igen', fran: l.in + 1, svar: true }); }
  kontroll(k, from) {
    const l = this.lank(from);
    if (k.k === 'ack') { const n = +k.n || 0; l.logg = l.logg.filter((e) => e.n > n); return; }
    if (k.k === 'igen') {
      const fran = +k.fran || 1;
      l.logg = l.logg.filter((e) => e.n >= fran);
      for (const e of l.logg) { this.stats.resent++; this.ut(this.huvudTill(from), { s: { [from]: e.n }, d: e.msg }); }
      if (!k.svar) this.kontrollTill(from, { k: 'igen', fran: l.in + 1, svar: true });   // och vad saknar jag själv?
    }
  }
  deliver(m, from) {
    if (!m || !m.t) return;
    this.lastRecv = Date.now();
    this.stats.recvT[m.t] = (this.stats.recvT[m.t] || 0) + 1;
    this.emit(m.t, m, from);
  }

  // gästen: rummet finns inte längre
  slut() {
    if (this.over || this.closed) return;
    this.over = true; this.uppe = false;
    const ws = this.ws; this.ws = null;
    if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(1000, 'slut'); } catch { /* */ } }
    this.stoppaTakt();
    this.emit('host-leave', {});
  }
  tappad() {
    if (this.closed || this.over) return;
    this.uppe = false;
    this.changed();
    this.kick();
  }
  async kick() {
    if (this.aterPagar || this.closed || this.over) return;
    this.aterPagar = true;
    try {
      while (!this.closed && !this.over && !this.isOpen()) {
        if (this.role !== 'host' && this.tries >= ATER_MS.length) { this.slut(); break; }
        const vanta = ATER_MS[Math.min(this.tries, ATER_MS.length - 1)];
        this.tries++;
        await sleep(vanta);
        if (this.closed || this.over) break;
        try { await this.open(this.role === 'host' ? 'vard' : 'gast'); this.stats.reconnects++; break; }
        catch (e) {
          if (e.fel && e.fel !== 'nat') {                       // rummet finns inte (längre) eller platsen är tagen
            if (this.role === 'host') { this.uppe = false; this.changed(); } else this.slut();
            break;
          }
        }
      }
    } finally { this.aterPagar = false; }
  }
  // varje sekund: kvittenser, luckor; var femte 'ping' (servern svarar 'pong' utan att väckas).
  // Inget hört på TYST_MS: anslutningen är död – ny.
  startaTakt() {
    if (this.takt) return;
    this.takt = setInterval(() => this.tick(), TAKT_MS);
    if (typeof window !== 'undefined') { window.addEventListener('online', this.onWake); document.addEventListener?.('visibilitychange', this.onWake); }
  }
  tick() {
    if (this.closed || this.over || !this.isOpen()) return;
    const nu = Date.now();
    if (++this.varvet % PING_VAR === 0) { try { this.ws.send('ping'); } catch { /* */ } }
    if (nu - this.hord > TYST_MS) {
      const ws = this.ws; this.ws = null; this.uppe = false;
      if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(4100, 'tyst'); } catch { /* */ } }
      this.tappad();
      return;
    }
    for (const [id, l] of this.lankar) {
      if (l.in > l.ackat) { l.ackat = l.in; this.kontrollTill(id, { k: 'ack', n: l.in }); }
      if (l.gapT && nu - l.gapT > HOPPA_MS) {                // det saknade kommer inte: gå vidare
        this.stats.skipped++;
        l.in = Math.min(...l.vant.keys()) - 1; this.tom(id, l);
      } else if (l.gapT && nu - l.igenT > IGEN_MS) this.begar(id, l);
    }
  }
  stoppaTakt() {
    clearInterval(this.takt); this.takt = null;
    if (typeof window !== 'undefined') { window.removeEventListener('online', this.onWake); document.removeEventListener?.('visibilitychange', this.onWake); }
  }

  // ---------- Skicka ----------
  // en ram = huvud + '\n' + meddelandet. Viktiga: numreras per mottagare och sparas tills de kvitterats.
  // Flyktiga: högst ett per VOL_MS och mottagare (det senaste vinner).
  ram(head, msg, till) {
    const t = msg?.t;
    this.stats.sentT[t] = (this.stats.sentT[t] || 0) + 1;
    if (!VOLATILE.has(t)) {
      const s = {};
      for (const id of till) {
        const l = this.lank(id), n = ++l.n;
        s[id] = n; l.logg.push({ n, msg });
        if (l.logg.length > LOGG_MAX) l.logg.shift();
      }
      return this.ut(head, { s, d: msg });
    }
    const key = (head.till || head.a || 'v') + '|' + (head.utom || '') + '|' + t, now = Date.now();
    let v = this.vol.get(key); if (!v) { v = { last: 0, pending: null, timer: null }; this.vol.set(key, v); }
    if (now - v.last >= VOL_MS && !v.timer) { v.last = now; this.ut(head, { d: msg }); return; }
    v.pending = { head, msg };
    if (!v.timer) v.timer = setTimeout(() => { v.timer = null; v.last = Date.now(); const p = v.pending; v.pending = null; if (p && !this.closed) this.ut(p.head, { d: p.msg }); }, Math.max(5, VOL_MS - (now - v.last)));
  }
  // nere: ramen tappas (det viktiga ligger i loggen och skickas om efter återanslutningen)
  ut(head, body) {
    if (!this.isOpen()) return;
    try { this.ws.send(JSON.stringify(head) + '\n' + JSON.stringify(body)); this.stats.sent++; } catch { /* omsändningen tar det */ }
  }
  send(msg) { if (this.role === 'client' && this.hostConn) this.ram({}, msg, ['host']); }
  sendTo(peerId, msg) { if (this.role === 'host' && this.conns.has(peerId)) this.ram({ a: 'en', till: peerId }, msg, [peerId]); }
  broadcast(msg, except = null) {
    if (this.role !== 'host') return;
    const till = [...this.conns.keys()].filter((id) => id !== except);
    if (till.length) this.ram(except ? { a: 'alla', utom: except } : { a: 'alla' }, msg, till);
  }
  // värden: koppla bort en spelare (spöke efter omladdning, tappad kontakt) – servern stänger dess anslutning
  drop(peerId) {
    if (this.role !== 'host' || !this.conns.delete(peerId)) return;
    this.lankar.delete(peerId);
    this.ut({ a: 'kasta', id: peerId }, {});
    this.changed();
  }

  // ---------- Värd ----------
  async host(wanted = null) {
    this.role = 'host'; this.closed = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const code = attempt === 0 && wanted ? cleanCode(wanted) : makeCode();
      if (code.length !== 4) continue;
      this.code = code;
      try { await this.open('vard'); return code; }
      catch (e) {
        if (e.fel === 'upptagen') continue;                     // koden används redan av ett annat rum
        this.role = null; this.code = null; this.stoppaTakt();
        throw e;
      }
    }
    this.role = null; this.code = null;
    throw new Error(TEXT.inget);
  }

  // ---------- Gäst ----------
  async join(code) {
    code = cleanCode(code);
    if (code.length !== 4) throw new Error(TEXT.kodLangd);
    this.code = code; this.role = 'client'; this.closed = false; this.over = false;
    try { await this.open('gast'); }
    catch (e) { this.close(); throw e; }
    return code;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.stoppaTakt();
    for (const v of this.vol.values()) clearTimeout(v.timer);
    this.vol.clear(); this.lankar.clear();
    const ws = this.ws; this.ws = null;
    if (ws) {
      ws.onclose = ws.onmessage = null;
      try {
        if (ws.readyState === 1 && this.role === 'host') ws.send(JSON.stringify({ a: 'stang' }) + '\n{}');
        if (ws.readyState <= 1) ws.close(1000, 'hej då' /* i18n-ok */);
      } catch { /* */ }
    }
    this.uppe = false;
    this.conns.clear(); this.hostConn = null; this.role = null;
  }
}

export { Relay as Net };

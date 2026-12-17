// 🤝 Kompisar i Computer Store Tycoon – klienten till https://pixelverkstan.8bitcat.io (server/src/kompisar.js).
// Varje spelare har en identitet {pid, hemlig, kod} i localStorage ('pixelverkstan.kompis'), som skapas första gången
// något här anropas. Kompiskoden (sex tecken) eller länken kompisLank(kod) kopplar ihop två spelare åt båda hållen.
// Läget (år, lokal, rykte, pengar-nivå, om man spelar nu och ev. öppen rumskod) skickas med rapporteraStatus; börjar
// man spela, eller öppnar ett rum (oppnatRum), får kompisarna notisen «<namn> spelar Computer Store Tycoon nu – hjälp
// till i butiken» (högst en per kompis och två timmar).
//
//   installera({ namn, sprak, token })   namnet (avatarens), språket och iPhone-pushkoden; skickas med nästa anrop
//   jag()            → { pid, hemlig, kod, namn }   skapar eller synkar identiteten
//   minKod()         → kod | null                   utan nät (det som är sparat)
//   kompisLank(kod?) → 'https://pixelverkstan.8bitcat.io/k/<kod>'
//   kodUrLank(text)  → kod | null                   ur computerstoretycoon://kompis/<kod>, …/k/<kod> eller bara koden
//   kompisar()       → [{ pid, kod, namn, spelarNu, sedd, lage: { ar, lokal, butik, rykte, pengar, spelar, rum } }]
//   bjud(kod)        → { ny, kompis }               blir kompisar åt båda hållen
//   taBort(pid)
//   blockera(pid, { namn, kod })      ta bort och blockera (blockera.js + serverns /blockera)
//   rapporteraStatus(lage, { tvinga })  → { ok, hoppad? }   högst var STATUS_MS (direkt med tvinga, eller när rum/spelar
//                    ändras). Bara den som redan har en identitet syns (har öppnat Kompisar eller blivit inbjuden).
//   oppnatRum(kod)   rummet syns hos kompisarna och de får notisen
//   registreraPush(token) · glom()
//   pengarNiva(kr)   → 0–12 (tiopotensen: 0 = under 1 000 kr, 1 = under 10 000 …)
// Utan nät eller när servern svarar fel kastar funktionerna KompisFel (e.fel = 'nat' | 'kod' | 'egen' | 'full' |
// 'manga' | …, e.message = en svensk text som UI:t kan visa). I spelslingan: rapporteraStatus(…).catch(() => {}).
import { $t, LANG } from './i18n.js';
import { rensaNamn } from './namnfilter.js';
import { blockeraKompis, kompisBlockerad, kodBlockerad } from './blockera.js';

export const SERVER = 'https://pixelverkstan.8bitcat.io';
export const APPSTORE = 'https://apps.apple.com/app/id6846566603';
export const SCHEMA = 'computerstoretycoon';
const NYCKEL = 'pixelverkstan.kompis';
const TID_MS = 8000;
export const STATUS_MS = 60 * 1000;
const KOD_RE = /^[A-HJ-NP-Z2-9]{6}$/;

// Spelartexterna samlade (lätta att översätta)
export const TEXT = {
  nat: $t('Servern svarar inte just nu. Kolla internet och försök igen.'),
  kod: $t('Hittar ingen spelare med den koden. Kolla att den stämmer.'),
  egen: $t('Det där är din egen kod – ge den till en kompis i stället.'),
  full: $t('Kompislistan är full (högst 50 kompisar).'),
  manga: $t('För många försök. Vänta en stund och prova igen.'),
  blockerad: $t('Du har blockerat den spelaren.'),
  nyckel: $t('Din kompisidentitet känns inte igen. Försök igen.'),
  server: $t('Något gick fel hos servern. Försök igen om en stund.'),
  kompis: $t('Ni är inte kompisar längre.'),
  orderfull: $t('Kompisens butik har redan fem kunder från kompisar som väntar.'),
  ordermanga: $t('Du har redan fem kunder ute hos kompisar. Vänta tills de är klara.'),
};
export class KompisFel extends Error {
  constructor(fel) { super(TEXT[fel] || TEXT.server); this.name = 'KompisFel'; this.fel = fel; }
}

let server = SERVER;
export function sattServer(url) { server = String(url || SERVER).replace(/\/$/, ''); }   // testerna
let lagring = null;                                                                   // testerna: egen lagring
export function sattLagring(l) { lagring = l; }
const store = () => lagring || (typeof localStorage !== 'undefined' ? localStorage : null);
function las() { try { return JSON.parse(store()?.getItem(NYCKEL) || 'null'); } catch { return null; } }
function skriv(o) { try { if (o) store()?.setItem(NYCKEL, JSON.stringify(o)); else store()?.removeItem(NYCKEL); } catch { /* privat läge */ } }

async function post(vag, data, ms = TID_MS) {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = setTimeout(() => ac?.abort(), ms);
  let r;
  try { r = await fetch(server + vag, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: ac?.signal }); }
  catch { throw new KompisFel('nat'); }
  finally { clearTimeout(t); }
  const d = await r.json().catch(() => null);
  if (!d) throw new KompisFel(r.status >= 500 ? 'nat' : 'server');
  if (!d.ok) throw new KompisFel(d.fel || 'server');
  return d;
}

const inst = { namn: '', sprak: LANG, token: null };   // spelets språk: servern skriver notiserna på det (server/src/texter.js)
let synkad = false;
export function installera({ namn, sprak, token } = {}) {
  if (namn !== undefined && rensaNamn(namn, 16) !== inst.namn) { inst.namn = rensaNamn(namn, 16); synkad = false; }
  if (sprak && sprak !== inst.sprak) { inst.sprak = sprak; synkad = false; }
  if (token !== undefined && token !== inst.token) { inst.token = token; synkad = false; }
}

let pagar = null;
export async function jag(opts) {
  if (opts) installera(opts);
  const id = las();
  if (id?.pid && synkad) return id;
  if (pagar) return pagar;
  pagar = (async () => {
    const namn = inst.namn || id?.namn || $t('Kompis');
    const r = await post('/spelare', { pid: id?.pid, hemlig: id?.hemlig, namn, sprak: inst.sprak, ...(inst.token !== null ? { token: inst.token } : {}) });
    const ny = { pid: r.pid, hemlig: r.hemlig || id?.hemlig, kod: r.kod, namn: r.namn };
    skriv(ny); synkad = true;
    return ny;
  })();
  try { return await pagar; } finally { pagar = null; }
}
const auth = async () => { const id = await jag(); return { pid: id.pid, hemlig: id.hemlig }; };
// ett anrop som kräver identiteten; känner servern inte igen den (t.ex. efter glom på en annan enhet) skapas en ny
async function medId(vag, data = {}) {
  try { return await post(vag, { ...(await auth()), ...data }); }
  catch (e) {
    if (e.fel !== 'nyckel') throw e;
    skriv(null); synkad = false;
    return post(vag, { ...(await auth()), ...data });
  }
}

export const minKod = () => las()?.kod || null;
export const kompisLank = (kod = minKod()) => `${SERVER}/k/${kod}`;
export function kodUrLank(text) {
  const s = String(text || '').trim();
  const m = /(?:kompis|\/k)\/([A-Za-z0-9]{6})\b/.exec(s);
  const kod = (m ? m[1] : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return KOD_RE.test(kod) ? kod : null;
}
export const pengarNiva = (kr) => { const x = Number(kr); return Number.isFinite(x) && x >= 1000 ? Math.min(12, Math.floor(Math.log10(x)) - 2) : 0; };

// blockerade kompisar (blockera.js) syns aldrig – har de lagt till en igen tas de bort i tysthet. Namnen rensas här
// också (namnfilter.js), ifall servern är äldre än filtret.
export async function kompisar() {
  const lista = (await medId('/kompisar')).kompisar || [];
  for (const k of lista) if (kompisBlockerad(k.pid)) medId('/blockera', { kompis: k.pid }).catch(() => medId('/ta-bort', { kompis: k.pid })).catch(() => {});
  return lista.filter((k) => !kompisBlockerad(k.pid)).map((k) => ({ ...k, namn: rensaNamn(k.namn, 16, $t('Kompis')) }));
}
export async function bjud(kod) {
  const k = kodUrLank(kod);
  if (!k) throw new KompisFel('kod');
  if (kodBlockerad(k)) throw new KompisFel('blockerad');
  const r = await medId('/bjud', { kod: k });
  return { ny: r.ny, kompis: r.kompis };
}
export async function taBort(pid) { await medId('/ta-bort', { kompis: String(pid || '') }); return true; }
// Ta bort och blockera: borta åt båda hållen, och servern (/blockera) släpper inte igenom en ny inbjudan från den
// spelaren. En äldre server utan /blockera: /ta-bort, och blockeringen ligger kvar här (kompisar() ovan).
export async function blockera(pid, { namn = '', kod = '' } = {}) {
  const id = String(pid || '');
  blockeraKompis(id, { namn, kod });
  try { await medId('/blockera', { kompis: id }); }
  catch (e) { if (e.fel !== 'adress' && e.fel !== 'server') throw e; await medId('/ta-bort', { kompis: id }); }
  return true;
}

// Kompisbeställningar (s6, core/kompisorder.js): en kund som vill ha en dator skickas till en kompis butik
export async function skickaOrder(kompisPid, { tpl, kund, ar }) { return (await medId('/order-skicka', { kompis: String(kompisPid || ''), tpl, kund, ar })).id; }
export async function ordrar() {
  if (!las()?.pid) return { in: [], tagna: [], klara: [], ute: 0 };   // ingen identitet = inga kompisar
  const r = await medId('/ordrar');
  return { in: (r.in || []).map((o) => ({ ...o, fran: rensaNamn(o.fran, 16, $t('Kompis')) })), tagna: r.tagna || [], klara: (r.klara || []).map((o) => ({ ...o, till: rensaNamn(o.till, 16, $t('Kompis')) })), ute: r.ute || 0 };
}
export const taOrder = (id) => medId('/order-ta', { id });
export const orderKlar = (id, stj) => medId('/order-klar', { id, stj });
export const hamtaOrdrar = (ids) => medId('/order-hamta', { ids });

let statusT = 0, forra = null;
export async function rapporteraStatus(lage = {}, { tvinga = false } = {}) {
  if (!las()?.pid && !tvinga) return { ok: true, hoppad: 'ingen-identitet' };
  const l = { ...lage };
  const viktigt = !forra || forra.rum !== (l.rum ?? null) || forra.spelar !== (l.spelar !== false);
  if (!tvinga && !viktigt && Date.now() - statusT < STATUS_MS) return { ok: true, hoppad: 'nyss' };
  statusT = Date.now(); forra = { rum: l.rum ?? null, spelar: l.spelar !== false };
  try { return await medId('/status', { lage: { ...l, rum: l.rum ?? null } }); }
  catch (e) { statusT = 0; forra = null; throw e; }
}
export async function oppnatRum(kod) {
  if (!las()?.pid) return { ok: true, hoppad: 'ingen-identitet' };   // inga kompisar att säga det till
  const r = await medId('/oppnat', { rum: String(kod || '').toUpperCase() });
  statusT = Date.now(); forra = { rum: String(kod || '').toUpperCase(), spelar: true };
  return r;
}
export async function registreraPush(token) {
  installera({ token: token || null });
  if (!las()?.pid) return { ok: true, hoppad: 'ingen-identitet' };      // skickas med när identiteten skapas
  return medId('/registrera', { token: token || null, sprak: inst.sprak });
}
export async function glom() {
  const id = las();
  if (!id?.pid) return { ok: true };
  try { await post('/glom', { pid: id.pid, hemlig: id.hemlig }); }
  catch (e) { if (e.fel !== 'nyckel') throw e; }          // redan borta hos servern
  skriv(null); synkad = false; forra = null;
  return { ok: true };
}

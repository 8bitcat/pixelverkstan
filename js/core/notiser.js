// 🔔 Notiser i Computer Store Tycoon (grundregel 4–5, SPELMENYER.md «Notiser och kompisar»).
//   • Lokala påminnelser (@capacitor/local-notifications), planeras om varje gång appen läggs undan: i dag kl 18 om
//     dagen inte är spelad (annars i morgon kl 18), efter 3 dagar och efter 7 dagar. Texterna roterar (apptext.js).
//   • Push (@capacitor/push-notifications): pushkoden går till vår server pixelverkstan.8bitcat.io via core/kompis.js,
//     som skickar «<namn> spelar Computer Store Tycoon nu – hjälp till i butiken» till kompisarna.
//   • Ett tryck på en notis med { lank } öppnar den djuplänken (core/djuplank.js), t.ex. rum/ABCD eller gava.
//   • 1.1 (E6): «Ny värld öppen!» (id 104) fem dagar efter senaste spelet, tills spelaren har öppnat Samlingen –
//     den som slutat spela får veta att Framtiden finns. Serverpushen till dem utan den nya versionen: server/src.
//   • 1.2 (E6): «Nya utmaningar!» (id 105) fyra dagar efter senaste spelet, tills spelaren har öppnat Utmaningarna.
// Frågan om lov ställs EN gång, efter första lyckade bygget (core/appflode.js) eller när man lägger till en kompis:
// först spelets egen ruta (ui-app.js), sedan iOS-rutan. 📊 notis_ja / notis_nej / notis_oppnad till statistiken.
// Utan tilläggen (webben) händer ingenting; testerna sätter window.__notisTest = { LocalNotifications, PushNotifications }.
import { T } from './apptext.js';
import { APP } from './applage.js';
import * as Matt from './matt.js';
import * as KA from './karriar.js';
import { registreraPush } from './kompis.js';
import { $t } from './i18n.js';
import { arNytt } from './framtid.js';
import { arNytt as utmNytt } from './utmaning.js';

const cap = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C : null; } catch { return null; } };
const LN = () => window.__notisTest?.LocalNotifications || cap()?.Plugins?.LocalNotifications || null;
const PN = () => window.__notisTest?.PushNotifications || cap()?.Plugins?.PushNotifications || null;
export const notiserFinns = () => !!(LN() || PN());
const NYCKEL = 'pixelverkstan_notiser';   // { fragat, av, token, lokal }
function las() { try { return JSON.parse(localStorage.getItem(NYCKEL) || '{}') || {}; } catch { return {}; } }
function skriv(o) { try { localStorage.setItem(NYCKEL, JSON.stringify({ ...las(), ...o })); } catch { /* ok */ } }
export const fragatOmLov = () => !!las().fragat;
export const avstangda = () => !!las().av;
export const notisLage = () => las();   // (testerna)
// lokalens namn till påminnelsen («Kunderna väntar utanför Källarhålan»): main.js sätter det när ett spel öppnas
export function sattLokal(namn) { if (namn) skriv({ lokal: String(namn) }); }

const klockan = (dagar, tim) => { const d = new Date(); d.setDate(d.getDate() + dagar); d.setHours(tim, 0, 0, 0); return d; };
const dagNr = () => Math.floor(Date.now() / 864e5);
// påminnelserna id 101–103, planeras om varje gång
export async function planeraPaminnelser() {
  const P = LN(); if (!P) return [];
  try {
    await P.cancel({ notifications: [{ id: 101 }, { id: 102 }, { id: 103 }, { id: 104 }, { id: 105 }] }).catch?.(() => {});
    if (avstangda()) return [];
    if ((await P.checkPermissions())?.display !== 'granted') return [];
    const idag = KA.datumAv(), spelat = KA.lasSpelare().streak.senast === idag, streak = KA.streakNu(idag);
    const kvall = klockan(0, 18), forsta = !spelat && kvall > new Date() ? kvall : klockan(1, 18);
    const R = T.paminnelser, lokal = las().lokal || $t('Källarhålan'), n = dagNr();
    const rot = (i) => R[(n + i) % R.length].replace('{lokal}', lokal);
    const lista = [
      { id: 101, title: APP.namn, body: streak >= 2 ? T.streakPaminnelse(streak) : rot(0), schedule: { at: forsta }, extra: { lank: 'gava' } },
      { id: 102, title: APP.namn, body: rot(2), schedule: { at: klockan(3, 18) }, extra: { lank: 'spela' } },
      { id: 103, title: APP.namn, body: T.tillbakaPaminnelse, schedule: { at: klockan(7, 12) }, extra: { lank: 'spela' } },
    ];
    if (arNytt('samling')) lista.push({ id: 104, title: $t('🛸 Ny värld öppen!'), body: $t('Framtiden 2027–2036 väntar: robotkollegor, prototyper att samla och delar som inte finns än.'), schedule: { at: klockan(5, 12) }, extra: { lank: 'spela' } });
    if (utmNytt('utmaningar')) lista.push({ id: 105, title: $t('🏁 Nya utmaningar!'), body: $t('Tolv banor från 1983 till 2027, medaljer på tid och tre legender att anställa.'), schedule: { at: klockan(4, 12) }, extra: { lank: 'utmaningar' } });
    await P.schedule({ notifications: lista });
    return lista;
  } catch { return []; }
}

// spelets ruta svarade ja: fråga iOS om lov för båda sorterna. notis_ja om någon sort gavs, annars notis_nej
export async function begarLov() {
  skriv({ fragat: true, av: false });
  let ja = false;
  try { ja = (await LN()?.requestPermissions?.())?.display === 'granted'; } catch { /* ok */ }
  try { const r = await PN()?.requestPermissions?.(); if (r?.receive === 'granted') { ja = true; await PN().register(); } } catch { /* ok */ }
  Matt.h(ja ? 'notis_ja' : 'notis_nej');
  planeraPaminnelser();
  return ja;
}
export function avstaLov() { skriv({ fragat: true }); Matt.h('notis_nej'); }
// inställningarna: av = inga påminnelser (pushkoden tas bort hos servern); på = fråga iOS om det behövs
export async function sattPa(pa) {
  skriv({ av: !pa });
  if (!pa) { try { await LN()?.cancel?.({ notifications: [{ id: 101 }, { id: 102 }, { id: 103 }, { id: 104 }, { id: 105 }] }); } catch { /* ok */ } registreraPush(null).catch(() => {}); return false; }
  const ok = await begarLov();
  const t = las().token; if (t) registreraPush(t).catch(() => {});
  return ok;
}
export async function tillatet() {
  try { const r = await LN()?.checkPermissions?.(); if (r) return r.display === 'granted'; } catch { /* ok */ }
  try { const r = await PN()?.checkPermissions?.(); if (r) return r.receive === 'granted'; } catch { /* ok */ }
  return false;
}

// vid start i appen: lyssnare för pushkoden och för tryck på notiser; påminnelserna planeras när appen läggs undan
let startad = false;
export function notisInit(oppna) {
  if (startad) return; startad = true;
  const P = PN(), L = LN();
  if (P) {
    try {
      P.addListener('registration', (t) => { const token = t?.value; if (!token) return; skriv({ token }); if (!avstangda()) registreraPush(token).catch(() => {}); });
      P.addListener('pushNotificationActionPerformed', (e) => { Matt.h('notis_oppnad'); const l = e?.notification?.data?.lank; if (l) setTimeout(() => oppna(l), 300); });
    } catch { /* ok */ }
    (async () => { try { if (!avstangda() && (await P.checkPermissions())?.receive === 'granted') await P.register(); } catch { /* ok */ } })();
  }
  if (L) { try { L.addListener('localNotificationActionPerformed', (e) => { Matt.h('notis_oppnad'); const l = e?.notification?.extra?.lank; if (l) setTimeout(() => oppna(l), 300); }); } catch { /* ok */ } }
  planeraPaminnelser();
  document.addEventListener('visibilitychange', () => { if (document.hidden) planeraPaminnelser(); });
}

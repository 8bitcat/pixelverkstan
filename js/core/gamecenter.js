// 🏆 Game Center i Computer Store Tycoon 1.1 (bonusregel 12 + utbyggnaden E5, docs/FRAMTIDEN.md). Pluginet är vårt
// eget (ios-linux/mall/GameCenterPlugin.swift, jsName GameCenter, kopia av Imperiums). Topplistorna och prestationerna
// skapas i App Store Connect med app/tools/asc-gamecenter.mjs – id:na här och där måste vara samma.
//   • Spelaren loggas in tyst vid start. Spelet väntar aldrig på Game Center, och utan inloggning händer ingenting.
//   • En vakt var 10:e sekund läser spelet som är öppet. En prestation rapporteras en gång, en topplista bara när
//     resultatet blivit bättre (localStorage 'pixelverkstan_gc').
//   • Webben och testerna: inget plugin → ingenting händer (testerna kan sätta window.__gcTest).
import { PROTOTYPER, protAntal, arRobot } from './framtid.js';
import { streakBasta } from './karriar.js';
import { medaljer, totalStjarnor, UTMANINGAR, basta } from './utmaning.js';

const native = () => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } };
const GC = () => (typeof window === 'undefined' ? null : (native() ? window.Capacitor?.Plugins?.GameCenter || null : null) || window.__gcTest || null);
export const gcFinns = () => !!GC();

const P = (x) => 'cst.ach.' + x;
export const T = (x) => 'cst.lb.' + x;
const KEY = 'pixelverkstan_gc';
const las = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { return {}; } };
let L = null;
const lage0 = () => { if (!L) { L = las(); L.klara ||= []; L.basta ||= {}; } return L; };
const spara = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { /* fullt */ } };

// läget i spelet som är öppet: vilka prestationer som är klara och vad topplistorna ska ha
export function lage(game) {
  const klara = [], poang = {};
  if (game && !game.mirror) {
    const st = game.stats || {}, lokal = game.lokal || 1, y = game.year || 0;
    const kap = game.career?.art?.kap || {}, kapN = Object.keys(kap).length, kapMax = game.shop?.artionden?.KAPITEL?.length || 6;
    if ((st.served || 0) >= 1) klara.push(P('forsta_kunden'));
    if ((st.served || 0) >= 100) klara.push(P('kunder_100'));
    if ((st.served || 0) >= 1000) klara.push(P('kunder_1000'));
    if (lokal >= 2) klara.push(P('ur_kallaren'));
    if (lokal >= 6) klara.push(P('megastore'));
    if (lokal >= 9) klara.push(P('imperiet'));
    if (kapN >= 1) klara.push(P('artionde'));
    if (kapN >= kapMax) klara.push(P('alla_artionden'));
    if (y >= 2000) klara.push(P('ar_2000'));
    if (y >= 2027) klara.push(P('framtiden'));
    if (y >= 2036) klara.push(P('ar_2036'));
    if ((game.staff || []).some(arRobot)) klara.push(P('robot'));
    if (protAntal(game) >= PROTOTYPER.length) klara.push(P('samlingen'));
    if (game.slut?.legend) klara.push(P('legend'));
    if ((game.money || 0) >= 1e6) klara.push(P('miljonar'));
    if ((game.staff || []).some((s) => s.legend) || (game.filialer || []).some((f) => f.chef?.legend)) klara.push(P('utm_legend'));
    if ((st.earned || 0) > 0) poang[T('intjanat')] = Math.round(st.earned);
    if ((st.served || 0) > 0) poang[T('kunder')] = st.served;
    if (y) poang[T('artal')] = y;
  }
  try { if (streakBasta() >= 7) klara.push(P('svit_7')); } catch { /* Node */ }
  // Utmaningarna (1.2): gäller alla spel, inte bara det som är öppet
  const med = medaljer(), stj = totalStjarnor();
  if (med >= 1) klara.push(P('utm_forsta'));
  if (UTMANINGAR.some((u) => basta(u.id) >= 3)) klara.push(P('utm_guld'));
  if (med >= UTMANINGAR.length) klara.push(P('utm_alla'));
  if (stj >= UTMANINGAR.length * 3) klara.push(P('utm_36'));
  if (stj > 0) poang[T('utmaning')] = stj;
  return { klara, poang };
}

let inloggad = false, upptagen = false, getGame = () => null;
async function loggaIn() {
  const g = GC();
  if (!g) return;
  try { inloggad = !!(await g.signIn())?.inloggad; } catch { inloggad = false; }
}
export async function vakt() {
  const g = GC();
  if (!g || !inloggad || upptagen) return;
  upptagen = true;
  try {
    const S = lage0(), { klara, poang } = lage(getGame());
    for (const id of klara) {
      if (S.klara.includes(id)) continue;
      const r = await g.reportAchievement({ id, percent: 100 }).catch(() => null);
      if (r?.ok) { S.klara.push(id); spara(); }
    }
    for (const [id, v] of Object.entries(poang)) {
      if (!(v > (S.basta[id] || 0))) continue;
      const r = await g.submitScore({ leaderboardId: id, score: v }).catch(() => null);
      if (r?.ok) { S.basta[id] = v; spara(); }
    }
  } finally { upptagen = false; }
}
// 🔧 Dagens bygge (s2): tiden i hundradelar till den återkommande topplistan cst.lb.dagens (lägst vinner)
export async function dagensTid(sek) {
  const g = GC();
  if (!g || !inloggad || !(sek > 0)) return;
  try { await g.submitScore({ leaderboardId: T('dagens'), score: Math.round(sek * 100) }); } catch { /* utan nät: nästa gång */ }
}
// knappen 🏆 Game Center: Apples egen vy, eller inloggningen om spelaren inte är inloggad
export async function visa(meddela = () => {}) {
  const g = GC();
  if (!g) return;
  let r = null;
  try { r = await g.show(); } catch { r = null; }
  if (r?.ok === false && r?.inloggad === false) meddela();
  setTimeout(loggaIn, 4000);   // spelaren kan ha loggat in i Apples ruta
}
let startad = false;
export function gcInit(spelet) {
  if (startad || !GC()) return;
  startad = true;
  getGame = spelet || getGame;
  loggaIn().then(vakt);
  setInterval(vakt, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !inloggad) loggaIn(); });
}

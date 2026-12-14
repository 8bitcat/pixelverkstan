// Årtiondenas kapitel – logiken (datan ligger i shop.artionden, för datorbutiken shops/dator/artionden.js).
// Tillståndet ligger i karriären: game.career.art = { cnt: { målId: antal }, done: { målId: år }, kap: { kapitelId: år } }.
//   artEvent(game, ev)  ett jobb är klart (bygg/laga) eller något såldes över disk – räknar upp målen som pågår
//   artKolla(game)      lägesmålen (lokal, konkurrent, filialer, störst) och belöningarna; körs efter varje ändring
//   artLista(game)      kapitlen med status och mål (Karriärens flik «Årtionden»)
//   trophiesFor(game)   pokalerna i skyltfönstret · artNasta(game) målen till «Nästa mål»
// Ingen DOM här – körs även i Node (tools/artionden.mjs).
import { cityBoard } from './rival.js';
import { $n, $kr } from './i18n.js';

const D = (game) => game?.shop?.artionden || null;
const fmt = (n) => $n(Math.round(n));
const belopp = (game, bas) => { const F = game.shop.fit; const v = F?.priceFor ? F.priceFor(bas, game.year) : bas; return Math.max(50, Math.round(v * (1 + 0.15 * Math.max(0, (game.lokal || 1) - 1)) / 50) * 50); };

export function ensureArt(game) {
  const c = (game.career ||= {});
  const a = c.art && typeof c.art === 'object' ? c.art : (c.art = {});
  a.cnt ||= {}; a.done ||= {}; a.kap ||= {};
  return a;
}
// kapitlets läge: fore (slutade före startåret), kommande, aktiv, klar, stangd (årtiondet är slut utan alla mål)
export function kapStatus(game, K) {
  const a = ensureArt(game), y = game.year, s = game.startYear ?? y;
  if (a.kap[K.id]) return 'klar';
  if (K.to < s) return 'fore';
  if (y < K.from) return 'kommande';
  if (y > K.to) return 'stangd';
  return 'aktiv';
}
const aktiva = (game) => (D(game)?.KAPITEL || []).filter((K) => kapStatus(game, K) === 'aktiv');

// ---------- matchning ----------
const nyckelOk = (p, k, v) => (k === 'name' ? String(p.name || '').includes(v) : Array.isArray(v) ? v.includes(p[k]) : p[k] === v);
export function delMatch(spec, parts) {
  if (!spec) return true;
  return (Array.isArray(spec) ? spec : [spec]).every((s) => parts.some((p) => p && Object.entries(s).every(([k, v]) => nyckelOk(p, k, v))));
}
// räknas händelsen för målet?
export function malMatch(m, ev, part = {}) {
  if (m.typ !== ev.typ) return false;
  if (m.typ === 'bygg') return (!m.tpl || ev.order?.template === m.tpl) && delMatch(m.del, (ev.parts || []).map((id) => part[id]));
  if (m.typ === 'salj') { const p = part[ev.product]; return !!p && (!m.product || p.id === m.product) && (!m.cat || p.cat === m.cat) && (!m.computer || !!p.computer); }
  if (m.typ === 'laga') {
    const kr = ev.order?.consoleRepair;
    if (m.console) return !!kr && (m.console === '*' || kr.console === m.console);
    if (m.fault) return !!kr && kr.fault === m.fault;
    return !!ev.order?.repair;
  }
  return false;
}
// lägesmål: är det uppfyllt just nu?
export function lageOk(game, m) {
  if (m.typ === 'lokal') return (game.lokal || 1) >= m.n;
  if (m.typ === 'forbi') return !!game.city?.r?.[m.rival]?.passed;
  if (m.typ === 'filialer') return (game.filialer || []).length >= m.n;
  if (m.typ === 'robot') return (game.staff || []).some((s) => s.robot);   // 30-talet (core/framtid.js)
  if (m.typ === 'storst') { try { const b = cityBoard(game); return !!b && b.me.rank === 1 && b.of > 1; } catch { return false; } }
  return false;
}
const RAKNAS = ['bygg', 'salj', 'laga'];
export const malHar = (game, m) => (ensureArt(game).done[m.id] ? malN(m) : RAKNAS.includes(m.typ) ? Math.min(m.n, ensureArt(game).cnt[m.id] || 0) : lageOk(game, m) ? 1 : 0);
export const malN = (m) => (RAKNAS.includes(m.typ) ? m.n : 1);

// ---------- händelser ----------
// ev = { typ: 'bygg'|'laga', order, parts } eller { typ: 'salj', product }
export function artEvent(game, ev) {
  if (!D(game) || game.mirror) return;
  const a = ensureArt(game), part = game.shop.part || {};
  for (const K of aktiva(game)) for (const m of K.mal) {
    if (a.done[m.id] || !RAKNAS.includes(m.typ)) continue;
    if (malMatch(m, ev, part)) a.cnt[m.id] = (a.cnt[m.id] || 0) + 1;
  }
  artKolla(game);
}
// belöningar för det som blivit klart; svarar med listan av det som hände
export function artKolla(game) {
  const A = D(game);
  if (!A || game.mirror) return [];
  const a = ensureArt(game), out = [];
  for (const K of aktiva(game)) {
    for (const m of K.mal) {
      if (a.done[m.id]) continue;
      const klar = RAKNAS.includes(m.typ) ? (a.cnt[m.id] || 0) >= m.n : lageOk(game, m);
      if (!klar) continue;
      a.done[m.id] = game.year;
      const kr = belopp(game, A.MAL_BAS);
      game.money += kr; game.stats.earned += kr;
      out.push({ typ: 'mal', kap: K.id, mal: m.id, kr });
      game.emit('toast', { text: `${A.AT.malKlar(m.text)} · +${$kr(kr)}`, kind: 'good' });
      game.emit('artionde', { typ: 'mal', kap: K.id, mal: m.id, kr });
    }
    if (!a.kap[K.id] && K.mal.every((m) => a.done[m.id])) {
      a.kap[K.id] = game.year;
      const kr = belopp(game, A.KAPITEL_BAS);
      game.money += kr; game.stats.earned += kr; game.stats.stars = (game.stats.stars || 0) + A.KAPITEL_STJARNOR;
      out.push({ typ: 'kapitel', kap: K.id, kr });
      game.emit('karriar', { typ: 'kapitel', kap: K.id, kr, title: A.AT.kapKlar(K.name), text: A.AT.kapKlarText(fmt(kr), A.KAPITEL_STJARNOR), ikon: '🏆', color: K.color });
      game.emit('glad', { orsak: 'kapitel', kap: K.id });
      game.emit('fit');   // pokalen ställs i skyltfönstret (golvet ritas om)
    }
  }
  if (out.length) { game.save?.(); game.emit('change'); }
  return out;
}

// kapitlets firandetext (co-op: gästen skriver om värdens firande på sitt språk, karriar.js karriarText)
export function kapitelText(game, kap, kr) {
  const A = D(game), K = A?.KAPITEL.find((x) => x.id === kap);
  if (!K) return null;
  return { title: A.AT.kapKlar(K.name), text: A.AT.kapKlarText(fmt(kr || 0), A.KAPITEL_STJARNOR) };
}

// ---------- visning ----------
export function artLista(game) {
  const A = D(game);
  if (!A) return [];
  ensureArt(game);
  return A.KAPITEL.map((K) => {
    const status = kapStatus(game, K);
    const mal = K.mal.map((m) => ({ ...m, har: status === 'fore' ? 0 : malHar(game, m), n: malN(m), klar: !!ensureArt(game).done[m.id] }));
    return { ...K, status, mal, klara: mal.filter((m) => m.klar).length, year: ensureArt(game).kap[K.id] || null };
  });
}
export function trophiesFor(game) {
  const A = D(game);
  if (!A || !game.career?.art) return [];
  return A.KAPITEL.filter((K) => game.career.art.kap?.[K.id]).map((K) => ({ id: K.id, color: K.color }));
}
// till «Nästa mål»: de två närmaste målen i kapitlet som pågår
export function artNasta(game) {
  const A = D(game);
  if (!A) return [];
  const out = [];
  for (const K of aktiva(game)) {
    const open = K.mal.filter((m) => !ensureArt(game).done[m.id]).map((m) => ({ m, har: malHar(game, m), n: malN(m) })).sort((x, y) => y.har / y.n - x.har / x.n);
    for (const { m, har, n } of open.slice(0, 2)) out.push({ bana: 'kapitel', ikon: m.ikon, text: `${K.name}: ${A.AT.nasta(m.text, har, n)}`, frac: 0.05 + 0.85 * (har / n), tab: 'kapitel' });
  }
  return out;
}

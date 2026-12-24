// Slutspelet – logiken (Carl 2026-12-14: «efter Imperiet finns inget mer att köpa och pengarna hopar sig»).
// Datan och texterna ligger i shop.slutspel (datorbutiken: shops/dator/slutspel.js), rutorna i core/ui-slutspel.js.
// Ingen DOM här – körs även i Node (tools/balans.mjs, tools/slutspel.mjs).
//
// Tillståndet ligger i game.slut (sparas):
//   museum: { pjäsId: år }       utställda pjäser
//   galor: [{ ar, medalj, poang, ribba, lokal }]   «Årets butik»-galorna man varit på
//   esport: [{ ar, id, vinnare, lag }]             sponsrade turneringar
//   season                       spelåret (xp / 30) som senast räknats – galan hålls när det ökar (även efter 2026)
//   kampanjSeason, esportSeason  året kampanjen/turneringen köptes (räknas på årets gala)
//   stadsdelar                   året de två nya stadsdelarna öppnade (0 = inte än)
//   legend                       året titeln Legend nåddes (0 = inte än)
// Filialernas nivå (1–3) ligger på filialen: game.filialer[i].niva (core/kedja.js).
import { cityBoard } from './rival.js';
import { filialer } from './kedja.js';
import { $n, $kr } from './i18n.js';

const XPY = 30;   // = XP_PER_YEAR i game.js
const S = (game) => game?.shop?.slutspel || null;
export const harSlutspel = (game) => !!S(game) && !!game.shop.fit?.FILIAL_MAX;
const kr = (game, bas) => { const F = game.shop.fit; return F?.priceFor ? F.priceFor(bas, game.year) : bas; };
const num = (v) => (Number.isFinite(+v) ? +v : 0);

// ---------- tillståndet ----------
export function ensureSlut(game, saved = null) {
  if (game.slut && !saved) return game.slut;
  const s = saved && typeof saved === 'object' ? saved : {};
  const museum = s.museum && typeof s.museum === 'object' ? Object.fromEntries(Object.entries(s.museum).filter(([, v]) => Number.isFinite(+v)).map(([k, v]) => [k, +v])) : {};
  const galor = Array.isArray(s.galor) ? s.galor.filter((g) => g && typeof g === 'object').slice(-80).map((g) => ({ ar: num(g.ar), medalj: ['guld', 'silver', 'brons'].includes(g.medalj) ? g.medalj : '', poang: num(g.poang), ribba: num(g.ribba), lokal: num(g.lokal) })) : [];
  const esport = Array.isArray(s.esport) ? s.esport.filter((e) => e && typeof e === 'object').slice(-40).map((e) => ({ ar: num(e.ar), id: String(e.id || ''), vinnare: String(e.vinnare || ''), lag: Array.isArray(e.lag) ? e.lag.map(String).slice(0, 8) : [] })) : [];
  const season = Number.isFinite(+s.season) ? +s.season : Math.floor((game.xp || 0) / XPY);
  game.slut = { museum, galor, esport, season, kampanjSeason: Number.isFinite(+s.kampanjSeason) ? +s.kampanjSeason : -1, esportSeason: Number.isFinite(+s.esportSeason) ? +s.esportSeason : -1, stadsdelar: num(s.stadsdelar), legend: num(s.legend) };
  return game.slut;
}
const st = (game) => ensureSlut(game);
export const seasonNu = (game) => Math.floor((game.xp || 0) / XPY);
const done = (game, text, kind = 'good') => { game.emit?.('toast', { text, kind }); game.save?.(); game.emit?.('change'); };
const nej = (game, text) => { game.emit?.('toast', { text: `🔒 ${text}`, kind: 'bad' }); return false; };

// ---------- filialernas nivåer ----------
export const filialNiva = (f) => Math.max(1, Math.min(3, f?.niva | 0 || 1));
export function filialUppCost(game, f) { const D = S(game), n = filialNiva(f); return D && n < 3 ? kr(game, D.FILIAL_UPP[n + 1]) : 0; }
// varför filialen inte kan byggas ut ('' = det går)
export function kanUppgradera(game, f) {
  const D = S(game), F = game.shop.fit, n = filialNiva(f);
  if (!D || !f) return '?';
  if (n >= 3) return D.ST.filMax;
  const lokal = 9;   // nivåerna är slutspel: de kommer i Imperiet, så att de inte bromsar vägen dit
  if ((game.lokal || 1) < lokal) return D.ST.lastLokal(F?.LOKAL_NAME?.[lokal] || lokal);
  if (game.money < filialUppCost(game, f)) return $kr(filialUppCost(game, f));
  return '';
}
export function filialUpp(game, id) {
  const D = S(game), f = filialer(game).find((x) => x.id === id);
  if (!D || !f || game.mirror) return false;
  const why = kanUppgradera(game, f);
  if (why) return nej(game, why);
  const cost = filialUppCost(game, f);
  game.money -= cost; game.onSpelkop?.('filial_upp', cost, 'staden');
  f.niva = filialNiva(f) + 1;
  game.emit?.('glad', { orsak: 'filialniva', niva: f.niva });
  game.emit?.('slut', { typ: 'filial', id: f.id, niva: f.niva });
  kollaStadsdelar(game);
  slutKolla(game);
  game.emit?.('fit');
  done(game, `⬆️ ${D.FILIAL_NIVA_NAMN[f.niva]} · ${$kr(filialUppCost(game, { niva: f.niva - 1 }))}`);
  return true;
}
// alla sex filialer på nivå 2 (i Imperiet) → två nya stadsdelar på stadskartan
export function kollaStadsdelar(game) {
  const D = S(game), s = st(game);
  if (!D || s.stadsdelar) return false;
  const list = filialer(game);
  if ((game.lokal || 1) < 9 || list.length < 6 || !list.every((f) => filialNiva(f) >= D.NYA_STADSDELAR_NIVA)) return false;
  s.stadsdelar = game.year;
  game.emit?.('toast', { text: D.ST.nyaStadsdelar, kind: 'good' });
  game.emit?.('slut', { typ: 'stadsdelar' });
  return true;
}
export const stadsdelarOppna = (game) => !!game.slut?.stadsdelar;

// ---------- datormuseet ----------
export function museumOppet(game) { const D = S(game); return !!D && (game.lokal || 1) >= D.MUSEUM_LOKAL; }
export function pjasInfo(game, id) {
  const D = S(game);
  if (!D) return null;
  for (const sal of D.SALAR) for (const [pid, bas] of sal.pjaser) if (pid === id) {
    const p = game.shop.part?.[pid] || null, from = p ? (p.until ?? p.year) + D.MUSEUM_ALDER : 9999;
    return { id: pid, part: p, sal: sal.id, bas, cost: kr(game, bas), from, har: !!st(game).museum[pid] };
  }
  return null;
}
export function museumLista(game) {
  const D = S(game);
  if (!D) return [];
  return D.SALAR.map((sal) => {
    const pjaser = sal.pjaser.map(([id]) => pjasInfo(game, id)).filter((x) => x && x.part);
    return { ...sal, pjaser, klar: pjaser.length > 0 && pjaser.every((x) => x.har), har: pjaser.filter((x) => x.har).length };
  });
}
export const museumAntal = (game) => Object.keys(game.slut?.museum || {}).length;
export const museumMax = (game) => (S(game)?.SALAR || []).reduce((n, s) => n + s.pjaser.length, 0);
export function kanKopaPjas(game, id) {
  const D = S(game), x = pjasInfo(game, id), F = game.shop.fit;
  if (!D || !x || !x.part) return '?';
  if (x.har) return D.ST.museumHar;
  if (!museumOppet(game)) return D.ST.museumLast(F?.LOKAL_NAME?.[D.MUSEUM_LOKAL] || D.MUSEUM_LOKAL);
  if (game.year < x.from) return D.ST.museumFrom(x.from);
  if (game.money < x.cost) return $kr(x.cost);
  return '';
}
export function museumKop(game, id) {
  const D = S(game);
  if (!D || game.mirror) return false;
  const why = kanKopaPjas(game, id);
  if (why) return nej(game, why);
  const x = pjasInfo(game, id);
  game.money -= x.cost; game.onSpelkop?.('museum_' + id, x.cost, 'slutspel');
  st(game).museum[id] = game.year;
  game.emit?.('slut', { typ: 'museum', id });
  const sal = museumLista(game).find((s) => s.id === x.sal);
  if (sal?.klar) {
    game.stats.stars = (game.stats.stars || 0) + D.SAL_STJARNOR;
    game.emit?.('toast', { text: D.ST.salKlar(sal.name), kind: 'good' });
    game.emit?.('glad', { orsak: 'museisal', sal: sal.id });
  }
  slutKolla(game);
  done(game, D.ST.pjasKopt(x.part.name));
  return true;
}
// entrén varje månad (game.feeTick)
export function museumIntakt(game) {
  const D = S(game);
  if (!D) return 0;
  let sum = 0;
  for (const id of Object.keys(st(game).museum)) { const x = pjasInfo(game, id); if (x) sum += x.cost * D.MUSEUM_INTRAKT; }
  return Math.round(sum * (1 + (game.shop.fit?.hkVerkan?.(game.fit, 'butik') || 0) / 100) / 10) * 10;
}

// ---------- «Årets butik»-galan ----------
export function galaRibba(game) {
  const R = S(game).GALA_RIBBA, lokal = game.lokal || 1, g = st(game).galor;
  if (lokal >= 9) return Math.min(R.tak9, R.bas9 + R.per9 * g.filter((x) => x.lokal >= 9).length);
  return Math.min(R.tak[lokal] ?? R.tak.at(-1), R.bas + R.per * g.length);
}
// poängen som de står nu (säsongen som pågår)
export function galaPoang(game) {
  const D = S(game), s = st(game), season = seasonNu(game), P = D.POANG;
  let andel = 0;
  try { const b = game.city ? cityBoard(game) : null; andel = b ? b.me.pct : 0; } catch { andel = 0; }
  const served = game.stats?.served || 0, lost = game.stats?.lost || 0;
  const delar = {
    andel: Math.round(andel * P.andel),
    rykte: Math.round((game.rykte || 0) * P.rykte),
    service: Math.round((served + lost ? 1 - lost / (served + lost) : 0) * P.service),
    museum: museumAntal(game) * P.pjas,
    filialer: filialer(game).reduce((n, f) => n + (filialNiva(f) - 1), 0) * P.niva,
    esport: s.esportSeason === season ? (D.ESPORT.find((e) => e.id === s.esport.at(-1)?.id)?.poang || 0) : 0,
    kampanj: s.kampanjSeason === season ? D.KAMPANJ.poang : 0,
    kontor: game.shop.fit?.hkVerkan?.(game.fit, 'reklam') || 0,
  };
  return { delar, total: Object.values(delar).reduce((a, b) => a + b, 0) };
}
export const galaMed = (game) => { const D = S(game); return !!D && (game.lokal || 1) >= D.GALA_LOKAL; };
export const kampanjCost = (game) => { const D = S(game); return D ? kr(game, D.KAMPANJ.cost) : 0; };
export function kanKampanj(game) {
  const D = S(game), F = game.shop.fit;
  if (!D) return '?';
  const L = D.KAMPANJ.lokal || D.GALA_LOKAL;
  if ((game.lokal || 1) < L) return D.ST.lastLokal(F?.LOKAL_NAME?.[L] || L);
  if (st(game).kampanjSeason === seasonNu(game)) return D.ST.galaKampanjDone;
  if (game.money < kampanjCost(game)) return $kr(kampanjCost(game));
  return '';
}
export function galaKampanj(game) {
  const D = S(game);
  if (!D || game.mirror) return false;
  const why = kanKampanj(game);
  if (why) return nej(game, why);
  const cost = kampanjCost(game);
  game.money -= cost; game.onSpelkop?.('galakampanj', cost, 'slutspel');
  st(game).kampanjSeason = seasonNu(game);
  game.emit?.('slut', { typ: 'kampanj' });
  done(game, `📣 ${D.ST.galaKampanj} · −${$kr(kampanjCost(game))}`);
  return true;
}
export function pokalRaknare(game) { const c = { guld: 0, silver: 0, brons: 0 }; for (const g of st(game).galor) if (c[g.medalj] != null) c[g.medalj]++; return c; }
// galan för året som gått (ar), körs när spelåret byts
export function hallGala(game, ar) {
  const D = S(game), s = st(game);
  if (!D || !galaMed(game)) return null;
  const { total, delar } = galaPoang(game), ribba = galaRibba(game);
  const medalj = total >= ribba ? 'guld' : total >= ribba - D.GALA_SILVER ? 'silver' : total >= ribba - D.GALA_BRONS ? 'brons' : '';
  const g = { ar, medalj, poang: total, ribba, lokal: game.lokal || 1 };
  s.galor.push(g);
  if (s.galor.length > 80) s.galor.shift();
  const stars = medalj ? D.GALA_STJARNOR[medalj] : 0;
  if (stars) game.stats.stars = (game.stats.stars || 0) + stars;
  const t = galaText(game, g);
  game.emit?.('karriar', { typ: 'gala', ...g, delar, title: t.title, text: t.text });
  if (medalj) game.emit?.('glad', { orsak: 'gala', medalj });
  slutKolla(game);
  return g;
}
export function galaText(game, g) {
  const D = S(game), T = D.ST;
  const title = `${T.galaRubrik(g.ar)} · ${g.medalj === 'guld' ? T.galaGuld : g.medalj === 'silver' ? T.galaSilver : g.medalj === 'brons' ? T.galaBrons : T.galaInget}`;
  const text = g.medalj ? T.galaText($n(g.poang), $n(g.ribba), D.GALA_STJARNOR[g.medalj]) : T.galaMiss($n(g.poang), $n(g.ribba));
  return { title, text };
}

// ---------- e-sport ----------
export const esportCost = (game, e) => kr(game, e.cost);
export function kanSponsra(game, id) {
  const D = S(game), F = game.shop.fit, e = D?.ESPORT.find((x) => x.id === id);
  if (!e) return '?';
  if ((game.lokal || 1) < e.lokal) return D.ST.lastLokal(F?.LOKAL_NAME?.[e.lokal] || e.lokal);
  if (e.efter && !st(game).esport.some((x) => x.id === e.efter)) return D.ST.esportEfter(D.ESPORT.find((x) => x.id === e.efter)?.name || e.efter);
  if (st(game).esportSeason === seasonNu(game)) return D.ST.esportDone;
  if (game.money < esportCost(game, e)) return $kr(esportCost(game, e));
  return '';
}
function seeded(seed) { let x = seed >>> 0 || 1; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
export function esportSponsra(game, id) {
  const D = S(game);
  if (!D || game.mirror) return false;
  const why = kanSponsra(game, id);
  if (why) return nej(game, why);
  const e = D.ESPORT.find((x) => x.id === id), s = st(game);
  const cost = esportCost(game, e);
  game.money -= cost; game.onSpelkop?.('esport_' + e.id, cost, 'slutspel');
  const rnd = seeded((game.nextId || 1) * 2654435761 + s.esport.length * 97 + seasonNu(game));
  const pool = [...D.LAGNAMN], lag = [];
  while (lag.length < e.lag && pool.length) lag.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const vinnare = lag[Math.floor(rnd() * lag.length)];
  s.esport.push({ ar: game.year, id, vinnare, lag });
  if (s.esport.length > 40) s.esport.shift();
  s.esportSeason = seasonNu(game);
  game.stats.stars = (game.stats.stars || 0) + e.stars;
  game.emit?.('karriar', { typ: 'esport', id, vinnare, title: D.ST.esportVann(vinnare, e.name), text: D.ST.esportKopt(e.name) });
  game.emit?.('glad', { orsak: 'esport', id });
  game.emit?.('slut', { typ: 'esport', id });
  slutKolla(game);
  done(game, `${e.ikon} ${D.ST.esportKopt(e.name)}`);
  return true;
}

// ---------- Legend ----------
export function legendMal(game, m) {
  const list = filialer(game);
  if (m.typ === 'lokal') return { har: Math.min(1, (game.lokal || 1) >= m.n ? 1 : 0), n: 1 };
  if (m.typ === 'filialer') return { har: Math.min(m.n, list.length), n: m.n };
  if (m.typ === 'niva') { const n = Math.max(6, list.length, 8); return { har: Math.min(n, list.filter((f) => filialNiva(f) >= m.n).length), n }; }
  if (m.typ === 'museum') return { har: Math.min(m.n, museumAntal(game)), n: m.n };
  if (m.typ === 'esport') return { har: st(game).esport.some((e) => e.id === m.id2) ? 1 : 0, n: 1 };
  if (m.typ === 'gala') { const n = m.n || 1; return { har: Math.min(n, st(game).galor.filter((g) => g.medalj === 'guld' && g.lokal >= 9).length), n }; }
  return { har: 0, n: 1 };
}
export function legendLista(game) {
  const D = S(game);
  if (!D) return [];
  return D.LEGEND.map((m) => { const r = legendMal(game, m); return { ...m, ...r, klar: r.har >= r.n }; });
}
export const legendKlar = (game) => !!game.slut?.legend;
// efter varje slutspelsköp och gala: blev man Legend nu?
export function slutKolla(game) {
  const D = S(game), s = st(game);
  if (!D || s.legend || game.mirror) return false;
  if (!legendLista(game).every((m) => m.klar)) return false;
  s.legend = game.year;
  game.stats.stars = (game.stats.stars || 0) + D.LEGEND_STJARNOR;
  game.emit?.('karriar', { typ: 'legend', title: D.ST.legendKlar, text: D.ST.legendKlarText(D.LEGEND_STJARNOR) });
  game.emit?.('glad', { orsak: 'legend' });
  game.save?.();
  return true;
}

// ---------- klockan ----------
// game.update: när spelåret byts hålls galan (för året som gick). Efter 2026 fortsätter säsongerna med XP.
export function slutUpdate(game) {
  if (!harSlutspel(game) || game.mirror) return null;
  const s = st(game), now = seasonNu(game);
  if (now <= s.season) { if (now < s.season) s.season = now; return null; }
  let g = null;
  if (now - s.season > 2) s.season = now - 1;   // ett stort hopp (test, gammal sparning): bara årets gala, inte alla på en gång
  while (s.season < now) { s.season++; g = hallGala(game, (game.startYear ?? 1983) + s.season - 1) || g; }
  game.save?.();
  return g;
}
// game.feeTick (varje månad): museets entré
export function slutTick(game) {
  if (!harSlutspel(game) || game.mirror) return 0;
  const n = museumIntakt(game);
  if (n > 0) { game.money += n; game.stats.earned += n; game.stats.museum = (game.stats.museum || 0) + n; }
  return n;
}

// «Nästa mål» i Karriären (karriar.js nastaMal): det Legend-mål som är närmast, när man har Imperiet
export function slutNasta(game) {
  if (!harSlutspel(game) || legendKlar(game) || (game.lokal || 1) < 9) return [];
  const T = S(game).ST;
  return legendLista(game).filter((m) => !m.klar).sort((a, b) => b.har / b.n - a.har / a.n).slice(0, 1)
    .map((m) => ({ bana: 'legend', ikon: '👑', text: `${T.legend}: ${m.text} (${m.har}/${m.n})`, frac: 0.05 + 0.85 * (m.har / m.n), tab: 'imperiet' }));
}

// Co-op: värdens firande skrivs om på gästens språk (karriar.js karriarText)
export function slutText(game, d) {
  const D = S(game);
  if (!D || !d) return null;
  if (d.typ === 'gala') return galaText(game, d);
  if (d.typ === 'legend') return { title: D.ST.legendKlar, text: D.ST.legendKlarText(D.LEGEND_STJARNOR) };
  if (d.typ === 'esport') { const e = D.ESPORT.find((x) => x.id === d.id); return e ? { title: D.ST.esportVann(d.vinnare, e.name), text: D.ST.esportKopt(e.name) } : null; }
  return null;
}

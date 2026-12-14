// Konkurrenterna. Två lägen:
//   • Staden (verksamheter med shop.city, i dag Datorbutiken – shops/dator/konkurrenter.js): 4–6 butiker som öppnar,
//     växer, gör drag (priskrig, kampanj, värvning, filial mitt emot) och går i konkurs när du gått om dem länge.
//     Marknadsandelen räknas ur din dragningskraft (rykte, lokal, skyltning, personal, modeller, nöjda kunder) mot deras.
//     Läget ligger i game.city och simuleras hos värden; co-op-klienterna får det i econSnap (coop.js).
//   • En ensam konkurrent per era (STAGES) för verksamheter utan stad – som förut.
// game.rival = { strength 0–1, stage, lastMove, t } finns kvar i båda lägena: strength styr kundflödet (game.spawnMul),
// och gamla sparningar har bara den. I stadsläget räknas strength ur din marknadsandel.
// Drag blir dynamiska händelser (events.dyn) med val, samma dialog som shops/dator/events.js.
export const STAGES = [
  { from: 1983, name: $t('Datahörnan'), kind: $k('lokal butik'), base: 0.25, color: '#f0e030', desc: $t('En liten butik två kvarter bort. Trevlig ägare, sämre sortiment.') },
  { from: 1992, name: $t('ElektroCity'), kind: $k('varuhuskedja'), base: 0.45, color: '#e23b5a', desc: $t('Kedjan öppnar ett varuhus vid infarten. Lågpris, långa köer och ingen som kan något.') },
  { from: 2001, name: 'Kompletta.se', kind: $k('nätbutik'), base: 0.55, color: '#3a78d8', desc: $t('Beställ på nätet, leverans i morgon. Ingen att prata med – men billigt.') },
  { from: 2013, name: $t('Amazonas'), kind: $k('jättesajt'), base: 0.65, color: '#f0b429', desc: $t('Allt finns, alltid. Butiken vinner bara på service, rykte och sådant man inte kan beställa hem.') },
  { from: 2030, name: $t('Drönarlagret'), kind: $k('drönarlager'), base: 0.7, color: '#7ad0ff', desc: $t('Ett lager vid motorvägen och hundra drönare. Beställ före lunch – delen landar på balkongen innan kaffet kallnat.') },
];
export const stageFor = (year) => [...STAGES].reverse().find((s) => year >= s.from) || STAGES[0];
const fmt = (n) => $n(Math.round(n));
export const bars = (v) => '▮'.repeat(Math.round(v * 5)) + '▯'.repeat(5 - Math.round(v * 5));
import { kedjaPull, filialMax } from './kedja.js';
import { $t, $n, $kr, $k, $ord } from './i18n.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const hasCity = (game) => !!game?.shop?.city?.RIVALS;
const QUARTER_XP = 30 / 4;            // game.js XP_PER_YEAR / 4 (egen konstant: rival.js ska gå att köra i Node utan game.js)
const quarterOf = (game) => Math.floor((game.xp || 0) / QUARTER_XP);
export const ordinal = (n) => $ord(n);   // 1:a, 2:a, 3:e … / 1st, 2nd, 3rd (core/i18n.js)

export function initRival(game) {
  const st = stageFor(game.year);
  game.rival = { strength: st.base, stage: st.from, lastMove: game.year, t: 0 };
  game.city = null;
  if (hasCity(game)) initCity(game);
}

// ---------- Staden ----------
export function initCity(game) {
  game.city = { v: 1, r: {}, q: quarterOf(game), lastMove: game.year, hist: [], log: [], across: null, t: 0, last: null };
  syncRoster(game, true);
  const s = cityShares(game);
  game.city.last = lastOf(s);
  game.city.hist.push({ q: game.city.q, y: game.year, s: game.city.last.s });
  setStrength(game, s);
}
// gamla sparningar (bara game.rival) och verksamheter som fått en stad: bygg den nu
export function ensureCity(game) {
  if (!hasCity(game)) { game.city = null; return; }
  const c = game.city;
  if (!c || typeof c !== 'object' || !c.r || typeof c.r !== 'object') return initCity(game);
  c.hist ||= []; c.log ||= []; if (typeof c.q !== 'number') c.q = quarterOf(game);
  syncRoster(game, true);
}
// butiker som öppnar eller lägger ner med åren. silent = vid start/omladdning: det som redan hänt annonseras inte
export const MIN_OPEN = 4, KONKURS_KVAR = 4, KONKURS_CHANS = 0.08;
function syncRoster(game, silent = false) {
  const C = game.shop.city, c = game.city, y = game.year, notes = [];
  // reservbutikerna (reserv: true) öppnar bara när staden har färre än MIN_OPEN konkurrenter, en i taget, så att det
  // alltid finns några att tävla mot även när du har knäckt flera (tools/balans.mjs: förr fanns ibland bara två kvar)
  let open = C.RIVALS.filter((d) => c.r[d.id]?.open && !(d.until && y >= d.until)).length;
  for (const d of C.RIVALS) {
    const st = c.r[d.id];
    if (!st && d.reserv && open >= MIN_OPEN) continue;
    if (!st && d.from <= y && (!d.until || y < d.until)) {
      open++;
      const st = c.r[d.id] = { open: true, from: d.from, opened: y, hurt: 1, boost: 0, lift: 1, ahead: 0, passed: false, passedYear: null, announced: silent || d.from < (game.startYear ?? y), lastMove: y, closed: null, why: null };
      // en kedja som etablerar sig medan du spelar kommer in med pengar och kampanjer: minst entry × din dragningskraft,
      // och lyftet klingar av med åren (halveras på ungefär två år) – då kan du gå om dem
      if (!silent && d.entry) { const own = rivalPull(game, d, st, y), want = d.entry * playerPull(game).total; if (want > own) st.lift = +(want / own).toFixed(3); }
    } else if (st && st.open && d.until && y >= d.until) {
      st.open = false; st.closed = y; st.why = 'nedlagd';
      if (c.across === d.id) c.across = null;
      if (!silent) { notes.push(C.fill(C.TXT.nedlagd, { name: d.name, kind: $t(d.kind) })); addLog(game, '🏚️', C.fill(C.TXT.logNedlagd, { name: d.name })); }
    }
  }
  for (const t of notes) game.emit?.('toast', { text: t, kind: '' });
  return notes.length;
}
function addLog(game, icon, text) { const c = game.city; c.log.push({ y: game.year, icon, text }); if (c.log.length > 30) c.log.shift(); }

// Spelarens dragningskraft, uppdelad så att «vad krävs» kan förklaras. Skalan: en nystartad butik ≈ 0,6,
// en välskött Megastore med full personal ≈ 5–6. Konkurrenternas base/peak ligger på samma skala.
export function playerPull(game) {
  const st = game.stats || {}, L = game.ledger || null;
  const served = L ? (st.served || 0) - (L.served || 0) : 0, lost = L ? (st.lost || 0) - (L.lost || 0) : 0, stars = L ? (st.stars || 0) - (L.stars || 0) : 0;
  const sold = L ? (st.modelSold || 0) - (L.sold || 0) : 0;
  const spawn = typeof game.eventMul === 'function' ? game.eventMul('spawn') : 1;
  const parts = {
    bas: 0.6,
    rykte: 0.09 * clamp(game.rykte || 0, 0, 20),
    lokal: 0.28 * clamp((game.lokal || 1) - 1, 0, 9),   // större lokaler efter Megastore räknas också
    drag: 0.025 * clamp(game.fitStats?.drag || 0, 0, 20),
    personal: 0.1 * clamp((game.staff || []).length, 0, 6),
    filialer: kedjaPull(game),   // core/kedja.js: varje filial tar kunder i sin del av staden
    modeller: 0.12 * clamp((game.models || []).filter((m) => m.state === 'sale').length, 0, 3) + 0.04 * clamp(sold, 0, 10),
    kvalitet: served >= 2 ? clamp((stars / served - 2) * 0.4, -0.4, 0.4) : 0,
    tappade: served + lost >= 3 ? -0.6 * lost / (served + lost) : 0,
    kampanj: 0.6 * (clamp(spawn, 0.7, 1.4) - 1),
  };
  const total = Math.max(0.2, Object.values(parts).reduce((a, b) => a + b, 0));
  return { total, parts };
}
// En konkurrents dragningskraft: växer från base mot peak (ungefär fem år), bleknar de sista åren före until,
// är svagare tidigt i spelarens karriär (startF), sjunker när du är bättre än dem (hurt) och lyfts av drag (boost).
export function rivalPull(game, d, st, year = game.year) {
  const age = Math.max(0, year - d.from);
  let p = d.base + (d.peak - d.base) * (1 - Math.exp(-age / 5));
  if (d.until && d.until - year < 3) p *= Math.max(0.35, (d.until - year) / 3 + 0.1);
  // en nystartad butik i en mogen stad: ju senare startår, desto mer nådigt de första åren (1983: 80 %, 2021: 50 %)
  const s0 = clamp(0.8 - ((game.startYear ?? 1983) - 1983) * 0.008, 0.5, 0.8);
  const startF = s0 + (1 - s0) * clamp((year - (game.startYear ?? year)) / 20, 0, 1);
  const lift = 1 + ((st?.lift || 1) - 1) * Math.exp(-Math.max(0, year - (st?.opened ?? year)) / 3);
  return p * startF * lift * (st?.hurt ?? 1) * (1 + (st?.boost || 0));
}
// marknadsandelarna just nu (summerar till 1)
export function cityShares(game) {
  const C = game.shop.city, c = game.city, y = game.year;
  const me = playerPull(game);
  const rows = C.RIVALS.filter((d) => c.r[d.id]?.open).map((d) => ({ id: d.id, d, st: c.r[d.id], pull: rivalPull(game, d, c.r[d.id], y) }));
  const total = me.total + rows.reduce((s, r) => s + r.pull, 0);
  for (const r of rows) r.share = r.pull / total;
  return { me: { pull: me.total, parts: me.parts, share: me.total / total }, rows, total };
}
const lastOf = (s) => ({ s: Object.fromEntries([['du', +s.me.share.toFixed(4)], ...s.rows.map((r) => [r.id, +r.share.toFixed(4)])]), pull: +s.me.pull.toFixed(3) });
// game.rival.strength (kundflödet) ur andelen: 10 % → 0,47 · 30 % → 0,31 · 50 % → 0,15 · 70 %+ → 0,05
function setStrength(game, s) {
  game.rival ||= { strength: 0.25, stage: stageFor(game.year).from, lastMove: game.year, t: 0 };
  game.rival.strength = +clamp(0.8 * (1 - s.me.share) - 0.25, 0.05, 0.9).toFixed(3);
  game.rival.stage = stageFor(game.year).from;
}
// heltalsprocent som summerar exakt till 100 (största resten)
export function percents(list) {
  const raw = list.map((v) => v * 100), fl = raw.map(Math.floor);
  let left = 100 - fl.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < order.length && left > 0; k++, left--) fl[order[k][1]]++;
  return fl;
}

// Topplistan för Staden-rutan och Karriären:
//   { year, rows: [{ id, name, short, kind, profile, profileName, profileIcon, color, share, pct, trend, du, passed, passedYear,
//     rank, online }], me: { share, pct, rank, trend }, of, next, passedCount, rivalsOpen, closed: [{ name, year, why }], log }
//   next = nästa butik att gå om: { id, name, pct, gap, needs: [{ icon, text }] } eller null när du är störst.
export function cityBoard(game) {
  if (!hasCity(game) || !game.city) return null;
  const C = game.shop.city, c = game.city;
  const live = !game.mirror || !c.last;
  const s = live ? cityShares(game) : null;
  const shareOf = (id) => (live ? (id === 'du' ? s.me.share : s.rows.find((r) => r.id === id)?.share || 0) : c.last.s[id] || 0);
  const ids = ['du', ...C.RIVALS.filter((d) => c.r[d.id]?.open).map((d) => d.id)];
  const old = c.hist.length ? c.hist[Math.max(0, c.hist.length - 4)].s : {};
  const pct = percents(ids.map(shareOf));
  const rows = ids.map((id, i) => {
    const d = C.RIVAL[id], st = c.r[id], prof = d ? C.PROFILES[d.profile] : null, share = shareOf(id);
    return {
      id, du: id === 'du', name: d ? d.name : C.TXT.du, short: d ? d.short : C.TXT.duShort, kind: d?.kind || '', profile: d?.profile || null,
      profileName: prof ? prof.name : '', profileIcon: prof ? prof.icon : '⭐', color: d ? d.color : '#7ee8fa', online: !!d?.online,
      share, pct: pct[i], trend: old[id] !== undefined ? +(share - old[id]).toFixed(4) : 0, passed: !!st?.passed, passedYear: st?.passedYear ?? null,
      pull: live ? (id === 'du' ? s.me.pull : s.rows.find((r) => r.id === id).pull) : null,
    };
  }).sort((a, b) => b.share - a.share);
  rows.forEach((r, i) => (r.rank = i + 1));
  const me = rows.find((r) => r.du);
  const above = rows.filter((r) => !r.du && r.share > me.share);
  const tgt = above.at(-1) || null;
  const next = tgt ? { id: tgt.id, name: tgt.name, pct: tgt.pct, gap: live ? tgt.pull - s.me.pull : null, needs: live ? needsFor(game, tgt.pull - s.me.pull + 0.05) : [] } : null;
  const closed = C.RIVALS.filter((d) => c.r[d.id] && !c.r[d.id].open).map((d) => ({ id: d.id, name: d.name, year: c.r[d.id].closed, why: c.r[d.id].why, passed: !!c.r[d.id].passed }));
  return { year: game.year, rows, me: { share: me.share, pct: me.pct, rank: me.rank, trend: me.trend }, of: rows.length, next, passedCount: C.RIVALS.filter((d) => c.r[d.id]?.passed).length, rivalsOpen: rows.length - 1, closed, log: c.log.slice(-8).reverse() };
}
// vad som krävs för att täppa till ett glapp i dragningskraft (gap > 0), billigaste vägarna först
export function needsFor(game, gap) {
  const out = [];
  if (gap <= 0) return out;
  const rykte = game.rykte || 0, lokal = game.lokal || 1, staff = (game.staff || []).length, drag = game.fitStats?.drag || 0;
  const F = game.shop.fit;
  if (rykte < 20) { const n = Math.min(20 - rykte, Math.ceil(gap / 0.09)); out.push({ icon: '⭐', text: $t`+${n} i rykte (≈ ${n * 6} stjärnor från nöjda kunder)`, covers: n * 0.09 >= gap }); }
  if (lokal < 9) { const nm = F?.LOKAL_NAME?.[lokal + 1] || $t`lokal ${lokal + 1}`; out.push({ icon: '🏬', text: $t`Flytta till ${nm}`, covers: 0.28 >= gap }); }
  if (drag < 20) { const n = Math.min(20 - drag, 10, Math.ceil(gap / 0.025)); out.push({ icon: '🪧', text: $t`+${n} dragningskraft (skyltar, bås, annonser)`, covers: n * 0.025 >= gap }); }
  if (lokal >= 8 && (game.filialer || []).length < filialMax(game)) out.push({ icon: '🏙️', text: $t('Öppna en filial'), covers: 0.35 >= gap });
  if (staff < 6 && game.shop.staff) out.push({ icon: '👥', text: $t('Anställ en till i personalen'), covers: 0.1 >= gap });
  if (game.shop.models && (game.models || []).filter((m) => m.state === 'sale').length < 3) out.push({ icon: '🧩', text: $t('Sälj en egen datormodell via postorder'), covers: 0.12 >= gap });
  out.push({ icon: '🛠️', text: $t('Bygg utan misstag och låt ingen kund tröttna – tre stjärnor per jobb'), covers: false });
  return out.sort((a, b) => (b.covers ? 1 : 0) - (a.covers ? 1 : 0)).slice(0, 4);
}
// bokslutets rad om staden (game.closeYear)
export function cityYear(game) {
  const b = cityBoard(game);
  if (!b) return null;
  return { share: +b.me.share.toFixed(3), pct: b.me.pct, rank: b.me.rank, of: b.of, trend: b.me.trend, top: b.rows.slice(0, 6).map((r) => ({ name: r.name, pct: r.pct, du: r.du, color: r.color })), passed: b.passedCount, next: b.next?.name || null };
}
// skylten på huset mittemot: filialen om någon öppnat mitt emot, annars den starkaste butiken med lokal på gatan
export function streetRival(game) {
  if (!hasCity(game) || !game.city) { const st = stageFor(game.year); return { name: st.name, color: st.color }; }
  const C = game.shop.city, c = game.city;
  if (c.across && c.r[c.across]?.open) { const d = C.RIVAL[c.across]; return { name: d.short || d.name, color: d.color, id: d.id }; }
  const s = cityShares(game), rows = s.rows.filter((r) => !r.d.online).sort((a, b) => b.pull - a.pull);
  const d = (rows[0] || s.rows.sort((a, b) => b.pull - a.pull)[0])?.d;
  return d ? { name: d.short || d.name, color: d.color, id: d.id } : { name: '', color: '#888888' };
}
// vart en arg kund säger att den går: någon av de starkaste i staden
export function rivalName(game) {
  if (!hasCity(game) || !game.city) return stageFor(game.year).name;
  const s = cityShares(game).rows.sort((a, b) => b.pull - a.pull);
  return s[0]?.d.name || stageFor(game.year).name;
}

// ---------- Tick (värden) ----------
export function tickRival(game, dt) {
  const r = game.rival;
  if (!r) return;
  if (hasCity(game)) return tickCity(game, dt);
  r.t = (r.t || 0) + dt;
  if (r.t < 30) return;
  r.t = 0;
  const st = stageFor(game.year);
  const ready = game.tutorialStep >= game.shop.tutorialCount && (game.stats.served || 0) > game.shop.tutorialCount && !game.events.pending;
  if (st.from !== r.stage && ready) { r.stage = st.from; r.strength = Math.max(r.strength, st.base); queueMove(game, 'oppnar', st); return; }
  const target = Math.max(0.05, Math.min(0.9, st.base + 0.15 - 0.02 * game.rykte - 0.012 * (game.fitStats?.drag || 0) - 0.05 * (game.staff?.length || 0)));
  r.strength = Math.max(0, Math.min(1, r.strength + (target - r.strength) * 0.15));
  if (ready && game.year - r.lastMove >= 2 && Math.random() < 0.5) queueMove(game, null, st);
}

export function tickCity(game, dt, rnd = Math.random) {
  if (!game.city) ensureCity(game);
  const c = game.city;
  // kvartal: andelar, vem som går om vem, konkurser
  const q = quarterOf(game);
  if (q !== c.q) {
    const n = clamp(q - c.q, 0, 4);
    c.q = q;
    syncRoster(game);
    for (let i = 0; i < n; i++) quarter(game);
    game.emit?.('change');
  }
  c.t = (c.t || 0) + dt;
  if (c.t < 30) return;
  c.t = 0;
  syncRoster(game);
  const s = cityShares(game);
  c.last = lastOf(s); setStrength(game, s);
  game.rival.t = 0;
  const ready = game.tutorialStep >= game.shop.tutorialCount && (game.stats.served || 0) > game.shop.tutorialCount && !game.events.pending;
  if (!ready) return;
  const C = game.shop.city;
  // 1) en butik som du gått om länge går i konkurs
  const doomed = C.RIVALS.find((d) => c.r[d.id]?.open && c.r[d.id].doomed);
  if (doomed) return void cityEvent(game, 'konkurs', doomed);
  // 2) en ny butik har öppnat
  const fresh = C.RIVALS.find((d) => c.r[d.id]?.open && !c.r[d.id].announced);
  if (fresh) return void cityEvent(game, 'oppnar', fresh);
  // 3) ett drag – högst ett per år i staden, högst ett per butik vartannat år
  if (game.year - c.lastMove < 1 || rnd() > 0.3) return;
  const cand = s.rows.filter((r) => game.year - (r.st.lastMove ?? -99) >= 2 && !r.st.doomed);
  if (!cand.length) return;
  let x = rnd() * cand.reduce((a, r) => a + r.pull, 0), pick = cand[0];
  for (const r of cand) { x -= r.pull; if (x <= 0) { pick = r; break; } }
  const w = { ...C.PROFILES[pick.d.profile].moves };
  if (!(game.staff || []).length) delete w.varvning;
  if (pick.d.online || c.across === pick.id) delete w.filial;
  let y2 = rnd() * Object.values(w).reduce((a, b) => a + b, 0), move = Object.keys(w)[0];
  for (const [k, v] of Object.entries(w)) { y2 -= v; if (y2 <= 0) { move = k; break; } }
  cityEvent(game, move, pick.d, rnd);
}
// ett kvartal har gått
function quarter(game) {
  const C = game.shop.city, c = game.city, s = cityShares(game), y = game.year;
  for (const r of s.rows) {
    const st = r.st;
    if (s.me.pull > r.pull) { st.ahead = (st.ahead || 0) + 1; st.hurt = Math.max(0.6, (st.hurt ?? 1) - 0.025); }
    else { st.ahead = 0; st.hurt = Math.min(1, (st.hurt ?? 1) + 0.015); }
    st.boost = (st.boost || 0) * (st.boostSlow ? 0.85 : 0.7); if (st.boost < 0.02) { st.boost = 0; st.boostSlow = false; }
    if (!st.passed && s.me.share > r.share) {
      st.passed = true; st.passedYear = y;
      game.stats && (game.stats.stars = (game.stats.stars || 0) + 3);
      const rank = 1 + s.rows.filter((o) => o.share > s.me.share).length;
      game.emit?.('toast', { text: rank === 1 ? `${C.fill(C.TXT.gattOm, { name: r.d.name, rank: ordinal(rank) })} ${C.TXT.forst}` : C.fill(C.TXT.gattOm, { name: r.d.name, rank: ordinal(rank) }), kind: 'good' });
      addLog(game, '🏁', C.fill(C.TXT.logGattOm, { name: r.d.name }));
    }
    // (KONKURS_KVAR: minst så många andra butiker måste finnas kvar efteråt – annars blir staden tom, tools/balans.mjs)
    // konkurs: du har varit bättre i tre år (fem för jättarna), de har mindre än 40 % av din andel och staden har
    // fler än två andra butiker kvar – en tom stad vore tråkig
    const others = s.rows.filter((o) => o !== r && !o.st.doomed).length;
    if (!st.doomed && others >= KONKURS_KVAR && st.ahead >= (r.d.giant ? 20 : 16) && r.share < 0.4 * s.me.share && y - st.from >= 4 && Math.random() < KONKURS_CHANS) st.doomed = true;
  }
  const s2 = cityShares(game);
  c.last = lastOf(s2);
  c.hist.push({ q: c.q, y, s: c.last.s });
  if (c.hist.length > 16) c.hist.shift();
  setStrength(game, s2);
}

// kostnader växer med åren (kampanjer, kundregister)
const costFor = (year, base) => Math.round(base * (1 + Math.max(0, year - 1983) * 0.04) / 100) * 100;
const bonusFor = (year) => (year < 1995 ? 150 : year < 2010 ? 250 : 400);
function cityEvent(game, kind, d, rnd = Math.random) {
  const C = game.shop.city, T = C.TXT, c = game.city, st = c.r[d.id], year = game.year, name = d.name;
  const id = `rival:${kind}:${d.id}:${year}`;
  st.lastMove = year;
  if (kind === 'oppnar') st.announced = true;
  if (game.events.seen.includes(id) || (game.events.dyn || {})[id]) { if (kind === 'konkurs') closeRival(game, d, 'konkurs'); return; }
  const f = (s, v = {}) => C.fill(s, { name, ...v });
  let ev = null;
  if (kind === 'oppnar') {
    const cost = costFor(year, 2000);
    ev = { id, year, dur: 1, icon: '🏬', title: f(T.oppnar.title), text: f(T.oppnar.text, { desc: d.desc }), choices: [
      { id: 'kampanj', label: f(T.oppnar.kampanj, { cost: fmt(cost) }), cost, effect: { spawn: 1.2, stars: 3 }, text: T.oppnar.kampanjText },
      { id: 'ok', label: T.oppnar.ok, text: T.oppnar.okText }] };
    addLog(game, '🏬', f(T.logOppnar));
  } else if (kind === 'priskrig') {
    const war = C.WAR[d.profile === 'specialist' ? d.spec : d.profile === 'snabb' ? C.SNABB_WAR[Math.floor(rnd() * C.SNABB_WAR.length)] : d.profile] || C.WAR.billig;
    const hit = war.key === 'cats' ? { cats: { [war.cat]: 0.55 } } : { [war.key]: 0.6 };
    ev = { id, year, dur: 1, icon: '💥', title: f(T.priskrig.title), text: f(T.priskrig.text, { what: war.what }), war: war.what, choices: [
      { id: 'matcha', label: f(T.priskrig.matcha, { cost: fmt(bonusFor(year)) }), effect: { bonus: -bonusFor(year), spawn: 1.1 }, text: T.priskrig.matchaText },
      { id: 'sta', label: T.priskrig.sta, effect: { ...hit, stars: 2 }, text: f(T.priskrig.staText, { what: war.what }) }] };
    st.boost = Math.max(st.boost || 0, 0.15);
    addLog(game, '💥', f(T.logPriskrig, { what: war.what }));
  } else if (kind === 'kampanj') {
    const cost = costFor(year, 3000);
    ev = { id, year, dur: 1, icon: '📺', title: f(T.kampanj.title), text: f(T.kampanj.text), choices: [
      { id: 'egen', label: f(T.kampanj.egen, { cost: fmt(cost) }), cost, effect: { spawn: 1.05 }, text: T.kampanj.egenText },
      { id: 'ignorera', label: T.kampanj.ignorera, effect: { spawn: 0.8 }, text: T.kampanj.ignoreraText }] };
    st.boost = (st.boost || 0) + 0.25;
    addLog(game, '📺', f(T.logKampanj));
  } else if (kind === 'filial') {
    const cost = costFor(year, 2500);
    ev = { id, year, dur: 1, icon: '🏪', title: f(T.filial.title), text: f(T.filial.text), choices: [
      { id: 'kampanj', label: f(T.filial.kampanj, { cost: fmt(cost) }), cost, effect: { spawn: 1.15, stars: 2 }, text: T.filial.kampanjText },
      { id: 'service', label: T.filial.service, effect: { patience: 1.25, spawn: 0.85 }, text: T.filial.serviceText }] };
    st.boost = (st.boost || 0) + 0.35; st.boostSlow = true;
    c.across = d.id;
    game.emit?.('fit');   // golvet ritar om gatan med den nya skylten
    addLog(game, '🏪', f(T.logFilial));
  } else if (kind === 'varvning') {
    const s = game.staff[Math.floor(rnd() * game.staff.length)];
    if (!s) return;
    const first = s.name.split(' ')[0], raise = Math.round(s.lon * 0.15 / 50) * 50;
    ev = { id, year, dur: 1, icon: '🕵️', title: f(T.varvning.title, { first }), text: f(T.varvning.text, { first }), choices: [
      { id: 'hoj', label: f(T.varvning.hoj, { raise: fmt(raise) }), effect: { staffRaise: s.id }, text: f(T.varvning.hojText, { first }) },
      { id: 'lat', label: T.varvning.lat, effect: { staffQuit: s.id }, text: f(T.varvning.latText, { full: s.name }) }] };
    addLog(game, '🕵️', f(T.logVarvning, { first }));
  } else if (kind === 'konkurs') {
    const cost = costFor(year, 2500);
    ev = { id, year, dur: 1, icon: '🏚️', title: f(T.konkurs.title), text: f(T.konkurs.text, { n: st.ahead }), choices: [
      { id: 'register', label: f(T.konkurs.register, { cost: fmt(cost) }), cost, effect: { spawn: 1.25, stars: 3 }, text: T.konkurs.registerText },
      { id: 'skylt', label: T.konkurs.skylt, effect: { spawn: 1.1, stars: 1 }, text: T.konkurs.skyltText }] };
    closeRival(game, d, 'konkurs');
  }
  if (!ev) return;
  ev.rival = d.id; ev.move = kind;
  c.lastMove = year;
  game.rival.lastMove = year;
  (game.events.dyn ||= {})[id] = ev;
  game.events.pending = id; game._shownEvent = id;
  game.save?.(); game.emit?.('event', ev); game.emit?.('change');
}
function closeRival(game, d, why) {
  const C = game.shop.city, c = game.city, st = c.r[d.id];
  st.open = false; st.closed = game.year; st.why = why; st.doomed = false;
  if (c.across === d.id) { c.across = null; game.emit?.('fit'); }
  if (why === 'konkurs') addLog(game, '🏚️', C.fill(C.TXT.logKonkurs, { name: d.name }));
}

// ---------- En ensam konkurrent (verksamheter utan stad) ----------
function queueMove(game, kind, st) {
  const year = game.year, name = st.name;
  const moves = kind ? [kind] : ['priskrig', 'reklam', ...(game.staff?.length ? ['varvning'] : [])];
  const m = moves[Math.floor(Math.random() * moves.length)];
  const id = `rival:${m}:${year}`;
  if (game.events.seen.includes(id)) return;
  let ev = null;
  if (m === 'oppnar') ev = { id, year, dur: 1, icon: '🏬', title: $t`${name} öppnar`, text: $t`${st.desc} Kunderna får ett alternativ – och du får en anledning att vara bättre.`, choices: [
    { id: 'kampanj', label: $t('Möt dem med en kampanj (2 000 kr)'), cost: 2000, effect: { spawn: 1.2, stars: 3 }, text: $t('Flygblad i hela kvarteret: "Vi bygger – de bara säljer."') },
    { id: 'ok', label: $t('Låt dem komma'), text: $t('Du fortsätter som vanligt och håller ett öga på dem.') }] };
  else if (m === 'priskrig') ev = { id, year, dur: 1, icon: '💥', title: $t`${name} startar priskrig`, text: $t`${name} sänker priserna på allt. Kunderna jämför – och några går över gatan.`, choices: [
    { id: 'matcha', label: $t('Matcha priserna (−150 kr per jobb i år)'), effect: { bonus: -150, spawn: 1.15 }, text: 'Marginalerna krymper, men kunderna stannar.' },
    { id: 'sta', label: $t('Stå fast vid priset – satsa på service'), effect: { stars: 3, spawn: 0.85 }, text: $t('Några går över gatan. De som stannar berättar om dig.') }] };
  else if (m === 'reklam') ev = { id, year, dur: 1, icon: '📺', title: $t`${name} kör reklam`, text: $t`${name} syns överallt – i tidningen, på bussarna, på TV. Din butik försvinner i bruset.`, choices: [
    { id: 'egen', label: $t('Egen kampanj (3 000 kr)'), cost: 3000, effect: { spawn: 1.05 }, text: $t('Du hörs igen.') },
    { id: 'ignorera', label: $t('Ignorera dem'), effect: { spawn: 0.75 }, text: $t('Det blir tyst i butiken ett tag.') }] };
  else if (m === 'varvning') {
    const s = game.staff[Math.floor(Math.random() * game.staff.length)], first = s.name.split(' ')[0], raise = Math.round(s.lon * 0.15 / 50) * 50;
    ev = { id, year, dur: 1, icon: '🕵️', title: $t`${name} försöker värva ${first}`, text: $t`${name} har ringt ${first} och erbjudit mer i lön. ${first} vill veta vad du säger.`, choices: [
      { id: 'hoj', label: $t`Höj lönen 15 % (${$kr(raise)} mer i månaden)`, effect: { staffRaise: s.id }, text: $t`${first} stannar – med ett leende.` },
      { id: 'lat', label: $t('Låt hen gå'), effect: { staffQuit: s.id }, text: $t`${s.name} tar sina verktyg och går över gatan.` }] };
  }
  if (!ev) return;
  game.rival.lastMove = year;
  (game.events.dyn ||= {})[id] = ev;
  game.events.pending = id; game._shownEvent = id;
  game.save(); game.emit('event', ev);
}

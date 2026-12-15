// Utmaningarna – utbyggnaden i 1.2 (docs/UTMANINGAR.md, Kontrolltornet «Bygg om och skicka in» 2026-12-15).
// E1: 12 utmaningar med stigande svårighet, var och en ett eget spel (plats 9001–9012) med eget startår, egna
// startvillkor och 2–3 mål som ska nås inom en speltid. Stjärnorna ges för snabbhet: årens gång följer antalet byggen,
// så bara tiden skiljer en skicklig spelare från en slarvig (tools/utmaning-sim.mjs).
// E2: legenderna (personal i alla spel, låses upp av stjärnorna). E3: medaljerna, kosmetiken och Mästarpokalen.
// Ingen DOM här, så att det går att köra i Node (tools/utmaning-sim.mjs, tools/utmaning.mjs); rutorna ligger i
// core/ui-utmaning.js.
//
// Tillståndet i spelets sparning: game.utm = { id, t: sekunder, klar: 0|stjärnor, miss: 0|1 }
// Spelarens eget (alla sparningar): localStorage 'pixelverkstan_utmaning' = { b: { id: bästa stjärnor }, sett: { id: 1 },
//   tid: { id: bästa sekunder } }
import { $t } from './i18n.js';
import { cityBoard } from './rival.js';

export const SLOT_BAS = 9000;
export const MASTAR_RYKTE = 1;        // Mästarpokalen i skyltfönstret: +1 rykte (core/game.js fitStats)
export const PAKET_TID = 1.2;         // Utmaningspaketet: 20 % längre tid på alla utmaningar
export const LEGEND_RABATT = 0.7;     // Legendpaketet: legenderna kostar 30 % mindre
export const LEGEND_LON = 1.25;       // legendens lön mot en vanlig anställd med samma stats

// ---------- utmaningarna (E1) ----------
// mal: lokal = butikens lokal (2 Gatuplan … 6 Megastore), personal = antal anställda, kunder = levererade jobb,
// plats = placering i staden (1 = störst). min = minuter speltid: gräns (missad över den), silver (2 ⭐), guld (3 ⭐).
// kassa = startkassan × faktor. Svårigheten stiger: större mål, tätare gränser.
export const UTMANINGAR = [
  { id: 'u1', nr: 1, ar: 1983, namn: $t('Garagestarten'), text: $t('Ur källaren och upp på gatan. Kunderna ska hitta dig.'),
    mal: [{ typ: 'lokal', n: 2 }, { typ: 'kunder', n: 10 }], min: [45, 30, 24] },
  { id: 'u2', nr: 2, ar: 1991, namn: $t('Kvarterets butik'), text: $t('Flytta in i kvarteret och anställ din första kollega.'),
    mal: [{ typ: 'lokal', n: 3 }, { typ: 'personal', n: 1 }], min: [80, 48, 36] },
  { id: 'u3', nr: 3, ar: 1999, namn: $t('Millenniebuggen'), text: $t('Hela stan är rädd för år 2000. Bli butiken alla litar på.'),
    mal: [{ typ: 'plats', n: 1 }, { typ: 'kunder', n: 25 }], min: [85, 68, 45] },
  { id: 'u4', nr: 4, ar: 1983, namn: $t('Hörnet'), text: $t('Hörnbutiken med tre anställda, innan konkurrenterna hinner ikapp.'),
    mal: [{ typ: 'lokal', n: 4 }, { typ: 'personal', n: 3 }], min: [80, 52, 36] },
  { id: 'u5', nr: 5, ar: 2008, namn: $t('Finanskrisen'), text: $t('Banken drog in halva kassan. Bli störst i stan ändå.'), kassa: 0.5,
    mal: [{ typ: 'plats', n: 1 }, { typ: 'lokal', n: 4 }], min: [120, 75, 48] },
  { id: 'u6', nr: 6, ar: 2016, namn: $t('Streamingboomen'), text: $t('Alla vill sända sitt spelande. Bygg datorerna åt dem.'),
    mal: [{ typ: 'lokal', n: 4 }, { typ: 'kunder', n: 55 }], min: [120, 80, 68] },
  { id: 'u7', nr: 7, ar: 2021, namn: $t('Hemmakontoret'), text: $t('Hela landet jobbar hemifrån. Håll butiken på topp.'),
    mal: [{ typ: 'plats', n: 1 }, { typ: 'lokal', n: 3 }, { typ: 'personal', n: 2 }], min: [110, 80, 70] },
  { id: 'u8', nr: 8, ar: 1991, namn: $t('Datorhuset'), text: $t('Ett helt hus fullt med datorer, och folk som säljer dem.'),
    mal: [{ typ: 'lokal', n: 5 }, { typ: 'personal', n: 3 }], min: [140, 100, 75] },
  { id: 'u9', nr: 9, ar: 2027, namn: $t('Morgondagens butik'), text: $t('Framtiden är här. Bygg den största butiken i stan.'),
    mal: [{ typ: 'lokal', n: 4 }, { typ: 'personal', n: 3 }, { typ: 'plats', n: 1 }], min: [105, 74, 60] },
  { id: 'u10', nr: 10, ar: 1999, namn: $t('Dotcom-rusningen'), text: $t('Alla ska ut på nätet. Bli störst med ett Datorhus.'),
    mal: [{ typ: 'lokal', n: 5 }, { typ: 'plats', n: 1 }], min: [115, 80, 66] },
  { id: 'u11', nr: 11, ar: 2008, namn: $t('Varuhuset kallar'), text: $t('Ett Datorhus med fyra anställda och en lång kö av kunder.'), kassa: 0.75,
    mal: [{ typ: 'lokal', n: 5 }, { typ: 'personal', n: 4 }, { typ: 'kunder', n: 70 }], min: [165, 120, 85] },
  { id: 'u12', nr: 12, ar: 1983, namn: $t('Hela vägen'), text: $t('Från källarhålan till Megastore. Den sista utmaningen.'),
    mal: [{ typ: 'lokal', n: 6 }, { typ: 'plats', n: 1 }], min: [165, 105, 75] },
];
export const UTM = Object.fromEntries(UTMANINGAR.map((u) => [u.id, u]));
export const slotFor = (def) => SLOT_BAS + def.nr;
export const defForSlot = (slot) => UTMANINGAR.find((u) => slotFor(u) === +slot) || null;

// ---------- spelarens eget (alla sparningar) ----------
const NYCKEL = 'pixelverkstan_utmaning';
function lasEget() { try { const o = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
function skrivEget(o) { try { localStorage.setItem(NYCKEL, JSON.stringify({ ...lasEget(), ...o })); } catch { /* privat läge, Node */ } }
export const basta = (id) => lasEget().b?.[id] || 0;
export const bastaTid = (id) => lasEget().tid?.[id] || 0;
export const totalStjarnor = () => Object.values(lasEget().b || {}).reduce((s, n) => s + (n | 0), 0);
export const medaljer = () => UTMANINGAR.filter((u) => basta(u.id) > 0).length;
export const allaKlara = () => medaljer() === UTMANINGAR.length;
export const medaljFor = (stj) => (stj >= 3 ? 'guld' : stj === 2 ? 'silver' : stj === 1 ? 'brons' : null);

// köpen (core/kop.js sätter dem): Utmaningspaketet öppnar alla och ger 20 % mer tid; Legendpaketet öppnar legenderna
let paket = false, legendPaket = false;
export function sattPaket({ utmaning, legend } = {}) { if (utmaning != null) paket = !!utmaning; if (legend != null) legendPaket = !!legend; }
export const harPaket = () => paket;
export const harLegendPaket = () => legendPaket;
// utmaning 1 är öppen; nästa när den förra är klarad (minst 1 ⭐)
export const oppen = (def) => paket || def.nr === 1 || basta(UTMANINGAR[def.nr - 2].id) > 0;
export const granser = (def) => def.min.map((m) => Math.round(m * (paket ? PAKET_TID : 1) * 60));   // sekunder

// NYTT-märket (E6): knappen Utmaningar och de nya köpen, tills spelaren har öppnat dem en gång
export const NYTT = ['utmaningar', 'kop-utmaning'];
export const arNytt = (id) => NYTT.includes(id) && !lasEget().sett?.[id];
export function settNytt(id) { const e = lasEget(); if (e.sett?.[id]) return; skrivEget({ sett: { ...(e.sett || {}), [id]: 1 } }); }

// ---------- ett utmaningsspel ----------
export const arUtmaning = (game) => !!(game?.utm && UTM[game.utm.id]);
export const defFor = (game) => (arUtmaning(game) ? UTM[game.utm.id] : null);
// ett nytt spel (Game med fresh: true, startYear = def.ar, slot = slotFor(def)): startvillkoren
export function forbered(game, def) {
  game.utm = { id: def.id, t: 0, klar: 0, miss: 0 };
  game.tutorialStep = 99;   // guiden hör till karriären; utmaningarna börjar direkt
  if (def.kassa) game.money = Math.round(game.money * def.kassa / 50) * 50;
  game.save?.();
  return game;
}
// målen och hur långt man kommit
export function malLista(game, def = defFor(game)) {
  if (!def) return [];
  const board = def.mal.some((m) => m.typ === 'plats') ? cityBoard(game) : null;
  return def.mal.map((m) => {
    let nu = 0, klar = false, text = '';
    if (m.typ === 'lokal') { nu = game.lokal || 1; klar = nu >= m.n; text = $t`Lokal: ${game.shop?.fit?.LOKAL_NAME?.[m.n] || m.n}`; }
    else if (m.typ === 'personal') { nu = (game.staff || []).length; klar = nu >= m.n; text = (m.n === 1 ? $t('Anställ en person') : $t`Anställ ${m.n} personer`); }
    else if (m.typ === 'kunder') { nu = game.stats?.served || 0; klar = nu >= m.n; text = $t`Leverera ${m.n} jobb`; }
    else if (m.typ === 'plats') { nu = board?.me?.rank || 99; klar = nu <= m.n; text = $t('Bli störst i stan'); }
    return { ...m, nu, klar, text, visa: m.typ === 'plats' ? (board ? `#${nu}` : '–') : `${Math.min(nu, m.n)}/${m.n}` };
  });
}
export const stjarnorFor = (def, sek) => { const [, s, g] = granser(def); return sek <= g ? 3 : sek <= s ? 2 : 1; };
export const tidKvar = (game, def = defFor(game)) => (def ? Math.max(0, granser(def)[0] - (game.utm.t || 0)) : 0);

// speltiden (core/game.js update): räknas bara när utmaningen pågår
let kollaT = 0;
export function tick(game, dt) {
  if (!arUtmaning(game) || game.mirror) return;
  const u = game.utm;
  if (u.klar || u.miss) return;
  u.t = (u.t || 0) + dt;
  kollaT += dt;
  if (kollaT >= 1) { kollaT = 0; kolla(game); }
}
// klar eller missad? (efter varje ändring via karriar.js kollaGlad, och varje sekund från tick)
export function kolla(game) {
  const def = defFor(game);
  if (!def || game.mirror) return null;
  const u = game.utm;
  if (u.klar || u.miss) return null;
  if (malLista(game, def).every((m) => m.klar)) {
    const stj = stjarnorFor(def, u.t);
    u.klar = stj;
    const e = lasEget(), fore = e.b?.[def.id] || 0, nyMedalj = !fore;
    const forsta = UTMANINGAR.filter((x) => (e.b?.[x.id] || 0) > 0).length;
    skrivEget({ b: { ...(e.b || {}), [def.id]: Math.max(fore, stj) }, tid: { ...(e.tid || {}), [def.id]: Math.min(e.tid?.[def.id] || Infinity, Math.round(u.t)) } });
    const mastare = nyMedalj && forsta + 1 === UTMANINGAR.length;
    game.emit?.('utmaning', { typ: 'klar', id: def.id, stjarnor: stj, fore, t: Math.round(u.t), nyMedalj, mastare, total: totalStjarnor() });
    game.emit?.('glad', { orsak: 'utmaning', id: def.id });
    game.save?.();
    return 'klar';
  }
  if (u.t > granser(def)[0]) {
    u.miss = 1;
    game.emit?.('utmaning', { typ: 'miss', id: def.id, t: Math.round(u.t) });
    game.save?.();
    return 'miss';
  }
  return null;
}
// Mästarpokalen: står i skyltfönstret i alla spel när alla 12 medaljer finns (core/floor-scene.js, core/game.js fitStats)
export const mastarpokal = () => allaKlara();

// ---------- kosmetik (E3): låses upp av medaljerna (core/avatar.js) ----------
export const KOSMETIK = [{ typ: 'hat', id: 'lagerkrans', n: 6 }, { typ: 'top', id: 'guldjacka', n: 12 }];
export const kosmetikOppen = (id) => { const k = KOSMETIK.find((x) => x.id === id); return !k || medaljer() >= k.n; };

// ---------- legenderna (E2): personal i alla spel, från stjärnorna eller med Legendpaketet ----------
const LLOOK = (o) => ({ skin: '#e0a878', hair: '#3a2418', style: 'short', top: 'jacket', shirt: '#2a4a7a', accent: '#ffd23f', bottom: 'pants', pants: '#2f3440', shoes: '#1e1a1a', glasses: false, hat: null, cap: '#ffd23f', build: 5, beard: false, blush: false, kid: false, phones: false, bag: null, ...o });
export const LEGENDER = [
  { id: 'lena', namn: 'Lödar-Lena', role: 'tekniker', stj: 6, stats: { bygg: 5, service: 4, salj: 1 },
    look: LLOOK({ skin: '#f0c29a', hair: '#c0392b', style: 'bun', top: 'hoodie', shirt: '#3d6b45', glasses: 'round' }), text: $t('Lödar snabbare än någon annan i stan.') },
  { id: 'kalle', namn: 'Kassa-Kalle', role: 'saljare', stj: 15, stats: { bygg: 1, service: 4, salj: 5 },
    look: LLOOK({ skin: '#c98e62', hair: '#1a1410', style: 'short', top: 'shirt', shirt: '#f1ebe0', accent: '#c0392b', hat: 'cap', cap: '#c0392b', beard: true }), text: $t('Säljer en dator till den som bara skulle köpa en mus.') },
  { id: 'diod', namn: 'Doktor Diod', role: 'tekniker', stj: 27, stats: { bygg: 4, service: 5, salj: 2 }, skills: { konsol: true },
    look: LLOOK({ skin: '#8a5a3a', hair: '#d8d8d8', style: 'short', top: 'jacket', shirt: '#f1ebe0', accent: '#4a8ae0', glasses: 'square' }), text: $t('Hittar felet innan datorn ens är startad. Kan konsoler.') },
];
export const legendDef = (id) => LEGENDER.find((l) => l.id === id) || null;
export const legendOppen = (l) => legendPaket || totalStjarnor() >= l.stj;
// nyckel som ändras när en ny legend blir öppen (core/staff.js candidatesFor bygger om listan då)
export const legendNyckel = () => LEGENDER.filter(legendOppen).map((l) => l.id).join(',') + (legendPaket ? '+' : '');
export function legendKandidater(game, { salaryFor, priceIdx, LON } = {}) {
  if (!salaryFor || game.mirror) return [];
  const har = new Set((game.staff || []).filter((s) => s.legend).map((s) => s.legend));
  for (const f of game.filialer || []) if (f.chef?.legend) har.add(f.chef.legend);
  return LEGENDER.filter((l) => legendOppen(l) && !har.has(l.id)).map((l) => {
    const lon = Math.round(salaryFor(l.stats, priceIdx(game), LON) * LEGEND_LON * (legendPaket ? LEGEND_RABATT : 1) / 50) * 50;
    return { id: game.nextId++, name: l.namn, role: l.role, legend: l.id, look: { ...l.look }, stats: { ...l.stats }, skills: l.skills ? { ...l.skills } : undefined, energy: 100, mood: 100, xp: 0, level: 1, lon, year: game.year, job: null, progress: 0, course: null, jobs: 0, sales: 0 };
  });
}

// ---------- dagliga uppdrag (E5): läggs till karriärens pool när man har öppnat Utmaningarna ----------
export const UPPDRAG = [
  { id: 'u_klar', n: () => 1, bel: 1200, text: () => $t('Klara en utmaning'), ikon: '🏁', kan: () => !!lasEget().sett?.utmaningar },
  { id: 'u_tre', n: () => 1, bel: 2000, text: () => $t('Ta tre stjärnor på en utmaning'), ikon: '⭐', kan: () => medaljer() >= 1 },
];

// Framtiden 2027–2036 – utbyggnaden i 1.1 (docs/FRAMTIDEN.md, Kontrolltornet «Expandera allt» 2026-12-14).
// Logiken för det som inte är delar eller kunder: samlingen «Framtidens prototyper» (E3), robotkollegorna (E2),
// framtidens dagliga uppdrag (E5), kosmetiken till avataren (E3) och NYTT-märket (E6). Ingen DOM här, så att det går
// att köra i Node (tools/framtid.mjs); rutorna ligger i core/ui-framtid.js.
//
// Tillståndet i sparningen: game.career.fram = { prot: { id: år }, klar: år|0 }
// Spelarens eget (alla sparningar): localStorage 'pixelverkstan_framtid' = { max: flest prototyper i något spel, sett: { id: 1 } }
import { $t, $kr } from './i18n.js';

export const FRAMTID_FRAN = 2027;
export const ROBOT_LON = 1.3;          // robotens lön mot en människa med samma stats
export const ROBOT_RABATT = 0.7;       // Robotpaketet: robotarna kostar 30 % mindre
export const SAMLING_BAS = 30000;      // belöningen för hela samlingen, 1990 års kronor (skalas som kapitlen)
export const SAMLING_STJARNOR = 5;
export const HOLO_DRAG = 2;            // Holoskylten: dragningskraft (core/game.js fitStats)

// ---------- prototyperna (12×12-pixlar, samma palett som Karriärens sprites i ui-karriar.js) ----------
// ar: ges vid första levererade bygget det året eller senare (en per bygge, äldst först) · robot: första robotkollegan
// · kap30: kapitlet 30-talet klart
export const PROTOTYPER = [
  { id: 'p27', ar: 2027, namn: $t('AI-chippet'), text: $t('En hel språkmodell på ett frimärke.'),
    spr: ['............', '..k.k.k.k...', '.kkkkkkkkk..', 'kkSSSSSSSkk.', '.kSppppPSk..', 'kkSpccpPSkk.', '.kSpcwpPSk..', 'kkSppppPSkk.', '.kSSSSSSSk..', 'kkkkkkkkkkk.', '..k.k.k.k...', '............'] },
  { id: 'p28', ar: 2028, namn: $t('Holoskärmen'), text: $t('Bilden svävar en decimeter framför ramen.'),
    spr: ['............', '.cc.....cc..', 'c..cc.cc..c.', 'c.cwwwwwc.c.', '.c.cwccw.c..', '..ccwccwc...', '...cwwwc....', '....ccc.....', '.....k......', '....kSk.....', '..kkSSSkk...', '..kkkkkkk...'] },
  { id: 'p29', ar: 2029, namn: $t('Tankemusen'), text: $t('Klicka genom att tänka på det. Dubbelklick kräver koncentration.'),
    spr: ['.....p......', '...p...p....', '.p..ppp..p..', '...p...p....', '.....p......', '...kkkkk....', '..kwwwswk...', '..kwwksSk...', '..kwwwwSk...', '..kwwwwSk...', '..kSSSSSk...', '...kkkkk....'] },
  { id: 'p30', ar: 2030, namn: $t('Kvantkuben'), text: $t('Räknar alla svar samtidigt – tills någon tittar.'),
    spr: ['....kkkkk...', '...kppppPk..', '..kppppPPk..', '.kkkkkkPPk..', '.kcwcckPPk..', '.kccpckPPk..', '.kcpcckPk...', '.kccwckk....', '.kkkkkk.....', '............', '..c.....p...', '............'] },
  { id: 'p31', ar: 2031, namn: $t('Fickservern'), text: $t('Ett helt serverrum i bröstfickan. Blir lite varm.'),
    spr: ['............', '..kkkkkkkk..', '..kSSSSSSk..', '..kSgSSrSk..', '..kSSSSSSk..', '..kkkkkkkk..', '..kSSSSSSk..', '..kSgSSgSk..', '..kSSSSSSk..', '..kkkkkkkk..', '...o.o.o....', '............'] },
  { id: 'p32', ar: 2032, namn: $t('Ljusfiberkabeln'), text: $t('Data i ljusets hastighet – kabeln lyser i mörkret.'),
    spr: ['kk..........', 'kSk.........', '.kcc........', '...cc.......', '....cc......', '.....cwc....', '......cwc...', '.......cc...', '........cc..', '.........ckk', '.........kSk', '..........kk'] },
  { id: 'p33', ar: 2033, namn: $t('Grafenbatteriet'), text: $t('Laddas på tre sekunder och håller en vecka.'),
    spr: ['....kkkk....', '..kkSSSSkk..', '..kggggggk..', '..kgwggggk..', '..kggggggk..', '..kggyyggk..', '..kgyyyygk..', '..kggyyggk..', '..kggggggk..', '..kGGGGGGk..', '..kkkkkkkk..', '............'] },
  { id: 'p34', ar: 2034, namn: $t('Leveransdrönaren'), text: $t('Kommer med reservdelen innan kunden hunnit hem.'),
    spr: ['............', 'kkk.....kkk.', '.k.......k..', '.kkkkkkkkk..', '..kSSSSSk...', '..kSccrSk...', '..kSSSSSk...', '...kkkkk....', '....k.k.....', '...knnnk....', '...knNnk....', '...kkkkk....'] },
  { id: 'p35', ar: 2035, namn: $t('Neuralheadsetet'), text: $t('Spelen känns på riktigt. Ibland lite för riktigt.'),
    spr: ['............', '...kkkkkk...', '..kSSSSSSk..', '.kSk....kSk.', '.kk......kk.', 'kpk......kpk', 'kpPk....kPpk', 'kpPk....kPpk', '.kk......kk.', '..p..pp..p..', '...p....p...', '............'] },
  { id: 'p36', ar: 2036, namn: $t('Tidsmaskinens nyckel'), text: $t('Hittades i en låda från grossisten. Avsändare: du själv, år 2087.'),
    spr: ['....kkk.....', '...kyyyk....', '..kyk.kyk...', '..kyk.kyk...', '...kyyyk....', '....kyk.....', '....kyk.....', '....kyyk....', '....kyk.....', '....kyyyk...', '....kyk.....', '.....k......'] },
  { id: 'robot', robot: true, namn: $t('Robotarmen'), text: $t('Skruvar fyra skruvar i taget och tappar aldrig någon.'),
    spr: ['.........kk.', '........kssk', '.......kssk.', '......kSsk..', '.....kSsk...', '....kSSk....', '...kcSk.....', '..kSSk......', '.kSSSk......', 'kSSSSSk.....', 'kkkkkkk.....', '............'] },
  { id: 'kap30', kap: '30', namn: $t('Framtidspokalen'), text: $t('För den som klarat 30-talet. Pokalen svävar över sockeln.'),
    spr: ['.c........c.', '.kkkkkkkkkk.', 'kkccccwcccCk', 'kckcccccccCk', 'kckcccccccCk', '.kkcccccccC.', '..kcccccCk..', '...kcccCk...', '............', '...kkkkkk...', '..kppppppk..', '..kkkkkkkk..'] },
];
export const PROT = Object.fromEntries(PROTOTYPER.map((p) => [p.id, p]));
export const FRAMTIDSPAKET_PROT = ['p27', 'p28', 'p29'];

// ---------- robotkollegorna (E2) ----------
// look: ritas av people.js (robot: true → metallhud, visir som ögon, antenn)
const RLOOK = (kropp, ljus, ben) => ({ robot: true, skin: '#a8b2be', hair: '#a8b2be', style: 'bald', top: 'tee', shirt: kropp, accent: ljus, bottom: 'pants', pants: ben, shoes: '#2f3440', glasses: 'visir', hat: 'antenn', cap: '#e23b4a', build: 6, beard: false, blush: false, kid: false, phones: false, bag: null });
export const ROBOTAR = [
  { id: 'skruvis', namn: 'Skruvis T-1', role: 'tekniker', year: 2028, stats: { bygg: 4, service: 3, salj: 1 }, look: RLOOK('#5f6b78', '#3fd0e0', '#46505c'), text: $t('Byggrobot. Blir aldrig trött och fikar aldrig.') },
  { id: 'kassa', namn: 'Kassa-K2', role: 'saljare', year: 2031, stats: { bygg: 1, service: 3, salj: 5 }, look: RLOOK('#c9a13a', '#ff9a4d', '#6e5a2a'), text: $t('Säljrobot. Ler med hela skärmen.') },
  { id: 'allo', namn: 'Allt-i-Allo X3', role: 'tekniker', year: 2034, stats: { bygg: 5, service: 5, salj: 3 }, skills: { konsol: true }, look: RLOOK('#6a3fb0', '#b58cff', '#3a2a5a'), text: $t('Bygger, lagar och kan konsoler från start.') },
];
export const robotDef = (id) => ROBOTAR.find((r) => r.id === id) || null;
export const arRobot = (s) => !!s?.robot;

// ---------- framtidens dagliga uppdrag (E5) – läggs till karriärens pool när året är 2027 eller senare ----------
export const UPPDRAG = [
  { id: 'f_ai', n: () => 1, bel: 1500, text: () => $t('Bygg en AI-assistent åt en kund'), ikon: '🤖', kan: (g) => g.year >= FRAMTID_FRAN },
  { id: 'f_robot', n: () => 2, bel: 1200, text: (n) => $t`Låt en robotkollega bygga eller laga ${n} gånger`, ikon: '🦾', kan: (g) => (g.staff || []).some(arRobot) },
  { id: 'f_ny', n: () => 2, bel: 1000, text: (n) => $t`Sälj ${n} framtidsprodukter över disk`, ikon: '🛸', kan: (g) => g.year >= FRAMTID_FRAN + 1 },
];

// ---------- spelarens eget: kosmetik och NYTT ----------
const NYCKEL = 'pixelverkstan_framtid';
function lasEget() { try { const o = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
function skrivEget(o) { try { localStorage.setItem(NYCKEL, JSON.stringify({ ...lasEget(), ...o })); } catch { /* privat läge, Node */ } }
// kosmetiken låses upp av samlingen (flest prototyper i något spel): visir 4, neonjacka 8, antenn 12
export const KOSMETIK = [{ typ: 'glasses', id: 'visir', n: 4 }, { typ: 'top', id: 'neon', n: 8 }, { typ: 'hat', id: 'antenn', n: 12 }];
export const kosmetikOppen = (id) => { const k = KOSMETIK.find((x) => x.id === id); return !k || (lasEget().max || 0) >= k.n; };
// NYTT-märket (E6): visas tills spelaren har öppnat det nya en gång
export const NYTT = ['samling', 'kapitel30', 'robotar', 'kop-framtid'];
export const arNytt = (id) => NYTT.includes(id) && !lasEget().sett?.[id];
export function settNytt(id) { const e = lasEget(); if (e.sett?.[id]) return; skrivEget({ sett: { ...(e.sett || {}), [id]: 1 } }); }

// ---------- samlingen i sparningen ----------
export function ensureFram(game) {
  const c = (game.career ||= {});
  const f = c.fram && typeof c.fram === 'object' ? c.fram : (c.fram = {});
  if (!f.prot || typeof f.prot !== 'object') f.prot = {};
  for (const k of Object.keys(f.prot)) if (!PROT[k]) delete f.prot[k];
  f.klar = +f.klar || 0;
  return f;
}
export const protAntal = (game) => Object.keys(ensureFram(game).prot).length;
export const samlingKlar = (game) => !!ensureFram(game).klar;
// fliken Samlingen syns från 2027, eller när man har en prototyp (Framtidspaketet)
export const samlingSyns = (game) => (game.year || 0) >= FRAMTID_FRAN || protAntal(game) > 0;
const belopp = (game, bas) => { const F = game.shop?.fit; const v = F?.priceFor ? F.priceFor(bas, game.year) : bas; return Math.max(50, Math.round(v * (1 + 0.15 * Math.max(0, (game.lokal || 1) - 1)) / 50) * 50); };

export function samlingLista(game) {
  const f = ensureFram(game);
  return PROTOTYPER.map((p) => ({ ...p, har: f.prot[p.id] || 0, hur: p.ar ? $t`Leverera ett bygge år ${p.ar} eller senare` : p.robot ? $t('Anställ din första robotkollega') : $t('Klara alla mål i 30-talet') }));
}

// ge en prototyp; svarar true om den var ny. tyst = ingen ruta (köp, testerna)
export function gePrototyp(game, id, { tyst = false } = {}) {
  if (!PROT[id] || game.mirror) return false;
  const f = ensureFram(game);
  if (f.prot[id]) return false;
  f.prot[id] = game.year || FRAMTID_FRAN;
  const n = protAntal(game);
  if (n > (lasEget().max || 0)) skrivEget({ max: n });
  if (!tyst) {
    const p = PROT[id];
    game.emit?.('karriar', { typ: 'prototyp', id, title: $t`🧪 Ny prototyp: ${p.namn}`, text: `${p.text} (${n}/${PROTOTYPER.length})` });
    game.emit?.('glad', { orsak: 'prototyp', id });
  }
  game.emit?.('framtid', { typ: 'prototyp', id, n });
  kollaSamling(game);
  return true;
}
// hela samlingen: Holoskylten, pengar och stjärnor
export function kollaSamling(game) {
  const f = ensureFram(game);
  if (f.klar || game.mirror || protAntal(game) < PROTOTYPER.length) return false;
  f.klar = game.year || FRAMTID_FRAN;
  const kr = belopp(game, SAMLING_BAS);
  game.money += kr; if (game.stats) { game.stats.earned = (game.stats.earned || 0) + kr; game.stats.stars = (game.stats.stars || 0) + SAMLING_STJARNOR; }
  if (game.fit?.items) game.fit.items.holoskylt = 1;
  game.emit?.('karriar', { typ: 'samling', title: $t('🏆 Samlingen är komplett!'), text: $t`Holoskylten lyser i skyltfönstret (+${HOLO_DRAG} dragningskraft). +${$kr(kr)} och ${SAMLING_STJARNOR} stjärnor.` });
  game.emit?.('glad', { orsak: 'samling' });
  game.emit?.('framtid', { typ: 'samling' });
  game.emit?.('fit');
  game.save?.();
  return true;
}
// ett levererat bygge (core/karriar.js careerPaid): år 2027+ ger den äldsta saknade årsprototypen
export function vidBygge(game) {
  if (game.mirror || (game.year || 0) < FRAMTID_FRAN) return false;
  const f = ensureFram(game);
  const p = PROTOTYPER.find((x) => x.ar && x.ar <= game.year && !f.prot[x.id]);
  return p ? gePrototyp(game, p.id) : false;
}
// lägen som ger prototyper (körs efter varje ändring via karriar.js kollaGlad)
export function kollaLagen(game) {
  if (game.mirror) return;
  const f = ensureFram(game);
  if (!f.prot.robot && (game.staff || []).some(arRobot)) gePrototyp(game, 'robot');
  if (!f.prot.kap30 && game.career?.art?.kap?.['30']) gePrototyp(game, 'kap30');
}

// ---------- robotkandidaterna (core/staff.js candidatesFor) ----------
// robotPaket = köpet Robotpaketet (core/kop.js): Skruvis från första året och 30 % lägre lön
export function robotKandidater(game, { robotPaket = false, salaryFor, priceIdx, LON } = {}) {
  const har = new Set((game.staff || []).filter(arRobot).map((s) => s.robot));
  for (const f of game.filialer || []) if (f.chef?.robot) har.add(f.chef.robot);
  return ROBOTAR.filter((r) => !har.has(r.id) && ((game.year || 0) >= r.year || (robotPaket && r.id === 'skruvis'))).map((r) => {
    const lon = Math.round(salaryFor(r.stats, priceIdx(game), LON) * ROBOT_LON * (robotPaket ? ROBOT_RABATT : 1) / 50) * 50;
    return { id: game.nextId++, name: r.namn, role: r.role, robot: r.id, look: { ...r.look }, stats: { ...r.stats }, skills: r.skills ? { ...r.skills } : undefined, energy: 100, mood: 100, xp: 0, level: 1, lon, year: game.year, job: null, progress: 0, course: null, jobs: 0, sales: 0 };
  });
}
// robotar blir inte trötta och sur blir de aldrig (core/staff.js tickStaff)
export function robotTick(s) { if (arRobot(s)) { s.energy = 100; s.mood = 100; } }

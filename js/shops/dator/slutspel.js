// Slutspelet i Datorbutiken (Carl 2026-12-14: efter Imperiet fanns inget mer att köpa och pengarna hopade sig).
// Data och texter här, logiken i core/slutspel.js (ingen DOM), rutorna i core/ui-slutspel.js.
//   Filialerna byggs ut i tre nivåer, och när alla sex har nivå 2 öppnar två nya stadsdelar (core/kedja.js).
//   «Årets butik»-galan varje år från Megastore: poäng mot juryns ribba, som höjs varje år → guld, silver, brons.
//   Datormuseet (Imperiet): klassiska maskiner ur katalogen ställs ut, fyra salar à fyra pjäser.
//   E-sport i arkadrummet (Imperiet): en turnering per år – LAN-kväll, sedan stadsmästerskap, sedan Grand Final.
// Pengasänkorna (museet, nivåerna, e-sporten, kampanjen) kommer först i Imperiet, så att de inte bromsar vägen dit
// (tools/balans.mjs). Galan är gratis och börjar redan i Megastore: den ger ett mål varje år.
//   «Legend»: titeln när Imperiet är fullt utbyggt (målen i LEGEND).
// Alla kronor är 1990 års kronor (shop.fit.priceFor räknar om med årets prisnivå).
import { $t } from '../../core/i18n.js';

// ---------- filialernas nivåer ----------
export const FILIAL_UPP = [0, 0, 80000, 170000];   // kostnad för att bygga ut till nivå 2 och 3
export const FILIAL_NIVA_MUL = [1, 1, 1.5, 2.1];    // filialens brutto per nivå
export const FILIAL_NIVA_PULL = [1, 1, 1.3, 1.6];   // dragningskraft per nivå
export const FILIAL_NIVA_NAMN = ['', $t('Butik'), $t('Storbutik'), $t('Flaggskepp')];
export const NYA_STADSDELAR_NIVA = 2;               // alla sex filialer på minst den här nivån → två nya stadsdelar

// ---------- datormuseet ----------
// pjäserna är delar och produkter ur katalogen; de går att köpa när de varit ute ur handeln i ALDER år
export const MUSEUM_LOKAL = 9;
export const MUSEUM_ALDER = 5;
export const MUSEUM_INTRAKT = 0.005;   // entréintäkt per pjäs och månad, andel av samlarpriset
export const SAL_STJARNOR = 12;        // en hel sal: +2 rykte
export const SALAR = [
  { id: 'hem', name: $t('Hemdatorerna'), ikon: '🕹️', color: 0xc9323a, pjaser: [['k-atari2600', 14000], ['k-c64', 16000], ['k-amiga500', 22000], ['k-nes', 18000]] },
  { id: 'konsol', name: $t('Konsolkrigen'), ikon: '🎮', color: 0x3a78d8, pjaser: [['k-megadrive', 20000], ['k-snes', 24000], ['k-playstation', 28000], ['k-n64', 30000]] },
  { id: 'pc', name: $t('PC-legenderna'), ikon: '🖥️', color: 0x45b964, pjaser: [['cpu-intel-8088-4-77-mhz', 18000], ['cpu-intel-80386dx-33', 22000], ['gpu-3dfx-voodoo5-5500-agp', 34000], ['gpu-leadtek-winfast-px8800-gtx-tdh', 40000]] },
  { id: 'arkad', name: $t('Arkadhallen'), ikon: '👾', color: 0xe8b230, pjaser: [['a-pacman', 36000], ['a-dkong', 40000], ['a-sf2', 50000], ['a-outrun', 60000]] },
];

// ---------- «Årets butik»-galan ----------
export const GALA_LOKAL = 5;
// juryns ribba: bas + per gala man varit på, högst tak[lokal] – en större butik bedöms hårdare. I Imperiet börjar en ny
// räkning (bas9 + per9 per gala där), så att guldet där kräver slutspelet: museet, nivåerna, e-sporten och kampanjen.
export const GALA_RIBBA = { bas: 45, per: 4, tak: [0, 0, 0, 0, 0, 62, 66, 70, 75], bas9: 90, per9: 5, tak9: 140 };
export const GALA_SILVER = 10, GALA_BRONS = 20;            // så långt under ribban räcker till silver och brons
export const GALA_STJARNOR = { guld: 6, silver: 4, brons: 2 };
export const KAMPANJ = { cost: 30000, poang: 12, lokal: 9 };   // galakampanj inför årets gala
export const POANG = { andel: 1, rykte: 1, service: 10, pjas: 2, niva: 3 };   // poäng per procent andel, rykte, …

// ---------- e-sport i arkadrummet ----------
export const ESPORT = [
  { id: 'lan', name: $t('LAN-kväll'), ikon: '🖱️', lokal: 9, cost: 20000, poang: 8, stars: 6, lag: 4 },
  { id: 'stad', name: $t('Stadsmästerskapet'), ikon: '🎧', lokal: 9, efter: 'lan', cost: 70000, poang: 16, stars: 12, lag: 8 },
  { id: 'final', name: $t('Grand Final'), ikon: '🏆', lokal: 9, efter: 'stad', cost: 200000, poang: 30, stars: 24, lag: 8 },
];
export const LAGNAMN = ['Pixel Pirates', 'Byte Club', 'Team Floppy', 'Ninja Moose', 'Lag Monsters', 'Respawn Riders', 'Turbo Trolls', 'Glitch Gang', 'Null Pointers', 'Frag Factory', 'Disk Jockeys', 'Mega Bytes'];   // i18n-ok: lagnamn

// ---------- Legend ----------
// typ: lokal (minst n), filialer (minst n), niva (alla filialer minst nivå n, och minst sex), museum (n pjäser),
// esport (sponsrat turneringen id2), gala (n guld när man har Imperiet)
export const LEGEND = [
  { id: 'imperiet', ikon: '🏛️', text: $t('Flytta till Imperiet'), typ: 'lokal', n: 9 },
  { id: 'atta', ikon: '🏙️', text: $t('Ha åtta filialer'), typ: 'filialer', n: 8 },
  { id: 'flagg', ikon: '⬆️', text: $t('Bygg ut alla filialer till flaggskepp'), typ: 'niva', n: 3 },
  { id: 'museum', ikon: '🏛️', text: $t('Fyll datormuseet'), typ: 'museum', n: 16 },
  { id: 'final', ikon: '🏆', text: $t('Sponsra en Grand Final'), typ: 'esport', id2: 'final' },
  { id: 'guld', ikon: '🥇', text: $t('Vinn guld på galan tre gånger som Imperiet'), typ: 'gala', n: 3 },
];
export const LEGEND_STJARNOR = 30;

// ---------- texterna ----------
export const ST = {
  tab: $t('👑 Imperiet'),
  tabKort: $t('Imperiet'),
  how: $t('När butiken är stor nog börjar slutspelet: bygg ut filialerna, fyll datormuseet, vinn «Årets butik» och sponsra e-sport. Klarar du allt blir du Legend.'),
  legend: $t('Legend'),
  legendHow: $t('Sex mål. Klarar du alla får butiken titeln Legend – och en egen guldkrona.'),
  legendKlar: $t('👑 Du är en Legend!'),
  legendKlarText: (st) => $t`Hela staden pratar om din butik. +${st} stjärnor till ryktet.`,
  legendKapitel: $t('Imperiet'),
  legendTitle: $t('Slutspelet'),
  filTitle: $t('🏙️ Stadsdelarna'),
  filHow: $t('Varje nivå gör filialen större: mer pengar varje månad och fler kunder i staden. När alla sex har nivå 2 öppnar två nya stadsdelar.'),
  filUpp: (n) => $t`Bygg ut till nivå ${n}`,
  filMax: $t('Flaggskepp'),
  nyaStadsdelar: $t('🗺️ Två nya stadsdelar har öppnat: Flygplatsen och Tech-parken!'),
  museumTitle: $t('🏛️ Datormuseet'),
  museumHow: (alder) => $t`Klassiska maskiner ur katalogen. En pjäs går att köpa när den varit ute ur handeln i ${alder} år. Varje pjäs drar in entré varje månad, och en hel sal ger rykte.`,
  museumLast: (lokal) => $t`Museet öppnar i ${lokal}.`,
  museumKop: $t('Ställ ut'),
  museumFrom: (y) => $t`samlarobjekt ${y}`,
  museumHar: $t('✓ utställd'),
  salKlar: (n) => $t`🏛️ Salen «${n}» är komplett! +2 rykte.`,
  pjasKopt: (n) => $t`🏛️ ${n} står i museet.`,
  hkTitle: $t('🏢 Huvudkontoret'),
  hkHow: $t('Fyra avdelningar som du bygger ut en nivå i taget. Effekten står på raden och gäller hela tiden.'),
  hkLast: (lokal) => $t`Du bygger ut dem när du har flyttat till ${lokal}.`,
  hkRad: (n, max, verkan) => $t`nivå ${n}/${max} · ${verkan}`,
  hkMax: $t('✓ Färdigbyggd'),
  galaTitle: $t('🏆 Årets butik'),
  galaHow: (lokal) => $t`Varje år röstar juryn fram årets butik. Från ${lokal} är du med. Ribban höjs varje år – andelen i staden, ryktet, servicen, museet, filialerna, e-sporten och kampanjen ger poäng.`,
  galaNext: (p, r) => $t`Dina poäng just nu: <b>${p}</b> · juryns ribba: <b>${r}</b>`,
  galaKampanj: $t('Galakampanj'),
  galaKampanjDone: $t('✓ Kampanjen rullar i år'),
  galaNone: $t('Ingen gala ännu.'),
  galaRubrik: (ar) => $t`«Årets butik ${ar}»`,
  galaGuld: $t('🥇 Guld! Årets butik!'),
  galaSilver: $t('🥈 Silver på galan'),
  galaBrons: $t('🥉 Brons på galan'),
  galaInget: $t('Ingen pokal i år'),
  galaText: (p, r, st) => $t`Juryn gav ${p} poäng (ribban låg på ${r}). +${st} stjärnor till ryktet.`,
  galaMiss: (p, r) => $t`Juryn gav ${p} poäng – ribban låg på ${r}. Bygg ut, ställ ut och kampanja inför nästa år.`,
  pokaler: (g, s, b) => $t`${g} guld · ${s} silver · ${b} brons`,
  delar: { andel: $t('Andel i staden'), rykte: $t('Rykte'), service: $t('Service'), museum: $t('Museet'), filialer: $t('Filialerna'), esport: $t('E-sport i år'), kampanj: $t('Kampanj i år'), kontor: $t('Reklambyrån') },
  esportTitle: $t('🎮 E-sport i arkadrummet'),
  esportHow: $t('Sponsra en turnering per år. Den ger rykte, poäng på galan och kunder.'),
  esportDone: $t('✓ Årets turnering är sponsrad'),
  esportEfter: (n) => $t`sponsra ${n} först`,
  esportVann: (lag, t) => $t`🏆 ${lag} vann ${t}!`,
  esportKopt: (t) => $t`🎮 Du sponsrar ${t}.`,
  sponsra: $t('Sponsra'),
  lastLokal: (n) => $t`kräver ${n}`,
  arsKvar: $t('en gång per år'),
};

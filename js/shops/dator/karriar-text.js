// Karriären i Datorbutiken – all spelartext och alla tal på ett ställe, så att de är lätta att översätta och justera.
// Logiken ligger i core/karriar.js (ingen DOM), rutorna i core/ui-karriar.js. Restaurangen har ingen karriär.
//
// Verkstadsbrevet: tre färdigheter, nivå 1–5. Poäng per jobb = 2 + stjärnor (+1 utan hjälp), så ett felfritt
// jobb med hjälp ger 5 poäng. STEG är poängen som krävs för nivå 1, 2, 3, 4 och 5.
import { $t, $tc, $kr } from '../../core/i18n.js';
import { LAST_YEAR } from './parts/canon.js';

export const SKILLS = [
  {
    id: 'bygg', name: $t('Datorbygge'), icon: '🔧', jobb: [$t('bygge'), $t('byggen')],
    steg: [0, 12, 40, 100, 200],
    niva: [
      { text: $t('Kontors- och skoldatorer'), more: $t('Kunderna beställer enkla datorer.') },
      { text: $t('Spel- och multimediadatorer'), more: $t('Dyrare byggen med grafikkort och ljud. +5 % dricks.') },
      { text: $t('Speldatorer i toppklass'), more: $t('Quake-, Crysis- och streamingdatorer. +10 % dricks.') },
      { text: $t('Drömdatorer och arbetsstationer'), more: $t('CAD, VR, AI och Drömdatorn – de dyraste byggena. +15 % dricks.') },
      { text: $t('Mästarbyggare'), more: $t('+30 % dricks på alla byggen.') },
    ],
  },
  {
    id: 'fel', name: $t('Felsökning'), icon: '🩺', jobb: [$t('reparation'), $t('reparationer')],
    steg: [0, 8, 25, 60, 120],
    niva: [
      { text: $t('Lösa kablar och minne'), more: $t('Datorer där en kabel eller minnet har lossnat.') },
      { text: $t('Byglar och kontrollerkort'), more: $t('Svårare fel i moderkortet. +5 % dricks.') },
      { text: $t('Omvända P8/P9 och brända nätagg'), more: $t('De svåraste felen kommer in. +10 % dricks.') },
      { text: $t('Erfaren felsökare'), more: $t('Diagnosavgiften höjs med 50 %. +15 % dricks.') },
      { text: $t('Felsökarmästare'), more: $t('+30 % dricks på reparationer.') },
    ],
  },
  {
    id: 'konsol', name: $t('Konsolreparation'), icon: '🎮', jobb: [$t('konsol'), $t('konsoler')],
    steg: [0, 8, 25, 60, 120],
    niva: [
      { text: $t('Lätta konsolfel'), more: $t('Rengöra kontakter och byta enkla delar.') },
      { text: $t('Lödjobb och laserbyten'), more: $t('Konsolfel med svårighet 2. +5 % dricks.') },
      { text: $t('Reballing och spänningsregulatorer'), more: $t('Konsolfel med svårighet 3. +10 % dricks.') },
      { text: $t('Röda ringen och gula lampan'), more: $t('De svåraste konsolfelen. +15 % dricks.') },
      { text: $t('Konsolmästare'), more: $t('+30 % dricks på konsolreparationer.') },
    ],
  },
];
export const SKILL = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
// vad varje nivå ger i spelet (core/karriar.js läser de här)
export const TIER_CAP = [0, 2, 3, 4, 5, 5];          // högsta tier[0] i ordermallarna per Datorbygge-nivå
export const REPAIR_CAP = [0, 2, 3, 4, 4, 4];        // högsta svårighet (stjärnor) på datorfel per Felsökning-nivå
export const TIP_BONUS = [0, 0, 0.05, 0.10, 0.15, 0.30];
export const DIAG_MUL = [1, 1, 1, 1, 1.5, 1.5];

// Medan du var borta: timmar som räknas, per lokal (Källarhålan … Megastore, sedan +2 h per lokal till)
export const BORTA_TAK = [0, 2, 3, 4, 6, 8, 12, 14, 16, 18];
export const BORTA_MIN = 10;   // minuter borta innan något räknas

// Windows-versionerna (samma år som skrivbordet i desk-era.js byter)
export const OS_YEARS = [[1991, 'Windows 3.1'], [1995, 'Windows 95'], [1998, 'Windows 98'], [2001, 'Windows XP'], [2007, 'Windows Vista'], [2009, 'Windows 7'], [2015, 'Windows 10'], [2021, 'Windows 11']];

// Dagens belöning: sju kort, ett per kalenderdag man spelar. bas i 1990 års kronor (skalas med året och lokalen).
// dagens belöning, firandet och uppdragen × BELONING (core/karriar.js skala): med 1 var de drygt 1 % av intäkterna
// när monteringen började följa prisnivån; 2,5 ger 3–4 % – värt att hämta, men inte det som bär butiken (docs/BALANS.md)
export const BELONING = 2.5;
export const KORT = [
  { dag: 1, typ: 'pengar', bas: 600, namn: $t('Pengar'), ikon: 'mynt' },
  { dag: 2, typ: 'pengar', bas: 900, namn: $t('Pengar'), ikon: 'mynt' },
  { dag: 3, typ: 'pengar', bas: 1300, namn: $t('Pengar'), ikon: 'mynt2' },
  { dag: 4, typ: 'pengar', bas: 1800, namn: $t('Pengar'), ikon: 'mynt2' },
  { dag: 5, typ: 'lada', namn: $t('Mysterielåda'), ikon: 'lada', info: $t('Delar ur årets katalog') },
  { dag: 6, typ: 'rykte', stars: 6, namn: $t('Annonsen'), ikon: 'tidning', info: $t('+1 rykte') },
  { dag: 7, typ: 'museum', stars: 12, namn: $t('Museipjäsen'), ikon: 'pokal', info: $t('Årets finaste del + 2 rykte') },
];
export const FIRANDE = { 3: 1000, 7: 3000, 14: 6000, 30: 15000 };   // extra pengar (1990 års kronor) när streaken når dagen

// Dagliga uppdrag. n = mål (funktion av spelet), bel = belöning i 1990 års kronor, kan = finns det i år/butiken?
export const UPPDRAG = [
  { id: 'bygg', n: () => 3, bel: 700, text: (n) => $t`Bygg ${n} datorer`, ikon: '🔧' },
  { id: 'proffs', n: () => 2, bel: 1000, text: (n) => $t`Bygg ${n} datorer utan hjälp`, ikon: '😎' },
  { id: 'laga', n: () => 2, bel: 800, text: (n) => $t`Laga ${n} trasiga datorer`, ikon: '🩺' },
  { id: 'konsol', n: () => 1, bel: 900, text: () => $t('Laga en konsol'), ikon: '🎮', kan: (g) => !!g.fit?.items?.konsolbank },
  { id: 'salj', n: (g, idx) => Math.max(1000, Math.round(5000 * idx / 500) * 500), bel: 600, text: (n, fmt) => $t`Sälj för ${$kr(n)}`, ikon: '💰' },
  { id: 'nojd', n: () => 3, bel: 900, text: () => $t('Få 3 nöjda kunder i rad (⭐⭐⭐)'), ikon: '😊' },
  { id: 'stjarnor', n: () => 6, bel: 600, text: (n) => $t`Samla ${n} stjärnor från kunderna`, ikon: '⭐' },
  { id: 'produkt', n: () => 2, bel: 500, text: (n) => $t`Sälj ${n} konsoler eller spel över disk`, ikon: '📺', kan: (g) => !!g.shop.fit?.hasUnit?.(g.fit, 'tv') || !!g.shop.fit?.hasUnit?.(g.fit, 'spelhylla') },
  { id: 'lada', n: () => 2, bel: 400, text: (n) => $t`Packa upp ${n} lådor från grossisten`, ikon: '📦' },
];
export const VECKOUPPDRAG = [
  { id: 'v_kunder', n: () => 30, bel: 5000, stars: 6, text: (n) => $t`Betjäna ${n} kunder den här veckan`, ikon: '🧑‍🤝‍🧑', spar: 'kund' },
  { id: 'v_salj', n: (g, idx) => Math.round(60000 * idx / 1000) * 1000, bel: 5000, stars: 6, text: (n, fmt) => $t`Sälj för ${$kr(n)} den här veckan`, ikon: '💰', spar: 'salj' },
  { id: 'v_proffs', n: () => 10, bel: 5000, stars: 6, text: (n) => $t`Bygg ${n} datorer utan hjälp den här veckan`, ikon: '😎', spar: 'proffs' },
];

// all text i rutorna
export const T = {
  title: $t('🏆 Karriären'),
  close: $t('Stäng'),
  tabs: { tid: $t('📅 Tidslinjen'), brev: $t('📜 Verkstadsbrevet'), lokal: $t('🏬 Lokalen'), stad: $t('🏙 Staden'), uppdrag: $t('✅ Uppdrag'), kapitel: $t('📚 Årtionden'), imperiet: $t('👑 Imperiet'), gava: $t('🎁 Belöning') },
  // telefon liggande: ikon över en kort text, så att alla åtta flikar får plats på 812 punkter (css/mobil.css .kar-tabs)
  tabsKort: { tid: $tc('flik', 'Tid'), brev: $tc('flik', 'Brev'), lokal: $tc('flik', 'Lokal'), stad: $tc('flik', 'Stad'), uppdrag: $tc('flik', 'Uppdrag'), kapitel: $tc('flik', 'Årtionden'), imperiet: $tc('flik', 'Imperiet'), gava: $tc('flik', 'Belöning') },
  nextGoal: $t('🎯 Nästa mål'),
  alsoGoals: $t('Sedan:'),
  coopNote: $t('Ni spelar i värdens butik – det här är värdens karriär.'),
  // tidslinjen
  youAre: (y, era) => $t`Du är i <b>${y}</b> – ${era}.`,
  xpTo: (rem, y) => $t`${rem} XP till ${y}`,
  xpHow: $t('Varje jobb ger erfarenhet. Ett år = 30 XP.'),
  lastYear: $t`Du har nått år ${LAST_YEAR} – längre än så går inte tidsmaskinen! Alla delar fram till dess finns hos grossisten.`,
  releasesNext: (y) => $t`Släpps ${y}`,
  releasesLater: (y) => `${y}`,
  nothingNew: $t('Inga stora nyheter.'),
  osLine: (name) => $t`${name} kommer ut`,
  consoleLine: (name) => $t`${name} lanseras`,
  started: (y) => $t`start ${y}`,
  // verkstadsbrevet
  brevTitle: $t('VERKSTADSBREV'),
  brevSub: $t('Utfärdat av Pixelverkstans branschråd'),
  brevHow: $t('Färdigheterna växer av jobben: bygg datorer, laga datorer och laga konsoler. Tre stjärnor och utan hjälp ger mest.'),
  level: (n) => $t`Nivå ${n}`,
  pts: (have, need) => $t`${have}/${need} poäng`,
  maxed: $t('Högsta nivån!'),
  nextUnlock: $t('Nästa:'),
  nowUnlock: $t('Nu:'),
  jobsTo: (n, word, lvl, skill) => $t`≈${n} ${word} till nivå ${lvl} i ${skill}`,
  // lokalen
  lokalHow: $t('Större lokal ger fler platser för montrar, mer personal och längre tid som butiken tjänar pengar medan du är borta.'),
  lokalNow: $t('Här är du nu'),
  lokalOwned: $t('Klar'),
  lokalSlots: (n) => $t`${n} platser`,
  lokalStaff: (n) => (n ? $t`${n} anställda` : $t('ingen personal')),
  lokalAway: (h) => $t`${h} h borta`,
  lokalArcade: $t('arkadrum'),
  lokalNeeds: (name) => $t`kräver ${name}`,
  lokalYear: (y) => $t`finns från ${y}`,
  lokalBuy: $t('Till köpet'),
  lokalMoney: (left) => $t`${left} kr kvar att spara`,
  lokalAfford: $t('Du har råd!'),
  moveTo: (name) => $t`Flytta till ${name}`,
  moneyTo: (left, name) => $t`${left} kr till ${name}`,
  // staden
  stadOpen: $t('Öppna Staden'),
  stadNone: $t('Inga konkurrenter i staden ännu.'),
  passGoal: (name, me, them) => $t`Gå om ${name}: ${me} % mot ${them} %`,
  stadFirst: $t('Du är störst i staden!'),
  stadYou: $t('Din butik'),
  // uppdrag
  uppdragTitle: $t('Dagens uppdrag'),
  uppdragHow: $t('Tre nya uppdrag varje dag och ett i veckan. Belöningen hämtar du här.'),
  veckaTitle: $t('Veckans uppdrag'),
  claim: $t('Hämta'),
  claimed: $t('✓ Hämtad'),
  claimGoal: (t) => $t`Hämta belöningen: ${t}`,
  ownShop: $t('Hämtas i din egen butik'),
  newTomorrow: $t('Nya uppdrag i morgon.'),
  // dagens belöning
  gavaTitle: $t('🎁 Dagens belöning'),
  gavaHow: $t('En belöning varje dag du spelar. Missar du en dag fortsätter du där du var – bara bonusen för dagar i rad börjar om.'),
  dag: (n) => $t`DAG ${n}`,
  gavaOpen: $t('Ta emot!'),
  gavaDone: $t('Kom tillbaka i morgon!'),
  streak: (n) => (n === 1 ? $t`🔥 ${n} dag i rad` : $t`🔥 ${n} dagar i rad`),
  streakBonus: (p) => $t`belöningarna +${p} %`,
  streakTomorrow: $t('Spela i morgon för bonus'),
  frys: $t('🧊 Frysskydd redo – en missad dag i veckan tar inte streaken'),
  frysUsed: $t('🧊 Frysskyddet räddade din streak!'),
  best: (n) => $t`bästa: ${n}`,
  // belöningsrutan
  great: $t('Grymt!'),
  got: $t('Du fick'),
  reward: {
    pengar: (kr) => `${kr} kr`,
    lada: $t('Mysterielåda'),
    ladaInne: (list) => $t`I lådan: ${list}`,
    rykte: $t('+1 rykte'),
    museum: (name) => $t`${name} – i lagret`,
    stars: (n) => `+${n} ⭐`,
  },
  firande: (n) => $t`🔥 ${n} dagar i rad!`,
  firandeText: (kr) => $t`Du har spelat varje dag. Butiken bjuder på en bonus: +${kr} kr.`,
  fardighet: (skill, n) => $t`📜 ${skill} nivå ${n}!`,
  fardighetText: (t, more) => `${t}. ${more}`,
  lokalNy: (name) => $t`🏬 Välkommen till ${name}!`,
  lokalNyText: (slots, staff, h) => $t`${slots} platser, plats för ${staff} anställda och ${h} timmar som butiken jobbar medan du är borta.`,
  omsprungen: (name) => $t`🏁 Du gick om ${name}!`,
  omsprungenText: (rank, of) => $t`Nu är du ${rank} av ${of} i staden. +3 ⭐`,
  niva: (n, title) => $t`⭐ Butiksnivå ${n}: ${title}`,
  nivaText: $t('Kunderna märker att butiken växer – fler kommer in.'),
  uppdragKlart: $t('✅ Uppdraget klart!'),
  // medan du var borta
  bortaTitle: $t('🌙 Medan du var borta'),
  bortaAway: (t) => $t`Du var borta i ${t}.`,
  bortaStaff: (n) => $t`👥 Personalen (${n}) höll öppet`,
  bortaPost: (n) => $t`📮 Postorder: ${n} egna datorer sålda`,
  bortaTotal: $t('Totalt'),
  bortaCap: (h, lokal) => $t`Butiken jobbar högst ${h} timmar när du är borta (${lokal}).`,
  bortaCapNext: (h, lokal) => $t`${lokal} ger ${h} timmar.`,
  bortaTime: (h, m) => (h ? `${h} h ${m} min` : `${m} min`),
  bortaOk: $t('Tack!'),
  // HUD
  hudKarriar: $t('🏆 Karriär'),
  hudGava: '🎁',
  hudMal: '🎯',
  quickKarriar: [$t('🏆 Karriären'), $t('Tidslinje, färdigheter, lokaler, uppdrag')],
  quickGava: [$t('🎁 Dagens belöning'), $t('En gåva varje dag du spelar')],
  menuGava: $t('🎁 Dagens belöning'),
  menuGavaReady: $t('väntar på dig!'),
  menuGavaDone: $t('hämtad i dag'),
  // startår
  yearLocked: $t('🔒 Låst'),
  yearLockedToast: $t('🔒 Fler startår låses upp i butiken – börja i 1983 så länge!'),
  // nästa mål
  goalYear: (rem, y) => $t`${rem} XP till ${y}`,
};

// Karriären i Datorbutiken – all spelartext och alla tal på ett ställe, så att de är lätta att översätta och justera.
// Logiken ligger i core/karriar.js (ingen DOM), rutorna i core/ui-karriar.js. Restaurangen har ingen karriär.
//
// Verkstadsbrevet: tre färdigheter, nivå 1–5. Poäng per jobb = 2 + stjärnor (+1 utan hjälp), så ett felfritt
// jobb med hjälp ger 5 poäng. STEG är poängen som krävs för nivå 1, 2, 3, 4 och 5.

export const SKILLS = [
  {
    id: 'bygg', name: 'Datorbygge', icon: '🔧', jobb: ['bygge', 'byggen'],
    steg: [0, 12, 40, 100, 200],
    niva: [
      { text: 'Kontors- och skoldatorer', more: 'Kunderna beställer enkla datorer.' },
      { text: 'Spel- och multimediadatorer', more: 'Dyrare byggen med grafikkort och ljud. +5 % dricks.' },
      { text: 'Speldatorer i toppklass', more: 'Quake-, Crysis- och streamingdatorer. +10 % dricks.' },
      { text: 'Drömdatorer och arbetsstationer', more: 'CAD, VR, AI och Drömdatorn – de dyraste byggena. +15 % dricks.' },
      { text: 'Mästarbyggare', more: '+30 % dricks på alla byggen.' },
    ],
  },
  {
    id: 'fel', name: 'Felsökning', icon: '🩺', jobb: ['reparation', 'reparationer'],
    steg: [0, 8, 25, 60, 120],
    niva: [
      { text: 'Lösa kablar och minne', more: 'Datorer där en kabel eller minnet har lossnat.' },
      { text: 'Byglar och kontrollerkort', more: 'Svårare fel i moderkortet. +5 % dricks.' },
      { text: 'Omvända P8/P9 och brända nätagg', more: 'De svåraste felen kommer in. +10 % dricks.' },
      { text: 'Erfaren felsökare', more: 'Diagnosavgiften höjs med 50 %. +15 % dricks.' },
      { text: 'Felsökarmästare', more: '+30 % dricks på reparationer.' },
    ],
  },
  {
    id: 'konsol', name: 'Konsolreparation', icon: '🎮', jobb: ['konsol', 'konsoler'],
    steg: [0, 8, 25, 60, 120],
    niva: [
      { text: 'Lätta konsolfel', more: 'Rengöra kontakter och byta enkla delar.' },
      { text: 'Lödjobb och laserbyten', more: 'Konsolfel med svårighet 2. +5 % dricks.' },
      { text: 'Reballing och spänningsregulatorer', more: 'Konsolfel med svårighet 3. +10 % dricks.' },
      { text: 'Röda ringen och gula lampan', more: 'De svåraste konsolfelen. +15 % dricks.' },
      { text: 'Konsolmästare', more: '+30 % dricks på konsolreparationer.' },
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
  { dag: 1, typ: 'pengar', bas: 600, namn: 'Pengar', ikon: 'mynt' },
  { dag: 2, typ: 'pengar', bas: 900, namn: 'Pengar', ikon: 'mynt' },
  { dag: 3, typ: 'pengar', bas: 1300, namn: 'Pengar', ikon: 'mynt2' },
  { dag: 4, typ: 'pengar', bas: 1800, namn: 'Pengar', ikon: 'mynt2' },
  { dag: 5, typ: 'lada', namn: 'Mysterielåda', ikon: 'lada', info: 'Delar ur årets katalog' },
  { dag: 6, typ: 'rykte', stars: 6, namn: 'Annonsen', ikon: 'tidning', info: '+1 rykte' },
  { dag: 7, typ: 'museum', stars: 12, namn: 'Museipjäsen', ikon: 'pokal', info: 'Årets finaste del + 2 rykte' },
];
export const FIRANDE = { 3: 1000, 7: 3000, 14: 6000, 30: 15000 };   // extra pengar (1990 års kronor) när streaken når dagen

// Dagliga uppdrag. n = mål (funktion av spelet), bel = belöning i 1990 års kronor, kan = finns det i år/butiken?
export const UPPDRAG = [
  { id: 'bygg', n: () => 3, bel: 700, text: (n) => `Bygg ${n} datorer`, ikon: '🔧' },
  { id: 'proffs', n: () => 2, bel: 1000, text: (n) => `Bygg ${n} datorer utan hjälp`, ikon: '😎' },
  { id: 'laga', n: () => 2, bel: 800, text: (n) => `Laga ${n} trasiga datorer`, ikon: '🩺' },
  { id: 'konsol', n: () => 1, bel: 900, text: () => 'Laga en konsol', ikon: '🎮', kan: (g) => !!g.fit?.items?.konsolbank },
  { id: 'salj', n: (g, idx) => Math.max(1000, Math.round(5000 * idx / 500) * 500), bel: 600, text: (n, fmt) => `Sälj för ${fmt(n)} kr`, ikon: '💰' },
  { id: 'nojd', n: () => 3, bel: 900, text: () => 'Få 3 nöjda kunder i rad (⭐⭐⭐)', ikon: '😊' },
  { id: 'stjarnor', n: () => 6, bel: 600, text: (n) => `Samla ${n} stjärnor från kunderna`, ikon: '⭐' },
  { id: 'produkt', n: () => 2, bel: 500, text: (n) => `Sälj ${n} konsoler eller spel över disk`, ikon: '📺', kan: (g) => !!g.shop.fit?.hasUnit?.(g.fit, 'tv') || !!g.shop.fit?.hasUnit?.(g.fit, 'spelhylla') },
  { id: 'lada', n: () => 2, bel: 400, text: (n) => `Packa upp ${n} lådor från grossisten`, ikon: '📦' },
];
export const VECKOUPPDRAG = [
  { id: 'v_kunder', n: () => 30, bel: 5000, stars: 6, text: (n) => `Betjäna ${n} kunder den här veckan`, ikon: '🧑‍🤝‍🧑', spar: 'kund' },
  { id: 'v_salj', n: (g, idx) => Math.round(60000 * idx / 1000) * 1000, bel: 5000, stars: 6, text: (n, fmt) => `Sälj för ${fmt(n)} kr den här veckan`, ikon: '💰', spar: 'salj' },
  { id: 'v_proffs', n: () => 10, bel: 5000, stars: 6, text: (n) => `Bygg ${n} datorer utan hjälp den här veckan`, ikon: '😎', spar: 'proffs' },
];

// all text i rutorna
export const T = {
  title: '🏆 Karriären',
  close: 'Stäng',
  tabs: { tid: '📅 Tidslinjen', brev: '📜 Verkstadsbrevet', lokal: '🏬 Lokalen', stad: '🏙 Staden', uppdrag: '✅ Uppdrag', kapitel: '📚 Årtionden', gava: '🎁 Belöning' },
  nextGoal: '🎯 Nästa mål',
  alsoGoals: 'Sedan:',
  coopNote: 'Ni spelar i värdens butik – det här är värdens karriär.',
  // tidslinjen
  youAre: (y, era) => `Du är i <b>${y}</b> – ${era}.`,
  xpTo: (rem, y) => `${rem} XP till ${y}`,
  xpHow: 'Varje jobb ger erfarenhet. Ett år = 30 XP.',
  lastYear: 'Du har nått nutiden! Alla delar fram till i dag finns hos grossisten.',
  releasesNext: (y) => `Släpps ${y}`,
  releasesLater: (y) => `${y}`,
  nothingNew: 'Inga stora nyheter.',
  osLine: (name) => `${name} kommer ut`,
  consoleLine: (name) => `${name} lanseras`,
  started: (y) => `start ${y}`,
  // verkstadsbrevet
  brevTitle: 'VERKSTADSBREV',
  brevSub: 'Utfärdat av Pixelverkstans branschråd',
  brevHow: 'Färdigheterna växer av jobben: bygg datorer, laga datorer och laga konsoler. Tre stjärnor och utan hjälp ger mest.',
  level: (n) => `Nivå ${n}`,
  pts: (have, need) => `${have}/${need} poäng`,
  maxed: 'Högsta nivån!',
  nextUnlock: 'Nästa:',
  nowUnlock: 'Nu:',
  jobsTo: (n, word, lvl, skill) => `≈${n} ${word} till nivå ${lvl} i ${skill}`,
  // lokalen
  lokalHow: 'Större lokal ger fler platser för montrar, mer personal och längre tid som butiken tjänar pengar medan du är borta.',
  lokalNow: 'Här är du nu',
  lokalOwned: 'Klar',
  lokalSlots: (n) => `${n} platser`,
  lokalStaff: (n) => (n ? `${n} anställda` : 'ingen personal'),
  lokalAway: (h) => `${h} h borta`,
  lokalArcade: 'arkadrum',
  lokalNeeds: (name) => `kräver ${name}`,
  lokalYear: (y) => `finns från ${y}`,
  lokalBuy: 'Till köpet',
  lokalMoney: (left) => `${left} kr kvar att spara`,
  lokalAfford: 'Du har råd!',
  moveTo: (name) => `Flytta till ${name}`,
  moneyTo: (left, name) => `${left} kr till ${name}`,
  // staden
  stadOpen: 'Öppna Staden',
  stadNone: 'Inga konkurrenter i staden ännu.',
  passGoal: (name, me, them) => `Gå om ${name}: ${me} % mot ${them} %`,
  stadFirst: 'Du är störst i staden!',
  stadYou: 'Din butik',
  // uppdrag
  uppdragTitle: 'Dagens uppdrag',
  uppdragHow: 'Tre nya uppdrag varje dag och ett i veckan. Belöningen hämtar du här.',
  veckaTitle: 'Veckans uppdrag',
  claim: 'Hämta',
  claimed: '✓ Hämtad',
  claimGoal: (t) => `Hämta belöningen: ${t}`,
  ownShop: 'Hämtas i din egen butik',
  newTomorrow: 'Nya uppdrag i morgon.',
  // dagens belöning
  gavaTitle: '🎁 Dagens belöning',
  gavaHow: 'En belöning varje dag du spelar. Missar du en dag fortsätter du där du var – bara bonusen för dagar i rad börjar om.',
  dag: (n) => `DAG ${n}`,
  gavaOpen: 'Ta emot!',
  gavaDone: 'Kom tillbaka i morgon!',
  streak: (n) => `🔥 ${n} ${n === 1 ? 'dag' : 'dagar'} i rad`,
  streakBonus: (p) => `belöningarna +${p} %`,
  streakTomorrow: 'Spela i morgon för bonus',
  frys: '🧊 Frysskydd redo – en missad dag i veckan tar inte streaken',
  frysUsed: '🧊 Frysskyddet räddade din streak!',
  best: (n) => `bästa: ${n}`,
  // belöningsrutan
  great: 'Grymt!',
  got: 'Du fick',
  reward: {
    pengar: (kr) => `${kr} kr`,
    lada: 'Mysterielåda',
    ladaInne: (list) => `I lådan: ${list}`,
    rykte: '+1 rykte',
    museum: (name) => `${name} – i lagret`,
    stars: (n) => `+${n} ⭐`,
  },
  firande: (n) => `🔥 ${n} dagar i rad!`,
  firandeText: (kr) => `Du har spelat varje dag. Butiken bjuder på en bonus: +${kr} kr.`,
  fardighet: (skill, n) => `📜 ${skill} nivå ${n}!`,
  fardighetText: (t, more) => `${t}. ${more}`,
  lokalNy: (name) => `🏬 Välkommen till ${name}!`,
  lokalNyText: (slots, staff, h) => `${slots} platser, plats för ${staff} anställda och ${h} timmar som butiken jobbar medan du är borta.`,
  omsprungen: (name) => `🏁 Du gick om ${name}!`,
  omsprungenText: (rank, of) => `Nu är du ${rank} av ${of} i staden. +3 ⭐`,
  niva: (n, title) => `⭐ Butiksnivå ${n}: ${title}`,
  nivaText: 'Kunderna märker att butiken växer – fler kommer in.',
  uppdragKlart: '✅ Uppdraget klart!',
  // medan du var borta
  bortaTitle: '🌙 Medan du var borta',
  bortaAway: (t) => `Du var borta i ${t}.`,
  bortaStaff: (n) => `👥 Personalen (${n}) höll öppet`,
  bortaPost: (n) => `📮 Postorder: ${n} egna datorer sålda`,
  bortaTotal: 'Totalt',
  bortaCap: (h, lokal) => `Butiken jobbar högst ${h} timmar när du är borta (${lokal}).`,
  bortaCapNext: (h, lokal) => `${lokal} ger ${h} timmar.`,
  bortaTime: (h, m) => (h ? `${h} h ${m} min` : `${m} min`),
  bortaOk: 'Tack!',
  // HUD
  hudKarriar: '🏆 Karriär',
  hudGava: '🎁',
  hudMal: '🎯',
  quickKarriar: ['🏆 Karriären', 'Tidslinje, färdigheter, lokaler, uppdrag'],
  quickGava: ['🎁 Dagens belöning', 'En gåva varje dag du spelar'],
  menuGava: '🎁 Dagens belöning',
  menuGavaReady: 'väntar på dig!',
  menuGavaDone: 'hämtad i dag',
  // startår
  yearLocked: '🔒 Låst',
  yearLockedToast: '🔒 Fler startår låses upp i butiken – börja i 1983 så länge!',
  // nästa mål
  goalYear: (rem, y) => `${rem} XP till ${y}`,
};

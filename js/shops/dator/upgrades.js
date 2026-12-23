// Bås, hyllor och inredning som går att köpa till butiken.
//
// Två sorters saker:
//   enheter  står på en PLATS på golvet (kategorihylla, märkesbås, kaffeautomat …)
//   prylar   har en fast plats i rummet (skyltar, växter, stereo, extra kassa …)
//
// Båsen styr sortimentet: en kategorihylla får visa och köpa in instegsvaror (tier 1–2),
// ett märkesbås höjer taket för just det märket – nivå 1 → tier 3, nivå 2 → 4, nivå 3 → 5.
// Kategorier utan montrar (chassin, moderkort, nätagg …) styrs av lagerhyllan bakom disken.
//
// Ingen DOM här – filen körs även i Node (tools/).
import { openIndices } from '../../core/floor-plans.js';
import { ARKAD, hypeAt, isProduct } from './products.js';
import { $t } from '../../core/i18n.js';
export { ARKAD };
export const arkadInfo = (id) => ARKAD.find((a) => a.id === id) || null;

export const CAP = [2, 3, 4, 5];                 // tier-tak per nivå 0..3
export const SHOWCASE_CATS = ['gpu', 'cpu', 'ram', 'storage', 'sound'];   // kategorier som får egna montrar
export const LEVEL_NAME = [$t('hylla'), $t('märkeshylla'), $t('belyst monter'), $t('flaggskeppsmonter')];

// Märken som kan få egna bås (år = när märket fanns att sälja)
export const BRANDS = {
  gpu: [
    { key: 'ibm', name: 'IBM', color: '#1f70c1', years: [1983, 1991] },
    { key: 'hercules', name: 'Hercules', color: '#c8a24a', years: [1983, 1995] },   // i18n-ok
    { key: 'tseng', name: 'Tseng Labs', color: '#2f8f6f', years: [1984, 1998] },
    { key: 'ati', name: 'ATI', color: '#d52b1e', years: [1986, 2012] },
    { key: 'matrox', name: 'Matrox', color: '#1b4f9c', years: [1986, 2004] },   // i18n-ok
    { key: 's3', name: 'S3', color: '#6a3fb8', years: [1991, 2001] },
    { key: '3dfx', name: '3dfx', color: '#f58220', years: [1998, 2002] },
    { key: 'nvidia', name: 'NVIDIA', color: '#76b900', years: [1997, 2036] },
    { key: 'amd', name: 'AMD Radeon', color: '#ed1c24', years: [2010, 2036] },
    { key: 'intel', name: 'Intel Arc', color: '#0071c5', years: [2022, 2036] },
  ],
  cpu: [
    { key: 'intel', name: 'Intel', color: '#0071c5', years: [1983, 2036] },   // i18n-ok
    { key: 'amd', name: 'AMD', color: '#ed1c24', years: [1983, 2036] },
    { key: 'cyrix', name: 'Cyrix', color: '#2a9d8f', years: [1992, 2001] },   // i18n-ok
  ],
  ram: [
    { key: 'samsung', name: 'Samsung', color: '#1428a0', years: [1985, 2036] },   // i18n-ok
    { key: 'kingston', name: 'Kingston', color: '#c8102e', years: [1988, 2036] },   // i18n-ok
    { key: 'crucial', name: 'Crucial', color: '#0b57a4', years: [1997, 2036] },   // i18n-ok
    { key: 'corsair', name: 'Corsair', color: '#e8c030', years: [2000, 2036] },   // i18n-ok
    { key: 'gskill', name: 'G.Skill', color: '#d12f2f', years: [2004, 2036] },
  ],
  storage: [
    { key: 'seagate', name: 'Seagate', color: '#6fb43f', years: [1983, 2036] },   // i18n-ok
    { key: 'maxtor', name: 'Maxtor', color: '#005baa', years: [1984, 2009] },   // i18n-ok
    { key: 'quantum', name: 'Quantum', color: '#7a3fb8', years: [1988, 2002] },   // i18n-ok
    { key: 'wd', name: 'Western Digital', color: '#0b5fb0', years: [1990, 2036] },
    { key: 'samsung', name: 'Samsung', color: '#1428a0', years: [1998, 2036] },   // i18n-ok
  ],
  sound: [
    { key: 'creative', name: 'Creative', color: '#e06a1a', years: [1987, 2036] },   // i18n-ok
  ],
};
export const brandInfo = (cat, key) => (BRANDS[cat] || []).find((b) => b.key === key) || null;

// Vilket märke en del räknas till: kretstillverkaren för grafik/processor, annars lådans märke
const BRAND_ALIAS = { 'western digital': 'wd', 'g.skill': 'gskill', 'g skill': 'gskill' };
export function brandKey(p) {
  if (!p) return null;
  if (p.cat === 'gpu' || p.cat === 'cpu') return p.look?.brand || null;
  const k = String(p.ekta?.brand ?? p.brand ?? '').toLowerCase().trim();   // appen: märket före parodinamnet
  return BRAND_ALIAS[k] || k || null;
}

// ---------- Priser ----------
// Priserna nedan är i «1990 års kronor» och skalas med butikens prisnivå för året. Prisnivån följer vad ett kundbygge
// tjänar det året (tools/balans.mjs, docs/BALANS.md), inte inflationen: en 80-talsdator kostade 25 000 kr i delar och gav
// 8 000 kr i vinst, en kontorsdator 2005 gav 2 000 kr. Med en vanlig KPI-kurva blev lokalerna gratis på 80-talet och en
// vägg på 00-talet. Lokaler, bås, löner, belöningar och avgifter följer kurvan, så ett jobb är värt ungefär lika mycket
// av en lokal i alla epoker. (Delarnas och konsolernas priser är de riktiga och skalas inte.)
export function priceIndex(year) {
  const pts = [[1983, 2.0], [1985, 1.65], [1987, 1.35], [1990, 1], [1993, 1.1], [1996, 1], [2000, 0.72], [2004, 0.6], [2008, 0.62], [2012, 0.62], [2016, 0.68], [2020, 0.88], [2023, 1.05], [2026, 1.2],
    [2030, 1.29], [2033, 1.37], [2036, 1.45]];   // framtiden: en lugn fortsättning
  if (year <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (year <= pts[i][0]) {
    const [y0, v0] = pts[i - 1], [y1, v1] = pts[i];
    return v0 + (v1 - v0) * (year - y0) / (y1 - y0);
  }
  return pts[pts.length - 1][1];
}
export const priceFor = (base, year) => Math.round(base * priceIndex(year) / 50) * 50;

// ---------- Enheter (står på en plats) ----------
export const BOOTH_COST = [1500, 3500, 9000, 22000];   // kategorihylla, märkesbås nivå 1–3
export const CAT_NAME = { gpu: $t('Grafikkort'), cpu: $t('Processorer'), ram: $t('RAM-minnen'), storage: $t('Hårddiskar'), sound: $t('Ljudkort') };

// Enheter som inte är montrar
export const UNITS = [
  { id: 'kaffe', name: $t('Kaffeautomat'), icon: '☕', size: 'small', year: 1983, cost: 2200, trivsel: 3, desc: $t('Kunderna väntar gladare med en kopp i handen. Ger lite dricks.') },
  { id: 'godis', name: $t('Godisautomat'), icon: '🍬', size: 'small', year: 1983, cost: 1600, trivsel: 2, desc: $t('Barnen tjatar sig kvar i butiken.') },
  { id: 'tv', name: $t('TV-hörna'), icon: '📺', size: 'booth', year: 1983, cost: 4000, drag: 1, trivsel: 1, desc: $t('En TV med konsolerna under – kunderna får prova, och du får sälja konsoler.') },
  { id: 'spelhylla', name: $t('Spelhylla'), icon: '🎮', size: 'booth', year: 1983, cost: 2000, drag: 1, desc: $t('Spel med omslaget utåt. Den som köpte konsolen kommer tillbaka efter spel.') },
  { id: 'spelbord', name: $t('Spelbord'), icon: '🖥️', size: 'wide', year: 1983, cost: 3500, drag: 1, desc: $t('Ett bord där du bygger butikens egen speldator – och spelar på den.') },
  // färdigbyggda datorer (fardiga.js): kräver grossistavtalet
  { id: 'fardig', name: $t('Monter: Färdiga datorer'), icon: '🖥️', size: 'booth', year: 1983, cost: 3000, drag: 1, needsItem: 'oemavtal', desc: $t('Färdigbyggda datorer i kartong – kunderna köper dem över disk. Låg marginal, men ingen skruvmejsel.') },
];
// hur många konsoler och spel som får plats på display
export const TV_CAP = { medium: 3, wide: 4 };
export const FARDIG_CAP = { medium: 3, wide: 4 };   // färdiga datorer som syns i montern
export const SHELF_CAP = { medium: 14, wide: 20 };
export const unitInfo = (id) => UNITS.find((u) => u.id === id) || null;

// ---------- Prylar (fast plats i rummet) ----------
export const ITEMS = [
  // skyltning → dragningskraft
  { id: 'askylt', name: $t('Trottoarskylt'), icon: '🪧', group: 'skylt', year: 1983, cost: 400, drag: 1, desc: $t('En A-skylt på trottoaren. Folk som går förbi tittar in.') },
  { id: 'affisch', name: $t('Skyltfönsteraffisch'), icon: '📰', group: 'skylt', year: 1983, cost: 300, drag: 1, desc: $t('"NYHET!" i fönstret.') },
  { id: 'logoskylt', name: $t('Lysande fasadskylt'), icon: '💡', group: 'skylt', year: 1990, cost: 6000, drag: 4, desc: $t('Butikens namn lyser ovanför fönstren – syns från hela gatan.') },
  { id: 'annons', name: $t('Annons i datortidning'), icon: '📖', group: 'skylt', year: 1985, cost: 2500, drag: 3, rykte: 1, desc: $t('En helsida i månadens nummer.') },
  { id: 'hemsida', name: $t('Hemsida'), icon: '🌐', group: 'skylt', year: 1997, cost: 4000, drag: 3, desc: $t('www.butiken.se – kunderna hittar hit via nätet.') },
  { id: 'sociala', name: $t('Sociala medier'), icon: '📱', group: 'skylt', year: 2010, cost: 1500, drag: 2, desc: $t('Bilder på byggena går varma.') },
  // trivsel
  { id: 'vaxter', name: $t('Fler krukväxter'), icon: '🪴', group: 'trivsel', year: 1983, cost: 400, trivsel: 1, desc: $t('Grönt i hörnen.') },
  { id: 'tidningar', name: $t('Datortidningar'), icon: '📚', group: 'trivsel', year: 1983, cost: 200, trivsel: 1, desc: $t('Något att bläddra i medan man väntar.') },
  { id: 'stereo', name: $t('Stereo'), icon: '📻', group: 'trivsel', year: 1985, cost: 1200, trivsel: 2, desc: $t('Musik i butiken.') },
  { id: 'matta', name: $t('Ny matta i väntrummet'), icon: '🟥', group: 'trivsel', year: 1983, cost: 1800, trivsel: 2, desc: $t('Mjukare, finare, fräschare.') },
  { id: 'ac', name: $t('Luftkonditionering'), icon: '❄️', group: 'trivsel', year: 2000, cost: 5000, trivsel: 2, desc: $t('Svalt även när alla fläktar går.') },
  { id: 'kassa2', name: $t('Extra kassadisk'), icon: '🧾', group: 'trivsel', year: 1990, cost: 4000, queue: 1, desc: $t('Plats för en kund till i kön.') },
  // färdigbyggda datorer (fardiga.js): grossisten säljer dem när avtalet finns. krav = { lokal, bygg, any } (se kravFor)
  { id: 'oemavtal', name: $t('Grossistavtal: färdigbyggda'), icon: '📦', group: 'lager', year: 1983, cost: 5000, krav: { lokal: 3, bygg: 3, any: true }, desc: $t('Grossisten säljer färdigbyggda datorer i kartong. Du tjänar mycket mindre än på ett eget bygge – men de tar ingen tid, och säljarna kan sälja dem själva.') },
  // lokalen: alla börjar i Källarhålan och jobbar sig upp genom nio lokaler
  { id: 'lokal2', name: $t('Gatuplan'), icon: '🧹', group: 'lokal', year: 1983, cost: 8000, lokal: 2, desc: $t('Ta bort bräderna för fönstret, skura golvet, laga taket. Fortfarande enkelt – men en plats till.') },
  { id: 'lokal3', name: $t('Kvartersbutiken'), icon: '🏗️', group: 'lokal', year: 1983, cost: 26000, lokal: 3, needs: 'lokal2', desc: $t('Nytt golv, målade väggar och ordentlig belysning. Fem platser.') },
  { id: 'lokal4', name: $t('Hörnbutiken'), icon: '🏪', group: 'lokal', year: 1983, cost: 35000, lokal: 4, needs: 'lokal3', desc: $t('Skyltfönster åt två håll, finare matta och fler spotlights. Sex platser.') },
  { id: 'lokal5', name: $t('Datorhuset'), icon: '🏢', group: 'lokal', year: 1983, cost: 60000, lokal: 5, needs: 'lokal4', desc: $t('Hela huset: åtta platser, stengolv och ett eget rum för arkadmaskiner.') },
  { id: 'lokal6', name: $t('Megastore'), icon: '🏬', group: 'lokal', year: 1990, cost: 100000, lokal: 6, needs: 'lokal5', drag: 4, rykte: 2, desc: $t('Marmor, mässing och ljus överallt. Kunderna kommer från hela stan.') },
  // efter Megastore (Carl 2026-12-13: «gör så att du kan ha en större affär») – sena mål
  { id: 'lokal7', name: $t('Varuhuset'), icon: '🏢', group: 'lokal', year: 1992, cost: 130000, lokal: 7, needs: 'lokal6', drag: 2, rykte: 1, krav: { staff: 4 }, desc: $t('Ett helt varuhus: fler montrar, en verkstadsavdelning med flera bänkar (fem jobb samtidigt) och en egen konsolavdelning.') },
  { id: 'lokal8', name: $t('Kedjan'), icon: '🏙️', group: 'lokal', year: 1995, cost: 200000, lokal: 8, needs: 'lokal7', drag: 2, rykte: 2, krav: { chef: 2 }, desc: $t('Huvudbutiken blir flaggskepp och du får öppna filialer i staden. Varje filial drar in pengar varje månad och tar marknadsandelar – men behöver en butikschef ur personalen.') },
  { id: 'lokal9', name: $t('Imperiet'), icon: '🏛️', group: 'lokal', year: 2000, cost: 320000, lokal: 9, needs: 'lokal8', drag: 3, rykte: 3, krav: { filialer: 2 }, desc: $t('Huvudkontoret: guld, glas och sex filialer. Låser upp din egen märkesserie av färdigbyggda datorer.') },
  { id: 'egenserie', name: $t('Egen märkesserie'), icon: '👑', group: 'lager', year: 1990, cost: 40000, needs: 'oemavtal', krav: { lokal: 9 }, desc: $t('Butikens eget namn på de färdigbyggda datorerna: +10 procentenheter på varje såld – och fler köper.') },
  // verkstaden
  { id: 'skruvdragare', name: $t('Elektrisk skruvdragare'), icon: '🪛', group: 'verkstad', year: 1990, cost: 1400, desc: $t('Alla skruvar i ett moment på ett klick – bygget går fortare.') },
  { id: 'testbank', name: $t('Testbänk med POST-kort'), icon: '🧪', group: 'verkstad', year: 1996, cost: 3000, desc: $t('Visar felorsaken direkt vid första misslyckade starten – även i proffsläget.') },
  // tjänster (services.js): prylen låser upp kunder som vill ha jobbet gjort
  { id: 'dataradd', name: $t('Dataräddningsstation'), icon: '🧲', group: 'verkstad', year: 1990, cost: 4000, desc: $t('Räddar filer från klickande hårddiskar – tjänsten Dataräddning låses upp.') },
  { id: 'antivirus', name: $t('Antivirus-licens'), icon: '🦠', group: 'verkstad', year: 1996, cost: 1500, desc: $t('Sanera kundernas datorer – tjänsten Virussanering låses upp.') },
  { id: 'natverkskit', name: $t('Nätverksväska'), icon: '🔌', group: 'verkstad', year: 1998, cost: 2500, desc: $t('Kablar, kontakter och en switch – tjänsten Nätverksinstallation låses upp.') },
  { id: 'kylstation', name: $t('Kylstation'), icon: '💧', group: 'verkstad', year: 2008, cost: 5000, desc: $t('Fyll och trycktesta vattenkylning – tjänsten Vattenkylning låses upp.') },
  // konsolreparation (konsolrep.js): bänken låser upp jobben, specialmejslarna öppnar fler konsoler
  { id: 'konsolbank', name: $t('Konsolbänk'), icon: '🎮', group: 'verkstad', year: 1983, cost: 2500, desc: $t('En egen bänk med TV, lupp och multimeter – kunderna lämnar in trasiga konsoler.') },
  { id: 'triwing', name: $t('Tri-wing-mejsel'), icon: '🔺', group: 'verkstad', year: 1989, cost: 400, needs: 'konsolbank', desc: $t('Nintendos trevingade skruvar: Game Boy, DS, Wii och Switch.') },
  { id: 'gamebit', name: $t('Gamebit-bits'), icon: '🔩', group: 'verkstad', year: 1991, cost: 450, needs: 'konsolbank', desc: $t('Säkerhetsskruvarna i SNES, N64 och GameCube.') },
  { id: 'torx', name: $t('Torx-mejslar'), icon: '⭐', group: 'verkstad', year: 2001, cost: 500, needs: 'konsolbank', desc: $t('Stjärnskruvarna i Xbox och PlayStation.') },
  { id: 'varmluft', name: $t('Varmluftsstation'), icon: '♨️', group: 'verkstad', year: 1995, cost: 3500, needs: 'konsolbank', desc: $t('Värmer upp lödningar under kretsar – gula lampan och röda ringen.') },
  // lagerhyllan bakom disken (nivåer)
  { id: 'lager2', name: $t('Lagerhylla nivå 2'), icon: '🗄️', group: 'lager', year: 1983, cost: 4500, lager: 2, desc: $t('Mellanklassens chassin, moderkort, nätagg och kylare får plats (tier 3).') },
  { id: 'lager3', name: $t('Lagerhylla nivå 3'), icon: '🗄️', group: 'lager', year: 1983, cost: 12000, lager: 3, needs: 'lager2', desc: $t('Entusiastdelarna (tier 4).') },
  { id: 'lager4', name: $t('Proffslager'), icon: '🏭', group: 'lager', year: 1983, cost: 30000, lager: 4, needs: 'lager3', desc: $t('Allt går att ta hem – även toppmodellerna (tier 5).') },
];

// ---------- Huvudkontoret (1.2.2, balansagenten): fyra avdelningar i Imperiet som byggs ut en nivå i taget ----------
// Efter 2003 fanns bara galakampanjen och turneringen kvar att köpa och pengarna hopade sig (1 milj 2004, 8 milj 2036).
// Varje nivå är en pryl (fit.items hk-<avdelning>-<nivå>) och köps med game.buyItem. del = vad en nivå ger, i procent
// eller galapoäng. Verkan: kedja.js filialBrutto, slutspel.js museumIntakt och galaPoang, game.js leveranstiden.
export const HK_NIVAER = 20;
export const HK = [
  { id: 'region', name: $t('Regionkontoret'), icon: '🏙️', del: 3, bas: 60000, verkan: (n) => $t`Filialerna tjänar ${n} % mer` },
  { id: 'butik', name: $t('Museibutiken'), icon: '🏛️', del: 10, bas: 50000, verkan: (n) => $t`Museets entré ger ${n} % mer` },
  { id: 'reklam', name: $t('Reklambyrån'), icon: '📣', del: 1, bas: 70000, verkan: (n) => $t`${n} poäng mer på galan` },
  { id: 'bud', name: $t('Budcentralen'), icon: '🚚', del: 3, bas: 55000, verkan: (n) => $t`Lådorna kommer ${n} % fortare` },
];
const HK_FART = 1.13;   // så mycket dyrare blir varje nivå
for (const a of HK) for (let n = 1; n <= HK_NIVAER; n++) {
  ITEMS.push({ id: `hk-${a.id}-${n}`, name: $t`${a.name} nivå ${n}`, icon: a.icon, group: 'hk', year: 2000, cost: Math.round(a.bas * HK_FART ** (n - 1) / 1000) * 1000,
    ...(n > 1 ? { needs: `hk-${a.id}-${n - 1}` } : {}), krav: { lokal: 9 }, desc: a.verkan(a.del * n) });
}
// avdelningens nivå (0 = inte byggd) och vad den ger tillsammans
export function hkNiva(fit, id) { let n = 0; while (fit?.items?.[`hk-${id}-${n + 1}`]) n++; return n; }
export const hkVerkan = (fit, id) => hkNiva(fit, id) * (HK.find((a) => a.id === id)?.del || 0);
export const itemInfo = (id) => ITEMS.find((i) => i.id === id) || null;

// Lokalerna: 1 Källarhålan (5 platser) → 2 Gatuplan (7) → 3 Kvartersbutiken (8) → 4 Hörnbutiken (9)
// → 5 Datorhuset (10 + arkadrum) → 6 Megastore (11) → 7 Varuhuset (13, verkstadsavdelning) → 8 Kedjan (14, filialer)
// → 9 Imperiet (15, huvudkontor och egen märkesserie)
export const LOKAL_NAME = ['', $t('Källarhålan'), $t('Gatuplan'), $t('Kvartersbutiken'), $t('Hörnbutiken'), $t('Datorhuset'), $t('Megastore'), $t('Varuhuset'), $t('Kedjan'), $t('Imperiet')];
export const LOKAL_MAX = 9;
export const SLOTS_PER_LOKAL = [0, 5, 7, 8, 9, 10, 11, 13, 14, 15];   // antal platser per lokal (floor-plans.js)
export const FILIAL_MAX = [0, 0, 0, 0, 0, 0, 0, 0, 3, 6];             // filialer per lokal (core/kedja.js)
// hur många jobb (beställningar) butiken kan ha på gång samtidigt: verkstadsavdelningen i Varuhuset har fler bänkar
export const ORDERS_PER_LOKAL = [0, 3, 3, 3, 3, 3, 3, 5, 6, 7];
// krav utöver pengar och föregående steg, för föremål med krav: svarar '' (uppfyllt) eller en text om vad som saknas.
// ctx = { lokal, bygg (Datorbygge-nivå), staff (antal anställda), chef (anställda på nivå 2+), filialer }
export function kravFor(it, ctx = {}) {
  const k = it?.krav;
  if (!k) return '';
  const miss = [];
  if (k.lokal && (ctx.lokal || 1) < k.lokal) miss.push(`${LOKAL_NAME[k.lokal]}`);
  if (k.bygg && (ctx.bygg || 1) < k.bygg) miss.push($t`Datorbygge nivå ${k.bygg}`);
  if (k.staff && (ctx.staff || 0) < k.staff) miss.push($t`${k.staff} anställda`);
  if (k.chef && (ctx.chef || 0) < 1) miss.push($t`en anställd på nivå ${k.chef} (blir butikschef)`);
  if (k.filialer && (ctx.filialer || 0) < k.filialer) miss.push($t`${k.filialer} filialer`);
  if (!miss.length) return '';
  if (k.any && miss.length < Object.keys(k).filter((x) => x !== 'any').length) return '';
  return $t('kräver ') + miss.join(k.any ? $t(' eller ') : $t(' och '));
}
export const lokalOf = (fit) => { for (let n = LOKAL_MAX; n >= 2; n--) if (fit.items['lokal' + n]) return n; return 1; };   // i18n-ok
export const ARCADE_LOKAL = 5;
export const slotOpen = (fit, i) => openIndices(lokalOf(fit)).includes(i);

// ---------- Beräkningar på butikens läge ----------
// fit = { slots: [{ kind:'cat'|'brand'|'unit', cat, brand, level, unit } | null …], items: { id: 1 } }
export function emptyFit(showcases = []) {
  return { slots: showcases.map((sc) => (sc ? { kind: 'cat', cat: sc.cat, level: 0 } : null)), items: {}, arcade: [] };
}
export const ARCADE_MAX = 8;

// Vilken tier en del får ha för att köpas in och ställas ut
const lagerLevel = (fit) => (fit.items.lager4 ? 4 : fit.items.lager3 ? 3 : fit.items.lager2 ? 2 : 1);
export const hasUnit = (fit, unit) => fit.slots.some((s) => s && s.kind === 'unit' && s.unit === unit);
export function capFor(fit, p) {
  if (!p) return 0;
  if (isProduct(p)) return p.cat === 'konsol' ? (hasUnit(fit, 'tv') ? 9 : 0) : p.cat === 'spel' ? (hasUnit(fit, 'spelhylla') ? 9 : 0) : p.cat === 'fardig' ? (fit.items.oemavtal && hasUnit(fit, 'fardig') ? 9 : 0) : 0;
  const lagerCap = lagerLevel(fit) + 1;   // 2, 3, 4, 5
  if (SHOWCASE_CATS.includes(p.cat)) {
    const key = brandKey(p);
    let cap = 0, any = false;
    for (const s of fit.slots) {
      if (!s || s.cat !== p.cat) continue;
      any = true;
      if (s.kind === 'cat') cap = Math.max(cap, CAP[0]);
      else if (s.kind === 'brand' && s.brand === key) cap = Math.max(cap, CAP[s.level] ?? CAP[0]);
    }
    // utan egen monter säljs kategorin från lagerhyllan, men aldrig över tier 3
    return any ? cap : Math.min(3, lagerCap);
  }
  return lagerCap;
}
// Text som förklarar vad som krävs för att få sälja delen
export function needFor(fit, p) {
  if (!p) return '';
  if (p.cat === 'konsol') return $t('kräver en TV-hörna');
  if (p.cat === 'spel') return $t('kräver en spelhylla');
  if (p.cat === 'arkad') return $t('köps under 🏪 Butiken');
  if (p.cat === 'fardig') return fit.items.oemavtal ? $t('kräver en monter för färdiga datorer') : $t('kräver grossistavtal för färdigbyggda');
  if (SHOWCASE_CATS.includes(p.cat)) {
    const has = fit.slots.some((s) => s && s.cat === p.cat);
    if (!has) return p.tier <= 3 ? $t`kräver lagerhylla nivå ${p.tier - 1} eller en ${CAT_NAME[p.cat]?.toLowerCase() || p.cat}-hylla` : $t`kräver ett märkesbås för ${CAT_NAME[p.cat]?.toLowerCase() || p.cat}`;
    if (p.tier <= CAP[0]) return '';
    const b = brandInfo(p.cat, brandKey(p));
    const lvl = Math.max(1, p.tier - 2);
    if (!b) return $t('säljs bara som instegsvara');
    return $t`kräver ${b.name}-monter nivå ${lvl}`;
  }
  const lvl = p.tier - 1;
  return lvl >= 4 ? $t('kräver proffslager') : $t`kräver lagerhylla nivå ${lvl}`;
}

export function statsFor(fit) {
  const out = { drag: 0, trivsel: 0, rykte: 0, queue: 0 };
  for (const [id, n] of Object.entries(fit.items)) {
    if (!n) continue;
    const it = itemInfo(id);
    if (!it) continue;
    out.drag += it.drag || 0; out.trivsel += it.trivsel || 0; out.rykte += it.rykte || 0; out.queue += it.queue || 0;
  }
  for (const s of fit.slots) {
    if (!s) continue;
    if (s.kind === 'brand') { out.drag += s.level; if (s.level >= 3) out.rykte += 2; }
    if (s.kind === 'unit') { const u = unitInfo(s.unit); if (u) { out.trivsel += u.trivsel || 0; out.drag += u.drag || 0; } if (s.unit === 'arkad') { const a = ARKAD.find((x) => x.id === s.product); if (a) out.drag += a.drag; } }
  }
  // arkadrummet: varje skåp drar lite folk, hallen som helhet ännu mer
  const n = (fit.arcade || []).length;
  if (n) out.drag += Math.min(8, n + (n >= 4 ? 2 : 0));
  out.drag = Math.min(20, out.drag); out.trivsel = Math.min(20, out.trivsel);
  return out;
}

// Namn på det som står på en plats
export function slotTitle(s) {
  if (!s) return $t('Ledig plats');
  if (s.kind === 'cat') return $t`${CAT_NAME[s.cat] || s.cat}-hylla`;
  if (s.kind === 'brand') { const b = brandInfo(s.cat, s.brand); return $t`${b?.name || s.brand}-monter nivå ${s.level}`; }
  if (s.kind === 'unit') return s.unit === 'arkad' ? (ARKAD.find((x) => x.id === s.product)?.name || 'Arkadmaskin') : (unitInfo(s.unit)?.name || s.unit);
  return '?';
}
// Vad en plats är värd (för byte/rivning: 40 % tillbaka)
export function slotValue(s, year) {
  if (!s) return 0;
  if (s.kind === 'cat') return priceFor(BOOTH_COST[0], year);
  if (s.kind === 'brand') return priceFor(BOOTH_COST[s.level], year);
  if (s.kind === 'unit') return s.unit === 'arkad' ? (ARKAD.find((x) => x.id === s.product)?.cost || 0) : priceFor(unitInfo(s.unit)?.cost || 0, year);
  return 0;
}
// Alternativ som går att sätta på en plats i år: [{ id, title, kind, cat, brand, level, unit, cost, desc }]
export function optionsFor(fit, slotIndex, size, year) {
  const cur = fit.slots[slotIndex];
  const out = [];
  const holdsBooth = size !== 'small';
  if (holdsBooth) {
    for (const cat of SHOWCASE_CATS) {
      out.push({ id: `cat:${cat}`, title: $t`${CAT_NAME[cat]}-hylla`, kind: 'cat', cat, level: 0, cost: priceFor(BOOTH_COST[0], year), cap: CAP[0],
        desc: $t`Alla märken, instegsvaror (tier 1–2).` });
      for (const b of BRANDS[cat] || []) {
        if (year < b.years[0] || year > b.years[1]) continue;
        for (let level = 1; level <= 3; level++) {
          out.push({ id: `brand:${cat}:${b.key}:${level}`, title: $t`${b.name}-monter nivå ${level}`, kind: 'brand', cat, brand: b.key, level, color: b.color,
            cost: priceFor(BOOTH_COST[level], year), cap: CAP[level], desc: $t`${b.name} ${CAT_NAME[cat].toLowerCase()} upp till tier ${CAP[level]}. ${LEVEL_NAME[level][0].toUpperCase() + LEVEL_NAME[level].slice(1)} med ${b.name}-skylt.` });
        }
      }
    }
  }
  for (const u of UNITS) {
    const fits = u.size === size || (u.size === 'booth' && holdsBooth);
    if (!fits || year < u.year || (u.needsItem && !fit.items[u.needsItem])) continue;
    out.push({ id: `unit:${u.id}`, title: u.name, kind: 'unit', unit: u.id, cost: priceFor(u.cost, year), desc: u.desc, icon: u.icon, drag: u.drag, trivsel: u.trivsel, year });
  }
  // arkadmaskiner på de små platserna (priset är kabinettets pris det året)
  if (size === 'small') for (const a of ARKAD) {
    if (year < a.year || year > a.until) continue;
    out.push({ id: `arkad:${a.id}`, title: a.name, kind: 'unit', unit: 'arkad', product: a.id, cost: a.cost, desc: `${a.desc || ''} ${a.coin ? a.coin + $t(' kr per spel.') : ''}`.trim(), icon: '👾', drag: a.drag, color: a.look.marquee, hype: hypeAt(a, year) });
  }
  // det som redan står där kostar inget; ett byte ger 40 % tillbaka
  const tradeIn = Math.round(slotValue(cur, year) * 0.4 / 50) * 50;
  for (const o of out) {
    o.current = !!cur && ((o.kind === 'cat' && cur.kind === 'cat' && cur.cat === o.cat) || (o.kind === 'brand' && cur.kind === 'brand' && cur.cat === o.cat && cur.brand === o.brand && cur.level === o.level) || (o.kind === 'unit' && cur.kind === 'unit' && cur.unit === o.unit && (cur.product || null) === (o.product || null)));
    // uppgradering av samma märkesbås: betala mellanskillnaden
    const upgrade = cur && o.kind === 'brand' && cur.kind === 'brand' && cur.cat === o.cat && cur.brand === o.brand && o.level > cur.level;
    o.pay = o.current ? 0 : upgrade ? Math.max(0, o.cost - priceFor(BOOTH_COST[cur.level], year)) : Math.max(0, o.cost - tradeIn);
    o.upgrade = !!upgrade;
  }
  return out;
}
export function applyOption(fit, slotIndex, o) {
  if (o.kind === 'cat') fit.slots[slotIndex] = { kind: 'cat', cat: o.cat, level: 0 };
  else if (o.kind === 'brand') fit.slots[slotIndex] = { kind: 'brand', cat: o.cat, brand: o.brand, level: o.level };
  else if (o.kind === 'unit') fit.slots[slotIndex] = o.product ? { kind: 'unit', unit: o.unit, product: o.product } : { kind: 'unit', unit: o.unit };
}

// Kundbeställningar för alla epoker (1983–2036, Framtiden 2027– enligt docs/FRAMTIDEN.md). Kunderna beställer datorer som
// passar sin tid, helst av delar man har hemma – men ibland något man saknar.
import { retail, CAT_ORDER } from './catalog.js';
import { DB, onSale } from './parts/index.js';
import * as C from './compat.js';
import { KONSOLER, SPEL, hypeAt, valueAt, PLATFORM_NAME } from './products.js';
import { priceFor as indexPrice } from './upgrades.js';
import { konFee, konXp } from './konsolrep.js';
import { fardigOrder, fardigPris, andel as fardigAndel, upplast as fardigUpplast } from './fardiga.js';
import { $t } from '../../core/i18n.js';

// gpu: 'need' = alltid grafikkort, 'auto' = bara om kortet/processorn saknar grafik
const TEMPLATES = [
  // ---- 1980-talet ----
  { id: 'dos-kontor', name: $t('Kontorsdator (MS-DOS)'), years: [1983, 1991], tier: [1, 2], gpu: 'need', fee: 600, xp: 12,
    msgs: [$t('Vi ska skriva brev i WordPerfect på kontoret.'), $t('Jag behöver en PC till bokföringen – den ska köra MS-DOS.')] },
  { id: 'lotus', name: $t('Kalkyldator (Lotus 1-2-3)'), years: [1983, 1990], tier: [2, 3], gpu: 'need', fee: 700, xp: 14,
    msgs: [$t('Chefen vill räkna i Lotus 1-2-3 – helst en snabb maskin!')] },
  { id: 'hemdator', name: $t('Hemdator för spel'), years: [1984, 1992], tier: [1, 3], gpu: 'need', sound: 0.6, fee: 650, xp: 14,
    msgs: [$t("Barnen vill spela King's Quest och Prince of Persia!"), $t('Kan du bygga en PC med färggrafik? Grannens har bara grön skärm.')] },
  { id: 'cad', name: $t('CAD-arbetsstation'), years: [1985, 1995], tier: [4, 5], gpu: 'need', fee: 1200, xp: 24,
    msgs: [$t('Arkitektbyrån ska rita i AutoCAD – den måste vara riktigt snabb.')] },
  // ---- 1990-talet ----
  { id: 'win31', name: $t('Windows 3.1-dator'), years: [1991, 1996], tier: [2, 3], gpu: 'need', fee: 700, xp: 16,
    msgs: [$t('Vi vill köra Windows 3.1 med mus och allt!')] },
  { id: 'doom', name: $t('DOOM-dator'), years: [1993, 1997], tier: [3, 5], gpu: 'need', sound: 1, fee: 900, xp: 22,
    msgs: [$t('DOOM! Jag måste ha en snabb 486:a med ljudkort!')] },
  { id: 'multimedia', name: $t('Multimedia-PC'), years: [1993, 1999], tier: [2, 4], gpu: 'need', sound: 1, optical: 1, fee: 900, xp: 20,
    msgs: [$t('Jag vill ha CD-ROM och Sound Blaster – så man kan spela Myst!')] },
  { id: 'win95', name: $t('Windows 95-dator'), years: [1995, 1999], tier: [2, 3], gpu: 'need', optical: 0.8, fee: 800, xp: 18,
    msgs: [$t('Start-knappen! Vi vill ha Windows 95.')] },
  { id: 'quake', name: $t('Quake-dator'), years: [1996, 2001], tier: [3, 5], gpu: 'need', sound: 1, optical: 1, fee: 1000, xp: 26,
    msgs: [$t('Quake med ett riktigt 3D-kort, tack!')] },
  { id: 'internet', name: $t('Internetdator'), years: [1997, 2004], tier: [1, 3], gpu: 'need', optical: 1, fee: 700, xp: 16,
    msgs: [$t('Vi ska koppla upp oss på internet och skicka e-post.')] },
  // ---- 2000-talet ----
  { id: 'cs', name: $t('Counter-Strike-dator'), years: [2000, 2007], tier: [3, 4], gpu: 'need', optical: 1, fee: 1000, xp: 24,
    msgs: [$t('Vi ska lira Counter-Strike på LAN i helgen!')] },
  { id: 'kontor2000', name: $t('Kontorsdator'), years: [2000, 2012], tier: [1, 2], gpu: 'auto', optical: 0.7, fee: 600, xp: 12,
    msgs: [$t('En stabil dator för Word och Excel.')] },
  { id: 'wow', name: $t('World of Warcraft-dator'), years: [2004, 2011], tier: [3, 4], gpu: 'need', optical: 0.8, fans: 0.3, fee: 1100, xp: 26,
    msgs: [$t('Min guild väntar – jag behöver en dator till World of Warcraft!')] },
  { id: 'htpc', name: $t('Mediacenter (HTPC)'), years: [2006, 2015], tier: [2, 3], gpu: 'auto', optical: 1, fee: 900, xp: 20,
    msgs: [$t('Datorn ska stå under tv:n och spela film.')] },
  { id: 'crysis', name: $t('Crysis-dator'), years: [2007, 2012], tier: [4, 5], gpu: 'need', fans: 0.6, fee: 1400, xp: 32,
    msgs: [$t('"Can it run Crysis?" Den här måste kunna!')] },
  // ---- 2010-talet och framåt ----
  { id: 'kontor', name: $t('Kontorsdator'), years: [2013, 2036], tier: [1, 1], gpu: 'auto', fee: 700, xp: 12,
    msgs: [$t('Jag behöver en enkel dator till jobbet – mejl och kalkylark.'), $t('Något stabilt för att betala räkningar och ringa videosamtal.')] },
  { id: 'skola', name: $t('Skoldator'), years: [2010, 2036], tier: [1, 2], gpu: 'auto', fee: 700, xp: 14,
    msgs: [$t('Jag börjar gymnasiet och behöver en dator att plugga på.'), $t('Jag ska lära mig programmera!')] },
  { id: 'minecraft', name: $t('Minecraft-dator'), years: [2011, 2032], tier: [1, 2], gpu: 'need', fee: 800, xp: 18,
    msgs: [$t('Jag vill spela Minecraft med shaders!'), $t('Kan du bygga en dator till Roblox och Minecraft?')] },
  { id: 'gaming', name: $t('Gamingdator'), years: [2010, 2036], tier: [2, 3], gpu: 'need', fans: 0.4, rgb: true, fee: 950, xp: 22,
    msgs: [$t('Fortnite i hög fps, tack!'), $t('Jag vill spela nya spel med kompisarna.')] },
  { id: 'stream', name: $t('Streamingdator'), years: [2014, 2036], tier: [3, 4], gpu: 'need', fans: 0.7, rgb: true, fee: 1100, xp: 28,
    msgs: [$t('Jag ska börja streama! Den måste klara spel och sändning samtidigt.')] },
  { id: 'vr', name: $t('VR-dator'), years: [2016, 2030], tier: [4, 5], gpu: 'need', fans: 0.6, fee: 1300, xp: 30,
    msgs: [$t('Vi har köpt VR-glasögon – nu behövs en dator som orkar!')] },
  { id: 'ai', name: $t('3D- & AI-arbetsstation'), years: [2020, 2036], tier: [4, 5], gpu: 'need', fans: 0.6, fee: 1500, xp: 34,
    msgs: [$t('Jag renderar 3D-filmer och tränar AI-modeller.'), $t('Min forskargrupp behöver en riktig räknemaskin.')] },
  { id: 'drom', name: $t('Drömdatorn'), years: [2008, 2036], tier: [5, 5], gpu: 'need', fans: 0.9, rgb: true, fee: 1800, xp: 40,
    msgs: [$t('Pengar spelar ingen roll. Jag vill ha det bästa som finns!')] },
  // ---- Framtiden 2027–2036 (docs/FRAMTIDEN.md; artionden.js använder id:na) ----
  { id: 'aiassistent', name: $t('Lokal AI-assistent'), years: [2027, 2036], tier: [3, 4], gpu: 'need', fans: 0.5, fee: 1300, xp: 30,
    msgs: [$t('Jag vill ha en egen AI-assistent hemma – utan att skicka allt till molnet.'), $t('Min AI ska läsa alla mina recept och planera veckans middagar. Den behöver ett rejält grafikkort.'),
      $t('Farmor vill prata med en AI som kommer ihåg vad hon sagt. Den ska stå i hennes eget vardagsrum.'), $t('Jag och min AI skriver en bok ihop. Nu behöver den en egen dator.')] },
  { id: 'holorigg', name: $t('VR-/holorigg'), years: [2029, 2036], tier: [4, 5], gpu: 'need', fans: 0.7, rgb: true, fee: 1600, xp: 36,
    msgs: [$t('Hologlasögonen kom i dag – nu behövs en dator som orkar rita hela vardagsrummet i 3D.'), $t('Jag vill spela fotboll mot holografiska motståndare i hallen!'),
      $t('Vi ska ha holomöten på jobbet. Chefen vill synas i naturlig storlek.')] },
  { id: 'robotserver', name: $t('Hemmaserver för robothushållet'), years: [2032, 2036], tier: [3, 5], gpu: 'need', fans: 0.6, fee: 1700, xp: 38,
    msgs: [$t('Dammsugaren, gräsklipparen och diskroboten bråkar om vem som får räkna. De behöver en egen server.'), $t('Vår hushållsrobot tänker för långsamt – den stod och funderade på en strumpa i tjugo minuter.'),
      $t('Robotarna hemma ska prata med varandra utan att gå via molnet.'), $t('Robotkatten har lärt sig öppna kylskåpet. Nu behövs en server som håller koll på honom.')] },
];
export const TEMPLATE = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
export const templatesFor = (year) => TEMPLATES.filter((t) => year >= t.years[0] && year <= t.years[1]);

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const cheapest = (a) => a.reduce((m, p) => (!m || p.cost < m.cost ? p : m), null);

// Bygger en sammanhängande dator av delar som säljs år `year`.
// pick(list) väljer bland kandidaterna (slump eller billigast).
// allow(p) = delar butiken får sälja; en kategori utan tillåtna kandidater faller tillbaka på alla
export function composeBuild(t, year, pick = rnd, allow = null) {
  const pool = onSale(year);
  const byCat = {};
  for (const p of pool) (byCat[p.cat] ||= []).push(p);
  const [lo, hi] = t.tier;
  const choose = (cat, f = () => true, strictTier = true) => {
    let all = (byCat[cat] || []).filter(f);
    if (allow) { const ok = all.filter(allow); if (ok.length) all = ok; }
    if (!all.length) return null;
    let c = all.filter((p) => p.tier >= lo && p.tier <= hi);
    if (!c.length && strictTier) c = all.filter((p) => p.tier >= lo - 1 && p.tier <= hi + 1);
    if (!c.length) c = all;
    if (t.rgb && Math.random() < 0.6) { const r = c.filter((p) => p.rgb); if (r.length) c = r; }
    return pick(c);
  };
  const cpu = choose('cpu', (p) => (byCat.mb || []).some((m) => C.cpuFitsMb(p, m)));
  if (!cpu) return null;
  const mb = choose('mb', (m) => C.cpuFitsMb(cpu, m) && (byCat.ram || []).some((r) => C.ramFitsMb(r, m)) && (byCat.case || []).some((c) => C.caseFitsMb(c, m)));
  if (!mb) return null;
  const ram = choose('ram', (r) => C.ramFitsMb(r, mb));
  const cooler = cpu.needs !== 'none' ? choose('cooler', (c) => C.coolerFitsCpu(c, cpu), false) : null;
  if (cpu.needs !== 'none' && !cooler) return null;
  const cs = choose('case', (c) => C.caseFitsMb(c, mb), false);
  const cards = [];
  const storage = choose('storage', (s) => C.storageFitsMb(s, mb));
  if (!storage) return null;
  let ctrl = C.storageNeedsCard(storage, mb);
  if (ctrl) cards.push(ctrl);
  let floppy = null, optical = null;
  if (year <= 2002) {
    floppy = choose('media', (m) => m.kind.startsWith('floppy') && C.mediaFitsMb(m, mb), false);
    const need = floppy && C.mediaNeedsCard(floppy, mb);
    if (need && !ctrl) { ctrl = need; cards.push(need); }
  }
  if (t.optical && Math.random() < t.optical) {
    optical = choose('media', (m) => !m.kind.startsWith('floppy') && C.mediaFitsMb(m, mb), false);
  }
  let gpu = null;
  if (t.gpu === 'need' || C.needsGpu(mb, cpu)) {
    gpu = choose('gpu', (g) => C.cardsFit([...cards, g.bus], mb));
    if (!gpu) return null;
    cards.push(gpu.bus);
  }
  let sound = null;
  if (t.sound && Math.random() < t.sound && !(mb.audio && year > 2001)) {
    sound = choose('sound', (s) => C.cardsFit([...cards, s.bus], mb), false);
    if (sound) cards.push(sound.bus);
  }
  const psu = choose('psu', (p) => C.psuFits(p, mb, cpu, gpu).ok && p.watt >= C.wattNeed(cpu, gpu, 0, year), false);
  if (!psu || !cs || !ram) return null;
  let fans = null;
  if (year >= 2005 && t.fans && Math.random() < t.fans) fans = choose('fans', () => cooler?.look.type !== 'aio', false);
  return [cs, mb, cpu, cooler, ram, storage, floppy, optical, gpu, sound, psu, fans].filter(Boolean);
}

// Kunder som vill köpa en konsol eller ett spel över disk. Det som står framme
// efterfrågas mer; det som är hett i år men saknas efterfrågas också – och hamnar
// på efterfrågantavlan när man tackar nej.
export function productOrder(game, names) {
  const year = game.year, F = game.shop.fit, fit = game.fit;
  const hasTv = F?.hasUnit(fit, 'tv'), hasShelf = F?.hasUnit(fit, 'spelhylla');
  const shown = (p) => (game.shownFree ? game.shownFree(p.id) : 0) > 0;
  const cons = KONSOLER.filter((k) => year >= k.year && year <= k.until && hypeAt(k, year) > 0.15);
  if (!cons.length) return null;
  const weight = (p) => hypeAt(p, year) * (shown(p) ? 3 : 1);
  const pickW = (list) => { let r = Math.random() * list.reduce((s, p) => s + weight(p), 0); for (const p of list) { r -= weight(p); if (r <= 0) return p; } return list[list.length - 1]; };
  const ownedCons = KONSOLER.filter((k) => shown(k));
  const games = SPEL.filter((s) => year >= s.year && year <= s.until && (s.platform === 'pc' || ownedCons.some((k) => k.look.shape === s.platform)));
  const wantGame = hasShelf && games.length && Math.random() < 0.5;
  const p = wantGame ? pickW(games) : pickW(cons);
  let msg;
  if (p.cat === 'spel') msg = rnd([$t`Har ni ${p.name} till ${PLATFORM_NAME[p.platform] || p.platform}?`, $t`${p.name}! Alla i klassen har det.`, $t`Jag vill köpa ${p.name}.`]);
  else if (shown(p)) msg = rnd([$t`Jag vill köpa en ${p.name}!`, $t`Den där ${p.name} i TV-hörnan – jag tar den.`, $t`Får jag prova ${p.name}? Jag tar en om den är bra.`]);
  else {
    const newest = Math.max(0, ...ownedCons.map((k) => k.year));
    msg = ownedCons.length && newest < year - 4 ? rnd([$t`Dålig grafik på det ni har … har ni inte ${p.name}?`, $t`Har ni inget nyare? ${p.name}?`]) : rnd([$t`Har ni ingen ${p.name}? Alla har en!`, $t`Jag letar efter en ${p.name}.`]);
  }
  return { template: 'produkt', title: p.name, name: rnd(names), msg, items: [{ cat: p.cat, part: p.id }], year, product: p.id };
}

// Kunder som läst om en av butikens egna modeller och vill ha just den (fast pris)
export function modelOrder(game, names) {
  const list = (game.models || []).filter((m) => m.state === 'sale' && m.review);
  if (!list.length) return null;
  const w = (m) => Math.max(0.05, m.hype) * (m.review.total / 40);
  let r = Math.random() * list.reduce((s, m) => s + w(m), 0), m = list[list.length - 1];
  for (const x of list) { r -= w(x); if (r <= 0) { m = x; break; } }
  const items = m.parts.filter((id) => DB.part[id]).map((id) => ({ cat: DB.part[id].cat, part: id }));
  if (!items.length) return null;
  const msg = rnd([$t`Jag läste om ${m.name} i Datormagazin – jag vill ha en!`, $t`Grannen har en ${m.name}. Jag vill ha en likadan.`, $t`Har ni ${m.name} kvar?`, ...(m.review.hof ? [$t`${m.name}, tack. Den med de fina betygen.`] : [])]);
  const cost = items.reduce((s, it) => s + DB.part[it.part].cost, 0);
  return { template: 'modell', title: m.name, name: rnd(names), msg, items, year: game.year, model: m.id, price: m.price, fee: Math.max(300, m.price - cost) };
}
// händelser gör vissa mallar vanligare (DOOM → grafikkort och ljud, finanskris → billigt …)
function templateWeight(t, game) {
  if (!game.eventMul) return 1;
  let w = 1;
  if (t.gpu === 'need') w *= game.eventMul('cats', 'gpu');
  if (t.sound) w *= game.eventMul('cats', 'sound');
  if (t.optical) w *= game.eventMul('cats', 'media');
  const mid = t.tier[0] >= 2 ? 1 : 0.4;
  for (const c of ['ram', 'cpu', 'storage']) { const m = game.eventMul('cats', c); if (m !== 1) w *= 1 + (m - 1) * mid; }
  if (t.tier[0] >= 3) w *= game.eventMul('hi');
  if (t.tier[1] <= 2) w *= game.eventMul('lo');
  return w;
}
function pickWeighted(list, wf) {
  const ws = list.map(wf), sum = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}

// game: { year, stockFree(id), progress }
export function generateOrder(game, names) {
  const year = game.year;
  const em = (k, s) => (game.eventMul ? game.eventMul(k, s) : 1);
  // egna modeller: kunder som läst recensionen
  if (game.models?.some((m) => m.state === 'sale') && Math.random() < 0.25) { const o = modelOrder(game, names); if (o) return o; }
  // konsoler och spel: oftare när det finns en TV-hörna, ibland även utan (efterfrågan)
  if (game.shop.fit) {
    const hasTv = game.shop.fit.hasUnit(game.fit, 'tv');
    // taket: flera konsolhändelser samtidigt (NES-feber + Amiga …) får inte göra varenda kund till en produktkund –
    // då står butiken still om man inte har råd med konsolerna (tools/balans.mjs hittade det låset)
    if (Math.random() < Math.min(0.6, (hasTv ? 0.35 : 0.1) * em('products'))) { const o = productOrder(game, names); if (o) return o; }
  }
  // färdigbyggda datorer (fardiga.js): andelen ökar med åren; utan grossistavtal kommer de ibland ändå (efterfrågan)
  if (Math.random() < fardigAndel(year) * (fardigUpplast(game.fit) ? (game.fit?.items?.egenserie ? 1.25 : 1) : 0.25)) {
    const o = fardigOrder(game, names, DB.parts);
    if (o) { o.price = fardigPris(DB.part[o.product], year, game.fit); return o; }
  }
  // var femte kund kommer med en trasig dator (faults.js kopplas in av butiksmodulen) – fler under vissa händelser
  const repairShare = (game.eventVal ? game.eventVal('repair') : null) ?? 0.2;
  if (game.shop.repairOrder && Math.random() < repairShare) { const o = game.shop.repairOrder(game, names); if (o) return o; }
  // trasiga konsoler (konsolrep.js): ofta när butiken har en konsolbänk, annars ibland (efterfrågantavlan)
  if (game.shop.consoleRepairOrder && Math.random() < (game.shop.consoleRepairChance?.(game) ?? 0)) { const o = game.shop.consoleRepairOrder(game, names); if (o) return o; }
  // tjänster: hjälp med datorn man har (kräver verkstadsprylar)
  if (game.shop.serviceOrder && Math.random() < 0.15) { const o = game.shop.serviceOrder(game, names); if (o) return o; }
  // Verkstadsbrevet (core/karriar.js): Datorbygge-nivån avgör hur dyra byggen kunderna vågar beställa
  const all = templatesFor(year), cap = game.careerTierCap ?? 5;
  let pool = all.filter((x) => x.tier[0] <= cap);
  if (!pool.length) { const lo = Math.min(...all.map((x) => x.tier[0])); pool = all.filter((x) => x.tier[0] === lo); }
  if (!pool.length) return null;
  const t = pickWeighted(pool, (x) => templateWeight(x, game));
  const wantMissing = Math.random() < 0.28;
  // butiken får bara sälja det montrarna och lagerhyllan tillåter; ibland kommer en kund
  // som vill ha något finare ändå – då får man tacka nej och se det på efterfrågantavlan
  const allow = game.canSell ? (p) => game.canSell(p) : null;
  const wantLocked = allow && Math.random() < 0.22;
  let best = null, bestScore = -1e9;
  for (let i = 0; i < 30; i++) {
    const b = composeBuild(t, year, rnd, wantLocked ? null : allow);
    if (!b) continue;
    if (wantLocked && !b.some((p) => !allow(p))) continue;
    const missing = b.filter((p) => (game.shownFree ? game.shownFree(p.id) : game.stockFree(p.id)) < 1).length;
    const score = wantMissing ? -Math.abs(missing - 1) * 10 + Math.random() : -missing * 10 + Math.random();
    if (score > bestScore) { bestScore = score; best = b; }
  }
  if (!best && wantLocked) for (let i = 0; i < 30 && !best; i++) best = composeBuild(t, year, rnd, allow);
  if (!best) for (let i = 0; i < 30 && !best; i++) best = composeBuild(t, year);
  if (!best) return null;
  const items = best.map((p) => ({ cat: p.cat, part: p.id }));
  // efter ett tag låter kunden dig välja vissa delar själv
  if ((game.progress || 0) > 0.08 && Math.random() < 0.35) {
    const pick = Object.fromEntries(best.map((p) => [p.cat, p]));
    const gpu = pick.gpu || null;
    const fits = {
      case: (p) => C.caseFitsMb(p, pick.mb),
      psu: (p) => C.psuFits(p, pick.mb, pick.cpu, gpu).ok && p.watt >= C.wattNeed(pick.cpu, gpu, 0, year),
      cooler: (p) => C.coolerFitsCpu(p, pick.cpu),
    };
    const choosable = ['case', 'psu', 'cooler'].filter((c) => pick[c] && !(c === 'cooler' && pick.fans) && onSale(year).some((p) => p.cat === c && game.stockFree(p.id) > 0 && fits[c](p)));
    for (const c of choosable) if (Math.random() < 0.5) { const it = items.find((x) => x.cat === c); if (it) { it.part = null; it.choice = true; } }
  }
  items.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat));
  let msg = rnd(t.msgs);
  const choice = items.filter((x) => x.choice);
  if (choice.length) msg += ' ' + choice.map((x) => ({ case: $t('chassit'), psu: $t('nätagget'), cooler: $t('kylaren') })[x.cat]).join($t(' och ')) + $t(' får du välja!');
  return { template: t.id, title: t.name, name: rnd(names), msg, items, year };
}

// Kompisbeställning (core/kompisorder.js, s6): kunden kommer från en kompis butik med mallen därifrån. Kompisen kan
// spela ett annat år – finns mallen inte här tas den mall i butikens år som ligger närmast i prisklass. Delarna väljs som
// för en vanlig kund, helst sådant butiken har hemma och får sälja.
export function kompisOrder(game, tplId, kund) {
  const year = game.year, all = templatesFor(year);
  if (!all.length) return null;
  const want = TEMPLATE[tplId];
  const t = all.find((x) => x.id === tplId)
    || (want ? all.reduce((a, b) => (Math.abs(b.tier[0] - want.tier[0]) < Math.abs(a.tier[0] - want.tier[0]) ? b : a)) : pickWeighted(all, (x) => templateWeight(x, game)));
  const allow = game.canSell ? (p) => game.canSell(p) : null;
  let best = null, bestMiss = 1e9;
  for (let i = 0; i < 20; i++) {
    const b = composeBuild(t, year, rnd, allow);
    if (!b) continue;
    const miss = b.filter((p) => (game.stockFree ? game.stockFree(p.id) : 0) < 1).length + Math.random() * 0.5;
    if (miss < bestMiss) { bestMiss = miss; best = b; }
  }
  for (let i = 0; i < 20 && !best; i++) best = composeBuild(t, year);
  if (!best) return null;
  const items = best.map((p) => ({ cat: p.cat, part: p.id })).sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat));
  return { template: t.id, title: t.name, name: kund, msg: rnd(t.msgs), items, year };
}

// ---------- Start för ett valt år ----------
export function startFor(year) {
  // billigaste mallen – men hellre en som vill ha grafikkort, så att man får sätta i ett tidigt
  const sorted = templatesFor(year).sort((a, b) => a.tier[0] - b.tier[0]);
  const minT = sorted[0]?.tier[0] ?? 1;
  const t = sorted.find((x) => x.gpu === 'need' && x.tier[0] <= minT + 1) || sorted[0] || TEMPLATES[0];
  let a = null, b = null;
  const low = (p) => p.tier <= 2;
  for (let i = 0; i < 12 && !a; i++) a = composeBuild(t, year, cheapest, low);
  for (let i = 0; i < 12 && !a; i++) a = composeBuild(t, year, cheapest);
  for (let i = 0; i < 20 && !b; i++) b = composeBuild(t, year, rnd, low);
  for (let i = 0; i < 20 && !b; i++) b = composeBuild(t, year);
  b ||= a;
  // butiken börjar tom: startkassan räcker till startpaketet (båda byggena) och lite till
  const kit = {};
  for (const p of [...(a || []), ...(b || [])]) kit[p.id] = (kit[p.id] || 0) + 1;
  const kitCost = Object.entries(kit).reduce((s, [id, n]) => s + DB.part[id].cost * n, 0);
  const cost = (a || []).reduce((s, p) => s + p.cost, 0);
  return { money: Math.round((kitCost + Math.max(2000, cost * 0.6)) / 500) * 500, stock: {}, kit, builds: [a, b], template: t.id };
}

const TUTOR_NAMES = ['Birgitta', 'Oscar', 'Wilma'];
export const TUTORIAL_COUNT = 3;
export function tutorialOrder(i, game) {
  if (i >= TUTORIAL_COUNT) return null;
  const year = game.year, st = game.startInfo || startFor(year);
  const tpl = TEMPLATE[st.template] || TEMPLATES[0];
  let build = st.builds?.[Math.min(i, 1)];
  if (!build) return null;
  build = build.map((p) => DB.part[p.id] || p);
  if (i === 2) {
    // tredje kunden vill ha ett bättre grafikkort som inte finns i lagret
    const find = (cat, f = () => true) => build.find((p) => p.cat === cat && f(p));
    const gpu = find('gpu'), mb = find('mb'), cpu = find('cpu'), psu = find('psu');
    const cards = [];
    const st = find('storage'), ctl = st && C.storageNeedsCard(st, mb);
    if (ctl) cards.push(ctl);
    const fl = find('media', (m) => m.kind.startsWith('floppy'));
    if (!ctl && fl && C.mediaNeedsCard(fl, mb)) cards.push(C.mediaNeedsCard(fl, mb));
    const snd = find('sound');
    if (snd) cards.push(snd.bus);
    const better = onSale(year).filter((g) => g.cat === 'gpu' && game.stockFree(g.id) < 1 && (!gpu || g.cost > gpu.cost)
      && C.cardsFit([...cards, g.bus], mb) && C.psuFits(psu, mb, cpu, g).ok && psu.watt >= C.wattNeed(cpu, g, 0, year)
      && (!game.canSell || game.canSell(g)) && g.cost <= (game.money || 0) * 0.8).sort((x, y) => x.cost - y.cost)[0];
    if (better && gpu) build = build.map((p) => (p === gpu ? better : p));
    else if (better && !gpu) build = [...build, better];   // datorn hade inget grafikkort – nu får den ett
  }
  const msgs = {
    0: $t`Hej! Jag behöver min första dator – ${tpl.name.toLowerCase()}. Kan du hjälpa mig?`,
    1: $t('Tjena! Jag vill ha en likadan dator som grannen fick.'),
    2: build.some((p) => p.cat === 'gpu') && st.builds?.[1]?.some((p) => p.cat === 'gpu') ? $t('Jag vill ha en dator med ett bättre grafikkort – går det?') : $t('Jag vill ha en dator med ett riktigt grafikkort – går det?'),
  };
  return {
    template: tpl.id, title: tpl.name, name: TUTOR_NAMES[i], msg: msgs[i], guided: i === 0, tutorial: i, year,
    items: build.map((p) => ({ cat: p.cat, part: p.id })).sort((x, y) => CAT_ORDER.indexOf(x.cat) - CAT_ORDER.indexOf(y.cat)),
  };
}

// ---------- Laga en beställning ----------
// Delar som slutat säljas (eller inte längre passar ihop) byts mot likvärdiga som
// finns i år. Moderkort och processor byts tillsammans när båda gått ur tiden.
const sellable = (p, year) => !!p && p.year <= year && (p.until ?? 9999) >= year;

export function fitsWith(p, others, year) {
  const by = {};
  for (const q of others) by[q.cat] ||= q;
  const cards = others.filter((q) => q.cat === 'gpu' || q.cat === 'sound').map((q) => q.bus).filter((bus) => bus !== p.bus);
  switch (p.cat) {
    case 'cpu': return !by.mb || C.cpuFitsMb(p, by.mb);
    case 'mb': return (!by.cpu || C.cpuFitsMb(by.cpu, p)) && (!by.ram || C.ramFitsMb(by.ram, p)) && (!by.case || C.caseFitsMb(by.case, p))
      && (!by.gpu || C.cardFitsMb(by.gpu, p)) && (!by.storage || C.storageFitsMb(by.storage, p)) && (!by.media || C.mediaFitsMb(by.media, p));
    case 'ram': return !by.mb || C.ramFitsMb(p, by.mb);
    case 'case': return !by.mb || C.caseFitsMb(p, by.mb);
    case 'cooler': return !by.cpu || C.coolerFitsCpu(p, by.cpu);
    case 'gpu': case 'sound': return !by.mb || C.cardsFit([...cards, p.bus], by.mb);
    case 'storage': return !by.mb || C.storageFitsMb(p, by.mb);
    case 'media': return !by.mb || C.mediaFitsMb(p, by.mb);
    case 'psu': return !by.mb || (C.psuFits(p, by.mb, by.cpu || {}, by.gpu).ok && p.watt >= C.wattNeed(by.cpu, by.gpu, 0, year));
    default: return true;
  }
}

export function replacementFor(order, item, year, others = null) {
  const old = item.part ? DB.part[item.part] : null;
  const rest = others || order.items.filter((x) => x !== item && x.part).map((x) => DB.part[x.part]).filter((p) => sellable(p, year));
  const same = (p) => item.cat !== 'media' || !old || String(p.kind).startsWith('floppy') === String(old.kind).startsWith('floppy');
  const cand = onSale(year).filter((p) => p.cat === item.cat && same(p) && fitsWith(p, rest, year));
  if (!cand.length) return null;
  const tier = old?.tier ?? 3, cost = old?.cost ?? 0;
  return cand.sort((a, b) => Math.abs(a.tier - tier) - Math.abs(b.tier - tier) || Math.abs(a.cost - cost) - Math.abs(b.cost - cost))[0];
}

// Ser över hela beställningen: [[gammalt namn, nytt namn], …]. it.gone = går inte att få tag på.
export function fixOrder(order, year, stockFree = () => 0) {
  const swaps = [];
  const keep = (p) => sellable(p, year) || stockFree(p.id) > 0;
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const it of order.items) {
      if (!it.part) continue;
      const p = DB.part[it.part];
      const others = order.items.filter((x) => x !== it && x.part && !x.gone).map((x) => DB.part[x.part]).filter((q) => q && keep(q));
      if (p && keep(p) && fitsWith(p, others, year)) { delete it.gone; continue; }
      const rep = replacementFor(order, it, year, others);
      if (rep && rep.id !== it.part) { swaps.push([p?.name || it.part, rep.name]); it.part = rep.id; delete it.gone; changed = true; }
      else if (!rep) it.gone = true;
      else delete it.gone;
    }
    if (!changed) break;
  }
  return swaps;
}

export const DIAGNOSIS_FEE = 150;
// Monteringen och verkstadsarbetet följer prisnivån (upgrades.priceIndex) och är värt ungefär lika mycket per minut som
// ett bygges påslag (tools/balans.mjs): förr var de fasta kronor, så en lagning 2020 gav 540 kr för två minuters arbete.
export const MONTERING = 2.5, LAGNING = [700, 350];
export const byggAvgift = (fee, year) => indexPrice(fee * MONTERING, year || 2000);
export function feeFor(order) { return order.consoleRepair ? konFee(order) : order.service ? (order.price || 300) : order.model ? (order.fee || 700) : order.product ? 0 : order.repair ? indexPrice(LAGNING[0] + LAGNING[1] * (order.repair.stars || 1), order.year || 2000) : byggAvgift(TEMPLATE[order.template]?.fee || 700, order.year); }
// Tempot (tools/balans.mjs, docs/BALANS.md): ett år = 30 XP (game.js XP_PER_YEAR – ändras inte, sparningarna räknar år
// ur XP). Jobbets råa XP (mallens xp + 2 per stjärna + 5 utan hjälp) skalas så att ett år blir ungefär sex jobb i alla
// epoker: dyra sena byggen går inte fortare genom åren än 80-talets kontorsdatorer. Personalens jobb ger knappt en tredjedel,
// försäljning över disk och postorder en enda.
// Före 1988 ger ett jobb en XP extra: 80-talets byggen är långsamma och man lär sig spelet (vanlig spelare 92 → ~80 min
// på 80-talet, docs/BALANS.md).
export const XP_SKALA = 0.14, XP_BAS = 1, XP_TAK = 6, XP_PERSONAL = 0.3, XP_TIDIG = { till: 1988, plus: 1 };
export function xpScale(raw, order, result) {
  if (!order || order.product) return 1;
  const tidig = (order.year ?? 9999) < XP_TIDIG.till ? XP_TIDIG.plus : 0;
  const xp = Math.max(2, Math.min(XP_TAK, Math.round(raw * XP_SKALA + XP_BAS + tidig)));
  return result?.staff ? Math.max(1, Math.round(xp * XP_PERSONAL)) : xp;
}
// Årens takt 2000–2035 (1.2.2, balansagenten): personalen och försäljningen över disk drev åren framåt av sig själva, och en
// vanlig spelare med tre pass om dagen var klar med 2036 och Imperiet efter två och en halv vecka. Där finns
// mest att köpa (Imperiet, filialerna, museet), så där ger de nu en tiondel av sin
// erfarenhet, och 2006–2035 hälften, medan Huvudkontoret byggs ut (upgrades.js HK; resten samlas upp, game.xpOf). Det spelaren bygger och lagar själv och alla andra år är oförändrat (docs/BALANS.md).
export const XP_TEMPO = [[2000, 1], [2006, 0.1], [2036, 0.5]];   // [före år, andel]
export const xpTempo = (year) => XP_TEMPO.find(([fore]) => year < fore)?.[1] ?? 1;
export function xpFor(order) { return order.consoleRepair ? konXp(order) : order.service ? 10 : order.model ? 18 : order.product ? ({ konsol: 6, fardig: 4 }[DB.part[order.product]?.cat] || 3) : order.repair ? 10 + 4 * (order.repair.stars || 1) : (TEMPLATE[order.template]?.xp || 14); }

// Vad kunden betalar: delarnas butikspris + montering (produkter: pris × värdefaktor för året)
// tillval på ett bygge: överklockning +12 %, garanti +8 %, burn-in-test fast avgift
export const OPTS = [
  { id: 'oc', name: $t('Överklocka'), icon: '⚡', pct: 0.12, year: 1990, desc: $t('+12 % – men ostabilt utan burn-in: 30 % risk att kunden muttrar.') },
  { id: 'burnin', name: $t('Burn-in-test'), icon: '🔥', fee: 200, year: 1983, desc: $t('Ett dygn under last innan leverans. Tar bort risken med överklockning.') },
  { id: 'garanti', name: $t('3 års garanti'), icon: '🛡️', pct: 0.08, year: 1983, desc: $t('+8 % – och nöjda kunder berättar om det (rykte).') },
];
export const optsFor = (year) => OPTS.filter((o) => o.year <= year);
export function priceFor(order, chosen = {}) {
  if (order.service) return order.price || 0;   // tjänst: fast pris
  if (order.model) return order.price || 0;   // egen modell: fast pris
  if (order.fardig && order.price) return order.price;   // färdigbyggd: grossistpris + butikens lilla påslag
  if (order.product) { const p = DB.part[order.product]; return p ? Math.round(retail(p) * valueAt(p, order.year || p.year) / 10) * 10 : 0; }
  if (order.consoleRepair) return feeFor(order);
  // delarna är kundens egna; diagnosavgiften betalades vid inlämningen. En ny del för en trasig (faults.js) betalar kunden.
  if (order.repair) return feeFor(order) + Object.values(chosen || {}).reduce((s, id) => s + (DB.part[id] ? retail(DB.part[id]) : 0), 0);
  let sum = feeFor(order);
  for (const it of order.items) {
    const id = it.part || chosen[it.cat];
    if (id && DB.part[id]) sum += retail(DB.part[id]);
  }
  const o = order.opts || {};
  let mul = 1, extra = 0;
  for (const x of OPTS) if (o[x.id]) { mul += x.pct || 0; extra += x.fee ? indexPrice(x.fee, order.year || 2000) : 0; }
  return Math.round(sum * mul / 10) * 10 + extra;
}

// Bakåtkompatibla namn
export const START = { money: 2000, stock: {} };

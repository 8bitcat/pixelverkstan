// Datorbutiken – samlar allt som är specifikt för just den här verksamheten.
// En ny verksamhet (restaurang, bilverkstad …) exporterar samma form.
import * as catalog from './catalog.js';
import * as layout from './layout.js';
import * as orders from './orders.js';
import * as upgrades from './upgrades.js';
import * as products from './products.js';
import * as compat from './compat.js';
import * as faults from './faults.js';
import * as models from './models.js';
import * as events from './events.js';
import * as staff from './staff.js';
import * as suppliers from './suppliers.js';
import * as services from './services.js';
import * as city from './konkurrenter.js';
import * as karriar from './karriar-text.js';
import * as fardiga from './fardiga.js';
import * as artionden from './artionden.js';
import * as slutspel from './slutspel.js';
import { trophiesFor } from '../../core/artionden.js';
import { iconCanvas } from './art.js';
import { Desk } from './desk.js';
import * as konsol from './konsolrep.js';
import { ConsoleFinale } from './konsol-bench.js';
import { DB, loadParts, onSale } from './parts/index.js';
import { FIRST_YEAR, LAST_YEAR } from './parts/canon.js';
import { $t } from '../../core/i18n.js';

export default {
  id: 'dator',
  name: $t('Datorbutiken'),
  sign: $t('DATORBUTIKEN'),
  product: 'dator',
  worker: 'datorbyggare',
  theme: { wall: '#3d5a80', wallDark: '#2c4463', floorA: '#e9e1d2', floorB: '#d8ccb6', counter: '#9e1b22', neon: '#7ee8fa' },
  // glasmontrar på butiksgolvet (kategorier ur lagret) + stjärnobjektet i egen monter
  showcases: [
    { cat: 'gpu', title: $t('Grafikkort') },
    { cat: 'cpu', title: $t('Processorer') },
    { cat: 'ram', title: 'RAM-minnen' },
  ],
  hero: 'astral-5080',
  // bås, hyllor, prylar och lokalstorlek (se upgrades.js)
  fit: upgrades,
  // konsoler, spel och arkadmaskiner (se products.js)
  products,
  isProduct: products.isProduct,
  hypeAt: products.hypeAt,
  productCats: catalog.PRODUCT_CATS,
  compat,
  // reparationsuppdrag: kund med trasig dator (faults.js)
  repairOrder: faults.repairOrder,
  makeRepairBuild: faults.makeRepairBuild,
  faults,
  diagnosisFee: orders.DIAGNOSIS_FEE,
  // konsolreparation: kund med trasig konsol, lagas på konsolbänken (konsolrep.js, konsol-bench.js)
  konsol,
  consoleRepairOrder: konsol.consoleRepairOrder,
  consoleRepairChance: konsol.consoleRepairChance,
  consoleRepairLevel: konsol.consoleRepairLevel,
  makeConsoleBuild: konsol.makeConsoleBuild,
  consoleNeeds: konsol.consoleNeeds,
  konsolPart: konsol.konsolPart,
  buildOp: (order, b, op) => (op.t === 'kon' ? konsol.applyKonOp(order, b, op) : null),
  textFor: konsol.textFor,
  ConsoleFinale,
  // egna datormodeller och händelser med val (models.js, events.js)
  models,
  events,
  // personalens kurser (core/staff.js sköter logiken)
  staff,
  // grossister och märkesprogram (suppliers.js)
  suppliers,
  // konkurrenterna i staden (konkurrenter.js – logiken i core/rival.js, rutan i core/ui-staden.js)
  city,
  // Karriären: Verkstadsbrevet, dagens belöning, uppdrag och texterna (karriar-text.js – logiken i core/karriar.js)
  karriar,
  // färdigbyggda datorer: märken, pris och jämförelsen mot eget bygge (fardiga.js)
  fardiga,
  // årtiondenas kapitel med mål och pokaler (artionden.js – logiken i core/artionden.js)
  artionden,
  trophiesFor,
  // slutspelet: filialernas nivåer, datormuseet, «Årets butik», e-sport och Legend (slutspel.js – logiken i core/slutspel.js)
  slutspel,
  // tjänster (services.js)
  services,
  serviceOrder: services.serviceOrder,
  // Stjärnobjektet: årets finaste grafikkort (RTX 5080 Astral när det finns)
  heroFor(game) {
    const list = onSale(game.year).filter((p) => p.cat === 'gpu');
    return list.find((p) => p.id === 'astral-5080') || list.sort((a, b) => b.tier - a.tier || b.cost - a.cost)[0] || null;
  },
  cats: catalog.CATS,
  catOrder: catalog.CAT_ORDER,
  init: loadParts,
  get parts() { return DB.parts; },
  get part() { return DB.part; },
  onSale,
  eraOf: catalog.eraOf,
  firstYear: FIRST_YEAR,
  lastYear: LAST_YEAR,
  defaultStartYear: 1983,
  startYears: [
    { year: 1983, title: $t('PC-klonernas tid'), desc: $t('IBM PC-kloner, 8088, disketter och grön skärm') },
    { year: 1991, title: $t('Multimedia och DOOM'), desc: $t('486:or, Sound Blaster och CD-ROM') },
    { year: 1999, title: $t('3D-kort och internet'), desc: $t('Pentium III, Voodoo och GeForce') },
    { year: 2008, title: $t('Flera kärnor'), desc: $t('Core 2, DDR2 och Crysis') },
    { year: 2016, title: $t('GTX 1000 och VR'), desc: $t('GeForce GTX 1060/1070/1080, Skylake, DDR4 och VR-glasögon') },
    { year: 2021, title: $t('AI och ray tracing'), desc: $t('Ryzen, RTX och RGB') },
    // Framtiden (1.1, docs/FRAMTIDEN.md): öppnas av Alla startår eller Framtidspaketet
    { year: 2027, title: $t('Framtiden'), desc: $t('AI-assistenter, robotkollegor och delar som inte finns än'), ny: true },
  ],
  levels: catalog.LEVELS,
  specLine: catalog.specLine,
  // extra uppgift som alltid visas i byggaren (grafikkortets videominne)
  partTag: (p) => (p.cat === 'gpu' && p.vram ? $t`${catalog.sizeText(p.vram)} videominne` : ''),
  retail: catalog.retail,
  icon: iconCanvas,
  layout,
  Finale: Desk,
  start: orders.START,
  // Startpaketet: delarna till de guidade kundernas datorer
  starterKit(game) {
    const kit = {};
    for (const b of game.startInfo?.builds || []) for (const p of b || []) kit[p.id] = (kit[p.id] || 0) + 1;
    return Object.entries(kit).map(([id, n]) => [id, Math.max(0, n - game.stockFree(id) - game.incoming(id))]).filter(([id, n]) => n > 0 && DB.part[id] && onSale(game.year).includes(DB.part[id]) && (!game.canSell || game.canSell(DB.part[id])));
  },
  startFor: orders.startFor,
  tutorialOrder: orders.tutorialOrder,
  tutorialCount: orders.TUTORIAL_COUNT,
  generateOrder: orders.generateOrder,
  kompisOrder: orders.kompisOrder,   // kompisbeställningar (core/kompisorder.js)
  replacementFor: orders.replacementFor,
  fixOrder: orders.fixOrder,
  fitsWith: orders.fitsWith,
  priceFor: orders.priceFor,
  xpFor: orders.xpFor,
  xpScale: orders.xpScale,
  xpTempo: orders.xpTempo,
  // restlagret vid årsskiftet (game.clearDeadStock): byggdelar som slutat säljas, 40 % av inköpspriset
  restlager: (p) => !['konsol', 'spel', 'arkad', 'reservdel', 'fardig'].includes(p.cat),
  restlagerAndel: 0.4,
  // varje tekniker (core/staff.js) gör att kunderna kommer lite tätare (game.update)
  staffDrag: 0.2,
  feeFor: orders.feeFor,
  optsFor: orders.optsFor,
};

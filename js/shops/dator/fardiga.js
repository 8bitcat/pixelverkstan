// Färdigbyggda datorer (Carl 2026-12-13: «man ska inte behöva skruva ihop varje dator längre fram – man ska kunna sälja
// färdigbyggda, men då tjänar man mycket mindre»).
//
// Påhittade märken i OEM-stil (inga riktiga företag): 80-talets IBM-kloner och hemdatorer, 90-talets varuhus-PC,
// 00-talets familjedator och mediacenter, 10-talets gamingdator, kontorsdator, laptop och mini-PC. Varje märkesserie
// får en ny modell vartannat år med en spec ur riktiga delar i katalogen för just det året (composeBuild i orders.js),
// så de följer tiden. Produkterna ligger i samma databas som konsolerna (cat 'fardig') och säljs över disk:
// grossisten (egen flik) → låda → montern «Färdiga datorer» → kunden köper (accept → sale), utan att skruva.
//
// Marginalen är låg: grossisten tar delarnas pris × OEM, och butiken lägger bara på 16–30 % (eget bygge: delarna
// × 1,3 + monteringsavgiften). Andelen kunder som vill ha färdigt ökar med åren. Låses upp med föremålet
// «Grossistavtal: färdigbyggda» (upgrades.js) från Kvartersbutiken eller Datorbygge nivå 3.
// Ingen DOM här – körs även i Node (tools/fardiga.mjs).
import { composeBuild, TEMPLATE, byggAvgift } from './orders.js';
import { retail, sizeText } from './catalog.js';
import { $t } from '../../core/i18n.js';
import { LAST_YEAR } from './parts/canon.js';

// form = utseendet (art-fardig.js), tpl = vad datorn är till för (en ordermall för spec och monteringsavgift),
// q = var i prisspannet delarna väljs (0 = billigast), pal = butikens påslag, years = när serien finns
export const LINES = [
  // ---- 80-talet ----
  { id: 'svx', brand: 'Sveadata', serie: 'XT', form: 'klon', years: [1983, 1990], tier: [1, 2], gpu: 'need', q: 0.15, pal: 0.10, tpl: 'dos-kontor',
    color: '#d8cfb8', accent: '#3a78d8', desc: $t('IBM-kompatibel klon i plåtlåda – skärm och tangentbord ingår.') },
  { id: 'tellus', brand: 'Tellus', serie: $t('Hemdator'), form: 'hemdator', years: [1984, 1992], tier: [1, 2], gpu: 'need', sound: 1, q: 0.25, pal: 0.12, tpl: 'hemdator',
    color: '#c9bfa6', accent: '#c9323a', desc: $t('Hemdatorn med färgskärm. Packa upp, koppla in, spela King\'s Quest.') },
  // ---- 90-talet ----
  { id: 'svat', brand: 'Sveadata', serie: $t('Kontor'), form: 'klon', years: [1991, 1999], tier: [1, 2], gpu: 'need', q: 0.2, pal: 0.10, tpl: 'win31',
    color: '#d8d0bc', accent: '#3a78d8', desc: $t('Kontorsklonen – nu med Windows förinstallerat.') },
  { id: 'hemma', brand: 'HemmaPC', serie: 'Multimedia', form: 'varuhus', years: [1993, 2003], tier: [2, 3], gpu: 'need', sound: 1, optical: 1, q: 0.35, pal: 0.08, tpl: 'multimedia',
    color: '#e2dac6', accent: '#e8b230', desc: $t('Varuhus-PC:n med CD-ROM, högtalare och en klistermärkesfront. Familjens första.') },
  // ---- 00-talet ----
  { id: 'kontorsbas', brand: 'Kontorsbas', serie: 'Office', form: 'kontor', years: [1998, 2036], tier: [1, 2], gpu: 'auto', q: 0.15, pal: 0.09, tpl: 'kontor2000',
    color: '#2a2c32', accent: '#3a9ad8', desc: $t('Liten svart låda till kontoret. Ingen märker den – precis som det ska vara.') },
  { id: 'polaris', brand: 'Polaris', serie: $t('Familj'), form: 'familj', years: [2000, 2014], tier: [2, 3], gpu: 'need', optical: 1, q: 0.35, pal: 0.10, tpl: 'internet',
    color: '#b9bdc4', accent: '#e23b5a', desc: $t('Silverfärgad familjedator med brännare och tio program man aldrig använder.') },
  { id: 'lyra', brand: 'Lyra', serie: 'Mediacenter', form: 'media', years: [2005, 2016], tier: [2, 3], gpu: 'auto', optical: 1, q: 0.3, pal: 0.11, tpl: 'htpc',
    color: '#1c1d22', accent: '#3fd0e0', desc: $t('Mediacentret under tv:n, med fjärrkontroll och blå display.') },
  // ---- 10-talet och framåt ----
  { id: 'fjader', brand: 'Fjäder', serie: 'Laptop', form: 'laptop', years: [2008, 2036], tier: [1, 2], gpu: 'auto', q: 0.3, pal: 0.10, tpl: 'skola',
    color: '#c8ccd2', accent: '#3a78d8', desc: $t('Tunn bärbar till skolan och soffan.') },
  { id: 'askvigg', brand: 'Åskvigg', serie: 'Gaming', form: 'gaming', years: [2009, 2036], tier: [2, 3], gpu: 'need', q: 0.55, pal: 0.15, tpl: 'gaming',
    color: '#15161a', accent: '#e23b9a', desc: $t('Svart torn med glassida och RGB. «Gaming-ready» står det på kartongen.') },
  { id: 'kubik', brand: 'Kubik', serie: 'Mini', form: 'mini', years: [2012, 2036], tier: [1, 1], gpu: 'auto', q: 0.2, pal: 0.09, tpl: 'kontor',
    color: '#3a3d44', accent: '#45e06a', desc: $t('En liten kub som får plats bakom skärmen.') },
];
export const LINE = Object.fromEntries(LINES.map((l) => [l.id, l]));
export const OEM = 0.88;      // grossistens pris: delarna × OEM (stordrift)
// butikens påslag = pal × PAL_SKALA (16–30 %): med 8–15 % gav en färdig dator en femtedel av ett eget bygge och gick back
// på lagret (tools/balans.mjs). Nu ungefär en tredjedel – klart mindre, men det frigör tid.
export const PAL_SKALA = 2;
export const GEN = 2;         // ny modell vartannat år
export const FORM_NAME = { klon: 'IBM-klon', hemdator: 'hemdator', varuhus: 'varuhus-PC', kontor: 'kontorsdator', familj: 'familjedator', media: 'mediacenter', laptop: 'laptop', gaming: 'gamingdator', mini: 'mini-PC' };

const runda = (n, s = 10) => Math.round(n / s) * s;
// CPU-namnet utan märket: «Intel Pentium 100» → «Pentium 100», «AMD Ryzen 5 5600» → «Ryzen 5 5600»
// Delarnas namn är redan översatta och (i appen) parodierade, så förkortningen känner igen båda formerna
// (Intel/Intol, GeForce/GeFarce …). I appen går namnet och spec dessutom genom parodiDel (parts/index.js, parodi.js).
export function cpuKort(cpu) {
  const n = String(cpu?.name || '').replace(/^(Intel|Intol|AMD|AMB|Cyrix|Cyrex|IBM|IMB|NEC|NEK|Harris|Harrys|Siemens|Siemenz|VIA|VIO|IDT|IDF|Rise|Rize|UMC|UMK|Texas Instruments|Texaz Instrument)\s+/i, '');
  return n.replace(/\s+\d[\d,.]*\s*(MHz|GHz)$/i, '').trim().split(/\s+/).slice(0, 3).join(' ');
}
// grafikkortets namn kort: «ATI Radeon 9700 Pro» → «Radeon 9700 Pro», «Hercules Monochrome Display Adapter» → «Hercules Monochrome»
export function gpuKort(gk) {
  const n = String(gk?.name || '');
  const m = n.match(/(GeForce|GeFarce|Radeon|Radeen|Riva|Rivo|Voodoo|Vodou|Arc|Rage|Matrox|Matrix|Quadro|Kvadro)\b.*/i);
  if (m) return m[0].split(/\s+/).slice(0, 4).join(' ');
  return n.split(/\s+/).slice(0, 2).join(' ');
}
// deterministiskt urval ur kandidaterna (samma modell varje gång spelet startar)
const pickQ = (q) => (list) => { const s = [...list].sort((a, b) => a.cost - b.cost || String(a.id).localeCompare(String(b.id))); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };

// Alla färdigbyggda modeller ur deldatabasen. Anropas av parts/index.js när delarna är laddade (onSale fungerar).
export function makeFardiga() {
  const out = [];
  for (const L of LINES) {
    for (let y = L.years[0]; y <= L.years[1]; y += GEN) {
      const t = { tier: L.tier, gpu: L.gpu, sound: L.sound || 0, optical: L.optical || 0, fans: 0 };
      let build = null;
      for (const q of [L.q, Math.max(0, L.q - 0.15), 0]) { build = composeBuild(t, y, pickQ(q)); if (build) break; }
      if (!build) continue;
      const delar = build.reduce((s, p) => s + (p.cost || 0), 0);
      const cost = runda(delar * OEM);
      const pris = runda(cost * (1 + L.pal * PAL_SKALA));
      const cpu = build.find((p) => p.cat === 'cpu');
      const name = `${L.brand} ${L.serie} ${cpuKort(cpu)}`.trim();
      const of = (cat) => build.find((p) => p.cat === cat);
      const ram = of('ram'), disk = of('storage'), opt = build.find((p) => p.cat === 'media' && !String(p.kind).startsWith('floppy')), gk = of('gpu');
      const spec = [cpuKort(cpu), ram && `${sizeText(ram.mb)} RAM`, disk && sizeText(disk.mb, true), opt && ({ cdrom: 'CD-ROM', cdrw: $t('CD-brännare'), dvd: 'DVD', dvdrw: $t('DVD-brännare'), bd: 'Blu-ray' }[opt.kind] || ''), gk && L.gpu === 'need' && gpuKort(gk)].filter(Boolean).join(' · ');
      out.push({
        cat: 'fardig', id: `f-${L.id}-${y}`, name, brand: L.brand, maker: L.brand, line: L.id, form: L.form, tpl: L.tpl,
        year: y, until: Math.min(LAST_YEAR, y + GEN), hype: [y, y + 1, y + GEN + 1], cost, pris, pal: L.pal, delar,
        spec, parts: build.map((p) => p.id), tier: Math.max(...build.map((p) => p.tier || 1)),
        look: { form: L.form, color: L.color, accent: L.accent, year: y }, desc: L.desc,
      });
    }
  }
  return out;
}

// ---------- pengar ----------
// vad kunden betalar: fast pris medan modellen säljs, lite rabatt på gammalt lager.
// game.fit.items.egenserie (Imperiet): butikens eget märke på lådan ger tio procentenheter till
export function fardigPris(p, year, fit = null) {
  const extra = fit?.items?.egenserie ? 0.10 : 0;
  const v = year <= (p.until ?? year) ? 1 : 0.85;
  return runda((extra ? p.cost * (1 + (p.pal || 0.1) * PAL_SKALA + extra) : p.pris) * v);
}
// vinsten på en färdigbyggd (kr) mot vad samma dator hade gett som eget bygge (delarnas butikspris + montering − delarna)
export function jamforelse(p, year, fit = null, part = null) {
  const vinst = fardigPris(p, year, fit) - p.cost;
  const delar = (p.parts || []).map((id) => part?.[id]).filter(Boolean);
  const delKost = delar.length ? delar.reduce((s, q) => s + q.cost, 0) : p.delar;
  const butik = delar.length ? delar.reduce((s, q) => s + retail(q), 0) : Math.round(p.delar * 1.3);
  const eget = butik + byggAvgift(TEMPLATE[p.tpl]?.fee || 700, year) - delKost;
  return { vinst, eget: runda(eget, 100), andel: eget > 0 ? vinst / eget : 0 };
}

// ---------- kunderna ----------
// hur stor andel av kunderna som vill ha en färdig dator: 3 % 1983 → 33 % 2026 och framåt
export const andel = (year) => 0.03 + 0.30 * Math.max(0, Math.min(1, (year - 1983) / 43));
export const upplast = (fit) => !!fit?.items?.oemavtal;

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const MSG = {
  klon: [$t('En IBM-kompatibel till kontoret – färdig att koppla in, tack.'), $t('Jag vill bara ha en PC som fungerar. Inget pyssel.')],
  hemdator: [$t('Barnen vill ha en hemdator till jul. Har ni en färdig?'), $t('En färdig hemdator, tack – med färgskärm!')],
  varuhus: [$t('Har ni en färdig multimediadator? Med CD-ROM!'), $t('Vi vill ha en sån där familjedator med högtalare.')],
  kontor: [$t('Tre kontorsdatorer … nej, en räcker. Färdig, tack.'), $t('Något enkelt till jobbet som funkar direkt.')],
  familj: [$t('En färdig familjedator, så vi kan surfa i kväll.'), $t('Har ni en färdig dator som klarar foton och musik?')],
  media: [$t('Jag vill ha ett mediacenter under tv:n – färdigt.'), $t('Har ni en sån där liten svart filmdator?')],
  laptop: [$t('En bärbar till skolan, tack.'), $t('Har ni laptops? Den ska med på tåget.')],
  gaming: [$t('En färdig gamingdator – jag orkar inte vänta på ett bygge!'), $t('Den där svarta med RGB i fönstret, finns den?')],
  mini: [$t('En liten dator som får plats bakom skärmen.'), $t('Har ni en mini-PC till mormor?')],
};
// en kund som vill köpa en färdig dator över disk (eller null). Det som står framme efterfrågas mer.
export function fardigOrder(game, names, products) {
  const y = game.year;
  const shown = (p) => (game.shownFree ? game.shownFree(p.id) : 0) > 0;
  // fjolårsmodeller som står kvar i montern går också (för 85 %, fardigPris) – annars blev de döda pengar (tools/balans.mjs)
  const list = products.filter((p) => p.cat === 'fardig' && p.year <= y && (p.until >= y || shown(p)));
  if (!list.length) return null;
  const w = (p) => (shown(p) ? 4 : 1) * (p.year >= y - 1 ? 1.4 : 1);
  let r = Math.random() * list.reduce((s, p) => s + w(p), 0), p = list[list.length - 1];
  for (const x of list) { r -= w(x); if (r <= 0) { p = x; break; } }
  const msg = shown(p) && Math.random() < 0.5 ? $t`Den där ${p.name} i montern – jag tar den!` : rnd(MSG[p.form] || MSG.kontor);
  return { template: 'fardig', title: p.name, name: rnd(names), msg, items: [{ cat: 'fardig', part: p.id }], year: y, product: p.id, fardig: true };
}

// Reparationsuppdrag: kunden kommer med en färdigbyggd dator där något är fel.
// Datorn börjar på bänken – man kopplar in den, startar, ser symptomet och öppnar
// sedan lådan för att hitta felet. Symptomen kommer ur samma motor som vid ett nybygge
// (desk.js evaluate), så varje fel här motsvarar ett läge den redan känner igen.
// Ingen DOM – körs även i Node (tools/repair.mjs).
import { rigFor } from './rig.js';
import { newBuild } from '../../core/build-ops.js';
import { DB } from './parts/index.js';
import { templatesFor, composeBuild } from './orders.js';
import { CAT_ORDER } from './catalog.js';
import { $t } from '../../core/i18n.js';

// kind: cable = kabeln är urdragen · act = ett handgrepp är ogjort · part = delen sitter inte i · swap = två kablar bytta
//       trasig = delen är sönder: ta ur den (den slängs) och sätt i en ny ur lagret, som kunden betalar (Felsökningsdisken, s5)
export const FAULTS = [
  { id: 'main_pwr', kind: 'cable', cable: 'main_pwr', stars: 1, name: $t('Moderkortets strömkabel sitter löst'), msgs: [$t('Den bara dog i natt.'), $t('Ingenting händer när jag trycker på knappen.'), $t('Det är helt dött. Kan det vara säkringen?')] },
  { id: 'fpanel', kind: 'cable', cable: 'fpanel', stars: 3, name: $t('Frontpanelens kabel sitter fel'), msgs: [$t('Startknappen gör ingenting – men lampan på nätagget lyser.'), $t('Min kusin "servade" den. Nu startar den inte.')] },
  { id: 'cpu_pwr', kind: 'cable', cable: 'cpu_pwr', stars: 2, name: $t('Processorns strömkabel är urdragen'), msgs: [$t('Fläktarna snurrar men skärmen är svart.'), $t('Den låter som vanligt men visar ingenting.')] },
  { id: 'gpu_pwr', kind: 'cable', cable: 'gpu_pwr', stars: 2, name: $t('Grafikkortets extra ström saknas'), msgs: [$t('Den startar men skärmen får ingen bild.'), $t('Fläktarna går och det står "no signal".')] },
  { id: 'bay_data', kind: 'cable', cable: 'bay_data', stars: 2, name: $t('Hårddiskens datakabel har lossnat'), msgs: [$t('Den hittar inte Windows längre.'), $t('Det står något om boot device på skärmen.')] },
  { id: 'bay_pwr', kind: 'cable', cable: 'bay_pwr', stars: 2, name: $t('Hårddisken har ingen ström'), msgs: [$t('Disken snurrar inte igång. Det bara står still.'), $t('Alla mina bilder! Den säger att det inte finns någon disk.')] },
  { id: 'cpu_fan', kind: 'cable', cable: 'cpu_fan', stars: 2, name: $t('Kylarens fläkt är urkopplad'), msgs: [$t('Det står FAN ERROR när den startar.'), $t('Den stänger av sig efter en stund och är jättevarm.')] },
  { id: 'jumpers', kind: 'act', act: 'jumpers', stars: 3, name: $t('Byglarna på moderkortet står fel'), msgs: [$t('Efter att grannen satte i mer minne tutar den bara.'), $t('Vi bytte processor och nu startar den inte.')] },
  { id: 'ctrl_card', kind: 'act', act: 'ctrl_card', stars: 3, name: $t('Kontrollerkortet har glappat ur'), msgs: [$t('Den funkade innan vi flyttade.'), $t('Det står controller failure.')] },
  { id: 'ram', kind: 'part', slot: 'ram', stars: 2, name: $t('Minnet sitter inte i'), msgs: [$t('Den piper och piper!'), $t('Den tutar och vägrar.'), $t('Barnen har pillat i den. Nu piper den bara.')] },
  { id: 'trasig_ram', kind: 'trasig', slot: 'ram', stars: 2, name: $t('Minnet är trasigt'), msgs: [$t('Den piper långa pip om och om igen.'), $t('Den piper och piper, och skärmen är svart. Minnet sitter i, det har jag kollat.'), $t('Den började krångla i julas och nu piper den bara.')] },
  { id: 'trasig_gpu', kind: 'trasig', slot: 'gpu', stars: 3, name: $t('Grafikkortet är trasigt'), msgs: [$t('Den piper ett långt och tre korta. Vad betyder det?'), $t('Det luktade lite bränt från baksidan, och nu får skärmen ingen bild.')] },
  { id: 'trasig_disk', kind: 'trasig', slot: 'storage', stars: 3, name: $t('Hårddisken är trasig'), msgs: [$t('Den klickar konstigt och hittar inte Windows.'), $t('Det låter som en klocka inne i datorn, tick tick tick.')] },
  { id: 'trasig_psu', kind: 'trasig', slot: 'psu', stars: 4, name: $t('Nätagget är trasigt'), msgs: [$t('Det small till under åskvädret, och sen var den död.'), $t('Allt är inkopplat men ingenting händer. Inte ens fläkten.')] },
  { id: 'p8p9', kind: 'swap', cables: ['p8', 'p9'], stars: 4, name: $t('P8 och P9 sitter omvända'), msgs: [$t('Grannen bytte nätagg – nu luktar det bränt när jag startar.'), $t('Det small till och luktade!')] },
];
export const FAULT = Object.fromEntries(FAULTS.map((f) => [f.id, f]));

// Bygger ihop hela datorn som den ska vara (alla delar, skruvar, kablar)
export function completeBuild(order) {
  const L = rigFor(order), b = newBuild();
  b.help = null;
  for (const it of order.items) {
    const part = it.part ? DB.part[it.part] : null;
    if (!part) continue;
    const slot = L.slotsFor(part).find((s) => !b.placed[s.id]);
    if (slot) b.placed[slot.id] = part;
  }
  for (const a of L.ACTIONS) b.acts.set(a.id, new Set(a.points.map((_, i) => i)));
  // kablar i några varv: vissa blir tillgängliga först när andra sitter
  for (let pass = 0; pass < 4; pass++) {
    for (const c of L.CABLES) {
      if (b.cables.has(c.id) || !L.cableReady(c, b)) continue;
      const port = c.wants.find((k) => !L.portBusy(k, b) && L.availablePorts(b).includes(k)) || c.wants.find((k) => !L.portBusy(k, b));
      if (port) b.cables.set(c.id, port);
    }
  }
  return b;
}

// vilka fel som går att lägga in i just den här datorn
export function applicableFaults(order, b) {
  const L = rigFor(order);
  return FAULTS.filter((f) => {
    // på AT-datorer styr frontpanelen bara reset, turbolampa och högtalare – ingen startknapp, inget fel
    if (f.id === 'fpanel' && L.profile === 'AT') return false;
    if (f.kind === 'cable') return b.cables.has(f.cable) && L.cableOk(b, f.cable);
    if (f.kind === 'act') return !!L.ACTION[f.act] && L.actDone(b, f.act);
    if (f.kind === 'part') return !!b.placed[f.slot];
    if (f.kind === 'swap') return f.cables.every((id) => b.cables.has(id));
    if (f.kind === 'trasig') return !!trasigSlot(b, f);
    return false;
  });
}
export function applyFault(order, b, f) {
  if (f.kind === 'cable') b.cables.delete(f.cable);
  else if (f.kind === 'act') b.acts.delete(f.act);
  else if (f.kind === 'part') delete b.placed[f.slot];
  else if (f.kind === 'trasig') { const slot = trasigSlot(b, f); if (slot) { b.trasig = slot; b.trasigPart = b.placed[slot].id; b.trasigUt = false; } }
  else if (f.kind === 'swap') { const [a, c] = f.cables, pa = b.cables.get(a), pc = b.cables.get(c); b.cables.set(a, pc); b.cables.set(c, pa); }
  return b;
}
// är felet lagat? (används av testerna – i spelet avgör bänken)
export function faultFixed(order, b, f) {
  const L = rigFor(order);
  if (f.kind === 'cable') return L.cableOk(b, f.cable);
  if (f.kind === 'act') return L.actDone(b, f.act);
  if (f.kind === 'part') return !!b.placed[f.slot];
  if (f.kind === 'swap') return f.cables.every((id) => L.cableOk(b, id));
  if (f.kind === 'trasig') return !!b.trasigUt && !!b.placed[b.trasig];
  return false;
}

// trasig del: vilken plats felet sitter på (lagringen kan sitta i hårddiskburen eller i M.2-platsen)
export function trasigSlot(b, f) {
  if (f.slot === 'storage') return b.placed.bay ? 'bay' : b.placed.m2 ? 'm2' : null;
  return b.placed[f.slot] ? f.slot : null;
}
// delar i lagret som kan ersätta den trasiga: samma sort, passar resten av datorn och samma plats i riggen
export function ersattare(game, order, b, f) {
  const slot = trasigSlot(b, f), gammal = slot && b.placed[slot];
  if (!gammal) return [];
  const others = order.items.map((it) => it.part && DB.part[it.part]).filter((p) => p && p.id !== gammal.id);
  return Object.keys(game.stock || {}).map((id) => DB.part[id]).filter((p) => p && p.cat === gammal.cat && game.stockFree(p.id) > 0
    && (p.cat !== 'gpu' || p.bus === gammal.bus)
    && (p.cat !== 'storage' || (p.iface === gammal.iface && (p.kind === 'nvme') === (gammal.kind === 'nvme')))
    && (!game.shop.fitsWith || game.shop.fitsWith(p, others, order.year || game.year)));
}

// Bygget som kunden lämnar in: färdigt, med felet inlagt, och det står på bänken
export function makeRepairBuild(order) {
  const f = FAULT[order.repair?.fault];
  const b = completeBuild(order);
  if (f) applyFault(order, b, f);
  b.phase = 'desk';
  b.desk = { plugs: {}, psuOn: false, attempts: {}, success: false };
  b.repair = true;
  return b;
}

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
// En kund med en trasig dator. year = butikens år; datorn är från något år bakåt.
export function repairOrder(game, names) {
  const year = game.year, age = Math.floor(Math.random() * 4);
  const y = Math.max(1983, year - age);
  const pool = templatesFor(y);
  if (!pool.length) return null;
  for (let tries = 0; tries < 12; tries++) {
    const t = rnd(pool), build = composeBuild(t, y);
    if (!build) continue;
    const items = build.map((p) => ({ cat: p.cat, part: p.id, own: true })).sort((a, c) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(c.cat));
    const order = { template: 'reparation', tpl: t.id, title: $t`Reparation: ${t.name}`, name: rnd(names), items, year: y, repair: { fault: null } };
    const full = completeBuild(order);
    // Verkstadsbrevet (core/karriar.js): Felsökning-nivån avgör hur svåra fel som kommer in
    const any = applicableFaults(order, full), cap = game.careerRepairCap ?? 9;
    // en trasig del kommer bara in när det finns en ny i lagret som passar (annars går den inte att laga i dag)
    const ok = any.filter((f) => f.kind !== 'trasig' || ersattare(game, order, full, f).length);
    const easy = ok.filter((f) => f.stars <= cap), cands = easy.length ? easy : ok;
    if (!cands.length) continue;
    const f = rnd(cands);
    order.repair = { fault: f.id, stars: f.stars, name: f.name };
    order.msg = rnd(f.msgs) + (age ? $t` Den är från ${y}.` : '');
    return order;
  }
  return null;
}

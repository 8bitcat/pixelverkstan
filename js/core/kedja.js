// Kedjan: filialer i staden (Carl 2026-12-13: «gör så att du kan ha en större affär»).
// Från lokal 8 (Kedjan) kan man öppna filialer. Varje filial behöver en butikschef ur personalen (en anställd på
// nivå 2 eller högre flyttar dit och lämnar huvudbutiken), drar in pengar varje månad (60 s) och ger
// dragningskraft i staden (rival.js → marknadsandel). Imperiet (lokal 9) rymmer sex filialer.
// game.filialer = [{ id, plats, chef: { name, look, role, level, stats, lon }, year, earned }]
// Ingen DOM här – körs även i Node (tools/storre-affar.mjs).
import { maxStaff } from './staff.js';
import { $t, $n, $kr } from './i18n.js';
export const PLATSER = [
  { id: 'centrum', name: $t('Centrum'), icon: '🏙️', mul: 1.15 },
  { id: 'soder', name: $t('Söder'), icon: '🌉', mul: 1.0 },
  { id: 'hamnen', name: $t('Hamnen'), icon: '⚓', mul: 0.95 },
  { id: 'norra', name: $t('Norra'), icon: '🌲', mul: 0.9 },
  { id: 'gallerian', name: $t('Gallerian'), icon: '🛍️', mul: 1.25 },
  { id: 'stationen', name: $t('Stationen'), icon: '🚉', mul: 1.1 },
  // slutspelet (core/slutspel.js): öppnar när alla sex filialerna i Imperiet har nivå 2
  { id: 'flygplatsen', name: $t('Flygplatsen'), icon: '✈️', mul: 1.3, ny: true },
  { id: 'techparken', name: $t('Tech-parken'), icon: '🔬', mul: 1.2, ny: true },
];
export const MAX_FILIALER = 8;
export const FILIAL_COST = 120000;    // 1990 års kronor (shop.fit.priceFor räknar om)
export const FILIAL_BASE = 1500;      // bruttointäkt per månad och filial, 1990 års kronor (9 000 gav sex filialer och miljoner som inte gick att använda, tools/balans.mjs)
export const PULL_PER_FILIAL = 0.35;  // dragningskraft per filial (rival.js playerPull)
export const CHEF_LEVEL = 2;

const fmt = (n) => $n(Math.round(n));
const idx = (game) => (game.shop.fit?.priceFor ? game.shop.fit.priceFor(1000, game.year) / 1000 : 1);
const r50 = (n) => Math.round(n / 50) * 50;

export const filialer = (game) => (Array.isArray(game.filialer) ? game.filialer : []);
// de nya stadsdelarna (slutspelet, game.slut.stadsdelar) ger två platser till i Imperiet
const nyaOppna = (game) => !!game.slut?.stadsdelar;
export const filialMax = (game) => { const m = game.shop.fit?.FILIAL_MAX?.[game.lokal || 1] || 0; return m >= 6 && nyaOppna(game) ? m + 2 : m; };
// filialens nivå (1–3) och vad den ger (shop.slutspel: FILIAL_NIVA_MUL / FILIAL_NIVA_PULL)
const niva = (f) => Math.max(1, Math.min(3, f?.niva | 0 || 1));
const nivaMul = (game, f, key) => game.shop.slutspel?.[key]?.[niva(f)] ?? 1;
export const filialCost = (game) => r50(FILIAL_COST * idx(game));
// anställda som kan bli butikschef (nivå 2+, inte på kurs eller mitt i ett jobb)
export const chefKandidater = (game) => (game.staff || []).filter((s) => (s.level || 1) >= CHEF_LEVEL && !s.course && !s.job);
export const ledigaPlatser = (game) => PLATSER.filter((p) => (!p.ny || nyaOppna(game)) && !filialer(game).some((f) => f.plats === p.id));

// vad filialen drar in per månad: brutto (plats, chefens förmåga, rykte) minus chefens lön
export function filialBrutto(game, f) {
  const p = PLATSER.find((x) => x.id === f.plats) || PLATSER[1];
  const c = f.chef?.stats || { bygg: 2, service: 2, salj: 2 };
  const skill = 1 + 0.06 * ((c.salj || 0) + (c.service || 0) + (c.bygg || 0) - 6) + 0.08 * ((f.chef?.level || 2) - 2);
  return r50(FILIAL_BASE * idx(game) * p.mul * skill * (1 + Math.min(20, game.rykte || 0) / 40) * nivaMul(game, f, 'FILIAL_NIVA_MUL') * (1 + (game.shop.fit?.hkVerkan?.(game.fit, 'region') || 0) / 100));
}
export const filialNetto = (game, f) => filialBrutto(game, f) - (f.chef?.lon || 0);
export const kedjaNetto = (game) => filialer(game).reduce((s, f) => s + filialNetto(game, f), 0);
export const kedjaPull = (game) => filialer(game).slice(0, MAX_FILIALER).reduce((s, f) => s + PULL_PER_FILIAL * nivaMul(game, f, 'FILIAL_NIVA_PULL'), 0);

// varför det inte går att öppna en filial just nu ('' = det går)
export function kanOppna(game) {
  const max = filialMax(game);
  if (!max) return $t`Filialer kräver ${game.shop.fit?.LOKAL_NAME?.[8] || $t('Kedjan')}`;
  if (filialer(game).length >= max) return max < 6 ? $t`Fullt: ${max} filialer. ${game.shop.fit?.LOKAL_NAME?.[9] || $t('Imperiet')} rymmer sex.` : max === 6 && game.shop.slutspel ? $t('Bygg ut alla sex filialer till nivå 2, så öppnar två nya stadsdelar.') : $t('Alla platser i staden har en filial.');
  if (!chefKandidater(game).length) return $t`Ingen i personalen kan bli butikschef (nivå ${CHEF_LEVEL} krävs, ledig)`;
  if (game.money < filialCost(game)) return $t`Kostar ${$kr(filialCost(game))}`;
  return '';
}

export function openFilial(game, staffId, platsId = null) {
  const why = kanOppna(game);
  if (why) { game.emit('toast', { text: `🏙️ ${why}.`, kind: 'bad' }); return false; }
  const s = chefKandidater(game).find((x) => x.id === staffId) || (staffId == null ? chefKandidater(game)[0] : null);
  if (!s) { game.emit('toast', { text: $t`Butikschefen måste vara på nivå ${CHEF_LEVEL} och ledig.`, kind: 'bad' }); return false; }
  const plats = ledigaPlatser(game).find((p) => p.id === platsId) || ledigaPlatser(game)[0];
  if (!plats) return false;
  const cost = filialCost(game);
  game.money -= cost; game.onSpelkop?.('filial', cost, 'staden');
  game.staff = game.staff.filter((x) => x !== s);
  const chef = { name: s.name, look: s.look, role: s.role, level: s.level || CHEF_LEVEL, stats: { ...s.stats }, lon: s.lon };
  (game.filialer ||= []).push({ id: game.nextId++, plats: plats.id, chef, year: game.year, earned: 0, niva: 1 });
  game.stats.filialer = filialer(game).length;
  game.emit('toast', { text: $t`🏙️ Filialen på ${plats.name} har öppnat! ${s.name} är butikschef.`, kind: 'good' });
  game.emit('glad', { orsak: 'filial', text: $t`Filial ${plats.name}`, n: filialer(game).length });
  game.emit('fit'); game.save(); game.emit('change');
  return true;
}
// stäng en filial: chefen kommer tillbaka till huvudbutiken om det finns plats, annars slutar hen
export function closeFilial(game, id) {
  const f = filialer(game).find((x) => x.id === id);
  if (!f) return false;
  game.filialer = filialer(game).filter((x) => x !== f);
  if ((game.staff || []).length < maxStaff(game)) game.staff.push({ id: game.nextId++, ...f.chef, energy: 100, mood: 70, xp: 0, job: null, progress: 0, course: null, jobs: 0, sales: 0, year: game.year });
  game.emit('toast', { text: $t`Filialen på ${PLATSER.find((p) => p.id === f.plats)?.name || ''} är stängd.`, kind: '' });
  game.emit('fit'); game.save(); game.emit('change');
  return true;
}

// varje månad (game.feeTick): filialerna lämnar in dagskassan, cheferna får lön
export function kedjaTick(game) {
  const list = filialer(game);
  if (!list.length) return 0;
  let net = 0;
  for (const f of list) { const n = filialNetto(game, f); f.earned = (f.earned || 0) + n; net += n; }
  game.money += net;
  if (net > 0) game.stats.earned += net;
  game.stats.filialEarned = (game.stats.filialEarned || 0) + net;
  game.emit('toast', { text: $t`🏙️ Filialerna (${list.length} st): ${net >= 0 ? '+' : '−'}${$kr(Math.abs(net))} den här månaden.`, kind: net >= 0 ? 'good' : 'bad' });
  return net;
}
// sparningen: bara giltiga filialer
export function cleanFilialer(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((f) => f && typeof f === 'object' && PLATSER.some((p) => p.id === f.plats) && f.chef && typeof f.chef === 'object')
    .slice(0, MAX_FILIALER).map((f) => ({ id: f.id | 0, plats: f.plats, year: f.year | 0, earned: +f.earned || 0, niva: Math.max(1, Math.min(3, f.niva | 0 || 1)), chef: { name: String(f.chef.name || 'Chef'), look: f.chef.look || null, role: f.chef.role || 'saljare', level: f.chef.level | 0 || 2, stats: f.chef.stats || { bygg: 2, service: 2, salj: 2 }, lon: +f.chef.lon || 0 } }));
}

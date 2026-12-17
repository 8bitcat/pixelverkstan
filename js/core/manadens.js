// 📅 Månadens händelse (apprapporten 17 dec, s3): händelser som följer kalendern i verkligheten, inte spelets år.
// Under en vecka eller två kommer specialkunder och efterfrågan ändras i alla butiker, oavsett vilket år man spelar.
// Varje händelse har också en In-App Event i App Store (app/tools/asc-event.mjs, samma id).
//   aktiva(nu)        händelserna som pågår just nu → game.kalender (main.js sätter den varje halvminut)
//   kund(o, game)     specialkundens hälsning på en beställning medan händelsen pågår (game.js spawn)
// effect har samma nycklar som spelets historiska händelser (shops/dator/events.js): game.eventMul / eventVal.
import { $t } from './i18n.js';

export const MANADENS = [
  {
    id: 'lan', fran: '2026-12-27', till: '2027-01-06', icon: '🎮', title: $t('LAN-partyt'),
    text: $t('Jullovets stora LAN-party drar igång! Kunderna vill ha speldatorer med grafikkort och betalar extra för en dator som hinner bli klar till helgen.'),
    effekt: $t('Fler speldatorer · +300 kr per bygge · fler kunder'),
    effect: { cats: { gpu: 2.2 }, hi: 1.3, bonus: 300, spawn: 1.15 },
    hej: [$t('Vi ska på LAN-partyt i helgen – jag behöver en dator som klarar de nya spelen!'), $t('Hela gänget kör LAN på jullovet. Kan du bygga en speldator åt mig?'), $t('Min gamla burk laggar. Till LAN:et måste jag ha något snabbare!')],
    kund: (o) => !!(o.items || []).some((it) => it.cat === 'gpu'),
  },
  {
    id: 'y2k', fran: '2027-01-25', till: '2027-02-07', icon: '⏰', title: $t('Y2K-paniken'),
    text: $t('Alla pratar om millenniebuggen. Folk kommer in med sina datorer och vill veta om de klarar år 2000 – felsökning lönar sig.'),
    effekt: $t('Fler trasiga datorer att laga · felsökningen ger mer'),
    effect: { repair: 0.45, diag: 1.5, spawn: 1.1 },
    hej: [$t('Klarar min dator år 2000? Kan du kolla den?'), $t('Tidningen skriver att allt slutar fungera vid nyår. Laga min dator!')],
    kund: (o) => !!(o.repair || o.consoleRepair),
  },
];

const dag = (d) => new Date(d + 'T00:00:00');
// window.__manadensDatum: bilderna och testerna låtsas att det är ett annat datum
const idag = () => (typeof window !== 'undefined' && window.__manadensDatum ? new Date(window.__manadensDatum) : new Date());
export function aktiva(nu = idag()) {
  return MANADENS.filter((m) => nu >= dag(m.fran) && nu < new Date(dag(m.till).getTime() + 864e5));
}
// specialkunden: varannan beställning som passar händelsen får händelsens hälsning
export function kund(o, game) {
  if (!o || !game?.kalender?.length) return o;
  for (const m of game.kalender) if (m.kund?.(o) && Math.random() < 0.5) { o.msg = m.hej[Math.floor(Math.random() * m.hej.length)]; o.kalender = m.id; break; }
  return o;
}
export const datumText = (m) => {
  const f = (d) => { try { return dag(d).toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short' }); } catch { return d; } };
  return `${f(m.fran)}–${f(m.till)}`;
};

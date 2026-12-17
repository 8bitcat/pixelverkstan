// Spelets ljud: kopplar ljudsystemet (core/ljud.js) till butiken, bygget, skrivbordet och konsolbänken.
// ljud.js spelar filerna i assets/audio/ (manifest.json) – finns de inte händer ingenting, och så fort AI-ljuden läggs
// där börjar de höras utan att något här ändras.
//
//   main.js setupGame()       → kopplaLjudTillSpel(game): leverans, uppackning, betalt (+ dricks), nöjd/sur kund,
//                               nytt år (fanfar + epokens musik), låst/nekad (ljud.js kopplaTillSpel) – plus dörrklockan
//   main.js loop (butiken)    → kundTick(game): ny kund i dörren
//   main.js BuildView onOp    → byggOp(view, op): kort i plats, skruv/skruvdragare, kabel, provstart → POST/felpip →
//                               bildrör och OS-start, konsolbänken: start/ok, lödkolv, skruvar, fel grepp
//   main.js show(skärm)       → skarm(namn, år): butik-/meny-/verkstadsmusik för epoken
//   Inställningarna (core/ui-app.js) styr musik och ljud via Ljud.sattMusik / sattLjud.
import * as Ljud from './ljud.js';

export { Ljud };
let kopplad = false;
let senasteKund = -1;
const kundFas = new Map();     // kund-id → fas (kund_ja när beställningen tas emot)
const jobbKlara = new Map();   // personal-id → antal klara jobb (personal_klar)
let timers = [];
const senare = (ms, fn) => { timers.push(setTimeout(fn, ms)); };
export function tystaVantande() { for (const t of timers) clearTimeout(t); timers = []; }

// en gång: klickljud på alla knappar och ljud när rutor öppnas/stängs
export function kopplaGranssnitt() {
  if (kopplad || typeof document === 'undefined') return;
  kopplad = true;
  Ljud.laddaManifest();
  Ljud.kopplaKnappar();
  const m = document.getElementById('modal');
  if (m && typeof MutationObserver !== 'undefined') {
    let oppen = !m.classList.contains('hidden');
    new MutationObserver(() => {
      const nu = !m.classList.contains('hidden');
      if (nu !== oppen) { oppen = nu; Ljud.spela(nu ? 'oppna' : 'stang', { vol: 0.8 }); }
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }
}

export function kopplaLjudTillSpel(game) {
  kopplaGranssnitt();
  Ljud.kopplaTillSpel(game);
  senasteKund = game.customers.reduce((m, c) => Math.max(m, c.id ?? -1), -1);
  game.on((typ, d) => {
    if (typ !== 'betald' || !d?.p) return;
    if (d.p.tip > 0) senare(260, () => Ljud.spela('mynt'));
    const s = d.p.stars;
    if (s >= 4) senare(500, () => Ljud.spela('nojd'));
    else if (s != null && s <= 2) senare(500, () => Ljud.spela('sur'));
  });
}

// ny kund genom dörren, beställningen mottagen och teknikern klar (anropas varje bildruta medan butiken syns, så att
// ljuden hör ihop med det som syns; billigt: jämför bara id:n och faser)
let senasteTick = 0;
export function kundTick(game) {
  const nu = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const tyst = nu - senasteTick > 600;   // butiken var dold: bara läs av läget, inga ljud för det som hände under tiden
  senasteTick = nu;
  for (const c of game.customers) {
    if (c.id == null) continue;
    const forr = kundFas.get(c.id);
    if (forr !== c.phase) {
      kundFas.set(c.id, c.phase);
      if (!tyst && c.phase === 'waiting' && (forr === 'queue' || forr === 'arriving')) Ljud.spela('kund_ja', { vol: 0.9 });
    }
    if (c.id <= senasteKund) continue;
    senasteKund = c.id;
    if (c.phase === 'arriving') Ljud.spela('dorrklocka');
  }
  if (kundFas.size > 80) for (const id of kundFas.keys()) if (!game.customers.some((c) => c.id === id)) kundFas.delete(id);
  for (const s of game.staff || []) {
    const n = s.jobs || 0, forr = jobbKlara.get(s.id);
    if (!tyst && forr != null && n > forr) Ljud.spela('personal_klar', { vol: 0.9 });
    jobbKlara.set(s.id, n);
  }
}

// skärmbyte: musiken för epoken och läget
export function skarm(namn, ar) {
  if (namn === 'shop') Ljud.musikFor(ar, 'butik');
  else if (namn === 'build') Ljud.musikFor(ar, 'verkstad');
  else if (namn === 'menu' || namn === 'lobby') { tystaVantande(); Ljud.musikFor(ar, 'meny'); }
}

// En egen handling i bygget (BuildView.op → hooks.onOp). view = byggvyn, op = operationen (redan utförd).
export function byggOp(view, op) {
  const game = view?.game, order = view?.order;
  if (!op || !game) return;
  const ar = game.year, desk = view.phase === 'desk';
  switch (op.t) {
    case 'place': Ljud.spela('kortplats'); break;
    case 'act': {
      const a = view.L?.ACTION?.[op.id];
      if (a?.icon === '🪛') Ljud.spela(ar >= 2000 || game.fit?.items?.skruvdragare ? 'skruvdragare' : 'skruv');
      else Ljud.spela('klick');
      break;
    }
    case 'remove': Ljud.spela('klick'); break;
    case 'cable': case 'plug': Ljud.spela('kabel'); break;
    case 'unplug': case 'unplugd': case 'psu': Ljud.spela('klick'); break;
    case 'err': if (!desk) Ljud.spela('last'); break;   // på skrivbordet har provstarten redan pipit
    case 'power': {
      tystaVantande();
      Ljud.spela('start');
      // provstartens förlopp (desk.js frame): svart 0,6 s → POST 2,2 s → laddar 2,4 s → skrivbordet
      senare(0, () => {
        const run = view.finale?.run, k = run?.kind;
        if (!k) return;
        const crt = ar < 2004;
        if (run.pip) for (const [ms, fart] of run.pip) senare(ms, () => Ljud.spela('post', { fart }));   // pipkod för en trasig del (desk.js PIP)
        else if (k === 'beep' || k === 'smoke') senare(650, () => Ljud.spela('felpip'));
        if (['ok', 'nomouse', 'post', 'overheat'].includes(k)) {
          if (crt) senare(600, () => Ljud.spela('bildror'));
          senare(750, () => Ljud.spela('post'));
          if (k === 'post') senare(2850, () => Ljud.spela('felpip'));
          if (k === 'ok' || k === 'nomouse') {
            senare(5250, () => Ljud.spela('os_start'));
            // mallen «internet»: webbläsaren ringer upp med 28.8-modemet (desk-screen.js internet(), MODEM_S)
            if (order?.template === 'internet') senare(5250 + 900, () => Ljud.spela('modem'));
          }
        }
      });
      break;
    }
    case 'kon': {   // konsolbänken (shops/dator/konsolrep.js applyKonOp)
      const kon = order?.build?.kon;
      if (op.a === 'test') {
        Ljud.spela('konsol_start');
        tystaVantande();
        senare(1300, () => Ljud.spela(kon?.ok ? 'konsol_ok' : 'felpip'));
      } else if (op.a === 'screw') Ljud.spela('skruv');
      else if (op.a === 'lid' || op.a === 'look') Ljud.spela('klick');
      else if (op.a === 'fix') {
        if (kon?.wrong?.includes(op.key)) Ljud.spela('last');
        else if (op.act === 'solder' || op.act === 'reflow') Ljud.spela('lodkolv');
        else if (op.act === 'replace' || op.act === 'reseat') Ljud.spela('kortplats');
        else Ljud.spela('klick');
      }
      break;
    }
    default: break;
  }
}

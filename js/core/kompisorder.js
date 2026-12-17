// 👥 Kompisbeställningar (1.1.7, rapportens s6): en kund som vill ha en dator kan skickas till en kompis butik.
// Kompisen får kunden i sin kö (med mallen byggd för sitt eget år, shops/dator/orders.js kompisOrder), bygger datorn
// och får betalt av kunden. Den som skickade får sin del – halva monteringsavgiften i sin egen butik – när datorn är
// byggd. Servern (server/src/kompisar.js /order-*) håller beställningarna mellan telefonerna.
//
//   kanSkickas(game, order)      en vanlig byggkund (inte reparation, tjänst, produkt, guide eller själv en kompiskund)
//   andel(game, tpl, stj)        vad den som skickade får (kr)
//   skicka(game, c, kompis)      → true; kunden går glad. Kastar KompisFel (kompis.js) om servern säger nej.
//   synka(game)                  körs i appen varje minut: kunder in från kompisar, klara beställningar ut (betalning)
//   koppla(game)                 lyssnar på spelet: byggd kompiskund → klar hos servern, kund som gick → klar med 0
// Inget här kastar i spelslingan: synka fångar nätfel själv.
import * as K from './kompis.js';
import { $t, $kr } from './i18n.js';

export const ANDEL = 0.5;
const NYCKEL = 'pixelverkstan_kompisorder';   // { id: { fran, tpl, kund } } – tagna kunder, ifall appen stängs
const las = () => { try { return JSON.parse(localStorage.getItem(NYCKEL) || '{}') || {}; } catch { return {}; } };
const skriv = (o) => { try { localStorage.setItem(NYCKEL, JSON.stringify(o)); } catch { /* privat läge */ } };

export function kanSkickas(game, o) {
  return !!o && !!game && !game.mirror && !!game.shop.kompisOrder && !!o.template && o.template !== 'reparation'
    && !o.product && !o.repair && !o.consoleRepair && !o.service && !o.model && !o.fardig && !o.kompis && o.tutorial === undefined;
}
export function andel(game, tpl, stj = 3) {
  const fee = game.shop.feeFor({ template: tpl, year: game.year });
  return Math.max(10, Math.round(fee * ANDEL * (stj >= 3 ? 1 : stj === 2 ? 0.8 : 0.6) / 10) * 10);
}

export async function skicka(game, c, kompis) {
  if (!c || c.phase !== 'queue' || !kanSkickas(game, c.order)) return false;
  await K.skickaOrder(kompis.pid, { tpl: c.order.template, kund: c.name, ar: game.year });
  game.stats.kompisSkickade = (game.stats.kompisSkickade || 0) + 1;
  c.phase = 'leaving'; c.mood = 'happy'; c.bubbleT = 3;   // inte förlorad: kunden går till kompisen
  game.emit('toast', { text: $t`👥 ${c.name} går till din kompis ${kompis.namn}. Du får din del när datorn är byggd.`, kind: 'good' });
  game.save(); game.emit('change');
  return true;
}

// en kompiskund in i kön (om det finns plats och guiden är klar)
function plats(game) {
  if (game.mirror || game.tutorialStep < (game.shop.tutorialCount || 0)) return false;
  return game.queue().length < game.maxQueue && game.orders.length < game.maxOrders;
}
function slappIn(game, o) {
  const order = game.shop.kompisOrder(game, o.tpl, o.kund);
  if (!order) return false;
  order.kompis = { id: o.id, fran: o.fran };
  order.msg = $t`${o.fran} skickade mig hit och sa att du bygger bäst! ${order.msg}`;
  return !!game.spawn(order);
}
const harKund = (game, id) => game.customers.some((c) => c.order?.kompis?.id === id) || game.orders.some((o) => o.kompis?.id === id);

let pagar = false;
export async function synka(game) {
  if (pagar || !game || game.mirror) return null;
  pagar = true;
  try {
    const r = await K.ordrar();
    // klara beställningar som jag skickade: betala min del
    const betalda = [];
    for (const o of r.klara) {
      if (o.stj > 0) {
        const kr = andel(game, o.tpl, o.stj);
        game.money += kr; game.stats.earned = (game.stats.earned || 0) + kr;
        game.stats.kompisKlara = (game.stats.kompisKlara || 0) + 1;
        game.emit('toast', { text: $t`👥 ${o.till} byggde datorn åt ${o.kund}: +${$kr(kr)} (din del)`, kind: 'good' });
        game.emit('kompisbetalt', { kr });
      } else game.emit('toast', { text: o.utg ? $t`👥 ${o.till} hann inte ta emot ${o.kund}.` : $t`👥 ${o.kund} gick från ${o.till} utan dator.`, kind: '' });
      betalda.push(o.id);
    }
    if (betalda.length) { game.save(); game.emit('change'); await K.hamtaOrdrar(betalda); }
    // tagna kunder som inte finns i butiken (appen stängdes): in igen, eller klara med 0 om vi inte vet vad de ville
    const lokalt = las();
    for (const id of r.tagna) {
      if (harKund(game, id)) continue;
      if (lokalt[id] && plats(game)) { if (!slappIn(game, { id, ...lokalt[id] })) { await K.orderKlar(id, 0); delete lokalt[id]; } }
      else if (!lokalt[id]) await K.orderKlar(id, 0);
    }
    for (const id of Object.keys(lokalt)) if (!r.tagna.includes(id) && !harKund(game, id)) delete lokalt[id];
    // nya kunder från kompisar
    for (const o of r.in) {
      if (!plats(game)) break;
      await K.taOrder(o.id);
      lokalt[o.id] = { fran: o.fran, tpl: o.tpl, kund: o.kund };
      if (slappIn(game, o)) game.emit('toast', { text: $t`👥 ${o.kund} kommer från din kompis ${o.fran}!`, kind: 'good' });
    }
    skriv(lokalt);
    return r;
  } catch { return null; }
  finally { pagar = false; }
}

function klar(id, stj) {
  const lokalt = las(); delete lokalt[id]; skriv(lokalt);
  K.orderKlar(id, stj).catch(() => {});
}
export function koppla(game) {
  if (!game || game.mirror) return;
  game.on((typ, data) => {
    if (typ === 'byggd' && data?.order?.kompis) klar(data.order.kompis.id, Math.max(1, data.order.payout?.stars || 1));
    if (typ === 'walkout') { const c = game.customers.find((x) => x.id === data?.id); if (c?.order?.kompis) klar(c.order.kompis.id, 0); }
  });
}

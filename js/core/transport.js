// Vilken väg samarbetsläget går (docs/APP-PLAN.md etapp 6):
//   appen  – alltid reläet på vår egen server (core/relay.js, wss://pixelverkstan.8bitcat.io)
//   webben – reläet i första hand; svarar inte servern används de publika MQTT-mäklarna som förut (core/net.js), som
//            laddas först då. En gäst som inte hittar rummet på servern provar MQTT (värden kan ha hamnat där).
// Båda klasserna har samma gränssnitt (on/host/join/send/sendTo/broadcast/drop/close/status/code), så CoopHost och
// CoopClient (core/coop.js) märker ingen skillnad. ?natet=mqtt på webben tvingar fram den gamla vägen (tester).
import { Relay, cleanCode } from './relay.js';
import { APPLAGE } from './applage.js';

export { cleanCode };
const tvingaMqtt = () => { try { return !APPLAGE && new URLSearchParams(location.search).get('natet') === 'mqtt'; } catch { return false; } };
async function mqtt() { const m = await import('./net.js'); return new m.Net(); }

// forbered(net) anropas på varje nät innan det används (lyssnare för status, CoopClient …). Ger nätet som fungerade.
export async function vardNat(forbered = () => {}) {
  if (!tvingaMqtt()) {
    const r = new Relay();
    forbered(r);
    try { await r.host(); return r; }
    catch (e) { r.close(); if (APPLAGE) throw e; }
  }
  const n = await mqtt();
  forbered(n);
  await n.host();
  return n;
}
export async function gastNat(kod, forbered = () => {}) {
  let fel = null;
  if (!tvingaMqtt()) {
    const r = new Relay();
    forbered(r);
    try { await r.join(kod); return r; }
    catch (e) { r.close(); fel = e; if (APPLAGE || e.fel === 'full') throw e; }
  }
  const n = await mqtt();
  forbered(n);
  try { await n.join(kod); return n; }
  catch (e) { n.close?.(); throw fel && fel.fel !== 'nat' ? fel : e; }
}

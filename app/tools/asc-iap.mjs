// Köpen i Computer Store Tycoon (Apple ID 6846566603) i App Store Connect via App Store Connect API (nyckeln Codemagic,
// App Manager) – kopia av mobilfabriken/app/tools/asc-iap.mjs (2026-12-13). Spelets sida av köpen: js/core/kop.js
// (SKU = io.eightbitcat.computerstoretycoon.<slut>) och 💎 Extra i js/core/ui-app.js. Nyckelfilen läses bara här för
// att signera anropen – den skrivs aldrig ut.
//   node app/tools/asc-iap.mjs lista              vad som finns: produkter, språk, pris, tillgänglighet, bild
//   node app/tools/asc-iap.mjs prispunkter        Apples prispunkter i SEK för första produkten
//   node app/tools/asc-iap.mjs versioner          köpens versioner och läge
//   node app/tools/asc-iap.mjs allt               skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
//   node app/tools/asc-iap.mjs bild <fil> [del av produkt-ID]   byt granskningsbild
//   node app/tools/asc-iap.mjs namn               namn och texter från PRODUKTER på köp som inte är godkända än
//   node app/tools/asc-iap.mjs skicka <sku-slut>  skicka ett köp som är READY_TO_SUBMIT till granskning för sig (bara
//                                                 köp efter de första – de första måste med en appversion)
// Granskningsbilderna (2208×1242 JPEG, Extra-rutan med köpet markerat) tas av app/tools/kop-bilder.mjs → app/iap/<id>.jpg.
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846566603';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const IAPMAPP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'iap');
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, path, body, forsok = 0) {
  try { return await call1(method, path, body); }
  catch (e) { if (e.status !== 429 || forsok >= 8) throw e; const v = 20 + forsok * 20; console.log(`  (429 från Apple, väntar ${v} s)`); await new Promise((r) => setTimeout(r, v * 1000)); return call(method, path, body, forsok + 1); }
}
async function call1(method, path, body) {
  const r = await fetch(path.startsWith('http') ? path : API + path, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (!r.ok) { const e = new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(path) { const out = []; let next = path; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (p) => p.catch((e) => { if (e.status === 404) return null; throw e; });

const REVIEW = 'Open "Extra" (the diamond tile on the start screen, or the diamond button in the top bar of the store). The list shows every product with its StoreKit price. Startkapital and Stort startkapital (Starting Capital / Big Starting Capital) are consumables that add in-game money to the store that is open; the amount is shown in green before purchase and follows the in-game year. Proffsverkstaden (Pro Workshop, non-consumable) unlocks the workshop tools (screwdriver, test bench, console bench, hot air) and twice as fast deliveries. Alla startår (All Starting Years, non-consumable) unlocks the starting years 1991, 1999, 2008 and 2021 (1983 is always free). Supporter (non-consumable) adds a gold store sign and gold avatar clothes. Framtidspaketet (Future Pack, non-consumable) unlocks the starting year 2027 (the Future), puts the Holo Sign in the shop window and gives three prototypes for the collection in every game. Robotpaketet (Robot Pack, non-consumable) lets you hire the build robot Skruvis T-1 from the first year (normally from 2028) and lowers the wages of all robot colleagues by 30%. Välkomstpaketet (Welcome Pack, non-consumable) adds starting cash once at the start of every game. Tidsmaskinen (Time Machine, non-consumable) doubles the experience (XP) the player earns for every computer built, repaired or sold, in every starting year and every new game; the XP shows on the result card after each customer. "Återställ köp" (Restore Purchases) in Extra and in Settings restores the non-consumables. Nothing is random, and everything in the game can be reached without buying. Purchases only exist in the iOS app, never in the web version.';
const SKU = 'io.eightbitcat.computerstoretycoon.';
const LOC = { sv: 'sv', en: 'en-US' };
// namn ≤ 30, beskrivning ≤ 45 tecken. Priser i SEK (Sverige är basland), Apple väljer närmaste prispunkt.
// bild = app/iap/<id i kop.js>.jpg
const PRODUKTER = [
  { namn: 'Startkapital liten', sku: SKU + 'startkapital.liten', typ: 'CONSUMABLE', pris: 29, bild: 'startkapital-liten', loc: {
    sv: ['Startkapital', 'Pengar rakt i kassan i din datorbutik.'], en: ['Starting Capital', 'Cash straight into your computer store.'] } },
  { namn: 'Startkapital stor', sku: SKU + 'startkapital.stor', typ: 'CONSUMABLE', pris: 99, bild: 'startkapital-stor', loc: {
    sv: ['Stort startkapital', 'Mycket pengar rakt i kassan i din butik.'], en: ['Big Starting Capital', 'A lot of cash straight into your store.'] } },
  { namn: 'Proffsverkstaden', sku: SKU + 'proffsverkstad', typ: 'NON_CONSUMABLE', pris: 39, bild: 'proffsverkstad', loc: {
    sv: ['Proffsverkstaden', 'Alla verktyg i verkstaden och snabbare bud.'], en: ['Pro Workshop', 'All workshop tools and faster deliveries.'] } },
  { namn: 'Alla startår', sku: SKU + 'allastartar', typ: 'NON_CONSUMABLE', pris: 39, bild: 'allastartar', loc: {
    sv: ['Alla startår', 'Börja 1991, 1999, 2008 eller 2021.'], en: ['All Starting Years', 'Start in 1991, 1999, 2008 or 2021.'] } },
  { namn: 'Supporter', sku: SKU + 'supporter', typ: 'NON_CONSUMABLE', pris: 49, bild: 'supporter', loc: {
    sv: ['Supporter', 'Guldskylt, guldkläder och ett stort tack.'], en: ['Supporter', 'Gold store sign, gold outfit and our thanks.'] } },
  // 1.1 Framtiden (docs/FRAMTIDEN.md, E4): priser som spelets butik, de gamla köpen ändras inte
  { namn: 'Framtidspaketet', sku: SKU + 'framtidspaket', typ: 'NON_CONSUMABLE', pris: 39, bild: 'framtidspaket', loc: {
    sv: ['Framtidspaketet', 'Starta 2027, Holoskylten och tre prototyper.'], en: ['Future Pack', 'Start in 2027, Holo Sign, three prototypes.'] } },
  { namn: 'Robotpaketet', sku: SKU + 'robotpaket', typ: 'NON_CONSUMABLE', pris: 39, bild: 'robotpaket', loc: {
    sv: ['Robotpaketet', 'Byggroboten direkt och billigare robotar.'], en: ['Robot Pack', 'Build robot from day one, cheaper robots.'] } },
  // 1.2 Utmaningarna (docs/UTMANINGAR.md, E4): 39 kr som de andra paketen
  { namn: 'Utmaningspaketet', sku: SKU + 'utmaningspaket', typ: 'NON_CONSUMABLE', pris: 39, bild: 'utmaningspaket', loc: {
    sv: ['Utmaningspaketet', 'Alla tolv utmaningar och 20 % längre tid.'], en: ['Challenge Pack', 'All twelve challenges and 20% more time.'] } },
  { namn: 'Legendpaketet', sku: SKU + 'legendpaket', typ: 'NON_CONSUMABLE', pris: 39, bild: 'legendpaket', loc: {
    sv: ['Legendpaketet', 'Alla tre legender direkt och lägre lön.'], en: ['Legend Pack', 'All three legends now, at lower wages.'] } },
  // 1.1.8 (rapporten p6): Tidsmaskinen, 39 kr som de andra paketen
  { namn: 'Tidsmaskinen', sku: SKU + 'tidsmaskin', typ: 'NON_CONSUMABLE', pris: 39, bild: 'tidsmaskin', loc: {
    sv: ['Tidsmaskinen', 'Dubbelt så mycket erfarenhet i alla startår.'], en: ['Time Machine', 'Double experience in every starting year.'] } },
  { namn: 'Välkomstpaketet', sku: SKU + 'startpaket', typ: 'NON_CONSUMABLE', pris: 29, bild: 'startpaket', loc: {
    sv: ['Välkomstpaketet', 'Startkapital i början av varje nytt spel.'], en: ['Welcome Pack', 'Starting cash at the start of every game.'] } },
];
// fler språk senare: app/iap/sprak.json = { "<App Store-locale>": { "<sku-slut>": [namn, beskrivning] } }
const IAP_SPRAK = path.join(IAPMAPP, 'sprak.json');
if (fs.existsSync(IAP_SPRAK)) {
  for (const [locale, prod] of Object.entries(JSON.parse(fs.readFileSync(IAP_SPRAK, 'utf8')))) {
    LOC[locale] = locale;
    for (const p of PRODUKTER) { const t = prod[p.sku.slice(SKU.length)]; if (t) p.loc[locale] = t; }
  }
}
for (const p of PRODUKTER) for (const [l, [n, d]] of Object.entries(p.loc)) { if (n.length > 30 || d.length > 45) throw new Error(`för lång text (${p.sku} ${l}): "${n}" ${n.length}/30, "${d}" ${d.length}/45`); }

// bara läsning: köpens versioner och deras läge (en ändring i ett godkänt köp ger en ny version att granska)
async function versioner() { for (const iap of await befintliga()) { const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]); console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state + (x.attributes.versionString ? ' ' + x.attributes.versionString : '')).join(' | ')); } }
const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
// namn: skriv namn + texter från PRODUKTER på köp som redan finns (bara de som inte är godkända än – godkända köp ändras inte)
async function namn() {
  for (const iap of await befintliga()) {
    const p = PRODUKTER.find((x) => x.sku === iap.attributes.productId);
    if (!p || iap.attributes.state === 'APPROVED') continue;
    if (iap.attributes.name !== p.namn) { await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { name: p.namn } } }); console.log(`✓ ${p.sku}: referensnamn ${p.namn}`); }
    for (const l of await alla(`/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations?limit=50`)) {
      const k = Object.entries(LOC).find(([, v]) => v === l.attributes.locale)?.[0], t = k && p.loc[k];
      if (!t || (l.attributes.name === t[0] && l.attributes.description === t[1])) continue;
      await call('PATCH', `/v1/inAppPurchaseLocalizations/${l.id}`, { data: { type: 'inAppPurchaseLocalizations', id: l.id, attributes: { name: t[0], description: t[1] } } });
      console.log(`✓ ${p.sku} ${l.attributes.locale}: ${t[0]}`);
    }
  }
}
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, namn: iap.attributes.name, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till en produkt och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = fil.split('/').pop();
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const j = await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`);
    const st = j.data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'bild') {   // node asc-iap.mjs bild <fil> [del av produkt-ID] – byter ut (misslyckad) granskningsbild
  const fil = process.argv[3], filt = process.argv[4] || '';
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
if (cmd === 'versioner') { await versioner(); }
if (cmd === 'skicka') {
  const slut = process.argv[3]; if (!slut) throw new Error('ange sku-slutet, t.ex. tidsmaskin');
  const iap = (await befintliga()).find((x) => x.attributes.productId === SKU + slut);
  if (!iap) throw new Error('köpet finns inte: ' + SKU + slut);
  if (iap.attributes.state !== 'READY_TO_SUBMIT') { console.log(`${iap.attributes.productId} står som ${iap.attributes.state} – skickas inte`); }
  else { await call('POST', '/v1/inAppPurchaseSubmissions', { data: { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } } }); console.log(`✓ inskickat: ${iap.attributes.productId}`); }
  for (const x of await befintliga()) if (x.attributes.productId === SKU + slut) console.log(await status(x));
}
if (cmd === 'namn') await namn();
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga produkter än)');
}
if (cmd === 'prispunkter') {
  const list = await befintliga();
  if (!list.length) throw new Error('ingen produkt att läsa prispunkter för');
  const pts = await alla(`/v2/inAppPurchases/${list[0].id}/pricePoints?filter[territory]=SWE&limit=200`);
  const pr = pts.map((p) => +p.attributes.customerPrice).sort((a, b) => a - b);
  console.log(`${pr.length} prispunkter i SEK för ${list[0].attributes.productId}. De under 150 kr:`, pr.filter((x) => x <= 150).join(', '));
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se asc-app.mjs pris)
  for (const P of PRODUKTER) if (!fs.existsSync(path.join(IAPMAPP, P.bild + '.jpg'))) throw new Error(`granskningsbilden app/iap/${P.bild}.jpg saknas – kör node app/tools/kop-bilder.mjs`);
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const j = await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes: { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, reviewNote: REVIEW }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
      iap = j.data; console.log(`+ skapad: ${P.sku} (${iap.id})`);
    } else if (!iap.attributes.reviewNote) {   // (det Carl redan fyllt i rörs inte)
      await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: REVIEW } } });
      console.log(`~ Review Notes: ${P.sku}`);
    }
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [l, [name, description]] of Object.entries(P.loc)) {
      const locale = LOC[l], fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: Sverige som basland, Apples prispunkt närmast vårt pris
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=SWE&limit=200`);
      const pt = pts.map((p) => ({ id: p.id, pris: +p.attributes.customerPrice })).sort((a, b) => Math.abs(a.pris - P.pris) - Math.abs(b.pris - P.pris))[0];
      if (!pt) throw new Error(`inga prispunkter för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'SWE' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris ${pt.pris} kr${pt.pris !== P.pris ? ` (närmaste Apple-pris till ${P.pris})` : ''}`);
    }
    // alla länder, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder`); }
    // granskningsbilden
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
    if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, path.join(IAPMAPP, P.bild + '.jpg').replace(/\\/g, '/')));
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
}

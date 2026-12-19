// Händelser i App Store (In-App Events) för Computer Store Tycoon via API (kopia av imperium/app/tools/asc-event.mjs, 1.1). Händelserna
// syns på produktsidan, i sökresultaten och kan lyftas av Apple på fliken Spel – på alla språk som har en text här.
// Nyckeln (Codemagic-nyckeln 94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage                  händelserna och deras läge
//   node app/tools/asc-event.mjs skapa [id]            skapa/uppdatera händelserna, texterna och tiderna (id = bara den händelsen –
//                                                      en publicerad händelse ska inte röras i onödan)
//   node app/tools/asc-event.mjs bilder <id> <mapp>    eventkortet (kort.jpg, 1920×1080) och detaljsidan (sida.jpg, 1080×1920)
//   node app/tools/asc-event.mjs skicka <id>           skicka händelsen till App Review
// Bilderna tas med app/tools/event-snap.mjs → app/store/event/<id>/<locale>/.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846566603';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

// appens språk i App Store Connect
const LOC = { sv: 'sv', en: 'en-US' };
// text per språk: [namn ≤30, kort ≤50, lång ≤120] – Apple tillåter inga emojier
export const EVENTS = {
  // 1.1 = FRAMTIDEN (docs/FRAMTIDEN.md, E5): händelsen som lanserar utbyggnaden. Länken fortsätter i butiken
  // (computerstoretycoon://spela, js/core/djuplank.js). Syns från 17 dec, pågår 18 dec–17 jan (rekommenderat: när 1.1 bör vara ute).
  framtiden: {
    ref: 'Framtiden öppnar 2027', lank: 'computerstoretycoon://spela', badge: 'MAJOR_UPDATE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-17T08:00:00Z', start: '2026-12-18T08:00:00Z', slut: '2027-01-17T08:00:00Z',
    text: {
      sv: ['Framtiden öppnar', 'Tio nya år, robotkollegor och prototyper', 'Driv butiken 2027 till 2036: AI-assistenter, holoriggar, robotar som aldrig blir trötta och tolv prototyper att samla.'],
      en: ['The Future Opens', 'Ten new years, robot colleagues and prototypes', 'Run your store from 2027 to 2036: AI assistants, holo rigs, robots that never tire and twelve prototypes to collect.'],
    },
  },
  // månadens händelse (apprapporten 17 dec, s3, js/core/manadens.js id 'lan'): jullovets LAN-party 27 dec–6 jan.
  // Bilderna: node app/tools/event-snap-lan.mjs → app/store/event/lan/<locale>/.
  lan: {
    ref: 'LAN-partyt jullovet 2026', lank: 'computerstoretycoon://spela', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'NORMAL',
    publish: '2026-12-20T08:00:00Z', start: '2026-12-27T07:00:00Z', slut: '2027-01-06T22:00:00Z',
    text: {
      sv: ['LAN-partyt', 'Speldatorer till jullovets LAN-party', 'Kunderna ska på LAN över jullovet. Bygg speldatorer med grafikkort och få 300 kr extra per bygge.'],
      en: ['The LAN Party', 'Gaming PCs for the holiday LAN party', 'Customers are off to a LAN over the holidays. Build gaming PCs and earn 300 kr extra per build.'],
    },
  },
  // 1.2 = UTMANINGARNA (docs/UTMANINGAR.md, överlämningen 19 dec steg 3): tolv utmaningar på tid, medaljer och legender.
  // Länken öppnar listan (computerstoretycoon://utmaningar, js/core/djuplank.js). Bilderna: node app/tools/event-snap-utm.mjs
  // → app/store/event/utmaningar/<locale>/. Syns så snart Apple godkänt, pågår 20 dec–19 jan (30 dagar).
  utmaningar: {
    ref: 'Utmaningarna 1.2', lank: 'computerstoretycoon://utmaningar', badge: 'CHALLENGE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-19T12:00:00Z', start: '2026-12-20T08:00:00Z', slut: '2027-01-19T08:00:00Z',
    text: {
      sv: ['Utmaningarna', 'Tolv utmaningar på tid, från 1983 till 2027', 'Nå målen innan tiden tar slut. Ju snabbare, desto fler stjärnor. Klara alla tolv och vinn Mästarpokalen.'],
      en: ['The Challenges', 'Twelve timed challenges from 1983 to 2027', 'Reach the goals before time runs out. The faster you are, the more stars. Beat all twelve to win the Master Trophy.'],
    },
  },
};
// inga emojier (Apple) och högst 31 dagar
for (const [id, E] of Object.entries(EVENTS)) {
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(E.text))) throw new Error(`${id}: emojier i texten`);
  if ((new Date(E.slut) - new Date(E.start)) / 864e5 > 31) throw new Error(`${id}: längre än 31 dagar`);
}
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
}

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [, , cmd, a1, a2] = process.argv;
if (cmd === 'lage') {
  for (const e of await finns()) {
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
    // bildernas läge per språk (COMPLETE = klar hos Apple)
    const lage = {};
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      for (const s of await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)) {
        const k = `${s.attributes.appEventAssetType} ${s.attributes.assetDeliveryState?.state}`;
        (lage[k] ||= []).push(l.attributes.locale);
      }
    }
    for (const [k, v] of Object.entries(lage)) console.log(`  ${k}: ${v.length} (${v.join(' ')})`);
  }
}
if (cmd === 'skapa') {
  // bara länderna där appen finns (Kina m.fl. är otillgängliga och ska inte få händelsen heller)
  const tillg = (await get(`/v1/apps/${APP}/appAvailabilityV2`)).data;
  const terr = (await alla(`/v2/appAvailabilities/${tillg.id}/territoryAvailabilities?limit=200&include=territory`))
    .filter((t) => t.attributes.available).map((t) => t.relationships?.territory?.data?.id).filter(Boolean);
  if (terr.length < 10) throw new Error(`för få länder (${terr.length}) – kolla tillgängligheten`);
  console.log(`länder: ${terr.length}${terr.includes('CHN') ? ' (MED Kina)' : ' (utan Kina)'}`);
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, deepLink: E.lank, badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    // ett osänt utkast som redan har händelsen (ett tidigare försök stoppades, t.ex. av MAX_IN_REVIEW_SUBMISSIONS):
    // skicka det i stället för att skapa ett nytt (annars ITEM_PART_OF_ANOTHER_SUBMISSION, 1.6 12-14)
    const utkast = (await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=50`)).filter((r) => r.attributes.state === 'READY_FOR_REVIEW');
    for (const r of utkast) {
      const items = await alla(`/v1/reviewSubmissions/${r.id}/items?include=appEvent&limit=50`);
      if (items.some((i) => i.relationships?.appEvent?.data?.id === ev.id)) {
        await call('PATCH', `/v1/reviewSubmissions/${r.id}`, { data: { type: 'reviewSubmissions', id: r.id, attributes: { submitted: true } } });
        return `inskickad (${r.id}, utkastet från förra försöket)`;
      }
    }
    const sub = await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}

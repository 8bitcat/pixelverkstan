// Game Center för Computer Store Tycoon 1.1 via App Store Connect API (bonusregel 12 + utbyggnaden E5, docs/FRAMTIDEN.md).
// Kopia av imperium/app/tools/asc-gamecenter.mjs med CST:s id:n, språk (sv + en-US) och prestationer.
// Nyckeln (94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-gamecenter.mjs forutsattning     App ID:t har GAME_CENTER? App Store-profilen har entitlementen?
//   node app/tools/asc-gamecenter.mjs lage              Game Center, topplistorna och prestationerna
//   node app/tools/asc-gamecenter.mjs skapa             slå på Game Center och skapa/uppdatera topplistor, prestationer, texter
//   node app/tools/asc-gamecenter.mjs bilder [mapp]     prestationsbilderna (<id>.png 1024×1024, standard app/store/gamecenter,
//                                                       ritade av gamecenter-bilder.py); klara hoppas över, --om byter alla
//   node app/tools/asc-gamecenter.mjs koppla <version>  Game Center på appversionen + topplistor/prestationer med i inskicket
// Id:na här och i js/core/gamecenter.js måste vara samma. Ett vendorIdentifier kan aldrig återanvändas efter att det
// tagits bort hos Apple – byt aldrig namn på dem.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846566603', BUNDLE = 'io.eightbitcat.computerstoretycoon';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, forsok = 0) {
  try { return await call1(method, p, body); }
  catch (e) { if (e.status !== 429 || forsok >= 5) throw e; await new Promise((k) => setTimeout(k, (20 + forsok * 20) * 1000)); return call(method, p, body, forsok + 1); }
}
async function call1(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); return true; } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; return false; } };

// appens språk i App Store Connect
const LOC = { sv: 'sv', en: 'en-US' };
const SPRAK = ['sv', 'en'];
const A = (id, ref, poang, sv, en) => ({ id: 'cst.ach.' + id, ref, poang, text: { sv, en } });

// ---------- prestationerna: [titel, beskrivning] (samma text före och efter) – id:na som i js/core/gamecenter.js ----------
export const PRESTATIONER = [
  A('forsta_kunden', 'Första kunden', 10, ['Första kunden', 'Hjälp din första kund i butiken.'], ['First Customer', 'Help your first customer in the store.']),
  A('kunder_100', '100 kunder', 20, ['Stamkunderna', 'Hjälp 100 kunder i samma butik.'], ['The Regulars', 'Help 100 customers in one store.']),
  A('kunder_1000', '1000 kunder', 50, ['Hela stan handlar här', 'Hjälp 1 000 kunder i samma butik.'], ['The Whole Town Shops Here', 'Help 1,000 customers in one store.']),
  A('ur_kallaren', 'Ur källaren', 10, ['Ur källaren', 'Flytta upp från Källarhålan till Gatuplan.'], ['Out of the Basement', 'Move up from the basement to street level.']),
  A('megastore', 'Megastore', 40, ['Megastore', 'Bygg ut butiken till ett megastore.'], ['Megastore', 'Grow the store into a megastore.']),
  A('imperiet', 'Imperiet', 80, ['Imperiet', 'Bygg ut butiken hela vägen till Imperiet.'], ['The Empire', 'Grow the store all the way to the Empire.']),
  A('artionde', 'Ett årtionde', 30, ['Ett helt årtionde', 'Klara alla mål i ett årtionde.'], ['A Whole Decade', 'Complete every goal of one decade.']),
  A('alla_artionden', 'Alla årtionden', 100, ['Alla årtionden', 'Klara alla sex årtionden från 80-talet till 30-talet.'], ['Every Decade', 'Complete all six decades from the 1980s to the 2030s.']),
  A('ar_2000', 'År 2000', 20, ['Millenniebuggen', 'Håll butiken öppen till år 2000.'], ['Millennium Bug', 'Keep the store open until the year 2000.']),
  A('framtiden', 'Framtiden', 30, ['In i framtiden', 'Nå år 2027 och framtidens delar.'], ['Into the Future', 'Reach 2027 and the parts of the future.']),
  A('ar_2036', 'År 2036', 80, ['Tidsmaskinens gräns', 'Håll butiken öppen till år 2036.'], ["Time Machine's Limit", 'Keep the store open until 2036.']),
  A('robot', 'Robotkollega', 30, ['Robotkollegan', 'Anställ din första robot.'], ['Robot Colleague', 'Hire your first robot.']),
  A('samlingen', 'Hela samlingen', 100, ['Framtidens samlare', 'Samla alla tolv prototyper.'], ['Collector of the Future', 'Collect all twelve prototypes.']),
  A('legend', 'Legend', 100, ['Legendarisk butik', 'Bli en legend när tiden är slut.'], ['Legendary Store', 'Become a legend when time runs out.']),
  A('miljonar', 'Miljonär', 40, ['Miljonären', 'Ha en miljon kronor i kassan.'], ['The Millionaire', 'Have a million kronor in the till.']),
  A('svit_7', 'En vecka i rad', 20, ['En vecka i rad', 'Öppna butiken sju dagar i rad.'], ['A Week in a Row', 'Open the store seven days in a row.']),
  // 1.2 Utmaningarna (docs/UTMANINGAR.md, E5)
  A('utm_forsta', 'Första utmaningen', 20, ['Första utmaningen', 'Klara din första utmaning.'], ['First Challenge', 'Beat your first challenge.']),
  A('utm_guld', 'Guldmedalj', 20, ['Guldmedaljen', 'Ta tre stjärnor på en utmaning.'], ['Gold Medal', 'Get three stars on a challenge.']),
  A('utm_alla', 'Alla utmaningar', 80, ['Mästaren', 'Klara alla tolv utmaningar.'], ['The Master', 'Beat all twelve challenges.']),
  A('utm_36', '36 stjärnor', 80, ['Alla stjärnor', 'Ta alla 36 stjärnor i Utmaningarna.'], ['Every Star', 'Get all 36 stars in the challenges.']),
  A('utm_legend', 'Legend anställd', 30, ['En legend i butiken', 'Anställ en av legenderna.'], ['A Legend on Staff', 'Hire one of the legends.']),
];

// ---------- topplistorna: [namn, ändelse (många), ändelse (en)] ----------
export const TOPPLISTOR = [
  { id: 'cst.lb.intjanat', ref: 'Mest intjänat (kr)', text: { sv: ['Mest intjänat', ' kr', ' kr'], en: ['Most Earned', ' kr', ' kr'] } },
  { id: 'cst.lb.kunder', ref: 'Flest kunder', text: { sv: ['Flest kunder', ' kunder', ' kund'], en: ['Most Customers', ' customers', ' customer'] } },
  { id: 'cst.lb.artal', ref: 'Längst i tiden (år)', text: { sv: ['Längst i tiden', undefined, undefined], en: ['Furthest in Time', undefined, undefined] } },
  { id: 'cst.lb.utmaning', ref: 'Utmaningsstjärnor', text: { sv: ['Utmaningsstjärnor', ' stjärnor', ' stjärna'], en: ['Challenge Stars', ' stars', ' star'] } },
  // 1.2 Dagens bygge (s2): tiden i hundradelar, lägst vinner, ny lista varje dygn
  { id: 'cst.lb.dagens', ref: 'Dagens bygge (tid)', attrs: { defaultFormatter: 'ELAPSED_TIME_CENTISECOND', scoreSortType: 'ASC', recurrenceStartDate: '2026-12-19T00:00:00Z', recurrenceDuration: 'PT24H', recurrenceRule: 'FREQ=DAILY;INTERVAL=1' }, text: { sv: ['Dagens bygge'], en: ['Daily Build'] } },
];

// de 13 andra språken (1.2): app/store/gamecenter-sprak.json = { "<App Store-locale>": { "<id>": [titel, beskrivning] eller [namn, ändelse, ändelse en] } }
{
  const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'gamecenter-sprak.json');
  if (fs.existsSync(f)) {
    for (const [locale, texter] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) {
      LOC[locale] = locale;
      for (const p of [...PRESTATIONER, ...TOPPLISTOR]) if (texter[p.id]) p.text[locale] = texter[p.id];
    }
  }
}
// kontroller: alla språk, inga emojier, högst 100 poäng var och 1000 totalt
{
  let summa = 0;
  for (const p of [...PRESTATIONER, ...TOPPLISTOR]) {
    for (const l of SPRAK) if (!p.text[l]) throw new Error(`${p.id}: saknar ${l}`);
    if (/\p{Extended_Pictographic}/u.test(JSON.stringify(p.text))) throw new Error(`${p.id}: emojier`);
    for (const [l, [t]] of Object.entries(p.text)) if ([...t].length > 30) throw new Error(`${p.id} ${l}: titeln är ${[...t].length} tecken`);
    if (p.poang) { if (p.poang > 100) throw new Error(`${p.id}: över 100 poäng`); summa += p.poang; }
  }
  if (summa > 1000) throw new Error(`prestationerna har ${summa} poäng (högst 1000)`);
}
const texterPa = (p) => Object.entries(LOC).map(([k, locale]) => [locale, p.text[k === 'mx' ? 'es' : k]]).filter(([, t]) => t);

async function detalj() {
  try { return (await get(`/v1/apps/${APP}/gameCenterDetail`)).data; } catch (e) { if (e.status === 404) return null; throw e; }
}

const OM = process.argv.includes('--om');
const [, , cmd, a1] = process.argv.filter((x) => x !== '--om');

if (cmd === 'forutsattning') {
  const bid = (await get(`/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=5`)).data.find((b) => b.attributes.identifier === BUNDLE);
  const caps = await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`);
  console.log('förmågor på App ID:', caps.map((c) => c.attributes.capabilityType).join(', '));
  if (!caps.some((c) => c.attributes.capabilityType === 'GAME_CENTER')) {
    await steg('GAME_CENTER på App ID:t', async () => {
      await call('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'GAME_CENTER' }, relationships: { bundleId: rel('bundleIds', bid.id) } } });
      return 'påslagen';
    });
  }
  for (const p of await alla(`/v1/bundleIds/${bid.id}/profiles?limit=50`)) {
    if (p.attributes.profileType !== 'IOS_APP_STORE') continue;
    const inn = Buffer.from(p.attributes.profileContent, 'base64').toString('latin1');
    console.log(`profil ${p.attributes.name} ${p.attributes.profileState}: game-center ${inn.includes('com.apple.developer.game-center') ? 'JA' : 'NEJ'}, aps ${inn.includes('aps-environment') ? 'JA' : 'NEJ'}`);
  }
}

if (cmd === 'lage') {
  const d = await detalj();
  if (!d) { console.log('Game Center är inte påslaget för appen'); process.exit(0); }
  console.log('gameCenterDetail', d.id, JSON.stringify(d.attributes));
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`)) console.log(' topplista', x.attributes.vendorIdentifier, x.id, x.attributes.referenceName);
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`)) {
    const lok = await alla(`/v1/gameCenterAchievements/${x.id}/localizations?limit=50`);
    let bilder = 0;
    for (const l of lok) { try { const b = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data; if (b?.attributes?.assetDeliveryState?.state === 'COMPLETE') bilder++; } catch { /* ingen */ } }
    console.log(' prestation', x.attributes.vendorIdentifier, x.id, `${x.attributes.points}p`, `${lok.length} språk, ${bilder} bilder klara`);
  }
}

if (cmd === 'skapa') {
  let d = await detalj();
  if (!d) {
    await steg('Game Center på appen', async () => {
      d = (await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', APP) } } })).data;
      return d.id;
    });
  }
  if (!d) throw new Error('inget gameCenterDetail');
  const harLb = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`);
  // GC_BARA=cst.lb.dagens,… begränsar skapa till de id:na (annars tar en körning ~10 min)
  const BARA = process.env.GC_BARA ? new Set(process.env.GC_BARA.split(',')) : null;
  for (const t of TOPPLISTOR) {
    if (BARA && !BARA.has(t.id)) continue;
    let lb = harLb.find((x) => x.attributes.vendorIdentifier === t.id);
    const attrs = { referenceName: t.ref, defaultFormatter: 'INTEGER', submissionType: 'BEST_SCORE', scoreSortType: 'DESC', ...t.attrs };
    await steg(`topplista ${t.id}`, async () => {
      if (lb) { await call('PATCH', `/v1/gameCenterLeaderboards/${lb.id}`, { data: { type: 'gameCenterLeaderboards', id: lb.id, attributes: { referenceName: t.ref } } }); return 'finns'; }
      lb = (await call('POST', '/v1/gameCenterLeaderboards', { data: { type: 'gameCenterLeaderboards', attributes: { ...attrs, vendorIdentifier: t.id }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${lb.id}`;
    });
    if (!lb) continue;
    const lok = await alla(`/v1/gameCenterLeaderboards/${lb.id}/localizations?limit=50`);
    for (const [locale, [name, formatterSuffix, formatterSuffixSingular]] of texterPa(t)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${t.id} ${locale}`, async () => {
        const at = { name, formatterSuffix, formatterSuffixSingular };
        if (f) { await call('PATCH', `/v1/gameCenterLeaderboardLocalizations/${f.id}`, { data: { type: 'gameCenterLeaderboardLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale, ...at }, relationships: { gameCenterLeaderboard: rel('gameCenterLeaderboards', lb.id) } } });
        return 'ny';
      });
    }
  }
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  for (const p of PRESTATIONER) {
    if (BARA && !BARA.has(p.id)) continue;
    let a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    await steg(`prestation ${p.id}`, async () => {
      if (a) { await call('PATCH', `/v1/gameCenterAchievements/${a.id}`, { data: { type: 'gameCenterAchievements', id: a.id, attributes: { referenceName: p.ref, points: p.poang, showBeforeEarned: true, repeatable: false } } }); return 'finns'; }
      a = (await call('POST', '/v1/gameCenterAchievements', { data: { type: 'gameCenterAchievements', attributes: { referenceName: p.ref, vendorIdentifier: p.id, points: p.poang, showBeforeEarned: true, repeatable: false }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${a.id}`;
    });
    if (!a) continue;
    const lok = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`);
    for (const [locale, [name, besk]] of texterPa(p)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${p.id} ${locale}`, async () => {
        const at = { name, beforeEarnedDescription: besk, afterEarnedDescription: besk };
        if (f) { await call('PATCH', `/v1/gameCenterAchievementLocalizations/${f.id}`, { data: { type: 'gameCenterAchievementLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations', attributes: { locale, ...at }, relationships: { gameCenterAchievement: rel('gameCenterAchievements', a.id) } } });
        return 'ny';
      });
    }
  }
}

if (cmd === 'bilder') {
  const mapp = a1 || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'gamecenter');
  const d = await detalj();
  if (!d) throw new Error('Game Center är inte påslaget – kör skapa först');
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  // GC_DEL=1/3: bara var tredje prestation, så att uppladdningen kan köras i tre delar samtidigt
  const [del, delar] = (process.env.GC_DEL || '1/1').split('/').map(Number);
  for (const [nr, p] of PRESTATIONER.entries()) {
    if (nr % delar !== del - 1) continue;
    const a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    const fil = path.join(mapp, p.id.split('.').pop() + '.png');
    if (!a || !fs.existsSync(fil)) { console.log(`✗ ${p.id}: ${a ? 'bild saknas ' + fil : 'prestationen finns inte'}`); process.exitCode = 1; continue; }
    const buf = fs.readFileSync(fil);
    for (const l of await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`)) {
      await steg(`  ${p.id} ${l.attributes.locale}`, async () => {
        try {
          const g = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data;
          // en bild som redan är klar hos Apple byts bara med --om (så att en avbruten körning kan fortsätta)
          // --om hoppar över bilder som redan är den nya filen (samma storlek), så även den kan fortsätta efter ett avbrott
          if (g && (!OM || g.attributes?.fileSize === buf.length) && ['COMPLETE', 'UPLOAD_COMPLETE'].includes(g.attributes?.assetDeliveryState?.state)) return 'finns redan';
          if (g) await call('DELETE', `/v1/gameCenterAchievementImages/${g.id}`);
        } catch (e) { if (e.status !== 404) throw e; }
        const res = (await call('POST', '/v1/gameCenterAchievementImages', { data: { type: 'gameCenterAchievementImages', attributes: { fileName: path.basename(fil), fileSize: buf.length }, relationships: { gameCenterAchievementLocalization: rel('gameCenterAchievementLocalizations', l.id) } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/gameCenterAchievementImages/${res.id}`, { data: { type: 'gameCenterAchievementImages', id: res.id, attributes: { uploaded: true } } });
        return path.basename(fil);
      });
    }
  }
}

if (cmd === 'koppla') {
  // Game Center på appversionen; nya topplistor och prestationer följer med versionen in till App Review
  if (!a1) throw new Error('ange versionen, t.ex. 1.5');
  const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[versionString]=${a1}&filter[platform]=IOS&limit=5`)).data[0];
  if (!v) throw new Error(`ingen appversion ${a1}`);
  let gv = null;
  try { gv = (await get(`/v1/appStoreVersions/${v.id}/gameCenterAppVersion`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!gv) {
    await steg(`Game Center på version ${a1}`, async () => {
      gv = (await call('POST', '/v1/gameCenterAppVersions', { data: { type: 'gameCenterAppVersions', relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } })).data;
      return gv.id;
    });
  } else console.log(`✓ Game Center finns redan på version ${a1} (${gv.id})`);
  const d = await detalj();
  for (const [typ, lista, relTyp] of [['gameCenterLeaderboards', TOPPLISTOR, 'gameCenterLeaderboard'], ['gameCenterAchievements', PRESTATIONER, 'gameCenterAchievement']]) {
    const finns = await alla(`/v1/gameCenterDetails/${d.id}/${typ}?limit=200`);
    const slapptyp = relTyp + 'Releases';
    const slappta = new Set();
    try { for (const r of await alla(`/v1/gameCenterDetails/${d.id}/${typ === 'gameCenterLeaderboards' ? 'leaderboardReleases' : 'achievementReleases'}?limit=200&include=${relTyp}`)) slappta.add(r.relationships?.[relTyp]?.data?.id); } catch { /* inga än */ }
    for (const x of lista) {
      const o = finns.find((f) => f.attributes.vendorIdentifier === x.id);
      if (!o) { console.log(`✗ ${x.id} finns inte – kör skapa`); process.exitCode = 1; continue; }
      if (slappta.has(o.id)) { console.log(`✓ ${x.id} redan med`); continue; }
      await steg(`${x.id} med i inskicket`, async () => {
        await call('POST', `/v1/${slapptyp}`, { data: { type: slapptyp, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id), [relTyp]: rel(typ, o.id) } } });
        return 'ok';
      });
    }
  }
}

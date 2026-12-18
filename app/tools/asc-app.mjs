// Computer Store Tycoon (Pixelverkstan som iOS-app, Apple ID 6846566603, io.eightbitcat.computerstoretycoon) i App Store
// Connect via App Store Connect API (nyckeln "Codemagic", App Manager). Kopia av mobilfabriken/app/tools/asc-app.mjs
// (2026-12-13) + `film` från Elprisprognos. Texterna läses ur app/appstore-en.md (en-US, huvudspråk) och app/appstore.md
// (sv) – kodblocken under de fetstilta rubrikerna – så de filerna är källan. Nyckelfilen läses bara här och skrivs aldrig ut.
//   node app/tools/asc-app.mjs koll        appen, språk, kategorier, åldersgräns, version, bygge, bilder, granskning, pris, länder
//   node app/tools/asc-app.mjs info        kategorier (Games → Simulation, Strategy), innehållsrättigheter, åldersgräns 4+,
//                                          namn/undertitel/integritets-URL per språk
//   node app/tools/asc-app.mjs version     1.0: copyright, AFTER_APPROVAL, beskrivning, nyckelord, kampanjtext, support-/marknads-URL
//   node app/tools/asc-app.mjs bilder [--om]  skärmbilderna ur app/store/skarmbilder/<en|sv>/ (iphone-N.png 2622×1206,
//                                          ipad-N.png 2752×2064) → APP_IPHONE_61 / APP_IPAD_PRO_3GEN_129
//   node app/tools/asc-app.mjs granskning  App Review: kontakt (kopieras från Pixelcity) + Notes (1–6 enligt APPSTORE-AUTOMATION.md)
//   node app/tools/asc-app.mjs film <fil>  skärminspelningen från en riktig iPhone som bilaga till App Review
//   node app/tools/asc-app.mjs pris        gratis (basland Sverige), alla länder utom Kina, nya länder automatiskt
//   node app/tools/asc-app.mjs push        Push Notifications på App ID:t (bundleIdCapabilities)
//   node app/tools/asc-app.mjs bygge       koppla senaste VALID-bygget till versionen
//   node app/tools/asc-app.mjs skicka      Add for Review (version + köpen i samma inskick) – BARA på Carls uttryckliga ja
//   node app/tools/asc-app.mjs avbryt      dra tillbaka inskicket som väntar (WAITING_FOR_REVIEW) för att byta bygge
//   node app/tools/asc-app.mjs nyversion --version 1.1
//   node app/tools/asc-app.mjs promo       bara kampanjtexten (Promotional Text) på versionen som säljs och den som fylls i –
//                                          den går att byta när som helst utan granskning
// App Privacy: app/tools/apple-privacy.rb satt + stats-server/tools/privacy-statistik.rb (Apple ID-sessionen, inget API).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const PIXELCITY = '6818844405';
const APPLE_ID = '6846566603';
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const BUNDLE = opt('bundle', 'io.eightbitcat.computerstoretycoon');
const cmd = args.find((a) => !a.startsWith('--') && a !== opt('bundle', '') && a !== opt('version', '')) || 'koll';

const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
// iat backdateras 60 s: datorns klocka gick före Apples och tokens med iat = nu fick 401 (2026-12-08)
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });
const rel = (type, id) => ({ data: { type, id } });

// ---------- texterna: app/appstore-en.md (en-US, huvudspråk) och app/appstore.md (sv) ----------
function lasTexter(fil) {
  const MD = fs.readFileSync(path.join(APP, fil), 'utf8').replace(/\r\n/g, '\n');   // git på Windows kan ge CRLF
  const block = (rubrik, maste = true) => { const m = MD.match(new RegExp(`\\*\\*${rubrik}\\*\\*[^\\n]*\\n\`\`\`\\n([\\s\\S]*?)\\n\`\`\``)); if (!m && maste) throw new Error(`hittar inte kodblocket efter **${rubrik}** i ${fil}`); return m ? m[1].trim() : null; };
  return {
    namn: block('Name', false), undertitel: block('Subtitle'),
    promo: block('Promotional Text'), beskrivning: block('Description'), nyckelord: block('Keywords'), nytt: block("What's New", false),
    support: block('Support URL', false), marknad: block('Marketing URL', false), noter: block('Notes', false), copyright: block('Copyright', false),
    locale: (MD.match(/^Locale:\s*(\S+)/m) || [])[1], id: fil === 'appstore.md' ? 'sv' : fil.slice(9, -3),
  };
}
// en-US (huvudspråk) och sv, sedan de 13 andra språken (1.2): app/appstore-<id>.md med raden «Locale: xx» (som Imperium)
const SPRAK = { 'en-US': lasTexter('appstore-en.md'), sv: lasTexter('appstore.md') };
for (const f of fs.readdirSync(APP).filter((f) => /^appstore-[a-z]{2}\.md$/.test(f) && f !== 'appstore-en.md').sort()) {
  const T = lasTexter(f);
  if (!T.locale) throw new Error(`${f} saknar raden «Locale: xx»`);
  SPRAK[T.locale] = T;
}
for (const T of Object.values(SPRAK)) { T.namn ||= SPRAK['en-US'].namn; T.support ||= SPRAK['en-US'].support; T.marknad ||= SPRAK['en-US'].marknad; }
// skärmbilderna per App Store-språk: app/store/skarmbilder/<mapp>/
// språk utan egen mapp får inga egna bilder – App Store visar då huvudspråkets
const BILDSPRAK = { 'en-US': 'en', sv: 'sv' };
for (const [loc, T] of Object.entries(SPRAK)) if (!BILDSPRAK[loc] && fs.existsSync(path.join(APP, 'store', 'skarmbilder', T.id))) BILDSPRAK[loc] = T.id;
const TEXT = { integritet: 'https://8bitcat.github.io/pixelverkstan/integritet.html', copyright: SPRAK['en-US'].copyright || '2026 8bitcat Productions', noter: SPRAK['en-US'].noter };
const granser = [['namn', 30], ['undertitel', 30], ['promo', 170], ['beskrivning', 4000], ['nyckelord', 100], ['noter', 4000], ['nytt', 4000]];
for (const [loc, T] of Object.entries(SPRAK)) for (const [k, max] of granser) if (T[k] && T[k].length > max) throw new Error(`${loc} ${k} är ${T[k].length} tecken (högst ${max})`);
if (!TEXT.noter) throw new Error('**Notes** saknas i app/appstore-en.md');
// exakt språk först; samma språk i en annan variant bara om den varianten inte har en egen fil (es-MX får aldrig es-ES:s rad)
const lokal = (lista, loc) => lista.find((l) => l.attributes.locale === loc) || lista.find((l) => l.attributes.locale.split('-')[0] === loc.split('-')[0] && !SPRAK[l.attributes.locale]);

// ---------- appen, info, version ----------
async function appen() {
  const j = await call('GET', `/v1/apps?filter[bundleId]=${BUNDLE}`);
  const a = (j.data || []).find((d) => d.attributes.bundleId === BUNDLE);
  if (!a) throw new Error(`Ingen app med bundle-id ${BUNDLE} i App Store Connect (väntat Apple ID ${APPLE_ID})`);
  return a;
}
async function infoAv(app) {
  const infos = await alla(`/v1/apps/${app.id}/appInfos?limit=10`);
  return infos.find((i) => /PREPARE_FOR_SUBMISSION|DEVELOPER_REJECTED|REJECTED|WAITING|READY_FOR_REVIEW/.test(i.attributes.state || i.attributes.appStoreState || '')) || infos[0];
}
async function versionAv(app) {
  const vs = await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`);
  const v = vs.find((x) => /PREPARE_FOR_SUBMISSION|DEVELOPER_REJECTED|REJECTED|WAITING_FOR_REVIEW|READY_FOR_REVIEW|IN_REVIEW/.test(x.attributes.appStoreState || x.attributes.appVersionState || ''));
  if (!v) throw new Error('ingen iOS-version att fylla i (nyversion --version X.Y)');
  return v;
}

// ---------- kommandon ----------
async function koll() {
  const app = await appen();
  console.log(`App: ${app.attributes.name} (${app.id}) ${app.attributes.bundleId} sku=${app.attributes.sku} språk=${app.attributes.primaryLocale} rättigheter=${app.attributes.contentRightsDeclaration}`);
  for (const i of await alla(`/v1/apps/${app.id}/appInfos?limit=10`)) {
    const inc = await call('GET', `/v1/appInfos/${i.id}?include=primaryCategory,primarySubcategoryOne,primarySubcategoryTwo,ageRatingDeclaration`);
    const kat = (inc.included || []).filter((x) => x.type === 'appCategories').map((x) => x.id).join(' ');
    console.log(`  appInfo ${i.attributes.state || i.attributes.appStoreState}  kategorier: ${kat || 'inga'}  åldersgräns: ${i.attributes.appStoreAgeRating || '?'}`);
    const ald = (inc.included || []).find((x) => x.type === 'ageRatingDeclarations');
    if (ald) { const tomma = Object.entries(ald.attributes).filter(([k, v]) => v === null && !/Override|kidsAgeBand|ageRatingOverride|developerAgeRatingInfoUrl/.test(k)).map(([k]) => k); console.log(`    åldersfrågor: ${Object.keys(ald.attributes).length} fält, obesvarade: ${tomma.join(', ') || 'inga'}`); }
    for (const l of await alla(`/v1/appInfos/${i.id}/appInfoLocalizations`)) console.log(`    ${l.attributes.locale}: "${l.attributes.name}" / "${l.attributes.subtitle || ''}" ${l.attributes.privacyPolicyUrl || '(ingen integritets-URL)'}`);
  }
  for (const v of await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)) {
    console.log(`  version ${v.attributes.versionString} ${v.attributes.appStoreState || v.attributes.appVersionState} release=${v.attributes.releaseType} © ${v.attributes.copyright || '–'}`);
    const b = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/build`));
    console.log(`    bygge: ${b?.data ? b.data.attributes.version + ' ' + b.data.attributes.processingState : 'SAKNAS'}`);
    for (const l of await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)) {
      const sets = await alla(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets`);
      const bilder = [];
      for (const s of sets) bilder.push(`${s.attributes.screenshotDisplayType}=${(await alla(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).length}`);
      console.log(`    ${l.attributes.locale}: beskrivning ${(l.attributes.description || '').length} tecken, promo ${(l.attributes.promotionalText || '').length}, nyckelord ${(l.attributes.keywords || '').length} tecken, support ${l.attributes.supportUrl || 'SAKNAS'}, bilder ${bilder.join(' ') || 'SAKNAS'}`);
    }
    const rd = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`));
    let film = 'SAKNAS';
    if (rd?.data) { const bil = await alla(`/v1/appStoreReviewDetails/${rd.data.id}/appStoreReviewAttachments`); if (bil.length) film = bil.map((x) => `${x.attributes.fileName} ${x.attributes.assetDeliveryState?.state || ''}`).join(', '); }
    console.log(`    granskning: ${rd?.data ? `${rd.data.attributes.contactFirstName} ${rd.data.attributes.contactLastName} ${rd.data.attributes.contactEmail} tel ${rd.data.attributes.contactPhone ? 'ja' : 'saknas'} noter ${(rd.data.attributes.notes || '').length} tecken, film ${film}` : 'SAKNAS'}`);
  }
  const ps = await tyst404(call('GET', `/v1/appPriceSchedules/${app.id}/manualPrices?include=appPricePoint`));
  console.log(`  pris: ${ps?.data?.length ? (ps.included || []).map((p) => p.attributes.customerPrice).join(', ') : 'inget prisschema'}`);
  const av = await tyst404(call('GET', `/v2/appAvailabilities/${app.id}/territoryAvailabilities?include=territory&limit=200`));
  if (av?.data) {
    const alla_ = [...av.data]; let next = av.links?.next;
    while (next) { const j = await call('GET', next); alla_.push(...(j.data || [])); next = j.links?.next; }
    const chn = alla_.find((t) => t.relationships?.territory?.data?.id === 'CHN');
    console.log(`  länder: ${alla_.filter((t) => t.attributes.available).length} av ${alla_.length} (Kina ${chn ? (chn.attributes.available ? 'TILLGÄNGLIG' : 'otillgänglig') : '?'})`);
    const swe = alla_.find((t) => t.relationships?.territory?.data?.id === 'SWE');
    if (swe) console.log(`  Sverige: ${swe.attributes.contentStatuses?.join(',') || ''} available=${swe.attributes.available}`);
  } else console.log('  länder: ingen tillgänglighet satt');
  const bid = (await call('GET', `/v1/bundleIds?filter[identifier]=${BUNDLE}`)).data.find((d) => d.attributes.identifier === BUNDLE);
  if (bid) console.log(`  App ID: förmågor ${(await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`)).map((c) => c.attributes.capabilityType).join(', ') || 'inga'}`);
  const iap = await alla(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`);
  console.log(`  köp: ${iap.map((x) => `${x.attributes.productId.replace(BUNDLE + '.', '')}=${x.attributes.state}`).join(', ') || 'inga'}`);
  const builds = await alla(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`);
  console.log(`  byggen i ASC: ${builds.map((b) => `${b.attributes.version} ${b.attributes.processingState} ${b.attributes.uploadedDate?.slice(0, 16)}`).join(' | ') || 'inga'}`);
}

async function info() {
  const app = await appen(), i = await infoAv(app);
  // Parodinamn på alla märken i appen (js/shops/dator/parodi.js), ingen licensierad grafik eller musik
  await call('PATCH', `/v1/apps/${app.id}`, { data: { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' } } });
  console.log('✓ innehållsrättigheter: inget tredjepartsinnehåll');
  await call('PATCH', `/v1/appInfos/${i.id}`, { data: { type: 'appInfos', id: i.id, relationships: { primaryCategory: rel('appCategories', 'GAMES'), primarySubcategoryOne: rel('appCategories', 'GAMES_SIMULATION'), primarySubcategoryTwo: rel('appCategories', 'GAMES_STRATEGY') } } });
  console.log('✓ kategori: Games → Simulation, Strategy');
  const lok = await alla(`/v1/appInfos/${i.id}/appInfoLocalizations`);
  for (const [loc, T] of Object.entries(SPRAK)) {
    const finns = lokal(lok, loc);
    const attr = { name: T.namn, subtitle: T.undertitel, privacyPolicyUrl: TEXT.integritet };
    if (finns) await call('PATCH', `/v1/appInfoLocalizations/${finns.id}`, { data: { type: 'appInfoLocalizations', id: finns.id, attributes: attr } });
    else await call('POST', '/v1/appInfoLocalizations', { data: { type: 'appInfoLocalizations', attributes: { locale: loc, ...attr }, relationships: { appInfo: rel('appInfos', i.id) } } });
    console.log(`✓ ${loc}: "${T.namn}" / "${T.undertitel}", integritets-URL`);
  }
  // åldersgräns: varje fält uttryckligen (en ny app har null överallt). Ja/nej → false, grader → NONE ⇒ 4+.
  // Spelet: ingen reklam, inget våld, inga hasardspel, inga lådor med slump (köpen ger alltid samma sak), ingen fri
  // webbläsare. Samarbetsläget har sedan 2026-12-13 bara snabbfraser (core/snabbfraser.js: färdiga fraser + pixelemojis,
  // ingen fritext, bara en nyckel går över nätet) mellan spelarna i samma rum, plus blockering. Det är fortfarande ett sätt
  // för spelarna att kommunicera med varandra, så messagingAndChat = true står kvar (det ärliga svaret; Pixelcity har
  // samma svar och är 4+). userGeneratedContent = false: inget fritt innehåll delas – namnen filtreras (namnfilter.js).
  const ald = await call('GET', `/v1/appInfos/${i.id}/ageRatingDeclaration`);
  const a = ald.data.attributes, ny = {};
  const JANEJ = ['messagingAndChat', 'gambling', 'parentalControls', 'advertising', 'healthOrWellnessTopics', 'unrestrictedWebAccess', 'lootBox', 'socialMedia', 'ageAssurance', 'userGeneratedContent', 'socialMediaAgeRestricted'];
  const GRAD = ['sexualContentGraphicAndNudity', 'horrorOrFearThemes', 'violenceRealisticProlongedGraphicOrSadistic', 'matureOrSuggestiveThemes', 'violenceCartoonOrFantasy', 'medicalOrTreatmentInformation', 'alcoholTobaccoOrDrugUseOrReferences', 'gamblingSimulated', 'violenceRealistic', 'profanityOrCrudeHumor', 'contests', 'gunsOrOtherWeapons', 'sexualContentOrNudity'];
  for (const k of JANEJ) ny[k] = false;
  for (const k of GRAD) ny[k] = 'NONE';
  for (const [k, v] of Object.entries(a)) {
    if (k in ny || ['kidsAgeBand', 'ageRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverride', 'developerAgeRatingInfoUrl'].includes(k)) continue;
    if (typeof v === 'boolean') ny[k] = false; else if (typeof v === 'string' && /^(NONE|INFREQUENT_OR_MILD|FREQUENT_OR_INTENSE|INFREQUENT_MILD|FREQUENT_INTENSE)$/.test(v)) ny[k] = 'NONE';
  }
  ny.messagingAndChat = true;   // snabbfraserna i samarbetsläget (se ovan) – Pixelcity har samma svar och är 4+
  // nya frågor 2026 (null även på godkända appar): ingen dejting, ingen delad position. Vägrar Apple dem: utan dem.
  const nya = { datingAndRelationships: false, sharedLocation: false };
  try {
    try { await call('PATCH', `/v1/ageRatingDeclarations/${ald.data.id}`, { data: { type: 'ageRatingDeclarations', id: ald.data.id, attributes: { ...ny, ...nya } } }); }
    catch (e) { console.log(`- de nya fälten (${Object.keys(nya).join(', ')}) gick inte: ${e.message.slice(0, 200)}`); await call('PATCH', `/v1/ageRatingDeclarations/${ald.data.id}`, { data: { type: 'ageRatingDeclarations', id: ald.data.id, attributes: ny } }); }
    const efter = (await call('GET', `/v1/appInfos/${i.id}`)).data.attributes;
    console.log(`✓ åldersfrågor: ${Object.keys(ny).length} fält besvarade (allt nej/inget utom Messaging and Chat = ja) → ${efter.appStoreAgeRating || '?'}`);
  } catch (e) { console.log('✗ åldersgränsen gick inte att sätta:', e.message.slice(0, 400)); }
}

async function version() {
  const app = await appen(), v = await versionAv(app);
  // AFTER_APPROVAL: Carl 2026-12-11 «alltid gå ut efter godkännande» (APPSTORE-AUTOMATION.md) – sätt aldrig MANUAL
  await call('PATCH', `/v1/appStoreVersions/${v.id}`, { data: { type: 'appStoreVersions', id: v.id, attributes: { copyright: TEXT.copyright, releaseType: 'AFTER_APPROVAL' } } });
  console.log(`✓ ${v.attributes.versionString}: copyright «${TEXT.copyright}», släpps när den är godkänd`);
  const lok = await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`);
  for (const [loc, T] of Object.entries(SPRAK)) {
    const finns = lokal(lok, loc);
    const attr = { description: T.beskrivning, keywords: T.nyckelord, promotionalText: T.promo, supportUrl: T.support, marketingUrl: T.marknad };
    if (T.nytt && v.attributes.versionString !== '1.0') attr.whatsNew = T.nytt;   // finns inte på första versionen
    if (finns) await call('PATCH', `/v1/appStoreVersionLocalizations/${finns.id}`, { data: { type: 'appStoreVersionLocalizations', id: finns.id, attributes: attr } });
    else await call('POST', '/v1/appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale: loc, ...attr }, relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } });
    console.log(`✓ ${loc}: beskrivning (${T.beskrivning.length}), nyckelord (${T.nyckelord.length}), promo (${T.promo.length})${attr.whatsNew ? `, nytt (${attr.whatsNew.length})` : ''}`);
  }
}

// ---------- skärmbilder ----------
const BILDSET = [
  { typ: 'APP_IPHONE_61', prefix: 'iphone-', mått: [2622, 1206] },
  { typ: 'APP_IPAD_PRO_3GEN_129', prefix: 'ipad-', mått: [2752, 2064] },
];
async function laddaUppBild(setId, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 30; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/appScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return 'COMPLETE';
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)}`;
  }
  return 'väntar fortfarande';
}
async function bilder() {
  const app = await appen(), v = await versionAv(app);
  const lok = await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`);
  for (const loc of Object.keys(SPRAK)) {
    const l = lokal(lok, loc);
    if (!l) { console.log(`✗ ingen lokalisering ${loc} – kör version först`); continue; }
    if (!BILDSPRAK[loc]) { console.log(`- ${loc}: inga egna bilder (App Store visar huvudspråkets)`); continue; }
    const mapp = path.join(APP, 'store', 'skarmbilder', BILDSPRAK[loc]);
    if (!fs.existsSync(mapp)) { console.log(`✗ ${mapp} saknas – skärmbilderna är inte tagna än`); continue; }
    console.log(`${loc}:`);
    const sets = await alla(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets`);
    for (const B of BILDSET) {
      const filer = fs.readdirSync(mapp).filter((f) => f.startsWith(B.prefix) && f.endsWith('.png')).sort((a, b) => +a.split('-')[1].split('.')[0] - +b.split('-')[1].split('.')[0]).slice(0, 10);
      if (!filer.length) { console.log(`✗ inga ${B.prefix}*.png i ${mapp}`); continue; }
      let set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
      if (!set) set = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: B.typ }, relationships: { appStoreVersionLocalization: rel('appStoreVersionLocalizations', l.id) } } })).data;
      const gamla = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
      if (gamla.length && !args.includes('--om')) { console.log(`- ${B.typ}: ${gamla.length} bilder finns redan (--om byter ut dem)`); continue; }
      for (const g of gamla) await call('DELETE', `/v1/appScreenshots/${g.id}`);
      for (const f of filer) console.log(`  ${B.typ} ${f}: ${await laddaUppBild(set.id, path.join(mapp, f))}`);
      console.log(`✓ ${B.typ}: ${filer.length} bilder`);
    }
  }
}

// ---------- granskning, film, pris, push, bygge, skicka ----------
async function granskning() {
  const app = await appen(), v = await versionAv(app);
  // kontaktuppgifterna kopieras från Pixelcitys senaste version (samma person)
  const pv = (await alla(`/v1/apps/${PIXELCITY}/appStoreVersions?filter[platform]=IOS&limit=3`))[0];
  const prd = pv ? await tyst404(call('GET', `/v1/appStoreVersions/${pv.id}/appStoreReviewDetail`)) : null;
  const k = prd?.data?.attributes || {};
  const attr = { contactFirstName: k.contactFirstName || 'Carl', contactLastName: k.contactLastName || 'Palsson', contactEmail: k.contactEmail || 'hello@8bitcat.io', demoAccountRequired: false, notes: TEXT.noter };
  if (k.contactPhone) attr.contactPhone = k.contactPhone; else console.log('- telefonnumret lämnas inte ut av API:t – fyll i Contact phone under App Review Information');
  const rd = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`));
  if (rd?.data) await call('PATCH', `/v1/appStoreReviewDetails/${rd.data.id}`, { data: { type: 'appStoreReviewDetails', id: rd.data.id, attributes: attr } });
  else await call('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes: attr, relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } });
  console.log(`✓ granskning: ${attr.contactFirstName} ${attr.contactLastName}, ${attr.contactEmail}, telefon ${attr.contactPhone ? 'ja' : 'saknas'}, noter ${TEXT.noter.length} tecken`);
}
// skärminspelningen till App Review (Guideline 2.1: «a screen recording captured on a physical device»), gamla bilagor bort först
async function film() {
  const fil = args.find((a, i) => i > 0 && !a.startsWith('--') && a !== cmd);
  if (!fil || !fs.existsSync(fil)) throw new Error('ange filen: node app/tools/asc-app.mjs film <fil.mov>');
  const app = await appen(), v = await versionAv(app);
  const rd = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`));
  if (!rd?.data) throw new Error('ingen App Review-information – kör granskning först');
  for (const g of await alla(`/v1/appStoreReviewDetails/${rd.data.id}/appStoreReviewAttachments`)) {
    await call('DELETE', `/v1/appStoreReviewAttachments/${g.id}`); console.log(`- gammal bilaga borttagen: ${g.attributes.fileName}`);
  }
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appStoreReviewAttachments', { data: { type: 'appStoreReviewAttachments', attributes: { fileName, fileSize: buf.length }, relationships: { appStoreReviewDetail: rel('appStoreReviewDetails', rd.data.id) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appStoreReviewAttachments/${r.data.id}`, { data: { type: 'appStoreReviewAttachments', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 40; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/appStoreReviewAttachments/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') { console.log(`✓ film uppladdad: ${fileName} (${(buf.length / 1e6).toFixed(1)} MB)`); return; }
    if (st?.state === 'FAILED') throw new Error(`filmen avvisades: ${JSON.stringify(st.errors)}`);
  }
  throw new Error('filmen blev inte klar inom två minuter – kör koll senare');
}
async function pris() {
  const app = await appen();
  const punkter = await alla(`/v1/apps/${app.id}/appPricePoints?filter[territory]=SWE&limit=200`);
  const gratis = punkter.find((p) => +p.attributes.customerPrice === 0);
  if (!gratis) throw new Error('hittar ingen gratis-prispunkt för SWE');
  await call('POST', '/v1/appPriceSchedules', { data: { type: 'appPriceSchedules', relationships: { app: rel('apps', app.id), baseTerritory: rel('territories', 'SWE'), manualPrices: { data: [{ type: 'appPrices', id: '${gratis}' }] } } }, included: [{ type: 'appPrices', id: '${gratis}', attributes: { startDate: null }, relationships: { appPricePoint: rel('appPricePoints', gratis.id) } }] });
  console.log('✓ pris: gratis (basland Sverige)');
  const terr = await alla('/v1/territories?limit=200');
  // utom Kina (fastlandet): spel kräver licens där, och Apples Kina-deklarationer blockerar inskick och saknar API
  const ids = terr.map((t) => t.id);
  await call('POST', '/v2/appAvailabilities', { data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { app: rel('apps', app.id), territoryAvailabilities: { data: ids.map((t) => ({ type: 'territoryAvailabilities', id: '${' + t + '}' })) } } }, included: ids.map((t) => ({ type: 'territoryAvailabilities', id: '${' + t + '}', attributes: { available: t !== 'CHN' }, relationships: { territory: rel('territories', t) } })) });
  console.log(`✓ tillgänglig i ${ids.length - 1} länder, inte Kina (och nya länder automatiskt)`);
}
// Push Notifications på App ID:t (förlaga EarnYourTime/tools/formagor.mjs). Signeringsprofilerna blir ogiltiga när en
// förmåga läggs till; Codemagic (fetch-signing-files --create) gör nya vid nästa bygge.
async function push() {
  const bid = (await call('GET', `/v1/bundleIds?filter[identifier]=${BUNDLE}`)).data.find((d) => d.attributes.identifier === BUNDLE);
  if (!bid) throw new Error(`App ID ${BUNDLE} saknas`);
  const caps = await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`);
  if (caps.some((c) => c.attributes.capabilityType === 'PUSH_NOTIFICATIONS')) { console.log(`- ${BUNDLE}: pushnotiser redan på`); return; }
  await call('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'PUSH_NOTIFICATIONS' }, relationships: { bundleId: rel('bundleIds', bid.id) } } });
  console.log(`✓ ${BUNDLE}: pushnotiser påslagna`);
}
async function bygge() {
  const app = await appen(), v = await versionAv(app);
  const b = (await alla(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=3`)).find((x) => x.attributes.processingState === 'VALID');
  if (!b) { console.log('- inget färdigt bygge i ASC än (Codemagic → TestFlight först)'); return false; }
  await call('PATCH', `/v1/appStoreVersions/${v.id}/relationships/build`, { data: { type: 'builds', id: b.id } });
  console.log(`✓ bygge ${b.attributes.version} (${b.attributes.uploadedDate?.slice(0, 10)}) kopplat till ${v.attributes.versionString}`);
  return true;
}
async function skicka() {
  const app = await appen(), v = await versionAv(app);
  const b = await tyst404(call('GET', `/v1/appStoreVersions/${v.id}/build`));
  if (!b?.data) throw new Error('inget bygge kopplat – kör bygge först');
  const utkast = (await alla(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=50`)).filter((r) => r.attributes.state === 'READY_FOR_REVIEW');
  const rs = utkast[0] || (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', app.id) } } })).data;
  const items = await alla(`/v1/reviewSubmissions/${rs.id}/items?include=appStoreVersion,inAppPurchaseVersion&limit=50`);
  if (!items.some((i) => i.relationships?.appStoreVersion?.data?.id === v.id)) await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appStoreVersion: rel('appStoreVersions', v.id) } } });
  console.log(`✓ version ${v.attributes.versionString} i inskicket ${rs.id.slice(0, 8)}`);
  // köpens versioner i SAMMA inskick (första köpen av en typ måste följa med en appversion)
  const iInskick = new Set(items.map((i) => i.relationships?.inAppPurchaseVersion?.data?.id).filter(Boolean));
  for (const iap of await alla(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`)) {
    if (['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(iap.attributes.state)) continue;
    const iv = (await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`)).find((x) => ['PREPARE_FOR_SUBMISSION', 'REJECTED', 'DEVELOPER_REJECTED'].includes(x.attributes.state));
    if (!iv) { console.log(`- ${iap.attributes.productId}: ingen version att skicka`); continue; }
    if (iInskick.has(iv.id)) { console.log(`✓ köp redan i inskicket: ${iap.attributes.productId}`); continue; }
    try { await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), inAppPurchaseVersion: rel('inAppPurchaseVersions', iv.id) } } }); console.log(`✓ köp med i inskicket: ${iap.attributes.productId}`); }
    catch (e) { throw new Error(`köpet ${iap.attributes.productId} kunde inte läggas i inskicket – skickar INTE: ${e.message.replace(/\s+/g, ' ').slice(0, 400)}`); }
  }
  // App Store-händelser som är utkast (app/tools/asc-event.mjs, 1.1 «Framtiden öppnar») följer med i samma inskick
  const evIInskick = new Set((await alla(`/v1/reviewSubmissions/${rs.id}/items?include=appEvent&limit=50`)).map((i) => i.relationships?.appEvent?.data?.id).filter(Boolean));
  for (const ev of await alla(`/v1/apps/${app.id}/appEvents?limit=50`)) {
    if (ev.attributes.eventState !== 'DRAFT' || evIInskick.has(ev.id)) continue;
    try { await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appEvent: rel('appEvents', ev.id) } } }); console.log(`✓ händelse med i inskicket: ${ev.attributes.referenceName}`); }
    catch (e) { console.log(`- händelsen ${ev.attributes.referenceName} kunde inte följa med (skickas för sig med asc-event.mjs skicka): ${e.message.replace(/\s+/g, ' ').slice(0, 300)}`); }
  }
  await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
  console.log(`✓ inskickad till App Review: ${v.attributes.versionString} med bygge ${b.data.attributes.version}`);
}
// Dra tillbaka inskicket som väntar (för att byta bygge). Bara WAITING_FOR_REVIEW – är det IN_REVIEW rörs det inte.
async function avbryt() {
  const app = await appen();
  const rs = (await alla(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=50`));
  const gr = rs.find((r) => r.attributes.state === 'IN_REVIEW');
  if (gr) { console.log(`- inskicket ${gr.id.slice(0, 8)} granskas redan (IN_REVIEW) – rör det inte`); return false; }
  const v = rs.filter((r) => r.attributes.state === 'WAITING_FOR_REVIEW');
  if (!v.length) { console.log('- inget inskick som väntar'); return false; }
  for (const r of v) {
    await call('PATCH', `/v1/reviewSubmissions/${r.id}`, { data: { type: 'reviewSubmissions', id: r.id, attributes: { canceled: true } } });
    console.log(`✓ inskicket ${r.id.slice(0, 8)} dras tillbaka`);
  }
  return true;
}
async function nyversion() {
  const app = await appen(), vs = opt('version', '');
  if (!/^\d+\.\d+(\.\d+)?$/.test(vs)) throw new Error('ange --version 1.1');
  const f = (await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)).find((x) => x.attributes.versionString === vs);
  if (f) { console.log(`- ${vs} finns redan (${f.attributes.appStoreState || f.attributes.appVersionState})`); return; }
  await call('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: vs, copyright: TEXT.copyright, releaseType: 'AFTER_APPROVAL' }, relationships: { app: rel('apps', app.id) } } });
  console.log(`✓ ${app.attributes.name} ${vs} skapad (PREPARE_FOR_SUBMISSION)`);
}

// Kampanjtexten kan bytas på den version som säljs (READY_FOR_SALE) utan ny granskning (rapporten p3, 1.1.8)
async function promo() {
  const app = await appen();
  const vs = (await alla(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)).filter((x) => /READY_FOR_SALE|PREPARE_FOR_SUBMISSION/.test(x.attributes.appStoreState || ''));
  for (const v of vs) {
    const lok = await alla(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`);
    for (const [loc, T] of Object.entries(SPRAK)) {
      const finns = lokal(lok, loc);
      if (!finns || !T.promo) continue;
      if (T.promo.length > 170) throw new Error(`kampanjtexten för ${loc} är ${T.promo.length} tecken (högst 170)`);
      if (finns.attributes.promotionalText === T.promo) { console.log(`- ${v.attributes.versionString} ${loc}: redan rätt`); continue; }
      await call('PATCH', `/v1/appStoreVersionLocalizations/${finns.id}`, { data: { type: 'appStoreVersionLocalizations', id: finns.id, attributes: { promotionalText: T.promo } } });
      console.log(`✓ ${v.attributes.versionString} (${v.attributes.appStoreState}) ${loc}: «${T.promo}»`);
    }
  }
}

const K = { koll, info, version, bilder, granskning, film, pris, push, bygge, skicka, avbryt, nyversion, promo, allt: async () => { await info(); await version(); await bilder(); await granskning(); await pris(); await push(); await bygge(); console.log('Skicka in först på Carls ja: node app/tools/asc-app.mjs skicka'); } };
if (!K[cmd]) { console.log('okänt kommando', cmd); process.exit(1); }
await K[cmd]();

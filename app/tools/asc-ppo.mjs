// Computer Store Tycoon: test av produktsidan (Product Page Optimization, bonus 13) och framhävda köp i App Store Connect
// (2026-12-15, kopia av school-tycoon/app/tools/asc-ppo.mjs).
//   node app/tools/asc-ppo.mjs lage       testen, varianterna med språk och bilder, framhävda köp och inskicken
//   node app/tools/asc-ppo.mjs kopbort    stänger av framhävda köp som inte är inskickade
//   node app/tools/asc-ppo.mjs kop        BARA med ett bygge som hanterar PurchaseIntent (1.2): bild (app/iap/<köp>.jpg → 1024×1024 PNG) + framhävt köp för Alla startår,
//                                         Proffsverkstaden och Startkapital liten
//   node app/tools/asc-ppo.mjs skapa      testet med varianterna A och B, en-US + sv. Bilderna är app/store/skarmbilder/<språk>/:
//                                         de vanliga iphone-N/ipad-N och PPO-scenerna ppo-<enhet>-<id>.png
//                                         (node app/tools/skarmbilder.mjs alla --ppo). Kan köras om: fyller bara på det som saknas.
//   node app/tools/asc-ppo.mjs starta     skickar testet till App Review och startar det. BARA när 1.1 är ute (READY_FOR_SALE):
//                                         variant A visar Framtiden (1.1), och en ny version som släpps avslutar ett test som går.
// Rör inte appversionerna, Game Center, händelserna eller andra köp.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const APP = '6846566603', SKU = 'io.eightbitcat.computerstoretycoon.';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function call(method, p, body) {
  for (let i = 0; ; i++) {
    let r; try { r = await fetch(p.startsWith('http') ? p : 'https://api.appstoreconnect.apple.com' + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); }
    catch (e) { if (i < 6) { await new Promise((f) => setTimeout(f, 4000 * (i + 1))); continue; } throw e; }
    const txt = await r.text();
    // 429: nyckeln delas av många sessioner (timgräns) – vänta längre, upp till ~10 min sammanlagt
    if (r.status === 429 && i < 12) { const s = Math.min(90, 15 * (i + 1)); console.log(`  (Apple: för många anrop, väntar ${s} s)`); await new Promise((f) => setTimeout(f, s * 1000)); continue; }
    if (r.status >= 500 && i < 6) { await new Promise((f) => setTimeout(f, 3000 * (i + 1))); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });
async function laddaUpp(typ, relationships, fil) {
  const buf = fs.readFileSync(fil);
  const res = (await call('POST', `/v1/${typ}`, { data: { type: typ, attributes: { fileName: path.basename(fil), fileSize: buf.length }, relationships } })).data;
  for (const op of res.attributes.uploadOperations) {
    const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
    const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`uppladdning ${fil} ${r.status}`);
  }
  await call('PATCH', `/v1/${typ}/${res.id}`, { data: { type: typ, id: res.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  return res.id;
}


// framhävt köp: bilden ska vara 1024×1024 PNG utan alfa. Den ritas ur spelets egen pixelikon (js/core/pixikon.js, 16×16)
// ×48 mitt på en lila platta i Extra-rutans färger, med en ljus ram i stora pixlar (app/out/kop/<köp>.png).
const KOPIKON = { allastartar: 'kalender', proffsverkstad: 'verktyg', 'startkapital.liten': 'pengar' };
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
async function kopPng(vara) {
  const { IKONER } = await import('file:///' + path.join(ROT, 'js/core/pixikon.js').replace(/\\/g, '/'));
  const src = fs.readFileSync(path.join(ROT, 'js/core/pixikon.js'), 'utf8');
  const PAL = Function('return ' + src.match(/const PAL = (\{[\s\S]*?\});/)[1])();
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const N = 1024, P = 48, ram = 32, bild = Buffer.alloc(N * N * 3);
  const satt = (x, y, c) => { const i = (y * N + x) * 3; bild[i] = c[0]; bild[i + 1] = c[1]; bild[i + 2] = c[2]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const kant = Math.min(x, y, N - 1 - x, N - 1 - y);
    satt(x, y, kant < ram ? rgb('#17151a') : kant < 2 * ram ? rgb('#f1ebe0') : kant < 3 * ram ? rgb('#a46ae0') : ((x >> 6) + (y >> 6)) % 2 ? rgb('#5e2e96') : rgb('#552a88'));
  }
  const ik = IKONER[KOPIKON[vara]], o = (N - 16 * P) / 2;
  ik.forEach((rad, y) => [...rad].forEach((ch, x) => { if (ch === '.') return; const c = rgb(PAL[ch]); for (let yy = 0; yy < P; yy++) for (let xx = 0; xx < P; xx++) satt(o + x * P + xx, o + y * P + yy, c); }));
  const rader = Buffer.alloc((N * 3 + 1) * N);
  for (let y = 0; y < N; y++) bild.copy(rader, y * (N * 3 + 1) + 1, y * N * 3, (y + 1) * N * 3);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 2;
  const ut = path.join(ROT, 'app/out/kop', KOPBILD[vara] + '.png'); fs.mkdirSync(path.dirname(ut), { recursive: true });
  fs.writeFileSync(ut, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rader)), chunk('IEND', Buffer.alloc(0))]));
  return ut;
}

const TEST = 'Skärmbilder: Framtiden och bygget först';
// bilderna i ordning: tal = de vanliga (1 butiken, 2 bygget, 3 skrivbordet, 4 konsolen, 5 karriären, 6 staden), ord = PPO-scenerna
const VARIANTER = {
  A: { namn: 'Framtiden', bilder: ['framtid', 'samling', 1, 2, 3, 6] },
  B: { namn: 'Bygg datorn', bilder: [2, 3, 4, 1, 5, 6] },
};
const SPRAK = { 'en-US': 'en', sv: 'sv' };
const BILDSET = [
  { typ: 'APP_IPHONE_61', enhet: 'iphone' },
  { typ: 'APP_IPAD_PRO_3GEN_129', enhet: 'ipad' },
];
const KOP = ['allastartar', 'proffsverkstad', 'startkapital.liten'];
const KOPBILD = { allastartar: 'allastartar', proffsverkstad: 'proffsverkstad', 'startkapital.liten': 'startkapital-liten' };
const bildfil = (mapp, enhet, b) => path.join(mapp, typeof b === 'number' ? `${enhet}-${b}.png` : `ppo-${enhet}-${b}.png`);

const cmd = process.argv[2] || 'lage';
const testen = () => alla(`/v1/apps/${APP}/appStoreVersionExperimentsV2?limit=50`);
const behandlingar = (id) => alla(`/v2/appStoreVersionExperiments/${id}/appStoreVersionExperimentTreatments?limit=50`);
const lokaler = (id) => alla(`/v1/appStoreVersionExperimentTreatments/${id}/appStoreVersionExperimentTreatmentLocalizations?limit=50`);

// framhävda köp kräver att bygget tar emot StoreKits PurchaseIntent (APPLE-FEL C, School Tycoon a538a09). Det gör
// först 1.2, så `kop` körs med 1.2:s inskick. `kopbort` stänger av framhävda köp som inte är inskickade.
if (cmd === 'kopbort') {
  for (const x of await alla(`/v1/apps/${APP}/promotedPurchases?limit=50`)) {
    if (x.attributes.state !== 'PREPARE_FOR_SUBMISSION') { console.log(`- ${x.id} ${x.attributes.state}: rörs inte`); continue; }
    // med bild går det inte att ta bort (409), så det stängs av; `kop` slår på det igen med 1.2
    await call('PATCH', `/v1/promotedPurchases/${x.id}`, { data: { type: 'promotedPurchases', id: x.id, attributes: { enabled: false } } }); console.log(`✓ avstängt ${x.id}`);
  }
}

if (cmd === 'kopbild') { for (const v of KOP) console.log(await kopPng(v)); }

if (cmd === 'lage') {
  for (const t of await testen()) {
    console.log(`test ${t.attributes.name} (${t.id}) ${t.attributes.state} trafik=${t.attributes.trafficProportion}% start=${t.attributes.startDate || '-'} slut=${t.attributes.endDate || '-'}`);
    for (const b of await behandlingar(t.id)) {
      console.log(`  variant ${b.attributes.name} (${b.id})`);
      for (const l of await lokaler(b.id)) {
        const sets = await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets?limit=20`);
        const n = []; for (const s of sets) n.push(`${s.attributes.screenshotDisplayType}:${(await alla(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).length}`);
        console.log(`    ${l.attributes.locale.padEnd(6)} ${n.join(' ') || 'inga bilder'}`);
      }
    }
  }
  const lyft = await alla(`/v1/apps/${APP}/promotedPurchases?include=inAppPurchaseV2&limit=50`);
  console.log('framhävda köp:', lyft.length ? '' : 'inga');
  for (const x of lyft) console.log(`  ${x.id} ${x.attributes.state} på=${x.attributes.enabled} alla=${x.attributes.visibleForAllUsers} köp=${x.relationships?.inAppPurchaseV2?.data?.id}`);
  const ins = await alla(`/v1/reviewSubmissions?filter[app]=${APP}&limit=20`);
  for (const s of ins.slice(0, 6)) console.log(`inskick ${s.id} ${s.attributes.state} ${s.attributes.submittedDate || ''}`);
}

if (cmd === 'kop') {
  const iap = await alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
  let lyft = await alla(`/v1/apps/${APP}/promotedPurchases?include=inAppPurchaseV2&limit=50`);
  for (const vara of KOP) {
    const k = iap.find((x) => x.attributes.productId === SKU + vara);
    if (!k) { console.log(`✗ ${vara}: köpet finns inte`); process.exitCode = 1; continue; }
    try {
      console.log(`${vara}: ${k.attributes.name} ${k.attributes.state}`);
      const bilder = (await call('GET', `/v2/inAppPurchases/${k.id}/images`)).data;
      if (!bilder.length) { await laddaUpp('inAppPurchaseImages', { inAppPurchase: rel('inAppPurchases', k.id) }, await kopPng(vara)); console.log(`  + bild uppladdad`); }
      else console.log(`  ✓ bild finns (${bilder[0].attributes.state})`);
      const l = lyft.find((x) => x.relationships?.inAppPurchaseV2?.data?.id === k.id);
      if (!l) { const n = (await call('POST', '/v1/promotedPurchases', { data: { type: 'promotedPurchases', attributes: { visibleForAllUsers: true, enabled: true }, relationships: { app: rel('apps', APP), inAppPurchaseV2: rel('inAppPurchases', k.id) } } })).data; console.log(`  + framhävt (${n.attributes.state})`); }
      else if (!l.attributes.enabled) { await call('PATCH', `/v1/promotedPurchases/${l.id}`, { data: { type: 'promotedPurchases', id: l.id, attributes: { enabled: true, visibleForAllUsers: true } } }); console.log('  ✓ påslaget'); }
      else console.log(`  ✓ redan framhävt (${l.attributes.state})`);
    } catch (e) { console.log(`✗ ${vara}\n  ${e.message}`); process.exitCode = 1; }
  }
  lyft = await alla(`/v1/apps/${APP}/promotedPurchases?include=inAppPurchaseV2&limit=50`);
  const ordnade = KOP.map((v) => lyft.find((x) => x.relationships?.inAppPurchaseV2?.data?.id === iap.find((q) => q.attributes.productId === SKU + v)?.id)).filter(Boolean);
  const ovriga = lyft.filter((x) => !ordnade.includes(x));
  if (ordnade.length > 1) { try { await call('PATCH', `/v1/apps/${APP}/relationships/promotedPurchases`, { data: [...ordnade, ...ovriga].map((x) => ({ type: 'promotedPurchases', id: x.id })) }); console.log('✓ ordningen: ' + KOP.join(', ')); } catch (e) { console.log('✗ ordningen: ' + e.message.slice(0, 300)); } }
}

if (cmd === 'skapa') {
  let t = (await testen()).find((x) => x.attributes.name === TEST);
  if (!t) {
    t = (await call('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { name: TEST, platform: 'IOS', trafficProportion: 66 }, relationships: { app: rel('apps', APP) } } })).data;
    console.log(`+ test ${t.id}`);
  } else console.log(`✓ test finns ${t.id} (${t.attributes.state})`);
  const finns = await behandlingar(t.id);
  for (const [v, { namn, bilder }] of Object.entries(VARIANTER)) {
    let b = finns.find((x) => x.attributes.name === namn);
    if (!b) { b = (await call('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: namn }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', t.id) } } })).data; console.log(`+ variant ${v} ${namn}`); }
    const lok = await lokaler(b.id);
    for (const [loc, mapp0] of Object.entries(SPRAK)) {
      let l = lok.find((x) => x.attributes.locale === loc);
      if (!l) { l = (await call('POST', '/v1/appStoreVersionExperimentTreatmentLocalizations', { data: { type: 'appStoreVersionExperimentTreatmentLocalizations', attributes: { locale: loc }, relationships: { appStoreVersionExperimentTreatment: rel('appStoreVersionExperimentTreatments', b.id) } } })).data; console.log(`  + ${loc}`); }
      const mapp = path.join(ROT, 'app', 'store', 'skarmbilder', mapp0);
      const sets = await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets?limit=20`);
      for (const B of BILDSET) {
        const filer = bilder.map((b) => bildfil(mapp, B.enhet, b));
        for (const f of filer) if (!fs.existsSync(f)) throw new Error('saknar ' + f + ' (node app/tools/skarmbilder.mjs alla --ppo)');
        let set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
        if (!set) set = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: B.typ }, relationships: { appStoreVersionExperimentTreatmentLocalization: rel('appStoreVersionExperimentTreatmentLocalizations', l.id) } } })).data;
        const gamla = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
        // Apple fyller en ny variant med dagens skärmbilder (samma filnamn som våra), så varken antal eller namn
        // säger något: jämför md5 (sourceFileChecksum) med våra filer
        // (i ordning: variant B har samma bilder som dagens sida, bara i en annan ordning)
        const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
        const namn = gamla.map((g) => g.attributes.sourceFileChecksum).join(','), vara = filer.map(md5).join(',');
        if (namn === vara && !process.argv.includes('--om')) { console.log(`  ✓ ${v} ${loc} ${B.typ}: ${gamla.length} bilder finns`); continue; }
        for (const g of gamla) await call('DELETE', `/v1/appScreenshots/${g.id}`);
        for (const f of filer) await laddaUpp('appScreenshots', { appScreenshotSet: rel('appScreenshotSets', set.id) }, f);
        console.log(`  ✓ ${v} ${loc} ${B.typ}: ${filer.length} bilder uppladdade`);
      }
    }
  }
}

if (cmd === 'starta') {
  const t = (await testen()).find((x) => x.attributes.name === TEST);
  if (!t) throw new Error('inget test – kör skapa först');
  console.log(`test ${t.id} ${t.attributes.state}`);
  // först: försök starta direkt (Apple skickar det till granskning och startar efter godkännandet)
  try {
    const r = await call('PATCH', `/v2/appStoreVersionExperiments/${t.id}`, { data: { type: 'appStoreVersionExperiments', id: t.id, attributes: { started: true } } });
    console.log(`✓ startat: ${r.data.attributes.state}`);
  } catch (e) {
    console.log(`(start direkt gick inte: ${e.message.slice(0, 400)})`);
    // annars: ett eget inskick med bara testet (rör inte appversionens inskick)
    const s = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', s.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', t.id) } } });
    const r = await call('PATCH', `/v1/reviewSubmissions/${s.id}`, { data: { type: 'reviewSubmissions', id: s.id, attributes: { submitted: true } } });
    console.log(`✓ inskickat ${s.id}: ${r.data.attributes.state}`);
  }
}

// ---------- ikontestet (överlämningen 19 dec steg 4): AppIconBygget (alternativa ikonen i bygge 6, ios-linux/paketera.sh) mot
// den nuvarande ikonen. Bara ikonen skiljer, skärmbilderna är originalets. Huvudikonen byts inte utan testdata.
//   node app/tools/asc-ppo.mjs ikon        skapar testet och varianten (kan köras om). Apple kör ett test i taget och
//                                          vägrar redan att SKAPA ett nytt medan ett annat pågår (409 «another experiment
//                                          is running», 19 dec), så kör det först när skärmbildstestet är COMPLETED/STOPPED
//   node app/tools/asc-ppo.mjs ikonstart   skickar ikontestet till App Review (startar när Apple godkänt)
const IKONTEST = 'Ikon: Bygget mot nuvarande';
if (cmd === 'ikon') {
  let t = (await testen()).find((x) => x.attributes.name === IKONTEST);
  if (!t) {
    t = (await call('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { name: IKONTEST, platform: 'IOS', trafficProportion: 50 }, relationships: { app: rel('apps', APP) } } })).data;
    console.log(`+ test ${t.id}`);
  } else console.log(`✓ test finns ${t.id} (${t.attributes.state})`);
  const b = (await behandlingar(t.id)).find((x) => x.attributes.name === 'Bygget');
  if (b) console.log(`✓ variant Bygget ${b.id} ikon=${b.attributes.appIconName}`);
  else {
    const n = (await call('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: 'Bygget', appIconName: 'AppIconBygget' }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', t.id) } } })).data;
    console.log(`+ variant Bygget ${n.id} ikon=${n.attributes.appIconName}`);
  }
}
if (cmd === 'ikonstart') {
  const alla2 = await testen();
  const igang = alla2.filter((x) => x.attributes.name !== IKONTEST && ['APPROVED', 'WAITING_FOR_REVIEW', 'IN_REVIEW', 'ACCEPTED'].includes(x.attributes.state));
  if (igang.length) { console.log(`VANTAR: ett annat test pågår (${igang.map((x) => `${x.attributes.name} ${x.attributes.state}`).join(', ')})`); process.exit(0); }
  const t = alla2.find((x) => x.attributes.name === IKONTEST);
  if (!t) throw new Error('inget ikontest – kör ikon först');
  const s = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
  await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', s.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', t.id) } } });
  const r = await call('PATCH', `/v1/reviewSubmissions/${s.id}`, { data: { type: 'reviewSubmissions', id: s.id, attributes: { submitted: true } } });
  console.log(`✓ ikontestet inskickat ${s.id}: ${r.data.attributes.state}`);
}

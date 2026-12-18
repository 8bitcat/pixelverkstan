// Översättningen till de nya språken i 1.2 (docs/SPRAK-1.2.md), i paket som en översättare (en agent) klarar i taget.
// Varje text har den svenska nyckeln och den engelska översättningen som stöd. Den engelska är granskad och visar tonen.
//
//   node tools/i18n-paket.mjs ut <språk> [--max 24000]
//       → tools/i18n/del/<språk>/<grupp>-<nn>.json = [{ k: svensk nyckel, en: engelska }]
//       bara det som saknas i js/i18n/<språk>/. Paket karna-00 är kärnan (HUD, menyer, knappar, korta begrepp): det
//       översätts först och ger språkets ordlista (tools/i18n/ordlista.<språk>.json) som de andra paketen följer.
//   node tools/i18n-paket.mjs in <språk>
//       läser tools/i18n/ut/<språk>/*.json ({ "svensk nyckel": "översättning" }), kontrollerar varje rad och skriver in de
//       godkända i js/i18n/<språk>/<grupp>.js. Rader med fel skrivs ut och lämnas utanför.
//   node tools/i18n-paket.mjs prova <språk> <paket>
//       kontrollerar tools/i18n/ut/<språk>/<paket>.json mot paketet utan att skriva något: fel rader och nycklar som saknas.
//   node tools/i18n-paket.mjs kolla <språk>
//       kontrollerar hela ordboken för språket och visar hur mycket som återstår. Slutkod 1 vid fel.
//
// Kontrollen: samma platshållare ({0} {namn}), samma html-taggar, samma emoji, inte tom och inga riktiga varumärken
// (shops/dator/parodi.js FORBJUDNA gäller bara appen, men inskickskolls ord får inte heller stå i översättningen).
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { ROOT, GROUP_IDS, scanAll, loadDicts } from './i18n-lib.mjs';

const [lage, lang] = process.argv.slice(2);
const mi = process.argv.indexOf('--max');
const MAX = mi > 0 ? +process.argv[mi + 1] : 24000;
const NYA = ['es', 'de', 'fr', 'it', 'pt', 'pl', 'nl', 'nb', 'da', 'tr', 'id', 'vi', 'ja'];
if (!['ut', 'in', 'kolla', 'prova'].includes(lage) || !NYA.includes(lang)) {
  console.log('node tools/i18n-paket.mjs ut|in|kolla|prova <språk>   språk: ' + NYA.join(' '));
  process.exit(2);
}
const I18N = path.join(ROOT, 'tools', 'i18n');
// en ut-fil kan ha radnumren ur paketets .tsv som nycklar ({ "12": "…" }) i stället för de svenska nycklarna
const tolka = (d, paket) => {
  const nycklar = Object.keys(d);
  if (!nycklar.length || !nycklar.every((k) => /^\d+$/.test(k))) return d;
  const del = JSON.parse(fs.readFileSync(path.join(I18N, 'del', lang, paket + '.json'), 'utf8'));
  return Object.fromEntries(nycklar.filter((k) => del[+k]).map((k) => [del[+k].k, d[k]]));
};

// ---------- nycklarna som koden använder, per grupp (samma som tools/i18n-lista.mjs)
const scan = scanAll();
const enD = await loadDicts('en');
const enAlla = Object.assign({}, ...GROUP_IDS.map((g) => enD[g]));
const grupp = new Map(), forst = new Map();   // nyckel → grupp, nyckel → fil (för ordningen)
for (const f of scan) {
  if (f.error) continue;
  for (const k of f.keys) if (!grupp.has(k.key)) { grupp.set(k.key, f.group(k.pos)); forst.set(k.key, `${f.file}:${String(k.line || 0).padStart(5, '0')}`); }
}
// en nyckel med sammanhang (knapp|Spara) behövs bara om engelskan har en egen översättning för den
const behovs = [...grupp.keys()].filter((k) => typeof enAlla[k] === 'string' && enAlla[k] !== '');

const lasOrdbok = async (g) => {
  const p = path.join(ROOT, 'js/i18n', lang, `${g}.js`);
  return fs.existsSync(p) ? (await import(pathToFileURL(p).href + '?' + Date.now())).default || {} : {};
};
const egna = Object.assign({}, ...(await Promise.all(['karna', 'butik', 'delar', 'framtid-delar', 'framtid-innehall', 'framtid-mal', 'utmaning'].map(lasOrdbok))));

// ---------- kontrollen av en rad
const MARKEN = /PlayStation|Xbox|Nintendo|Game ?Boy|GameCube|Sega |Dreamcast|Google Play|Fortnite|Victory Royale|Minecraft|Roblox|Pok[eé]mon|Steam Deck|Switch OLED|Grinch|Disney|Marvel|Mario|Zelda|Sonic the/;
const platser = (t) => (t.match(/\{[\w]+\}/g) || []).sort().join(' ');
const taggar = (t) => (t.match(/<\/?[a-zA-Z][a-zA-Z0-9]*/g) || []).map((x) => x.toLowerCase()).sort().join(' ');
const emoji = (t) => (t.match(/\p{Extended_Pictographic}/gu) || []).sort().join('');
function fel(k, v) {
  const en = enAlla[k] ?? k;
  if (typeof v !== 'string' || !v.trim()) return 'tom';
  if (platser(v) !== platser(k)) return `platshållarna skiljer: ${platser(k) || '–'} → ${platser(v) || '–'}`;
  if (taggar(v) !== taggar(en)) return `html-taggarna skiljer: ${taggar(en) || '–'} → ${taggar(v) || '–'}`;
  if (emoji(v) !== emoji(en)) return `emoji skiljer: ${emoji(en) || '–'} → ${emoji(v) || '–'}`;
  if (MARKEN.test(v) && !MARKEN.test(k)) return `riktigt varumärke: ${v.match(MARKEN)[0]}`;
  if (/^\s/.test(k) !== /^\s/.test(v) || /\s$/.test(k) !== /\s$/.test(v)) return 'mellanslag i början eller slutet skiljer';
  return null;
}

// ---------- skriva en ordbok (behåller filens rubrikkommentar)
function skrivOrdbok(g, tabell) {
  const p = path.join(ROOT, 'js/i18n', lang, `${g}.js`);
  const gammal = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  const rubrik = gammal.split(/\r?\n/).filter((r, i, a) => r.startsWith('//') && a.slice(0, i).every((x) => x.startsWith('//'))).join('\n') || `// ${lang} – gruppen «${g}».`;
  const rader = Object.keys(tabell).sort((a, b) => (forst.get(a) || '~').localeCompare(forst.get(b) || '~')).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(tabell[k])},`);
  fs.writeFileSync(p, `${rubrik}\nexport default {\n${rader.join('\n')}\n};\n`);
}

if (lage === 'ut') {
  const saknas = behovs.filter((k) => !(typeof egna[k] === 'string' && egna[k]));
  const dir = path.join(I18N, 'del', lang);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  // kärnan: korta texter ur karna (HUD, menyer, knappar, begrepp) – ger ordlistan
  const karna = saknas.filter((k) => grupp.get(k) === 'karna' && k.length <= 40 && !/[.!?]\s*$/.test(k.replace(/\{\w+\}/g, '')));
  const rest = saknas.filter((k) => !karna.includes(k)).sort((a, b) => forst.get(a).localeCompare(forst.get(b)));
  const skriv = (namn, lista) => {
    fs.writeFileSync(path.join(dir, namn + '.json'), JSON.stringify(lista.map((k) => ({ k, en: enAlla[k] })), null, 1));
    fs.writeFileSync(path.join(dir, namn + '.tsv'), 'nr\tsvenska\tengelska\n' + lista.map((k, i) => `${i}\t${JSON.stringify(k)}\t${JSON.stringify(enAlla[k])}`).join('\n') + '\n');
    return namn;
  };
  const ut = [];
  ut.push([skriv('karna-00', karna), karna]);
  for (const g of GROUP_IDS) {
    let akt = [], n = 0, i = g === 'karna' ? 1 : 0;
    const tryck = () => { if (akt.length) ut.push([skriv(`${g}-${String(i++).padStart(2, '0')}`, akt), akt]); akt = []; n = 0; };
    for (const k of rest.filter((x) => grupp.get(x) === g)) { const t = k.length + (enAlla[k] || '').length; if (n + t > MAX) tryck(); akt.push(k); n += t; }
    tryck();
  }
  for (const [namn, l] of ut) console.log(`${namn}: ${l.length} texter, ${l.reduce((s, k) => s + k.length, 0)} tecken svenska`);
  console.log(`${lang}: ${saknas.length} av ${behovs.length} saknas, ${ut.length} paket i tools/i18n/del/${lang}/`);
  process.exit(0);
}

if (lage === 'prova') {
  const paket = process.argv[4];
  const del = JSON.parse(fs.readFileSync(path.join(I18N, 'del', lang, paket + '.json'), 'utf8'));
  let d;
  try { d = tolka(JSON.parse(fs.readFileSync(path.join(I18N, 'ut', lang, paket + '.json'), 'utf8')), paket); } catch (e) { console.log(`FEL  inte giltig JSON eller saknas: ${e.message}`); process.exit(1); }
  let nFel = 0, nSaknas = 0;
  for (const [i, { k }] of del.entries()) {
    if (!(k in d)) { nSaknas++; if (nSaknas <= 30) console.log(`SAKNAS nr ${i}  ${JSON.stringify(k).slice(0, 90)}`); continue; }
    const e = fel(k, d[k]);
    if (e) { nFel++; if (nFel <= 60) console.log(`FEL nr ${i}  ${JSON.stringify(k).slice(0, 90)} – ${e}`); }
  }
  const iDel = new Set(del.map((x) => x.k));
  const okand = Object.keys(d).filter((k) => !iDel.has(k)).length;
  console.log(`${lang}/${paket}: ${del.length - nSaknas - nFel} av ${del.length} godkända, ${nFel} fel, ${nSaknas} saknas, ${okand} okända nycklar`);
  process.exit(nFel || nSaknas ? 1 : 0);
}

if (lage === 'in') {
  const dir = path.join(I18N, 'ut', lang);
  const filer = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
  const per = Object.fromEntries(GROUP_IDS.map((g) => [g, {}]));
  let ok = 0, felaktiga = 0, okanda = 0;
  for (const f of filer) {
    let d;
    try { d = tolka(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), f.replace(/\.json$/, '')); } catch (e) { console.log(`FEL  ${f}: inte giltig JSON (${e.message})`); felaktiga++; continue; }
    for (const [k, v] of Object.entries(d)) {
      if (!grupp.has(k)) { okanda++; continue; }
      const e = fel(k, v);
      if (e) { console.log(`FEL  ${f}: ${JSON.stringify(k).slice(0, 70)} – ${e}`); felaktiga++; continue; }
      per[grupp.get(k)][k] = v; ok++;
    }
  }
  for (const g of GROUP_IDS) {
    if (!Object.keys(per[g]).length) continue;
    skrivOrdbok(g, { ...(await lasOrdbok(g)), ...per[g] });
  }
  console.log(`${lang}: ${ok} inskrivna, ${felaktiga} med fel, ${okanda} nycklar som koden inte använder (hoppades över), ur ${filer.length} filer`);
  process.exit(felaktiga ? 1 : 0);
}

// kolla
let antalFel = 0;
for (const [k, v] of Object.entries(egna)) { const e = grupp.has(k) ? fel(k, v) : null; if (e) { antalFel++; if (antalFel <= 40) console.log(`FEL  ${JSON.stringify(k).slice(0, 70)} – ${e}`); } }
const klara = behovs.filter((k) => typeof egna[k] === 'string' && egna[k]).length;
console.log(`${lang}: ${klara} av ${behovs.length} översatta (${Math.round((klara / behovs.length) * 100)} %), ${antalFel} fel`);
process.exit(antalFel ? 1 : 0);

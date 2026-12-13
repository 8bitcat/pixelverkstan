// Vad är kvar att översätta? Letar per grupp (kärna, butik, delar-och-data) efter
//  1) svensk text i strängar och mallar som inte går genom $t/$tf/$tc  («ej inslagen»)
//  2) nycklar som koden slår upp men som saknas i ordboken js/i18n/<språk>/<grupp>.js  («saknas»)
// docs/SPRAK.md beskriver arbetssättet.
//
//   node tools/i18n-lista.mjs                       översikt per grupp
//   node tools/i18n-lista.mjs karna                 allt som återstår i gruppen (fil:rad text)
//   node tools/i18n-lista.mjs karna --alla          också id-strängar (jämförelser, nycklar) – oftast rätt att låta stå
//   node tools/i18n-lista.mjs karna --saknas        de saknade nycklarna som JSON { "svensk": "" } att fylla i
//   node tools/i18n-lista.mjs karna --overflodiga   nycklar i ordboken som koden inte längre använder
//   --lang en (standard)   --mal 0  (slutkod 1 om något återstår i de angivna grupperna – för tester)
import { GROUPS, GROUP_IDS, scanAll, loadDicts } from './i18n-lib.mjs';

const argv = process.argv.slice(2);
const flag = (f) => argv.includes(f);
const opt = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const lang = opt('--lang', 'en');
const valda = argv.filter((a) => GROUP_IDS.includes(a));
const dicts = await loadDicts(lang);
const alla = Object.assign({}, ...GROUP_IDS.map((g) => dicts[g]));
const scan = scanAll();

const per = Object.fromEntries(GROUP_IDS.map((g) => [g, { ej: [], id: [], keys: new Map(), fel: [] }]));
for (const f of scan) {
  if (f.error) { per[f.group(0)].fel.push(`${f.file}: ${f.error}`); continue; }
  for (const x of f.findings) {
    const g = per[f.group(x.pos)];
    if (x.kind === 'id') g.id.push({ ...x, file: f.file }); else g.ej.push({ ...x, file: f.file });
  }
  for (const k of f.keys) {
    const g = per[f.group(k.pos)];
    if (!g.keys.has(k.key)) g.keys.set(k.key, `${f.file}:${k.line || ''}`);
  }
}
const saknas = (g) => [...per[g].keys.keys()].filter((k) => !k.includes('|') && typeof alla[k] !== 'string' || alla[k] === '').filter((k) => !(k.includes('|') && typeof alla[k] === 'string'));
const kort = (t) => { t = String(t).replace(/\s+/g, ' '); return t.length > 110 ? t.slice(0, 107) + '…' : t; };

if (flag('--saknas')) {
  const out = {};
  for (const g of valda.length ? valda : GROUP_IDS) for (const k of saknas(g)) out[k] = '';
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}
if (flag('--overflodiga')) {
  const used = new Set(GROUP_IDS.flatMap((g) => [...per[g].keys.keys()]));
  for (const g of valda.length ? valda : GROUP_IDS) for (const k of Object.keys(dicts[g])) if (!used.has(k) && !used.has(k.split('|').slice(1).join('|'))) console.log(`${g}: ${JSON.stringify(k)}`);
  process.exit(0);
}

let rest = 0;
console.log(`språk: ${lang}`);
for (const g of valda.length ? valda : GROUP_IDS) {
  const p = per[g], miss = saknas(g);
  const filer = new Set([...p.ej.map((x) => x.file)]);
  console.log(`\n== ${GROUPS[g].namn} (${g}) – ordbok js/i18n/${lang}/${g}.js: ${Object.keys(dicts[g]).length} översättningar`);
  console.log(`   ej inslagen svensk text: ${p.ej.length} i ${filer.size} filer · nycklar i koden: ${p.keys.size} · saknas i ordböckerna: ${miss.length} · id-strängar: ${p.id.length}`);
  for (const e of p.fel) console.log(`   TOLKFEL ${e}`);
  rest += p.ej.length + miss.length + p.fel.length;
  if (!valda.length) continue;
  const lista = [...p.ej, ...(flag('--alla') ? p.id : [])].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  for (const x of lista) console.log(`   ${x.file}:${x.line}  ${x.kind === 'ui' ? '' : `[${x.kind}] `}${kort(x.text)}`);
  if (miss.length) { console.log(`   -- saknas i ordboken (${miss.length}):`); for (const k of miss.slice(0, flag('--alla') ? 1e9 : 60)) console.log(`   ${p.keys.get(k)}  ${kort(k)}`); if (miss.length > 60 && !flag('--alla')) console.log(`   … och ${miss.length - 60} till (--alla eller --saknas)`); }
}
if (opt('--mal') !== undefined) process.exit(rest > +opt('--mal') ? 1 : 0);

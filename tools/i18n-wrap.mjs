// Slår in svensk spelartext i $t automatiskt – förarbetet innan en fil översätts. docs/SPRAK.md.
//
//   node tools/i18n-wrap.mjs js/core/ui.js js/core/staff.js   visar vad som skulle ändras (inget skrivs)
//   node tools/i18n-wrap.mjs --skriv js/core/ui.js           skriver ändringarna
//   --diff  visar varje ändrad rad före/efter
//
// Tre steg:
//  1) pengar och tal: `${fmt(x)} kr` → `${$kr(x)}`, fmt(x) + ' kr' → $kr(x), x.toLocaleString('sv-SE') → $n(x),
//     x.toFixed(2).replace('.', ',') → $n(x, 2)
//  2) text: 'Stäng' → $t('Stäng'), `Köpte ${n} st` → $t`Köpte ${n} st`, och i HTML-mallar varje textstycke och
//     title/placeholder/aria-label för sig: `<b>${x}</b> väntar` → `${$t`<b>${x}</b> väntar`}` (inline-taggar b, i,
//     small, br, kbd … följer med i texten, block-taggar delar den)
//  3) import { $t, … } from '…/core/i18n.js' läggs till
// Strängar som ser ut som id:n (jämförelser, nycklar som id/type/kind, ensamma gemena ord) rörs inte – de står i
// `node tools/i18n-lista.mjs <grupp> --alla` som [id]. GRANSKA ALLTID diffen: en text som också används som id i
// logiken ska inte slås in där den sparas/jämförs, bara där den visas ($k markerar att det är medvetet).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { ROOT, parse, analyze } from './i18n-lib.mjs';

const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const walk = require('acorn-walk');

const argv = process.argv.slice(2);
const skriv = argv.includes('--skriv'), diff = argv.includes('--diff');
const files = argv.filter((a) => !a.startsWith('--'));
if (!files.length) { console.log('ange filer: node tools/i18n-wrap.mjs [--skriv] [--diff] js/core/ui.js …'); process.exit(1); }

function apply(src, edits) {
  const e = edits.map((x, i) => ({ ...x, i })).sort((a, b) => b.pos - a.pos || (b.del > 0) - (a.del > 0) || b.i - a.i);
  let out = src;
  for (const x of e) out = out.slice(0, x.pos) + x.text + out.slice(x.pos + x.del);
  return out;
}
const isCall = (n, name) => n?.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === name && n.arguments.length === 1;
const isMember = (n, prop) => n?.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.name === prop;
const isSvLocale = (n) => isMember(n, 'toLocaleString') && n.arguments.length === 1 && n.arguments[0].value === 'sv-SE';

// steg 1: pengar och tal
function money(src) {
  const ast = parse(src), edits = [];
  const inner = (n) => (isCall(n, 'fmt') ? src.slice(n.arguments[0].start, n.arguments[0].end) : isSvLocale(n) ? src.slice(n.callee.object.start, n.callee.object.end) : null);
  const done = new Set();
  walk.full(ast, (n) => {
    if (n.type === 'TemplateLiteral') {
      n.expressions.forEach((e, i) => {
        const q = n.quasis[i + 1], x = inner(e);
        if (x === null || !/^ kr(?![a-zåäöA-ZÅÄÖ])/.test(q.value.raw)) return;
        edits.push({ pos: e.start, del: e.end - e.start, text: `$kr(${x})` }, { pos: q.start, del: 3, text: '' });
        done.add(e);
      });
    } else if (n.type === 'BinaryExpression' && n.operator === '+' && n.right.type === 'Literal' && /^ kr(?![a-zåäö])/.test(n.right.value || '')) {
      const x = inner(n.left);
      if (x === null) return;
      const rest = n.right.value.slice(3);
      edits.push({ pos: n.start, del: n.end - n.start, text: `$kr(${x})` + (rest ? ` + ${JSON.stringify(rest).replace(/^"|"$/g, "'")}` : '') });
      done.add(n.left);
    }
  });
  walk.full(ast, (n) => {
    if (done.has(n) || edits.some((e) => n.start >= e.pos && n.end <= e.pos + e.del)) return;
    if (isSvLocale(n)) edits.push({ pos: n.start, del: n.end - n.start, text: `$n(${src.slice(n.callee.object.start, n.callee.object.end)})` });
    else if (isMember(n, 'replace') && n.arguments.length === 2 && n.arguments[0].value === '.' && n.arguments[1].value === ',' && isMember(n.callee.object, 'toFixed')) {
      const tf = n.callee.object;
      edits.push({ pos: n.start, del: n.end - n.start, text: `$n(${src.slice(tf.callee.object.start, tf.callee.object.end)}, ${src.slice(tf.arguments[0].start, tf.arguments[0].end)})` });
    }
  });
  // inre ändringar som ligger i en yttre ändring: behåll bara de yttersta
  const keep = edits.filter((e) => e.del === 0 || !edits.some((o) => o !== e && o.del > 0 && o.pos <= e.pos && o.pos + o.del >= e.pos + e.del && (o.pos < e.pos || o.del > e.del)));
  return { out: apply(src, keep), n: keep.filter((e) => e.text).length };
}

// steg 3: importen
function addImport(src, file) {
  const used = ['$t', '$tf', '$tc', '$k', '$n', '$kr', '$ord'].filter((n) => new RegExp(`(?<![\\w$.])\\${n}(?![\\w$])`).test(src.replace(/\/\/.*$/gm, '')));
  if (!used.length) return src;
  let relp = path.relative(path.dirname(path.join(ROOT, file)), path.join(ROOT, 'js/core/i18n.js')).replace(/\\/g, '/');
  if (!relp.startsWith('.')) relp = './' + relp;
  const ast = parse(src);
  const imps = ast.body.filter((n) => n.type === 'ImportDeclaration');
  const own = imps.find((n) => n.source.value === relp);
  if (own) {
    const have = own.specifiers.map((s) => s.local.name), add = used.filter((u) => !have.includes(u));
    if (!add.length) return src;
    return src.slice(0, own.start) + `import { ${[...have, ...add].join(', ')} } from '${relp}';` + src.slice(own.end);
  }
  const line = `import { ${used.join(', ')} } from '${relp}';\n`;
  if (imps.length) { const last = imps[imps.length - 1]; const at = src.indexOf('\n', last.end) + 1 || src.length; return src.slice(0, at) + line + src.slice(at); }
  // efter inledande kommentarer
  const m = /^(\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*\n))*/.exec(src);
  return src.slice(0, m[0].length) + line + src.slice(m[0].length);
}

let totalT = 0, totalM = 0;
for (const f of files) {
  const p = path.join(ROOT, f);
  const orig = fs.readFileSync(p, 'utf8');
  const crlf = orig.includes('\r\n');
  const src = orig.replace(/\r\n/g, '\n');
  const m = money(src);
  let a;
  try { a = analyze(m.out); } catch (e) {
    const l = m.out.split('\n')[e.loc.line - 1] || '';
    console.log(`${f}: PENGASTEGET GAV OGILTIG KOD rad ${e.loc.line}: …${l.slice(Math.max(0, e.loc.column - 160), e.loc.column + 40)}… – inget skrivet`);
    continue;
  }
  const wrapped = apply(m.out, a.edits);
  let out;
  try { out = addImport(wrapped, f); } catch (e) {
    const l = wrapped.split('\n')[e.loc.line - 1] || '';
    if (process.env.I18N_DBG) fs.writeFileSync(process.env.I18N_DBG, wrapped);
    console.log(`${f}: INSLAGNINGEN GAV OGILTIG KOD rad ${e.loc.line}: …${l.slice(Math.max(0, e.loc.column - 300), e.loc.column + 40)}… – inget skrivet`);
    continue;
  }
  try { parse(out); } catch (e) { console.log(`${f}: RESULTATET GÅR INTE ATT TOLKA (${e.message}) – inget skrivet`); continue; }
  const nT = a.edits.filter((e) => /\$t/.test(e.text)).length;
  totalT += nT; totalM += m.n;
  console.log(`${f}: ${m.n} belopp/tal, ${nT} texter inslagna`);
  if (diff) {
    const A = src.split('\n'), B = out.split('\n');
    // enkel radjämförelse (ändringarna lägger inte till rader utom importen)
    let off = 0;
    for (let i = 0; i < A.length; i++) {
      if (A[i] !== B[i + off]) {
        if (B[i + off]?.startsWith('import {') && B[i + off].includes('i18n.js') && A[i] === B[i + off + 1]) { console.log(`  + ${B[i + off]}`); off++; continue; }
        console.log(`  ${i + 1}- ${A[i].trim().slice(0, 240)}\n  ${i + 1}+ ${B[i + off]?.trim().slice(0, 240)}`);
      }
    }
  }
  if (skriv && out !== src) fs.writeFileSync(p, crlf ? out.replace(/\n/g, '\r\n') : out);
}
console.log(`\n${totalM} belopp/tal och ${totalT} texter${skriv ? ' skrivna' : ' (inget skrivet – lägg till --skriv)'}`);

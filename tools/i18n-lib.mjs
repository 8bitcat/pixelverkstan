// Gemensamt för språkverktygen (tools/i18n-lista.mjs, i18n-wrap.mjs, i18n-test.mjs): grupperna, vad som räknas som
// svensk text, och en genomgång av varje JS-fil med acorn (samma node_modules som Playwright, se tools/e2e.mjs).
// docs/SPRAK.md beskriver arbetssättet.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const acorn = require('acorn');
const walk = require('acorn-walk');

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const ls = (dir, re = /\.js$/) => (fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter((f) => re.test(f)).map((f) => `${dir}/${f}`) : []);

// ---------- grupperna: en ordbok per grupp, js/i18n/<språk>/<grupp>.js ----------
// kompis.js hör till kärnan utom objektet TEXT (delar-och-data). js/games (arkadspelen) ligger i butiken.
const DATA_BUTIK = new Set(['parodi.js']);   // namntabeller som inte ska översättas
const DELAR_I_BUTIK = new Set(['products.js', 'karriar-text.js']);
export const GROUPS = {
  karna: {
    namn: 'kärna',
    files: () => [...ls('js/core').filter((f) => !/\/(i18n|apptext)\.js$/.test(f)), 'js/main.js', 'js/shops/index.js', 'index.html'],
  },
  butik: {
    namn: 'butik',
    files: () => [...ls('js/shops/dator').filter((f) => { const b = f.split('/').pop(); return !DATA_BUTIK.has(b) && !DELAR_I_BUTIK.has(b); }), ...ls('js/games')],
  },
  delar: {
    namn: 'delar-och-data',
    files: () => [...ls('js/shops/dator/parts'), 'js/shops/dator/products.js', 'js/shops/dator/karriar-text.js', 'js/core/apptext.js', 'js/core/kompis.js', 'server/src/texter.js'],
  },
};
export const GROUP_IDS = Object.keys(GROUPS);
export const EXTRA_DICTS = ['framtid-delar', 'framtid-innehall', 'framtid-mal', 'utmaning'];
// vilken grupp en träff hör till (kompis.js delas mellan kärnan och delar-och-data)
export function groupOf(file, pos, special) {
  if (file === 'js/core/kompis.js') return special?.some(([a, b]) => pos >= a && pos < b) ? 'delar' : 'karna';
  for (const g of GROUP_IDS) if (GROUPS[g].files().includes(file)) return g;
  return null;
}

// ---------- vad är svensk text ----------
const SV_CH = /[åäöÅÄÖ]/;
const SV_ORD = new Set(('och att inte med till som av du din ditt dina kan har ingen inga inget eller när vill ska sig hos alla allt mer mest ' +
  'nya nytt ett varje efter innan sedan bara också kund kunden kunder kundens butik butiken butikens lagret lager datorn datorer dator ' +
  'spela starta tillbaka avbryt klar klart nivå lokal lokalen personal året dagar timmar minuter tack hej mitt mina oss vad vem hur ' +
  'fler första sista nästa förra pris priset kassan pengar spelet spel stäng öppna köper säljer betala betalt sparat ladda laddar ' +
  'nu ny nytt kompis kompisar grossist grossisten bygg bygga bygget lådan lådor skärm datorn ta emot tacka nej ja').split(' '));
// tekniska ord som får stå kvar oöversatta (enheter, förkortningar)
const TECH = new Set('kr st mhz ghz khz mb gb kb tb mbit fps cpu gpu ram usb pc dos ok x w v mm cm ms px hz rpm ide sata atx at isa pci pcie agp vga dvi hdmi lan wifi rgb led lcd crt ps xp nt me ssd hdd cd dvd mp vr ai bios post os ii iii iv'.split(' '));
const words = (t) => t.replace(/\{\w+\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').match(/[A-Za-zÅÄÖåäöÉéü]+/g) || [];
export function svensk(t) {
  t = String(t);
  if (!/[A-Za-zÅÄÖåäö]{2}/.test(t)) return false;
  if (/^(https?:|data:|#|\.\/|\.\.\/|[\w-]+\.(js|png|css|json|mp3|ogg|wav|html)$)/.test(t.trim())) return false;
  if (/^[a-zåäö]+\d+$/.test(t)) return false;   // lokal8
  // id:n och väljare: pixelverkstan_dator, .av-cv, kompis/ …
  if (/^[\wåäöÅÄÖ.\-/:#[\]=]+$/.test(t) && /[_.\-/:#[\]=]/.test(t) && !/[A-ZÅÄÖ]{2}/.test(t)) return false;
  if (SV_CH.test(t.replace(/<[^>]*>/g, ''))) return true;
  const w = words(t);
  if (w.some((x) => SV_ORD.has(x.toLowerCase()))) return true;
  // «Ta emot», «🏙 Staden» – mening med versal först, eller symbol + ord
  if (/^[A-ZÅÄÖ][a-zåäö]+( [a-zåäö]+)+[.!?…:]?$/.test(t.trim())) return true;
  if (/^[^\x00-\x7F\wåäöÅÄÖ]+\s*[A-ZÅÄÖa-zåäö][a-zåäö]{2,}/u.test(t.trim())) return true;
  return false;
}
// text mellan HTML-taggar: allt med ord som inte bara är tekniska räknas som spelartext
export const textRun = (t) => words(t).some((w) => w.length >= 2 && !TECH.has(w.toLowerCase()) && !/^[A-Z]{2,4}\d*$/.test(w));

// en mall utan svenska tecken som ändå är text: `Kostar ${x}`, ` (${n} kvar)` – men inte css, id:n, adresser
export function tplText(all) {
  const t = all.replace(/\{\d+\}/g, ' ');
  if (/\w[:/_.-]\u0001|\u0001[:/_.]\w|^\u0001?[:/_.]\w/.test(all.replace(/\{\d+\}/g, '\u0001'))) return false;
  if (/[=;{}[\]<>|\\]|\bpx\b|\b(rgba?|hsla?|translate|scale|rotate|calc|var|url|matrix)\(|^\s*[.#]|_|\w\/|\/\w|:\S|\.\w/.test(t.replace(/ \/ /g, ' '))) return false;
  return words(t).some((w) => w.length >= 3 && !TECH.has(w.toLowerCase()) && !CSS_ORD.has(w.toLowerCase()) && !/^[A-Z]{2,}\d*$/.test(w));
}

// ---------- tolka JS ----------
export function parse(src) {
  return acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true });
}
export const cook = (s) => s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r?\n|.)/g, (_, c) => {
  if (c[0] === 'u') return String.fromCodePoint(parseInt(c.replace(/[u{}]/g, ''), 16));
  if (c[0] === 'x') return String.fromCharCode(parseInt(c.slice(1), 16));
  if (c === '\n' || c === '\r\n') return '';
  return { n: '\n', t: '\t', r: '\r', 0: '\0' }[c] ?? c;
});
const T_FUN = new Set(['$t', '$tf', '$tc', '$k']);
// anrop vars strängargument är id:n, väljare, nycklar eller loggtext – inte spelartext
const ID_CALLS = new Set(['querySelector', 'querySelectorAll', 'getElementById', 'closest', 'matches', 'getItem', 'setItem', 'removeItem',
  'addEventListener', 'removeEventListener', 'emit', 'on', 'off', 'once', 'startsWith', 'endsWith', 'includes', 'indexOf', 'lastIndexOf',
  'split', 'getAttribute', 'hasAttribute', 'removeAttribute', 'toggleAttribute', 'has', 'get', 'delete', 'steg', 'event', 'track', 'logEvent',
  'postMessage', 'send', 'fetch', 'import', 'require', 'insertAdjacentHTML_pos']);
const CLASSLIST = new Set(['add', 'remove', 'toggle', 'contains', 'replace']);
const ID_KEYS = new Set(['id', 'key', 'type', 'kind', 'cat', 'k', 'act', 'cls', 'class', 'className', 'sound', 'ljud', 'steg', 'phase', 'mode', 'shop', 'slot', 'brand', 'look', 'src', 'href', 'font', 'color', 'col', 'bg', 'style', 'fill', 'ev', 'event', 'h', 'data']);
// egenskaper vars värde är spelartext även när det är ett ensamt ord («Tekniker»)
const UI_KEYS = new Set(['name', 'title', 'label', 'text', 'desc', 'msg', 'hint', 'say', 'tip', 'sub', 'namn', 'titel', 'rubrik', 'kort', 'short', 'long', 'help', 'info', 'note', 'verb', 'unit']);
// klassnamn och tillstånd som står i villkor inne i HTML-mallar
const CSS_ORD = new Set('low high mid max min warning error info hidden active disabled selected checked open done good bad warn owned gold red green blue small big left right top bottom none block flex auto inline grid new hot sale locked lock free full empty busy ready live off on yes no true false dim sel cur here mine you me them sv en nowrap center start end'.split(' '));
const calleeName = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null);
const isConsole = (c) => c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'console';

// sammanhanget för en sträng: 'klar' (redan översatt), 'id' (logik), 'skip' (nyckel, import …) eller 'ui'
function context(node, anc) {
  const p = anc[anc.length - 2];
  if (!p) return 'ui';
  if (p.type === 'Property' && p.key === node && !p.computed) return 'skip';
  if (p.type === 'MethodDefinition' || p.type === 'PropertyDefinition') return p.key === node ? 'skip' : 'ui';
  if (/^(Import|Export)/.test(p.type) || p.type === 'ImportExpression') return 'skip';
  if (p.type === 'TaggedTemplateExpression') return p.tag.type === 'Identifier' && p.tag.name === '$t' ? 'klar' : 'skip';
  if (p.type === 'CallExpression' || p.type === 'NewExpression') {
    if (p.callee === node) return 'skip';
    const n = calleeName(p.callee);
    if (p.callee.type === 'Identifier' && T_FUN.has(n)) return 'klar';
    if (isConsole(p.callee)) return 'skip';
    if (p.type === 'NewExpression' && /^(RegExp|Event|CustomEvent|URL|Worker|Audio|Image|URLSearchParams)$/.test(n)) return 'skip';
    if (ID_CALLS.has(n)) return 'id';
    if (CLASSLIST.has(n) && p.callee.type === 'MemberExpression' && calleeName(p.callee.object) === 'classList') return 'skip';
    if ((n === 'setAttribute' || n === 'setProperty') && p.arguments[0] === node) return 'skip';
    if (n === 'replace' || n === 'replaceAll') return p.arguments[0] === node ? 'id' : 'ui';
    return 'ui';
  }
  if (p.type === 'BinaryExpression' && /^[!=]==?$|^in$/.test(p.operator)) return 'id';
  if (p.type === 'SwitchCase' && p.test === node) return 'id';
  if (p.type === 'MemberExpression' && p.property === node) return 'id';
  if (p.type === 'Property' && p.value === node && !p.computed) {
    const k = p.key.type === 'Identifier' ? p.key.name : p.key.value;
    if (ID_KEYS.has(k)) return 'id';
  }
  if (p.type === 'AssignmentExpression' && p.right === node && p.left.type === 'MemberExpression') {
    const k = calleeName(p.left);
    if (k && ID_KEYS.has(k)) return 'id';
    if (k === 'id' || k === 'className' || k === 'cursor' || k === 'display') return 'id';
  }
  return 'ui';
}

// ---------- HTML i mallar: dela upp i textstycken och attribut ----------
const INLINE = new Set(['b', 'i', 'em', 'strong', 'small', 'br', 'kbd', 'u', 'sub', 'sup', 's', 'wbr']);
const UI_ATTR = /\s(title|placeholder|aria-label|alt|data-tip)\s*=\s*$/;
export const hasHtml = (t) => /<\/?[a-zA-Z][^<>]*>/.test(t);
export const structural = (t) => { const tags = t.match(/<\/?([a-zA-Z][a-zA-Z0-9]*)/g) || []; return tags.some((x) => !INLINE.has(x.replace(/[</]/g, '').toLowerCase())); };
// inline-taggarna i ett textstycke: [{a, b, name, close, br}] (index i stycket)
function tagsOf(r) {
  const out = [];
  for (let i = 0; i < r.length; i++) {
    if (r[i].ch !== '<') continue;
    let j = i + 1, s = '';
    while (j < r.length && r[j].ch !== undefined && r[j].ch !== '>') s += r[j++].ch;
    const m = /^(\/?)([a-zA-Z][a-zA-Z0-9]*)/.exec(s);
    if (!m || r[j]?.ch !== '>') continue;
    const name = m[2].toLowerCase();
    out.push({ a: i, b: j + 1, name, close: !!m[1], br: name === 'br' || name === 'wbr' });
    i = j;
  }
  return out;
}
// parts: [{q: raw, start}] och [{e: src, start, end}] (start/end för uttryck = från '${' till efter '}')
// returnerar stycken [{start, end, key, attr}] som är spelartext
function htmlRuns(parts) {
  const toks = [];
  for (const p of parts) {
    if (p.q !== undefined) for (let i = 0; i < p.q.length; i++) toks.push({ ch: p.q[i], pos: p.start + i });
    else toks.push({ e: p.e, start: p.start, end: p.end });
  }
  const runs = [], code = [];
  let state = 'text', run = [], quote = null, tagTxt = '';
  const simple = (e) => !/[<`]/.test(e) && e.length < 90;
  const flush = (attr = false) => {
    let a = 0, b = run.length;
    while (a < b && run[a].ch !== undefined && /\s/.test(run[a].ch)) a++;
    while (b > a && run[b - 1].ch !== undefined && /\s/.test(run[b - 1].ch)) b--;
    let r = run.slice(a, b);
    run = [];
    // taggar i kanterna som inte har sin partner i stycket (</i><i>leverans …) lämnas utanför
    for (let guard = 0; guard < 20 && r.length; guard++) {
      const tg = tagsOf(r);
      const first = tg[0], last = tg[tg.length - 1];
      const lead = first && first.a === 0 && (first.close || !tg.some((x) => x.close && x.name === first.name && x.a > first.a)) && !first.br;
      const trail = last && last.b === r.length && (!last.close || !tg.some((x) => !x.close && x.name === last.name && x.a < last.a)) && !last.br;
      if (!lead && !trail) break;
      if (lead) r = r.slice(first.b);
      else r = r.slice(0, last.a);
      while (r.length && r[0].ch !== undefined && /\s/.test(r[0].ch)) r.shift();
      while (r.length && r[r.length - 1].ch !== undefined && /\s/.test(r[r.length - 1].ch)) r.pop();
    }
    if (!r.length) return;
    let key = '', n = 0;
    for (const t of r) key += t.ch !== undefined ? t.ch : `{${n++}}`;
    const lit = r.filter((t) => t.ch !== undefined).map((t) => t.ch).join('');
    if (!textRun(lit)) return;
    const f = r[0], l = r[r.length - 1];
    runs.push({ start: f.ch !== undefined ? f.pos : f.start, end: l.ch !== undefined ? l.pos + 1 : l.end, key: cook(key), attr });
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (state === 'text') {
      if (t.e !== undefined) { if (simple(t.e)) run.push(t); else flush(); continue; }
      if (t.ch === '<') {
        // titta fram till '>' i samma bit: inline-tagg utan uttryck följer med i textstycket
        let j = i + 1, s = '';
        while (j < toks.length && toks[j].ch !== undefined && toks[j].ch !== '>' && toks[j].ch !== '<') s += toks[j++].ch;
        const m = /^\/?([a-zA-Z][a-zA-Z0-9]*)/.exec(s);
        if (m && INLINE.has(m[1].toLowerCase()) && toks[j]?.ch === '>') { for (let k = i; k <= j; k++) run.push(toks[k]); i = j; continue; }
        if (!m && !/^[!/]/.test(s)) { run.push(t); continue; }   // '<' som text (t.ex. «< 5»)
        flush(); state = 'tag'; tagTxt = ''; continue;
      }
      run.push(t);
    } else if (state === 'tag') {
      if (t.e !== undefined) { tagTxt += ' X'; code.push([t.start, t.end]); continue; }
      if (t.ch === '>') { state = 'text'; continue; }
      if (t.ch === '"' || t.ch === "'") { quote = t.ch; state = UI_ATTR.test(tagTxt) ? 'attrUi' : 'attr'; tagTxt += '='; continue; }
      tagTxt += t.ch;
    } else if (state === 'attr') {
      if (t.e !== undefined) code.push([t.start, t.end]);
      else if (t.ch === quote) state = 'tag';
    } else if (state === 'attrUi') {
      if (t.ch === quote) { flush(true); state = 'tag'; continue; }
      if (t.e !== undefined && !simple(t.e)) { flush(true); continue; }
      run.push(t);
    }
  }
  if (state === 'text') flush();
  runs.code = code;
  return runs;
}

// ---------- en fil ----------
// returnerar { findings, keys, edits, special }:
//  findings: svensk text som inte går genom $t  {pos, line, text, kind: 'ui'|'id'|'html'|'skarv'}
//  keys:     nycklarna som koden slår upp        {pos, key}
//  edits:    det i18n-wrap gör                    {pos, del, text}
export function analyze(src) {
  const ast = parse(src);
  const findings = [], keys = [], edits = [], special = [];
  const lineOf = (() => { const starts = [0]; for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1); return (pos) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; }; })();
  // «i18n-ok» på raden, eller en kommentar «i18n-ok: Pixel | verkstan» någonstans i filen = medvetet oöversatt
  const okSet = new Set();
  for (const m of src.matchAll(/i18n-ok:([^\n*]*)/g)) for (const x of m[1].split('|')) if (x.trim()) okSet.add(x.trim());
  const okLine = (pos) => { const l = lineOf(pos); const a = src.lastIndexOf('\n', pos) + 1, b = src.indexOf('\n', pos); return /i18n-ok/.test(src.slice(a, b < 0 ? undefined : b)) || l === 0; };
  // returnerar false när texten är medvetet oöversatt (i18n-ok) – då slås den inte heller in
  const add = (pos, text, kind) => { if (okLine(pos) || okSet.has(String(text).trim())) return false; findings.push({ pos, line: lineOf(pos), text, kind }); return true; };
  const ins = (pos, text) => edits.push({ pos, del: 0, text });
  const tplParts = (node) => {
    const parts = [];
    node.quasis.forEach((q, i) => {
      parts.push({ q: src.slice(q.start, q.end), start: q.start });
      const e = node.expressions[i];
      if (e) parts.push({ e: src.slice(e.start, e.end), start: q.end, end: node.quasis[i + 1].start });
    });
    return parts;
  };
  // uttryck som står i en tagg eller i ett attribut som class/data-*: klassnamn och id:n, inte text
  const code = [];
  walk.full(ast, (n) => {
    if (n.type !== 'TemplateLiteral' || !n.quasis.some((q) => /<[a-zA-Z/]/.test(q.value.raw))) return;
    code.push(...htmlRuns(tplParts(n)).code);
  });
  const inCode = (n) => code.some(([a, b]) => n.start >= a && n.end <= b);
  walk.ancestor(ast, {
    VariableDeclarator(node) { if (node.id.type === 'Identifier' && node.id.name === 'TEXT') special.push([node.start, node.end]); },
    CallExpression(node) {
      if (node.callee.type !== 'Identifier' || !T_FUN.has(node.callee.name)) return;
      const a = node.arguments[node.callee.name === '$tc' ? 1 : 0];
      if (a?.type === 'Literal' && typeof a.value === 'string') keys.push({ pos: a.start, key: a.value });
      else if (a?.type === 'TemplateLiteral' && !a.expressions.length) keys.push({ pos: a.start, key: a.quasis[0].value.cooked });
      if (node.callee.name === '$tc' && node.arguments[0]?.type === 'Literal' && a?.type === 'Literal') keys.push({ pos: a.start, key: `${node.arguments[0].value}|${a.value}` });
    },
    TaggedTemplateExpression(node) {
      if (node.tag.type !== 'Identifier' || node.tag.name !== '$t') return;
      keys.push({ pos: node.start, key: node.quasi.quasis.map((q) => q.value.cooked).reduce((a, p, i) => a + (i ? `{${i - 1}}` : '') + p, '') });
    },
    Literal(node, _st, anc) {
      if (typeof node.value !== 'string' || node.regex) return;
      const v = node.value;
      const pp = anc[anc.length - 2];
      const uiKey = pp?.type === 'Property' && pp.value === node && UI_KEYS.has(pp.key.name || pp.key.value);
      // ett ensamt ord i ett villkor som skrivs in i en text: `${snabb ? 'snabb' : 'lagade'}`
      const iText = anc.slice(-5, -1).some((a) => a.type === 'TemplateLiteral' || (a.type === 'BinaryExpression' && a.operator === '+'));
      const ordITxt = iText && pp?.type === 'ConditionalExpression' && /^[A-ZÅÄÖa-zåäö][a-zåäö]{2,}( [a-zåäö]+)*[!.?…]?$/.test(v) && !CSS_ORD.has(v);
      const htmlish = hasHtml(v) && structural(v) && textRun(v.replace(/<[^>]*>/g, ' '));
      if (!htmlish && !svensk(v) && !ordITxt && !(uiKey && /^[A-ZÅÄÖ][a-zåäö]+$/.test(v))) return;
      let ctx = context(node, anc);
      if (ctx === 'klar' || ctx === 'skip') return;
      if (ctx === 'ui' && inCode(node)) ctx = 'id';
      const p0 = anc[anc.length - 2];
      // listor med namn och ord (efternamn, slumpord): data, inte text
      if (p0.type === 'ArrayExpression' && p0.elements.length >= 5 && p0.elements.every((e) => e?.type === 'Literal' && typeof e.value === 'string' && !/\s/.test(e.value))) return;
      // ett ensamt ord med gemener utan åäö (lokal, bygg, kompis) är nästan alltid ett id – utom när det skrivs in i en text
      if (/^[a-z]+$/.test(v) && !iText && ctx === 'ui') ctx = 'id';
      if (ctx === 'id') { add(node.start, v, 'id'); return; }
      const p = anc[anc.length - 2];
      if (p.type === 'BinaryExpression' && p.operator === '+') add(node.start, v, 'skarv');
      if (hasHtml(v) && structural(v)) {
        const raw = src.slice(node.start + 1, node.end - 1);
        if (/`|\$\{/.test(raw)) { add(node.start, v, 'html'); return; }
        const runs = htmlRuns([{ q: raw, start: node.start + 1 }]);
        if (!runs.length || !add(node.start, v, 'ui')) return;
        edits.push({ pos: node.start, del: 1, text: '`' }, { pos: node.end - 1, del: 1, text: '`' });
        for (const r of runs) { ins(r.start, '${$t`'); ins(r.end, '`}'); }
        return;
      }
      if (!add(node.start, v, 'ui')) return;
      ins(node.start, '$t('); ins(node.end, ')');
    },
    TemplateLiteral(node, _st, anc) {
      let ctx = context(node, anc);
      if (ctx === 'ui' && inCode(node)) ctx = 'id';
      if (ctx === 'klar' || ctx === 'skip') return;
      const parts = tplParts(node);
      const all = node.quasis.map((q) => q.value.cooked ?? q.value.raw).reduce((a, p, i) => a + (i ? `{${i - 1}}` : '') + p, '');
      if (!node.quasis.some((q) => /[A-Za-zÅÄÖåäö]{2}/.test(q.value.raw))) return;
      if (hasHtml(all) && structural(all)) {
        const runs = htmlRuns(parts);
        for (const r of runs) {
          if (ctx === 'id') { add(r.start, r.key, 'id'); continue; }
          if (add(r.start, r.key, 'ui')) { ins(r.start, '${$t`'); ins(r.end, '`}'); }
        }
        return;
      }
      if (!svensk(all) && !(hasHtml(all) && textRun(all)) && !tplText(all)) return;
      if (ctx === 'id') { add(node.start, all, 'id'); return; }
      if (!add(node.start, all, 'ui')) return;
      ins(node.start, '$t');
    },
  }, undefined, {});
  return { ast, findings, keys, edits, special };
}

// index.html: textnoder och platshållare (translateDom i js/core/i18n.js översätter dem vid start)
export function analyzeHtml(src) {
  const findings = [], keys = [];
  const body = src.replace(/<script[\s\S]*?<\/script>/g, (m) => ' '.repeat(m.length)).replace(/<!--[\s\S]*?-->/g, (m) => ' '.repeat(m.length)).replace(/<head>[\s\S]*?<\/head>/, (m) => ' '.repeat(m.length));
  const line = (pos) => src.slice(0, pos).split('\n').length;
  for (const m of body.matchAll(/>([^<>]+)</g)) {
    const t = m[1].trim();
    if (t && /[A-Za-zÅÄÖåäö]{2}/.test(t)) keys.push({ pos: m.index + 1, key: t });
  }
  for (const m of body.matchAll(/\s(?:placeholder|title|aria-label)="([^"]+)"/g)) keys.push({ pos: m.index, key: m[1] });
  for (const k of keys) k.line = line(k.pos);
  return { findings, keys };
}

// alla filer, med grupp per träff
export function scanAll() {
  const out = [];
  const seen = new Set();
  for (const g of GROUP_IDS) for (const f of GROUPS[g].files()) {
    if (seen.has(f) || !fs.existsSync(path.join(ROOT, f))) continue;
    seen.add(f);
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n?/g, '\n');
    if (f.endsWith('.html')) { const r = analyzeHtml(src); out.push({ file: f, ...r, group: () => 'karna' }); continue; }
    let r;
    try { r = analyze(src); } catch (e) { out.push({ file: f, error: e.message, findings: [], keys: [], group: () => g }); continue; }
    out.push({ file: f, ...r, group: (pos) => groupOf(f, pos, r.special) || g });
  }
  return out;
}

// ordböckerna för ett språk: { grupp: { nyckel: översättning } }
export async function loadDicts(lang = 'en') {
  const { pathToFileURL } = await import('url');
  const d = {};
  const las = async (namn) => { const p = path.join(ROOT, 'js/i18n', lang, `${namn}.js`); return fs.existsSync(p) ? (await import(pathToFileURL(p).href + '?' + Date.now())).default || {} : {}; };
  // framtid-*: utbyggnadens egna ordböcker (docs/FRAMTIDEN.md) gäller för alla grupper, precis som i spelet (core/i18n.js)
  const extra = Object.assign({}, ...(await Promise.all(EXTRA_DICTS.map(las))));
  for (const g of GROUP_IDS) d[g] = { ...(await las(g)), ...extra };
  return d;
}
export { rel };

// SPRÅKEN – Computer Store Tycoon ska finnas på engelska (och fler språk senare). docs/SPRAK.md har hela upplägget.
//
// Svenskan är källan. Varje text som spelaren ser skrivs på svenska i koden och slås upp i det valda språkets
// ordböcker: js/i18n/<språk>/<grupp>.js, en tabell { 'svensk text': 'översättning' }. Nyckeln ÄR den svenska texten.
// Saknas en översättning visas engelskan (för engelskan: svenskan), så inget går sönder medan översättningen pågår.
//
//   $t('Grossist')                       vanlig text
//   $t`Lönen dras: ${$kr(lon)}`          mall: nyckeln blir "Lönen dras: {0}" (uttrycken numreras från 0)
//   $tf('Hej {namn}!', { namn })         färdig mall med namngivna platshållare (eller {0} {1} … med fler argument)
//   $tc('knapp', 'Spara')                samma svenska ord men annan översättning: nyckeln "knapp|Spara" går före "Spara"
//   $k('Källarhålan')                    text som också är ett id i logiken: lämnas orörd här, översätts där den visas
//   $n(1234.5, 1)  → "1 234,5" / "1,234.5"      tal efter språk (heltal om inget antal decimaler anges)
//   $kr(26730)     → "26 730 kr" / "26,730 kr"  pengar efter språk
//   $ord(3)        → "3:e" / "3rd"                ordningstal
//   LANG, LANGS, VALBARA, RTL, setLang(id), translateDom(rot)
//
// Valutan (beslut 2026-12-13): engelska visar samma KRONOR med «kr». Butiken ligger i Sverige 1983–2026, och priserna,
// prisindexet, målen i karriären («tjäna 100 000 kr»), lönerna och det man själv skriver in är kronor. Om dollar
// (kr / 10) ska in senare räcker det att ändra `v` för språket nedan, men först när alla belopp går genom $kr.
//
// Språket väljs: ?lang=xx → sparat val (pixelverkstan_lang) → testrobotar (navigator.webdriver) spelar på svenska →
// enhetens språk, om det språket är klart (LANGS[].klar) → annars engelska. I Node (simuleringen, verktygen) alltid svenska.
// Ordböckerna laddas med top-level await, så varje modul som importerar $t har dem redan när den körs.

// sym = valutatecken, fore = före beloppet, f = kronor → valutan, tus/dec = tusentals- och decimaltecken
const V = (sym, fore, f, tus, dec) => ({ sym, fore, f, tus, dec });
// klar = språket är översatt och visas i språkvalet och väljs efter enhetens språk. Ett språk som inte är klart nås
// bara med ?lang=xx (för översättare och speltest) och visar engelskan där översättningen saknas.
// rtl = skrivs från höger till vänster (dir="rtl" på dokumentet). Inget av de 15 språken just nu: arabiska byttes mot
// japanska 2026-12-14, se BESLUT.md, men stödet finns kvar om ett sådant språk kommer till.
// alias = enhetens språkkoder som också ger språket (no/nn → norska bokmål)
export const LANGS = [
  { id: 'sv', name: 'Svenska', locale: 'sv-SE', v: V('kr', false, 1, ' ', ','), klar: true },
  { id: 'en', name: 'English', locale: 'en-US', v: V('kr', false, 1, ',', '.'), klar: true },
  { id: 'es', name: 'Español', locale: 'es-ES', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'de', name: 'Deutsch', locale: 'de-DE', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'fr', name: 'Français', locale: 'fr-FR', v: V('kr', false, 1, '\u202f', ','), klar: true },
  { id: 'it', name: 'Italiano', locale: 'it-IT', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'pt', name: 'Português', locale: 'pt-BR', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'pl', name: 'Polski', locale: 'pl-PL', v: V('kr', false, 1, ' ', ','), klar: true },
  { id: 'nl', name: 'Nederlands', locale: 'nl-NL', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'nb', name: 'Norsk', locale: 'nb-NO', v: V('kr', false, 1, ' ', ','), alias: ['no', 'nn'], klar: true },
  { id: 'da', name: 'Dansk', locale: 'da-DK', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'tr', name: 'Türkçe', locale: 'tr-TR', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'id', name: 'Bahasa Indonesia', locale: 'id-ID', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'vi', name: 'Tiếng Việt', locale: 'vi-VN', v: V('kr', false, 1, '.', ','), klar: true },
  { id: 'ja', name: '日本語', locale: 'ja-JP', v: V('kr', false, 1, ',', '.'), klar: true },
];
// ordböckernas grupper (en fil per grupp i js/i18n/<språk>/, så att flera översättare kan arbeta samtidigt)
// framtid-*: utbyggnaden Framtiden 2027–2036 (docs/FRAMTIDEN.md), egna ordböcker så att flera kan översätta samtidigt
// utmaning: utbyggnaden Utmaningarna (1.2, docs/UTMANINGAR.md)
export const GRUPPER = ['karna', 'butik', 'delar', 'framtid-delar', 'framtid-innehall', 'framtid-mal', 'utmaning'];
const KEY = 'pixelverkstan_lang';
const known = (id) => LANGS.some((l) => l.id === id);
const klart = (id) => LANGS.some((l) => l.id === id && l.klar);
// enhetens språkkod (sv-SE, pt-BR, nn …) → vårt id, eller null
export function franEnhet(kod) {
  const k = String(kod || '').toLowerCase().split(/[-_]/)[0];
  const l = LANGS.find((x) => x.id === k || x.alias?.includes(k));
  return l ? l.id : null;
}
const WEB = typeof window !== 'undefined' && typeof document !== 'undefined';
function pick() {
  if (!WEB) return 'sv';
  try { const q = new URLSearchParams(location.search).get('lang'); if (known(q)) return q; } catch { /* ok */ }
  try { const s = localStorage.getItem(KEY); if (klart(s)) return s; } catch { /* privat läge */ }
  if (typeof navigator !== 'undefined' && navigator.webdriver) return 'sv';
  const lista = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const l of lista) { const id = franEnhet(l); if (id && klart(id)) return id; }
  return lista.length ? 'en' : 'sv';
}
export const LANG = pick();
export const LANG_INFO = LANGS.find((l) => l.id === LANG);
export const SV = LANG === 'sv';
export const RTL = !!LANG_INFO.rtl;
// språken som visas i språkvalet: de klara, och det valda även om det inte är klart (?lang=xx)
export const VALBARA = LANGS.filter((l) => l.klar || l.id === LANG);
if (WEB) { document.documentElement.lang = LANG; document.documentElement.dir = RTL ? 'rtl' : 'ltr'; }
// japanskan: DotGothic16 laddas bara när sådana tecken visas (unicode-range), men canvas ritar med reservtypsnittet tills
// det finns – hämta det direkt
if (WEB && LANG === 'ja') document.fonts?.load?.('16px "DotGothic16"', 'あア漢').catch(() => {});

let DICT = {};
// ett språk utom svenska och engelska lägger sin ordbok ovanpå engelskans: saknas en översättning visas engelskan
const laddaSprak = (id) => Promise.all(GRUPPER.map((g) => import(`../i18n/${id}/${g}.js`).then((m) => m.default || {}, (e) => { if (id === LANG) console.warn(`språket ${id}/${g} kunde inte laddas:`, e); return {}; })));
let EN = null, EGNA = null;
if (!SV) {
  const [bas, egna] = await Promise.all([LANG === 'en' ? [] : laddaSprak('en'), laddaSprak(LANG)]);
  DICT = Object.assign({}, ...bas, ...egna);
  if (LANG !== 'en') { EN = Object.assign({}, ...bas); EGNA = Object.assign({}, ...egna); }
}
// Pixelskyltarna (core/floor-pix.js, core/pixfont.js) har bara latinska bokstäver. En skylttext med japanska tecken
// visas därför på engelska, som skyltar i japanska butiker ofta är (docs/SPRAK-1.2.md). Det som inte hittas här ritas
// tecken för tecken med DotGothic16 (floor-pix.js).
const EJ_LATIN = /[\u3000-\u9fff\uff00-\uffef]/;
let OMVAND = null;
export function skylt(s) {
  s = String(s ?? '');
  if (!EGNA || !EJ_LATIN.test(s)) return s;
  if (!OMVAND) {
    OMVAND = new Map();
    for (const [k, v] of Object.entries(EGNA)) if (typeof v === 'string' && v && typeof EN[k] === 'string' && EN[k]) { OMVAND.set(v, EN[k]); OMVAND.set(v.toUpperCase(), EN[k]); }
  }
  return OMVAND.get(s) ?? s;
}
// texter som saknar översättning (tools/i18n-test.mjs läser window.__i18nMiss)
const MISS = new Set();
if (WEB) window.__i18nMiss = MISS;
function look(key) {
  const v = DICT[key];
  if (typeof v === 'string' && v !== '') return v;
  MISS.add(key);
  return key;
}
// mallarna anropas i ritlooparna varje bildruta: översättningen per anropsställe slås upp en gång
const keyOf = (parts) => parts.reduce((a, p, i) => a + (i ? `{${i - 1}}` : '') + p, '');
const TPL = new WeakMap();
function compiled(parts) {
  let c = TPL.get(parts);
  if (c) return c;
  const key = keyOf(parts), tr = look(key), segs = [];
  let last = 0;
  tr.replace(/\{(\d+)\}/g, (m, i, at) => { segs.push(tr.slice(last, at), +i); last = at + m.length; return m; });
  segs.push(tr.slice(last));
  c = { segs };
  if (typeof DICT[key] === 'string') TPL.set(parts, c);
  return c;
}
const str = (v) => (v === undefined || v === null ? '' : String(v));
export function $t(s, ...vals) {
  if (Array.isArray(s) && s.raw) {
    if (SV) { let out = s[0]; for (let i = 1; i < s.length; i++) out += str(vals[i - 1]) + s[i]; return out; }
    let out = '';
    for (const x of compiled(s).segs) out += typeof x === 'string' ? x : str(vals[x]);
    return out;
  }
  if (s === undefined || s === null) return '';
  return SV ? String(s) : look(String(s));
}
// {namn} ur ett objekt, eller {0} {1} … ur argumenten
export function $tf(key, ...vals) {
  const named = vals.length === 1 && vals[0] && typeof vals[0] === 'object';
  return $t(key).replace(/\{(\w+)\}/g, (m, k) => (named ? (k in vals[0] ? str(vals[0][k]) : m) : (/^\d+$/.test(k) && +k < vals.length ? str(vals[+k]) : m)));
}
export function $tc(ctx, s) {
  if (SV) return String(s);
  const v = DICT[`${ctx}|${s}`];
  return typeof v === 'string' && v !== '' ? v : $t(s);
}
export const $k = (s) => s;

// ---------- tal och pengar ----------
const V0 = LANG_INFO.v;
function grupp(heltal) { return heltal.replace(/\B(?=(\d{3})+(?!\d))/g, V0.tus); }
export function $n(x, dec = 0) {
  x = Number(x);
  if (!Number.isFinite(x)) return String(x);
  if (SV && !dec) return Math.round(x).toLocaleString('sv-SE');
  const s = Math.abs(x).toFixed(dec), [h, d] = s.split('.');
  const neg = x < 0 && +s !== 0 ? '-' : '';
  return neg + grupp(h) + (d ? V0.dec + d : '');
}
export function $kr(x, dec = 0) {
  const n = $n(Number(x) * V0.f, dec);
  return V0.fore ? `${V0.sym}${n}` : `${n} ${V0.sym}`;
}

// ordningstal: 1:a 2:a 3:e … 21:a / 1st 2nd 3rd 4th … 11th 21st / 1. (de da nb pl tr) / 1º (es it pt) / 1er 2e (fr) / 1e (nl) / 1位 (ja)
export function $ord(n) {
  n = Math.round(Number(n));
  const t = n % 10, h = n % 100;
  switch (LANG) {
    case 'sv': return `${n}:${(t === 1 || t === 2) && h !== 11 && h !== 12 ? 'a' : 'e'}`;
    case 'en': return `${n}${t === 1 && h !== 11 ? 'st' : t === 2 && h !== 12 ? 'nd' : t === 3 && h !== 13 ? 'rd' : 'th'}`;
    case 'de': case 'da': case 'nb': case 'pl': case 'tr': return `${n}.`;
    case 'es': case 'it': case 'pt': return `${n}º`;
    case 'fr': return n === 1 ? '1er' : `${n}e`;
    case 'nl': return `${n}e`;
    case 'id': return `ke-${n}`;
    case 'vi': return `thứ ${n}`;
    case 'ja': return `${n}位`;
    default: return `${n}`;
  }
}

// ---------- byta språk ----------
export function setLang(id) {
  if (!known(id) || id === LANG || !WEB) return;
  try { localStorage.setItem(KEY, id); } catch { /* ok */ }
  const u = new URL(location.href); u.searchParams.delete('lang');
  location.replace(u.toString());
}
// den statiska texten i index.html (knappar, platshållare): översätts en gång vid start
export function translateDom(rot) {
  if (SV || !rot) return;
  const w = document.createTreeWalker(rot, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue, s = t.trim();
    if (!s || !/[A-Za-zÅÄÖåäö]{2}/.test(s) || n.parentElement?.closest('script,style')) continue;
    const tr = $t(s);
    if (tr !== s) n.nodeValue = t.replace(s, tr);
  }
  for (const a of ['placeholder', 'title', 'aria-label']) for (const el of rot.querySelectorAll(`[${a}]`)) el.setAttribute(a, $t(el.getAttribute(a)));
}

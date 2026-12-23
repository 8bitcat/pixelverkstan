// 💬 Snabbfraser i samarbetsläget (App Store-riktlinje 1.2, 2026-12-13): ingen fritext mellan spelarna, bara färdiga
// fraser och pixlade emojis. Över nätet går en NYCKEL ({ t: 'chat', k: 'packa' }), aldrig text – mottagaren visar frasen
// på sitt eget språk ($t), och en okänd nyckel (äldre/manipulerad klient) visas inte alls.
//
//   FRASER, EMOJI        listorna (nyckel → svensk text / pixelikon)
//   KANDA                Set med alla giltiga nycklar
//   frasText(k)          → texten på spelarens språk (emoji: tecknet) eller null
//   emojiBild(k, skala)  → canvas med den pixlade emojin (null om k inte är en emoji)
//   emojiRit(k, skala)   → samma bild cachad (för drawImage)
//   emojiUrl(k)          → data-URL (för <img> i chattloggen), cachad
import { $t } from './i18n.js';

export const FRASER = [
  { k: 'hej', t: $t('Hej!') },
  { k: 'kund', t: $t('Jag tar kunden') },
  { k: 'packa', t: $t('Kan du packa upp lådan?') },
  { k: 'bygger', t: $t('Jag bygger datorn') },
  { k: 'hjalp', t: $t('Kan du hjälpa mig?') },
  { k: 'komhit', t: $t('Kom hit') },
  { k: 'vanta', t: $t('Vänta lite') },
  { k: 'grossist', t: $t('Jag handlar hos grossisten') },
  { k: 'bra', t: $t('Bra jobbat!') },
  { k: 'tack', t: $t('Tack!') },
  { k: 'ja', t: $t('Ja') },
  { k: 'nej', t: $t('Nej') },
  { k: 'hejda', t: $t('Hej då!') },
];

// pixelemojis 9×9: . = genomskinlig, k = kontur, y = gul, d = mörkgul, w = vit, r = röd, s = silver, g = grön, b = blå, o = orange, p = rosa
const F = { k: '#2a1c1e', y: '#f5c542', d: '#c48a2a', w: '#ffffff', r: '#e23b4a', s: '#b8bec8', g: '#45b964', b: '#7ee8fa', o: '#ff9a4d', p: '#ff7ab6' };
export const EMOJI = [
  { k: 'tumme', e: '👍', px: ['...kk....', '..kyyk...', '..kyyk...', '.kkyykkk.', 'kyykyyyyk', 'kyykyyddk', 'kyykyyyyk', 'kyykyyddk', '.kkkkkkk.'] },
  { k: 'skratt', e: '😂', px: ['..kkkkk..', '.kyyyyyk.', 'kykykkyky', 'bkyyyyykb', 'kykkkkkyk', 'kykwwwkyk', 'bykrrrkyb', '.kykkkyk.', '..kkkkk..'] },
  { k: 'verktyg', e: '🔧', px: ['.....kk.k', '....kssks', '....kssk.', '...kssk..', '..kssk...', '.kssk....', 'kssk.....', 'ksk......', '.k.......'] },
  { k: 'pengar', e: '💰', px: ['...kkk...', '....k....', '..kdddk..', '.kddyddk.', 'kddykyddk', 'kdyyyyydk', 'kddykyddk', '.kddyddk.', '..kkkkk..'] },
  { k: 'fest', e: '🎉', px: ['p..b..y..', '..y...p.b', '.b..o....', '.....kk..', '....kyyk.', '...kyyok.', '..kyyok..', '.kooyk...', 'kkkkk....'] },
  { k: 'hjarta', e: '❤️', px: ['.........', '.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....'] },
  { k: 'wow', e: '😮', px: ['..kkkkk..', '.kyyyyyk.', 'kykyyykyk', 'kykyyykyk', 'kyyykyyyk', 'kyykwkyyk', 'kyykkkyyk', '.kyyyyyk.', '..kkkkk..'] },
  { k: 'vinka', e: '👋', px: ['.k.k.k...', 'kykykyk..', 'kykykyk.k', 'kykykykyk', 'kyyyyykyk', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '...kkk...'] },
];

export const KANDA = new Set([...FRASER.map((f) => f.k), ...EMOJI.map((e) => e.k)]);
const FRAS = new Map(FRASER.map((f) => [f.k, f]));
const EMO = new Map(EMOJI.map((e) => [e.k, e]));
export const arEmoji = (k) => EMO.has(k);

export function frasText(k) {
  if (FRAS.has(k)) return FRAS.get(k).t;
  if (EMO.has(k)) return EMO.get(k).e;
  return null;
}

export function emojiBild(k, skala = 3) {
  const em = EMO.get(k);
  if (!em || typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = 9 * skala; cv.height = 9 * skala;
  const ctx = cv.getContext('2d');
  em.px.forEach((rad, y) => [...rad].forEach((c, x) => { if (F[c]) { ctx.fillStyle = F[c]; ctx.fillRect(x * skala, y * skala, skala, skala); } }));
  cv.className = 'pix-emoji';
  return cv;
}
// samma bild, cachad, för ritande på canvas (pratbubblorna på golvet, floor.js) – läggs aldrig in i DOM:en
const RIT = new Map();
export function emojiRit(k, skala = 3) {
  const n = k + '|' + skala;
  if (!RIT.has(n)) RIT.set(n, emojiBild(k, skala));
  return RIT.get(n);
}
const URLS = new Map();
export function emojiUrl(k) {
  if (!URLS.has(k)) { const cv = emojiBild(k, 4); URLS.set(k, cv ? cv.toDataURL() : ''); }
  return URLS.get(k);
}

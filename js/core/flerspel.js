// 🎮 «Fler spel från 8bitcat» (grundregel 9, stats-server/TRE-REGLER-BRIEF.md): våra andra appar i App Store, med
// ikon och App Store-namn på spelarens språk. Ett tryck öppnar App Store med kampanjkoden ct=computerstoretycoon-flerspel,
// så att App Store Connect visar hur många som kom härifrån. Ikonerna ligger i appen (assets/flerspel/<id>.jpg, 144 px,
// hämtade med tools/flerspel-hamta.py), så rutan fungerar utan nät. Appen själv visas aldrig. Appar som bara finns
// på svenska visas bara för den som spelar på svenska. Nya appar läggs in här när de är live (går ut med OTA).
// Rutan ritas i spelets egen stil (core/ui.js openModal + css/app.css), aldrig som helskärmsannons.
import { T } from './apptext.js';
import { APP } from './applage.js';
import { oppnaLank } from './betyg.js';
import { $t } from './i18n.js';

export const FLERSPEL = [
  { id: '6818844405', namn: { sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim', '*': 'Pixelcity' } },
  { id: '6839119728', namn: { sv: 'Mobilfabriken: Tycoon', '*': 'Smartphone Empire' } },
  { id: '6840295031', namn: { sv: 'Imperium: Lagar & Nationer', '*': 'Imperium: Laws & Nations' } },
  { id: '6843512242', namn: { '*': 'Last Fire: Survive the Night' } },
  { id: '6843474604', namn: { '*': 'Moon Dust Inc' } },
  { id: '6843678986', namn: { '*': '2011 Jupiter Incident Lite' } },   // gratisversionen hellre än fullversionen
  { id: '6844266864', namn: { '*': 'Add & Conquer' } },
  { id: '6845551031', namn: { '*': 'Survive the Sea' } },
  { id: '6845627013', namn: { '*': 'Kurvkungen' } },
  { id: '6841989640', namn: { sv: 'Momiji: Lär dig japanska', '*': 'Momiji: Learn Japanese' } },   // i18n-ok (namnet finns redan per språk)
  { id: '6840662887', namn: { '*': 'Strength Stretching' } },
  { id: '6821125548', namn: { sv: 'Pixelskolan: Matte & läxor' }, bara: 'sv' },   // i18n-ok               // bara på svenska
  { id: '6842198520', namn: { sv: 'Elprisprognos: Elpris idag' }, bara: 'sv' }, // bara i den svenska butiken
];
export const KAMPANJ = 'computerstoretycoon-flerspel';
// spelarens språk: spelet finns på svenska; engelska när det kommer (core/i18n saknas än – telefonens språk avgör)
export const sprak = () => { try { return /^sv/i.test(document.documentElement.lang || navigator.language || 'sv') ? 'sv' : 'en'; } catch { return 'sv'; } };
export function listan(s = sprak()) {
  return FLERSPEL.filter((a) => a.id !== APP.appleId && (!a.bara || a.bara === s))
    .map((a) => ({ ...a, visa: a.namn[s] || a.namn['*'] || a.namn.sv, lank: `https://apps.apple.com/app/id${a.id}?pt=129555837&ct=${KAMPANJ}&mt=8`, ikon: `assets/flerspel/${a.id}.jpg` }));
}

// Listan från appar.8bitcat.io (js/flerspel8.js, Kontrolltornet 2026-12-15): alla våra spel som är ute i spelarens land, på
// dess språk, nyast först. Rutan visar först den inbyggda listan och byter när svaret kommer (sparas 12 h i flerspel8).
// Utan nät eller om servern inte svarar står den inbyggda listan kvar.
export const BUNDLE = 'io.eightbitcat.computerstoretycoon';
const reserv = (lista) => lista.map((a) => ({ id: a.id, bundle: '', namn: a.visa, ikon: a.ikon, url: a.lank }));
const EGNA_IKONER = new Set(FLERSPEL.map((a) => a.id));
export function openFlerspel(UI, { onBack = null } = {}) {
  let lista = reserv(listan());
  const rita = () => `<p class="app-intro">${T.flerspelIntro}</p>
    <div class="flerspel">${lista.map((a) => `<button class="flerspel-app" data-app="${UI.esc(a.id)}"><img src="${UI.esc(a.ikon)}" alt="" width="72" height="72" loading="lazy" data-id="${UI.esc(a.id)}"><b>${UI.esc(a.namn)}</b></button>`).join('')}</div>`;
  const dlg = UI.openModal(T.flerspelTitel, rita(), [{ label: onBack ? $t('← Tillbaka') : $t('Stäng'), onClick: () => { UI.closeModal(); onBack?.(); } }]);
  dlg.classList.add('dlg-wide', 'app-dlg');
  const koppla = () => {
    dlg.querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => { const a = lista.find((x) => x.id === b.dataset.app); if (a) oppnaLank(a.url); }));
    // Apples ikon gick inte att hämta: appens egen ikon om den finns, annars bara namnet
    dlg.querySelectorAll('img[data-id]').forEach((img) => (img.onerror = () => {
      const id = img.dataset.id, egen = `assets/flerspel/${id}.jpg`;
      if (EGNA_IKONER.has(id) && !img.src.endsWith(egen)) img.src = egen; else img.style.visibility = 'hidden';
    }));
  };
  koppla();
  const f8 = typeof window !== 'undefined' ? window.flerspel8 : null;
  if (f8?.hamta) {
    f8.hamta({ app: 'computerstoretycoon', bundle: BUNDLE, reserv: lista }).then((ny) => {
      if (!Array.isArray(ny) || !ny.length || ny === lista || !document.body.contains(dlg)) return;
      lista = ny.filter((a) => a && a.id && a.url && a.id !== APP.appleId);
      const yta = dlg.querySelector('.flerspel')?.parentElement;
      if (!yta) return;
      yta.innerHTML = rita();
      koppla();
    }, () => {});
  }
  return dlg;
}

// Dela appen: den riktiga App Store-länken (flerspel8.dela) med koden i texten. Webben och testerna utan klienten delar
// som förut. Svarar 'delad' | 'kopierad' | 'avbruten', eller null när klienten saknas.
export async function delaApp(text) {
  const f8 = typeof window !== 'undefined' ? window.flerspel8 : null;
  if (!f8?.dela) return null;
  return f8.dela({ id: APP.appleId, text, titel: APP.namn });
}

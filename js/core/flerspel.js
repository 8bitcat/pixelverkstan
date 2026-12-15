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

export function openFlerspel(UI, { onBack = null } = {}) {
  const lista = listan();
  const body = `<p class="app-intro">${T.flerspelIntro}</p>
    <div class="flerspel">${lista.map((a) => `<button class="flerspel-app" data-app="${a.id}"><img src="${a.ikon}" alt="" width="72" height="72" loading="lazy"><b>${UI.esc(a.visa)}</b></button>`).join('')}</div>`;
  const dlg = UI.openModal(T.flerspelTitel, body, [{ label: onBack ? $t('← Tillbaka') : $t('Stäng'), onClick: () => { UI.closeModal(); onBack?.(); } }]);
  dlg.classList.add('dlg-wide', 'app-dlg');
  dlg.querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => { const a = lista.find((x) => x.id === b.dataset.app); if (a) oppnaLank(a.lank); }));
  return dlg;
}

// 🎮 «Fler spel från 8bitcat» (grundregel 9, stats-server/TRE-REGLER-BRIEF.md): våra andra appar i App Store, med
// ikon och App Store-namn på spelarens språk. Ett tryck öppnar App Store med kampanjkoden ct=computerstoretycoon-flerspel,
// så att App Store Connect visar hur många som kom härifrån. Ikonerna ligger i appen (assets/flerspel/<id>.jpg, 144 px,
// hämtade med tools/flerspel-hamta.py), så rutan fungerar utan nät. Appen själv visas aldrig. Appar som bara finns
// på svenska visas bara för den som spelar på svenska. Nya appar läggs in här när de är live (går ut med OTA).
// Rutan ritas i spelets egen stil (core/ui.js openModal + css/app.css), aldrig som helskärmsannons.
import { T } from './apptext.js';
import { APP } from './applage.js';
import { oppnaLank } from './betyg.js';
import * as Matt from './matt.js';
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

// Listan kommer från appar.8bitcat.io/flerspel (js/flerspel8.js, Carl 2026-12-15: «App Store direkt, bara våra SPEL som
// är ute, uppdateras av sig själv»). Rutan öppnas direkt med den sparade eller inbyggda listan och byts när svaret kommer.
// Utan nät (eller utan flerspel8) blir FLERSPEL ovan reserv, med ikonerna som ligger i appen.
export const reserv = (s = sprak()) => listan(s).map((a) => ({ id: a.id, bundle: '', namn: a.visa, ikon: a.ikon, reservIkon: a.ikon, url: a.lank }));
export async function hamtaListan() {
  const f = typeof window !== 'undefined' ? window.flerspel8 : null;
  const res = reserv();
  if (!f?.hamta) return res;
  try {
    const lista = await f.hamta({ app: 'computerstoretycoon', bundle: APP.bundle, reserv: res });
    const egna = new Map(res.map((a) => [a.id, a.reservIkon]));
    const ut = (lista || []).filter((a) => a && String(a.id) !== APP.appleId && a.url && a.namn)
      .map((a) => ({ ...a, id: String(a.id), reservIkon: a.reservIkon || egna.get(String(a.id)) || '' }));
    return ut.length ? ut : res;
  } catch { return res; }
}

export function openFlerspel(UI, { onBack = null } = {}) {
  let lista = reserv();
  const ruta = (l) => l.map((a) => `<button class="flerspel-app" data-app="${UI.esc(a.id)}"><img src="${UI.esc(a.ikon || a.reservIkon)}" alt="" width="72" height="72" loading="lazy" referrerpolicy="no-referrer"><b>${UI.esc(a.namn)}</b></button>`).join('');
  const body = `<p class="app-intro">${T.flerspelIntro}</p><div class="flerspel">${ruta(lista)}</div>`;
  const dlg = UI.openModal(T.flerspelTitel, body, [{ label: onBack ? $t('← Tillbaka') : $t('Stäng'), onClick: () => { UI.closeModal(); onBack?.(); } }]);
  dlg.classList.add('dlg-wide', 'app-dlg');
  const koppla = () => {
    dlg.querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => { const a = lista.find((x) => x.id === b.dataset.app); if (a) { Matt.s8('flerSpel', a.id); oppnaLank(a.url); } }));
    // Apples ikon går inte att hämta (inget nät): appens egen ikon om den finns, annars bara namnet
    dlg.querySelectorAll('.flerspel-app img').forEach((img) => (img.onerror = () => {
      const a = lista.find((x) => x.id === img.closest('[data-app]')?.dataset.app);
      if (a?.reservIkon && !img.src.endsWith(a.reservIkon)) img.src = a.reservIkon; else img.style.visibility = 'hidden';
    }));
  };
  koppla();
  hamtaListan().then((ny) => {
    if (!document.body.contains(dlg) || !ny?.length) return;
    lista = ny;
    const g = dlg.querySelector('.flerspel');
    if (g) { g.innerHTML = ruta(lista); koppla(); }
  });
  return dlg;
}

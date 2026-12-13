// Telefon liggande (iPhone 13 mini 812×375, iPhone 844×390): en egen layout där spelytan får hela höjden.
//   Butiken: golvet i mitten så stort som det går, HUD:en i två smala kolumner – vänster pengar, år, nästa mål, kunder
//     och beställningarna, höger knapparna (Grossist, Lager, Butiken, Karriären, Dagens belöning, Meny …) och
//     beskeden (toasts) längst ner, högst två åt gången.
//   Bygget, skrivbordet och konsolbänken: hjälpraden i toppraden, beställningen som en hopfällbar kolumn till vänster,
//     lådan/verktygen i en kolumn till höger och arbetsytan (canvas) så stor som möjligt däremellan.
// css/mobil.css har reglerna; den här filen säger när de gäller (samma mediefråga) och flyttar det som måste flyttas.
// iPad och dator påverkas inte (mediefrågan träffar bara låga, breda skärmar).
export const TELEFON_MQ = '(max-height: 540px) and (min-width: 640px)';
let mq = null;
export function telefon() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  mq ||= window.matchMedia(TELEFON_MQ);
  return mq.matches;
}
export const MAX_TOASTS = 2;       // synliga besked på telefon
export const TOAST_MS = 2300;      // och hur länge de syns (dator/iPad: 3 s som förut)

// HUD:ens vänsterkolumn är olika hög (fler chips när Karriären, Staden eller en händelse finns) –
// beställningarna läggs direkt under den (css: #orders top = var(--hudl))
export function ordnaButik() {
  const shop = document.getElementById('shop'), l = document.querySelector('#hud .hud-l');
  if (!shop) return;
  if (!telefon() || !l) { shop.style.removeProperty('--hudl'); return; }
  const r = l.getBoundingClientRect(), top = shop.getBoundingClientRect().top;
  shop.style.setProperty('--hudl', Math.round(r.bottom - top) + 'px');
}

// golvets plats på telefon: mellan HUD-kolumnerna, hela höjden (floor.js resize)
export function golvYta(w, h) {
  const l = document.querySelector('#hud .hud-l'), r = document.querySelector('#hud .hud-r');
  const c = document.getElementById('floor')?.getBoundingClientRect();
  const x0 = c ? c.left : 0;
  let left = 8, right = w - 8;
  if (l && l.offsetWidth) left = l.getBoundingClientRect().right - x0 + 6;
  if (r && r.offsetWidth) right = r.getBoundingClientRect().left - x0 - 6;
  if (right - left < 200) { left = 8; right = w - 8; }
  return { left, right, top: 4, bottom: h - 4 };
}

// Byggvyn: på telefon ligger hjälpraden (#build-guide) i toppraden mellan ← och startknappen,
// annars i arbetsytan som förut. Anropas när byggvyn visas och när skärmen vrids/ändrar storlek.
export function ordnaBygg() {
  const guide = document.getElementById('build-guide'), top = document.querySelector('#build .build-top'),
    stage = document.getElementById('build-stage'), boot = document.getElementById('build-boot');
  if (!guide || !top || !stage) return;
  if (telefon()) { if (guide.parentElement !== top) top.insertBefore(guide, document.getElementById('build-chat') || boot); }
  else if (guide.parentElement !== stage) { guide.classList.remove('open'); stage.append(guide); }
}

// Hjälpraden på telefon: texten högst två rader (tryck = hela texten), knapparna i den (📦 Leverera …) bredvid,
// så att de alltid syns och går att trycka på.
export function hjalpradKnappar(el) {
  if (!telefon() || !el) return;
  const g = el.querySelector('.guide');
  if (!g) return;
  const text = g.lastElementChild;
  if (text) text.classList.add('guide-txt');
  const knappar = text ? [...text.querySelectorAll('button')] : [];
  if (knappar.length) { const k = document.createElement('span'); k.className = 'guide-btns'; k.append(...knappar); g.append(k); }
}

let kopplad = false;
export function kopplaMobil(onAndrad) {
  if (kopplad || typeof window === 'undefined') return;
  kopplad = true;
  // tryck på hjälpraden visar hela texten; nästa tryck (eller ett nytt besked) fäller ihop den
  document.addEventListener('click', (e) => {
    const g = e.target.closest?.('#build-guide');
    if (!g || !telefon() || e.target.closest('button')) return;
    g.classList.toggle('open');
  });
  const lyssna = () => { ordnaBygg(); ordnaButik(); onAndrad?.(); };
  try { window.matchMedia(TELEFON_MQ).addEventListener('change', lyssna); } catch { /* äldre Safari */ }
}

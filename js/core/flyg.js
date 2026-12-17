// a6 (rapporten 17 dec): mynten från kunden flyger till pengarutan, som räknar upp och studsar till.
// Pengarna är redan betalda i spelet (game.pay) – det här är bara visningen: rutan visar game.money minus
// det som ännu inte "landat", och räknar upp när mynten kommer fram.
import { $kr } from './i18n.js';

const anim = [];   // { diff, t0, dur }
let raf = 0;
const lugn = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function kvar(now = performance.now()) {
  let r = 0;
  for (let i = anim.length - 1; i >= 0; i--) {
    const a = anim[i], k = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
    if (k >= 1) { anim.splice(i, 1); continue; }
    r += a.diff * (1 - k * k * (3 - 2 * k));
  }
  return Math.round(r);
}
// beloppet som pengarutan ska visa just nu (ui.js renderHud)
export function pengVisas(game) { return anim.length ? game.money - kvar() : game.money; }

function rakna(game) {
  if (raf) return;
  const steg = () => {
    const el = document.querySelector('#hud .chip.money .peng');
    if (el) el.textContent = $kr(pengVisas(game));
    raf = anim.length ? requestAnimationFrame(steg) : 0;
  };
  raf = requestAnimationFrame(steg);
}
function studs() {
  const chip = document.querySelector('#hud .chip.money');
  if (!chip) return;
  chip.classList.remove('studs'); void chip.offsetWidth; chip.classList.add('studs');
  setTimeout(() => chip.classList.remove('studs'), 400);
}

// fran = { x, y } på skärmen (kunden), n = antal mynt på golvet. Anropas innan game.pay har lagt till pengarna.
export function mynt(game, fran, n = 6) {
  if (typeof document === 'undefined' || game?.mirror) return;
  const fore = game.money;
  Promise.resolve().then(() => {
    const diff = game.money - fore;
    const chip = document.querySelector('#hud .chip.money');
    const r = chip?.getBoundingClientRect();
    const syns = r && r.width > 0 && fran && !lugn();
    if (diff <= 0) return;
    if (!syns) { studs(); return; }
    const FLYG = 620, STEG = 55, antal = Math.max(3, Math.min(7, Math.round(n / 2)));
    anim.push({ diff, t0: performance.now() + FLYG, dur: 520 + STEG * antal });
    rakna(game);
    const mx = r.left + Math.min(r.width / 2, 24), my = r.top + r.height / 2;
    for (let i = 0; i < antal; i++) {
      const el = document.createElement('div');
      el.className = 'flyg-mynt';
      const sx = fran.x + (Math.random() - 0.5) * 18, sy = fran.y + (Math.random() - 0.5) * 8;
      el.style.left = sx + 'px'; el.style.top = sy + 'px';
      document.body.append(el);
      const dx = mx - sx, dy = my - sy;
      const a = el.animate([
        { transform: 'translate(0,0) scale(1)' },
        { transform: `translate(${dx * 0.35}px,${dy * 0.35 - 50}px) scale(1.15)`, offset: 0.4 },
        { transform: `translate(${dx}px,${dy}px) scale(.7)` },
      ], { duration: FLYG, delay: i * STEG, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => { el.remove(); if (i === antal - 1) studs(); };
    }
  });
}

// 🏁 Utmaningarna (1.2, docs/UTMANINGAR.md): listan med de 12 utmaningarna och medaljerna, målraden under spelet och
// rutan när en utmaning är klar eller tiden är slut. Logiken ligger i core/utmaning.js.
//   openLista(api)    listan (från startskärmen, webbens meny och resultatrutan)
//   koppla(game, api) målraden och resultatrutan för ett utmaningsspel (main.js setupGame)
// api = { starta(def, { nytt }), tillMenyn() } från main.js
import * as UI from './ui.js';
import * as UT from './utmaning.js';
import * as KA from './karriar.js';
import { $t, $n } from './i18n.js';
import { ikonHtml } from './pixikon.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (sek) => { const s = Math.max(0, Math.round(sek)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const stjRad = (n, av = 3) => Array.from({ length: av }, (_, i) => `<i class="utm-stj ${i < n ? 'pa' : ''}">★</i>`).join('');

// medaljen (12×12 pixlar, samma ritsätt som Framtidens prototyper): band, ring och en stjärna i mitten
const MEDALJ = ['..rr....bb..', '..rRr..bBb..', '...rRrbBb...', '....rRbB....', '.....kk.....', '....kmmk....', '...kmyymk...', '..kmyyyymk..', '..kmyyyymk..', '...kmyymk...', '....kmmk....', '.....kk.....'];
const MFARG = { guld: ['#f6d03f', '#c48a1c'], silver: ['#e4e8ee', '#8a8f9c'], brons: ['#e0995a', '#8e5a2c'], ingen: ['#4a4d56', '#2e2c36'] };
function medaljHtml(typ, px = 4) {
  const [ljus, mork] = MFARG[typ] || MFARG.ingen, P = { r: '#e2433f', R: '#9c2224', b: '#4a8ae0', B: '#24508e', k: '#17151a', m: mork, y: ljus };
  const c = document.createElement('canvas'); c.width = 12 * px; c.height = 12 * px; c.className = 'utm-medalj';
  const x = c.getContext('2d');
  MEDALJ.forEach((rad, y) => [...rad].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = typ === 'ingen' && /[rRbB]/.test(ch) ? '#3a3d46' : P[ch]; x.fillRect(i * px, y * px, px, px); }));
  return c.outerHTML.replace('<canvas', `<img src="${c.toDataURL()}"`).replace('</canvas>', '');
}

// ---------- listan ----------
export function openLista(api) {
  UT.settNytt('utmaningar');
  const tot = UT.totalStjarnor(), med = UT.medaljer(), N = UT.UTMANINGAR.length;
  const kort = (def) => {
    const oppen = UT.oppen(def), b = UT.basta(def.id), med = UT.medaljFor(b) || 'ingen', [gr] = UT.granser(def);
    const mal = def.mal.map((m) => `<li>${esc(m.typ === 'lokal' ? $t`Lokal: ${api.lokalNamn?.(m.n) || m.n}` : m.typ === 'personal' ? (m.n === 1 ? $t('Anställ en person') : $t`Anställ ${m.n} personer`) : m.typ === 'kunder' ? $t`Leverera ${m.n} jobb` : $t('Bli störst i stan'))}</li>`).join('');
    const pagar = api.pagar?.(def);   // { t } om det finns ett spel som inte är klart
    return `<div class="utm-kort ${oppen ? '' : 'last'} ${b ? 'klar' : ''}" data-utm="${def.id}">
      <div class="utm-topp"><span class="utm-nr">${def.nr}</span>${medaljHtml(med, 3)}<span class="utm-ar">${def.ar}</span></div>
      <b>${esc(def.namn)}</b><small>${esc(def.text)}</small>
      <ul class="utm-mal">${mal}</ul>
      <div class="utm-fot"><span>${ikonHtml('klocka')} ${mmss(gr)}</span><span class="utm-stjarnor">${stjRad(b)}</span></div>
      ${oppen ? `<div class="utm-knappar">${pagar ? `<button class="btn btn-small btn-go" data-fortsatt="${def.id}">${$t`▶ Fortsätt`} <small>${mmss(pagar.t)}</small></button><button class="btn btn-small" data-nytt="${def.id}">${$t('↺ Börja om')}</button>` : `<button class="btn btn-small btn-go" data-nytt="${def.id}">${b ? $t('↺ Spela igen') : $t('▶ Starta')}</button>`}</div>`
        : `<div class="utm-las">${ikonHtml('las')} ${esc($t`Klara utmaning ${def.nr - 1} först`)}</div>`}
    </div>`;
  };
  const legender = UT.LEGENDER.map((l) => `<span class="utm-legend ${UT.legendOppen(l) ? 'oppen' : ''}">${UT.legendOppen(l) ? '✓' : `${l.stj} ★`} ${esc(l.namn)}</span>`).join('');
  const body = `<p class="utm-intro">${esc($t('Tolv utmaningar i olika år. Nå målen innan tiden tar slut – ju snabbare, desto fler stjärnor. Varje klarad utmaning ger en medalj.'))}</p>
    <div class="utm-summa"><span>${ikonHtml('stjarna')} ${$n(tot)}/${N * 3}</span><span>${$t`Medaljer ${med}/${N}`}</span>${UT.allaKlara() ? `<span class="utm-mastare">${esc($t('🏆 Mästarpokalen står i skyltfönstret'))}</span>` : `<span>${esc($t`Alla ${N} medaljer: Mästarpokalen`)}</span>`}</div>
    <div class="utm-legender"><b>${esc($t('Legender att anställa:'))}</b> ${legender}</div>
    <div class="utm-grid">${UT.UTMANINGAR.map(kort).join('')}</div>`;
  const dlg = UI.openModal($t('🏁 Utmaningar'), body, [{ label: $t('Stäng'), onClick: UI.closeModal }]);
  dlg.classList.add('dlg-wide', 'utm-dlg');
  dlg.querySelectorAll('[data-nytt]').forEach((b) => (b.onclick = () => { UI.closeModal(); api.starta(UT.UTM[b.dataset.nytt], { nytt: true }); }));
  dlg.querySelectorAll('[data-fortsatt]').forEach((b) => (b.onclick = () => { UI.closeModal(); api.starta(UT.UTM[b.dataset.fortsatt], { nytt: false }); }));
  dlg.querySelectorAll('.utm-kort.last').forEach((k) => (k.onclick = () => { if (api.lastKop?.() !== true) UI.toast($t('Klara den förra utmaningen först – eller öppna alla med Utmaningspaketet.'), ''); }));
  return dlg;
}

// ---------- under spelet: målraden ----------
let bunden = null, timer = null;
function rad(game) {
  let el = document.getElementById('utm-hud');
  const def = UT.defFor(game);
  if (!def || bunden !== game || document.body.dataset.screen === 'menu') { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'utm-hud'; document.body.appendChild(el); }
  const kvar = UT.tidKvar(game, def), [, s, g] = UT.granser(def), t = game.utm.t || 0;
  const stj = t <= g ? 3 : t <= s ? 2 : 1;
  const mal = UT.malLista(game, def).map((m) => `<span class="${m.klar ? 'ok' : ''}">${m.klar ? '✓' : '·'} ${esc(m.text)} <b>${esc(m.visa)}</b></span>`).join('');
  el.className = kvar < 120 && !game.utm.klar ? 'bradskande' : '';
  el.innerHTML = `<span class="utm-namn">🏁 ${esc(def.namn)}</span><span class="utm-tid">${ikonHtml('klocka')} ${mmss(kvar)}</span><span class="utm-stjarnor">${stjRad(game.utm.klar || stj)}</span>${mal}`;
}
export function koppla(game, api) {
  bunden = game;
  clearInterval(timer);
  document.getElementById('utm-hud')?.remove();
  if (!UT.arUtmaning(game)) return;
  timer = setInterval(() => { if (bunden !== game) { clearInterval(timer); return; } rad(game); }, 1000);
  rad(game);
  game.on((type, d) => {
    if (type !== 'utmaning' || bunden !== game) return;
    rad(game);
    clearInterval(timer);
    setTimeout(() => resultat(game, d, api), 700);
  });
}
// visa listan igen efter en klar eller missad utmaning (eller om sparningen redan är klar när den öppnas)
export function vidStart(game, api) {
  if (!UT.arUtmaning(game) || game.mirror) return;
  const u = game.utm;
  if (u.klar || u.miss) setTimeout(() => resultat(game, { typ: u.klar ? 'klar' : 'miss', id: u.id, stjarnor: u.klar, t: u.t }, api), 400);
  else if (u.t < 2) {
    const def = UT.defFor(game), [gr] = UT.granser(def);
    UI.openModal(`🏁 ${def.nr}. ${def.namn}`, `<p style="font-size:18px">${esc(def.text)}</p><ul class="utm-mal stor">${UT.malLista(game, def).map((m) => `<li>${esc(m.text)}</li>`).join('')}</ul>
      <p>${esc($t`Du har ${mmss(gr)} speltid. Klockan går bara när du spelar.`)}</p>`, [{ label: $t('Kör!'), cls: 'btn-go', onClick: UI.closeModal }]);
  }
}
function resultat(game, d, api) {
  const def = UT.UTM[d.id];
  if (!def) return;
  if (d.typ === 'klar') {
    try { for (const id of KA.uppdragFramsteg(game, { typ: 'utmaning', stjarnor: d.stjarnor })) game.emit('karriar', { typ: 'uppdrag', id }); } catch { /* */ }
    const med = UT.medaljFor(Math.max(d.stjarnor, UT.basta(def.id)));
    const fore = (d.total || 0) - Math.max(0, d.stjarnor - (d.fore || 0)), nyLegend = UT.LEGENDER.find((l) => l.stj > fore && l.stj <= (d.total || 0));
    const nasta = UT.UTMANINGAR[def.nr];
    UI.openModal($t('🏁 Utmaningen klar!'), `<div class="utm-resultat">${medaljHtml(med, 8)}
      <div class="utm-stjarnor stor">${stjRad(d.stjarnor)}</div>
      <p>${esc($t`${def.namn} på ${mmss(d.t)}.`)}${d.nyMedalj ? ' ' + esc($t('En ny medalj i samlingen!')) : ''}</p>
      ${nyLegend ? `<p class="utm-ny">${esc($t`⭐ Ny legend att anställa: ${nyLegend.namn}`)}</p>` : ''}
      ${d.mastare ? `<p class="utm-ny">${esc($t('🏆 Alla tolv medaljer! Mästarpokalen står nu i skyltfönstret i alla dina butiker.'))}</p>` : ''}</div>`, [
      { label: $t('Till utmaningarna'), onClick: () => { UI.closeModal(); api.tillMenyn(); openLista(api); } },
      ...(nasta && UT.oppen(nasta) ? [{ label: $t`Nästa: ${nasta.namn}`, cls: 'btn-go', onClick: () => { UI.closeModal(); api.starta(nasta, { nytt: true }); } }] : []),
    ], { closable: false });
  } else {
    UI.openModal($t('⏰ Tiden är slut'), `<p style="font-size:18px">${esc($t`${def.namn} hann inte bli klar. Försök igen – målen och tiden är desamma.`)}</p>
      <ul class="utm-mal stor">${UT.malLista(game, def).map((m) => `<li class="${m.klar ? 'ok' : ''}">${m.klar ? '✓' : '✗'} ${esc(m.text)} <b>${esc(m.visa)}</b></li>`).join('')}</ul>`, [
      { label: $t('Till utmaningarna'), onClick: () => { UI.closeModal(); api.tillMenyn(); openLista(api); } },
      { label: $t('Försök igen'), cls: 'btn-go', onClick: () => { UI.closeModal(); api.starta(def, { nytt: true }); } },
    ], { closable: false });
  }
}

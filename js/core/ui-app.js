// Appens egna skärmar i Computer Store Tycoon, ritade i spelets pixelstil (core/ui.js openModal, css/app.css):
// startskärmen, 💎 Extra (köpen), ⚙️ Inställningar, 👥 Kompisar, notisfrågan och 🎮 Fler spel – och kopplingen till
// spelet: betygsfrågan i glada ögonblick, första vinsten, notisfrågan efter första lyckade bygget, intro_klar och
// kompisstatusen till pixelverkstan.8bitcat.io. Grundreglerna: SPELMENYER.md (högst två tryck till det viktiga).
//
// main.js äger spelet och lobbyn och ger ett api (init): { game(), net(), coopHost(), senaste(), fortsatt(), valjAr(),
// oppnaGava(), oppnaKarriar(), avatar(tillbaka), namn(), hostRoom(), joinRoom(kod) } – den här modulen anropar bara det.
import * as UI from './ui.js';
import { T } from './apptext.js';
import { APPLAGE, APP } from './applage.js';
import { VERSION } from '../version.js';
import * as KOP from './kop.js';
import * as FR from './framtid.js';
import * as UT from './utmaning.js';
import * as GCM from './gamecenter.js';   // 🏆 Game Center (1.1)
import * as BET from './betyg.js';
import * as NOT from './notiser.js';
import * as K from './kompis.js';
import * as KO from './kompisorder.js';   // 👥 kompisbeställningar (s6)
import * as KA from './karriar.js';
import * as Matt from './matt.js';
import * as Ljud from './ljud.js';
import { openFlerspel } from './flerspel.js';
import { ikonHtml, delaIkon } from './pixikon.js';
import { djuplankInit } from './djuplank.js';
import { $t, $n, $kr, LANG, VALBARA, setLang } from './i18n.js';

import { kvallsgata } from './bakgrund.js';
const $ = (s) => document.querySelector(s);
const esc = UI.esc;
const fmt = (n) => $n(Math.round(n));
let api = null;
// 📨 Allt som delas till en kompis: App Store-länken https://apps.apple.com/app/id<appens id> (js/flerspel8.js dela:
// Capacitor Share → navigator.share → kopiera). Koden står i texten. → 'delad' | 'kopierad' | 'avbruten'
export const APPSTORE_LANK = `https://apps.apple.com/app/id${APP.appleId}`;
export async function delaApp(text) {
  const f = window.flerspel8;
  if (f?.dela) return f.dela({ id: APP.appleId, text, titel: APP.namn });
  try { if (navigator.share) { await navigator.share({ title: APP.namn, text, url: APPSTORE_LANK }); return 'delad'; } } catch (e) { if (e?.name === 'AbortError') return 'avbruten'; }
  try { await navigator.clipboard.writeText(`${text} ${APPSTORE_LANK}`); return 'kopierad'; } catch { return 'avbruten'; }
}
export const INTEGRITET = 'https://8bitcat.github.io/pixelverkstan/integritet.html';

// ---------- start ----------
export function init(a) {
  api = a;
  KOP.startKop();
  KOP.hamtaPriser().catch(() => {});   // priset på låsta startår (u6) syns innan Extra har öppnats
  // ett låst startår (core/karriar.js) öppnar Extra med «Alla startår» markerad
  KA.setOnLastStartar(() => { if (!KOP.medLas()) return false; UI.closeModal(); openExtra('allastartar'); return true; });
  // det låsta startårets kort visar köpet och priset i stället för bara «Låst» (rapporten 17 dec, u6)
  UI.appKrok.lastStartar = () => { if (!KOP.medLas()) return null; const p = KOP.PRODUKTER.find((x) => x.id === 'allastartar'), pr = p ? KOP.prisFor(p) : ''; return pr ? $t`🔓 Alla startår · ${pr}` : $t('🔓 Alla startår'); };
  // p4 (rapporten 17 dec): Välkomstpaketet visas en gång på resultatrutan efter tredje sålda datorn – samma pris som i Extra
  // Ordningen (1.2.2): Välkomstpaketet först, sedan Proffsverkstaden, och högst ett erbjudande per pass (tre timmar emellan).
  const SENAST = 'pixelverkstan_erbj_senast', PASS = 3 * 36e5;
  UI.appKrok.erbjudande = (game, result) => {
    try { if (Date.now() - (+localStorage.getItem(SENAST) || 0) < PASS) return null; } catch { return null; }
    const e = startpaketErbj(game) || proffsErbj(game, result);
    if (e) try { localStorage.setItem(SENAST, String(Date.now())); } catch { /* ok */ }
    return e;
  };
  // p5: bygget tog lång tid – Proffsverkstaden (skruvdragare, testbänk, dubbelt så snabb budbil), högst var tredje dag
  const proffsErbj = (game, result) => {
    const N = 'pixelverkstan_erbj_proffs', DAGAR3 = 3 * 864e5;
    if (!KOP.medLas() || KOP.kopt('proffsverkstad') || !(result?.time >= 150) || (game.stats?.served || 0) < 3) return null;
    try { if (Date.now() - (+localStorage.getItem(N) || 0) < DAGAR3) return null; } catch { return null; }
    const p = KOP.produkt('proffsverkstad'), pr = p ? KOP.prisFor(p) : '';
    if (!pr) return null;
    try { localStorage.setItem(N, String(Date.now())); } catch { /* ok */ }
    return {
      html: `<div class="erbj-kort"><div class="erbj-ikon">${ikonHtml('verktyg')}</div><div><b>${T.produkter.proffsverkstad.namn}</b><small>${$t('Skruvdragare och testbänk bygger snabbare – och budbilen kör dubbelt så fort.')}</small></div><button class="btn btn-gold" data-erbj>${pr}</button></div>`,   // i18n-ok (ikonnamn)
      oppna: () => openExtra('proffsverkstad'),
    };
  };
  const startpaketErbj = (game) => {
    const N = 'pixelverkstan_erbj_startpaket';
    if (!KOP.medLas() || KOP.kopt('startpaket') || (game.stats?.served || 0) < 3) return null;
    try { if (localStorage.getItem(N)) return null; } catch { return null; }
    const p = KOP.produkt('startpaket'), pr = p ? KOP.prisFor(p) : '';
    if (!pr) return null;
    try { localStorage.setItem(N, String(Date.now())); } catch { /* ok */ }
    Matt.h('forsta_erbj_startpaket');   // 📊 hur många som ser erbjudandet (köpet syns som kop)
    const kr = KOP.belopp(game, 'startpaket');
    return {
      html: `<div class="erbj-kort"><div class="erbj-ikon">${ikonHtml('pengar')}</div><div><b>${T.produkter.startpaket.namn}</b><small>${$t`+${$kr(kr)} i kassan nu och i varje nytt spel du startar.`}</small></div><button class="btn btn-gold" data-erbj>${pr}</button></div>`,   // i18n-ok (ikonnamn)
      oppna: () => openExtra('startpaket'),
    };
  };
  KOP.vidKop(() => { if (document.body.dataset.screen === 'menu' && APPLAGE) renderStart(); });
  // framhävt köp från App Store-sidan: Extra öppnas på köpet och köpet startas direkt (samma väg som knappen)
  UT_LAS.fn = () => { if (!KOP.medLas()) return false; openExtra('utmaningspaket'); return true; };
  KOP.startFramhavda(async (id) => { const dlg = await openExtra(id); dlg?.querySelector(`[data-kop="${id}"]`)?.click(); });
  // ett verktyg som inte kommit än (🏪 Butiken → Verkstad) går att låsa upp med Proffsverkstaden
  UI.appKrok.verktygLas = (it) => (KOP.medLas() && KOP.PROFFS_PRYLAR.includes(it.id) && !KOP.kopt('proffsverkstad')
    ? `<button class="btn btn-small btn-gold" data-appkop="proffsverkstad">${esc(T.lastVerktyg(it.year))}</button>` : '');
  UI.appKrok.oppnaKop = (id) => { const g = api.game?.(); openExtra(id, { onBack: g ? () => UI.openFittings(g, id.startsWith('startkapital') ? 'lokal' : 'verkstad') : null }); };
  // p5 (rapporten 17 dec): flytten kostar mer än man har – startkapitalet som räcker, med priset, bredvid knappen
  UI.appKrok.kapitalKnapp = (game, saknas) => {
    if (!KOP.medLas() || game.mirror) return '';
    window.balans8?.valutaSlut();   // 📊 b7: kassan räckte inte till flytten första gången
    // Startkapitalet kommer sist: först när Välkomstpaketet har visats en gång (eller är köpt)
    try { if (!KOP.kopt('startpaket') && !localStorage.getItem('pixelverkstan_erbj_startpaket')) return ''; } catch { return ''; }
    const id = KOP.belopp(game, 'startkapital-liten') >= saknas ? 'startkapital-liten' : 'startkapital-stor';
    const pr = KOP.prisFor(KOP.produkt(id));
    return pr ? `<button class="btn btn-small btn-gold kapital-knapp" data-appkop="${id}">${ikonHtml('pengar')} +${$kr(KOP.belopp(game, id))} · ${pr}</button>` : '';   // i18n-ok (ikonnamn)
  };
  // s6 (rapporten 17 dec): skicka en kund till en kompis butik (core/kompisorder.js) – bara om man har kompisar
  UI.appKrok.kanKompis = (game, o) => KO.kanSkickas(game, o) && !!K.minKod() && kompisCache.length > 0;
  UI.appKrok.kompisOrder = (game, c, back) => openKompisOrder(game, c, back);
  NOT.notisInit((l) => oppnaDjup(typeof l === 'string' ? { mal: l.split('/')[0], kod: l.split('/')[1] } : l));
  GCM.gcInit(() => api.game?.());
  djuplankInit(oppnaDjup);
  // kompisstatusen: var 20:e sekund (kompis.js skickar högst en gång i minuten, direkt när rum/spelar ändras)
  setInterval(() => rapportera(), 20000);
  document.addEventListener('visibilitychange', () => rapportera(document.hidden ? { spelar: false } : {}));
}

// ---------- startskärmen (appen) ----------
// Stort «Spela» (fortsätt där man var), dagens belöning, Karriären, Extra, Kompisar, Inställningar och Fler spel.
const GATA = { url: '' };
export function renderStart() {
  const s = api.senaste?.() || null;   // { year, money, lokalNamn } för den senaste sparningen
  const gava = KA.gavaKlar(), streak = KA.streakNu();
  // varje ruta: pixelikonen i en egen nedsänkt ruta, rubrik och rad under (css/app.css .app-tile)
  const btn = (id, label, sub, extra = '') => {
    const [ik, txt] = delaIkon(label);
    return `<button class="app-tile" id="${id}"><span class="tile-ikon">${ik ? ikonHtml(ik) : ''}</span><span class="tile-txt"><b>${txt}</b><small>${sub}</small></span>${extra}</button>`;
  };
  const prick = '<i class="tile-prick">!</i>';
  const spelarNu = kompisCache.filter((k) => k.spelarNu).length;
  const [, spelaTxt] = delaIkon(T.spela);
  const rad = s ? `${ikonHtml('kalender')}${s.year} ${ikonHtml('butik')}${esc(s.lokalNamn)} ${ikonHtml('pengar')}${fmt(s.money)} kr` : T.spelaNy;   // i18n-ok (ikonnamn)
  $('#menu').classList.add('app-meny');
  if (!GATA.url) { const w = Math.min(560, Math.ceil(innerWidth / 2)), h = Math.min(620, Math.ceil(innerHeight / 2)); GATA.url = `url(${kvallsgata(w, h).toDataURL()})`; }
  $('#menu').style.backgroundImage = GATA.url;
  $('#menu').innerHTML = `<div class="app-start">
    <div class="app-vanster">
      <img class="app-logga" src="assets/app/logga.png" alt="${esc(APP.namn)}" width="585" height="292">
      <button class="app-spela" id="a-spela"><span class="spela-ikon">${ikonHtml('play')}</span><span class="spela-txt"><b>${spelaTxt}</b><small>${rad}</small></span></button>
      <button class="btn app-ar" id="a-ar">${T.bytAr}</button>
      <button class="btn btn-gold app-ar app-utm" id="a-utm">${$t('🏁 Utmaningar')}${UT.arNytt('utmaningar') ? `<i class="nytt-marke">${T.nytt}</i>` : ''}</button>
      ${GCM.gcFinns() ? `<button class="btn app-ar" id="a-gc">${$t('🏆 Game Center')}</button>` : ''}
    </div>
    <div class="app-grid">
      ${btn('a-gava', T.gava, streak ? `🔥${streak} · ${gava ? T.gavaKlar : T.gavaTagen}` : gava ? T.gavaKlar : T.gavaTagen, gava ? prick : '')}
      ${btn('a-karriar', T.karriar, T.karriarSub, FR.arNytt('samling') ? `<i class="nytt-marke">${T.nytt}</i>` : '')}
      ${btn('a-extra', T.extra, T.extraSub, FR.arNytt('kop-framtid') || UT.arNytt('kop-utmaning') ? `<i class="nytt-marke">${T.nytt}</i>` : '')}
      ${btn('a-kompisar', T.kompisar, spelarNu ? T.kompisarSpelar(spelarNu) : T.kompisarSub, spelarNu ? '<i class="tile-prick gron">●</i>' : '')}
      ${btn('a-inst', T.installningar, T.installningarSub)}
      ${btn('a-fler', T.flerspel, T.flerspelSub)}
    </div>
  </div>`;
  $('#a-spela').onclick = () => api.fortsatt();
  $('#a-ar').onclick = () => api.valjAr();
  $('#a-utm').onclick = () => api.oppnaUtmaningar?.();
  const gc = $('#a-gc'); if (gc) gc.onclick = () => GCM.visa(() => UI.toast($t('Logga in i Game Center under Inställningar på din iPhone.'), ''));
  $('#a-gava').onclick = () => api.oppnaGava();
  $('#a-karriar').onclick = () => api.oppnaKarriar();
  $('#a-extra').onclick = () => openExtra();
  $('#a-kompisar').onclick = () => openKompisar();
  $('#a-inst').onclick = () => openInstallningar();
  $('#a-fler').onclick = () => openFlerspel(UI);
  // kompisarna i bakgrunden (för pricken), bara om identiteten redan finns
  if (K.minKod() && Date.now() - kompisT > 60000) { kompisT = Date.now(); K.kompisar().then((l) => { const fore = kompisCache.filter((k) => k.spelarNu).length; kompisCache = l; if (l.filter((k) => k.spelarNu).length !== fore && document.body.dataset.screen === 'menu') renderStart(); }).catch(() => {}); }
}
let kompisCache = [], kompisT = 0, kompisOrderT = 0;
export const UT_LAS = { fn: null };   // ett låst utmaningskort öppnar Extra på Utmaningspaketet (main.js utmApi.lastKop)
export const oppnaUtmaningKop = () => UT_LAS.fn?.() === true;

// HUD-knapparna i appen (core/ui.js renderHud anropar h.appBtns)
export function hudBtns() {
  if (!KOP.medLas()) return '';
  return `<button class="btn" data-h="extra" title="${esc(T.extraSub)}">💎${FR.arNytt('kop-framtid') || UT.arNytt('kop-utmaning') ? '<i class="kar-prick"></i>' : ''}</button>`;
}

// ---------- 💎 Extra ----------
export async function openExtra(markera = null, { onBack = null } = {}) {
  const g = api?.game?.(), mirror = !!g?.mirror;
  Matt.s8('butik', markera || (onBack ? 'butiken' : 'meny'));   // 📊 varifrån Extra öppnades
  Matt.h('forsta_extra');   // 📊 p1: första gången Extra (köpen) öppnas
  const nyttKop = FR.arNytt('kop-framtid');   // NYTT-märket på 1.1:s köp, tills Extra öppnats en gång
  FR.settNytt('kop-framtid');
  const nyttKop2 = UT.arNytt('kop-utmaning');   // 1.2:s köp
  UT.settNytt('kop-utmaning');
  const rad = (p) => {
    const ager = !KOP.forbruk(p) && KOP.kopt(p.id) && KOP.medLas(), pris = KOP.prisFor(p);
    const belopp = KOP.forbruk(p) ? `<i class="extra-belopp">${g && !mirror ? esc(T.beloppNu(fmt(KOP.belopp(g, p.id)), g.year)) : esc(T.beloppSenare)}</i>` : '';
    return `<div class="extra-rad ${markera === p.id ? 'markerad' : ''} ${ager ? 'agd' : ''}" data-rad="${p.id}">
      <span class="extra-ikon">${p.ikon}</span>
      <div><b>${esc(p.namn)}${(p.ny && nyttKop) || (p.ny2 && nyttKop2) ? ` <i class="nytt-marke">${T.nytt}</i>` : ''}</b><small>${esc(p.text)}</small>${belopp}</div>
      ${ager ? `<span class="extra-ok">${T.upplast}</span>` : `<button class="btn btn-gold extra-kop" data-kop="${p.id}">${pris ? esc(pris) : KOP.medLas() ? T.hamtarPris : T.ingetPris}</button>`}
    </div>`;
  };
  const rita = () => {
    const syns = (p) => !p.vantaPris || KOP.prisFor(p) || KOP.kopt(p.id);   // ett nytt köp visas när Apple har priset
    const las = KOP.PRODUKTER.filter((p) => !KOP.forbruk(p) && syns(p)), pengar = KOP.PRODUKTER.filter(KOP.forbruk);
    return `<p class="app-intro">${T.extraIntro}</p>
      <div class="extra-lista">${las.map(rad).join('')}</div>
      <div class="extra-lista">${pengar.map(rad).join('')}</div>
      <p class="extra-not"><span data-ekta>${T.engangsrad}</span><br>${T.forbrukRad}</p>`;
  };
  const dlg = UI.openModal(T.extraTitel, rita(), [
    { label: T.aterstall, onClick: async () => { const r = await KOP.aterstall(); if (r.text) UI.toast(r.text, r.n ? 'good' : ''); uppdatera(); } },
    { label: onBack ? $t('← Tillbaka') : $t('Stäng'), cls: '', onClick: () => { UI.closeModal(); onBack?.(); } },
  ]);
  dlg.classList.add('dlg-wide', 'app-dlg', 'extra-dlg');
  const koppla = () => dlg.querySelectorAll('[data-kop]').forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    const r = await KOP.kopa(b.dataset.kop);
    if (r.ok) { try { Ljud.spela(KOP.forbruk(r.prod) ? 'kassa' : 'belonning'); } catch { /* */ } }
    if (r.text) UI.toast(r.text, r.ok ? 'good' : 'bad');
    uppdatera();
  }));
  const uppdatera = () => { if (!document.body.contains(dlg)) return; dlg.querySelector('.dlg-body').innerHTML = rita(); koppla(); };
  koppla();
  if (markera) requestAnimationFrame(() => dlg.querySelector(`[data-rad="${markera}"]`)?.scrollIntoView({ block: 'center' }));
  KOP.hamtaPriser().then(uppdatera, () => {});
  return dlg;
}

// ---------- ⚙️ Inställningar ----------
export async function openInstallningar({ onBack = null } = {}) {
  const li = Ljud.installningar();
  await Ljud.laddaManifest().catch(() => {});   // knappen Miljöljud finns bara när manifestet har en miljöslinga
  const notisPa = !NOT.avstangda() && (await NOT.tillatet().catch(() => false));
  const vippa = (id, label, pa) => `<div class="inst-rad"><span>${label}</span><button class="btn btn-small inst-vippa ${pa ? 'pa' : ''}" data-vippa="${id}" aria-pressed="${pa}">${pa ? T.pa : T.av}</button></div>`;
  const body = `<div class="inst">
      ${vippa('musik', T.musik, li.musik)}
      ${vippa('ljud', T.ljud, li.ljud)}
      ${Ljud.harMiljo() ? vippa('miljo', T.miljo, li.miljo) : ''}
      ${NOT.notiserFinns() ? vippa('notiser', T.notiser, notisPa) : ''}
      <div class="inst-rad"><span>${$t('🌐 Språk')}</span><span class="inst-sprak">${VALBARA.map((l) => `<button class="btn btn-small inst-vippa ${l.id === LANG ? 'pa' : ''}" data-sprak="${l.id}" lang="${l.id}" dir="${l.rtl ? 'rtl' : 'ltr'}" aria-pressed="${l.id === LANG}">${esc(l.name)}</button>`).join(' ')}</span></div>
    </div>
    <div class="inst-knappar">
      ${KOP.medLas() ? `<button class="btn" data-i="aterstall">${T.aterstall}</button>` : ''}
      ${api.game?.()?.lara ? `<button class="btn" data-i="guide">${$t('🎯 Visa guiden igen')}</button>` : ''}
      <button class="btn" data-i="betyg">${T.betygsatt}</button>
      <button class="btn" data-i="fler">${T.flerspelKnapp}</button>
      <button class="btn" data-i="avatar">${T.avatar}</button>
      <button class="btn" data-i="integritet">${T.integritet}</button>
    </div>
    <p class="extra-not">${esc(T.version(VERSION))}</p>`;
  const dlg = UI.openModal(T.instTitel, body, [{ label: onBack ? $t('← Tillbaka') : $t('Stäng'), onClick: () => { UI.closeModal(); onBack?.(); } }]);
  dlg.classList.add('app-dlg');
  const tillbaka = () => openInstallningar({ onBack });
  dlg.querySelectorAll('[data-vippa]').forEach((b) => (b.onclick = async () => {
    const pa = b.getAttribute('aria-pressed') !== 'true', id = b.dataset.vippa;
    if (id === 'musik') Ljud.sattMusik(pa);
    if (id === 'ljud') Ljud.sattLjud(pa);
    if (id === 'miljo') Ljud.sattMiljo(pa);
    let ok = pa;
    if (id === 'notiser') { ok = await NOT.sattPa(pa); if (pa && !ok) UI.toast(T.notiserNekade, ''); if (!pa) UI.toast(T.notiserAvText, ''); }
    b.classList.toggle('pa', ok); b.setAttribute('aria-pressed', String(ok)); b.textContent = ok ? T.pa : T.av;
  }));
  // språket: sidan laddas om på det nya språket (js/core/i18n.js)
  dlg.querySelectorAll('[data-sprak]').forEach((b) => (b.onclick = () => setLang(b.dataset.sprak)));
  dlg.querySelectorAll('[data-i]').forEach((b) => (b.onclick = async () => {
    const i = b.dataset.i;
    if (i === 'aterstall') { const r = await KOP.aterstall(); if (r.text) UI.toast(r.text, r.n ? 'good' : ''); }
    if (i === 'guide') {   // grundregeln: guiden går att öppna igen – en genomgång av alla steg utan belöningar
      const g = api.game?.();
      if (g) { g.lara = { i: 0, visad: -1, karriar: !!g.lara?.karriar, klar: false, igen: true }; g.save(); }
      UI.closeModal();
      if (document.body.dataset.screen !== 'shop') await api.fortsatt();
    }
    if (i === 'betyg') BET.betygsatt();
    if (i === 'integritet') BET.oppnaLank(INTEGRITET);
    if (i === 'fler') openFlerspel(UI, { onBack: tillbaka });
    if (i === 'avatar') api.avatar(tillbaka);
  }));
  return dlg;
}

// ---------- 🔔 notisfrågan ----------
// Spelets egen ruta först, sedan iOS. Bara en gång, bara i appen (där tilläggen finns), aldrig vid start.
export function fragaNotiser({ kompis = null, efter = null } = {}) {
  if (!NOT.notiserFinns() || NOT.fragatOmLov()) return false;
  const dlg = UI.openModal(T.notisTitel, `<div class="notis-ruta"><span class="notis-klocka">🔔</span><p>${esc(kompis ? T.notisKompisText(kompis) : T.notisText)}</p></div>`, [
    { label: T.notisNej, onClick: () => { UI.closeModal(); NOT.avstaLov(); efter?.(); } },
    { label: T.notisJa, cls: 'btn-go', onClick: async () => { UI.closeModal(); await NOT.begarLov(); efter?.(); } },
  ], { closable: false });
  dlg.classList.add('app-dlg', 'notis-dlg');
  return true;
}
// väntar tills ingen annan ruta är öppen (belöningsrutor, resultatet)
let notisVantar = null;
function koaNotisfraga(opts) {
  if (notisVantar || !NOT.notiserFinns() || NOT.fragatOmLov()) return;
  notisVantar = setInterval(() => {
    if (UI.modalOpen() || document.body.dataset.screen !== 'shop') return;
    clearInterval(notisVantar); notisVantar = null;
    fragaNotiser(opts);
  }, 1500);
}

// ---------- 👥 Kompisar ----------
const sedanText = (ms) => {
  const d = Math.max(0, Date.now() - (ms || 0)), m = Math.floor(d / 60000);
  return m < 2 ? T.tidNyss : m < 60 ? T.tidMin(m) : m < 1440 ? T.tidTim(Math.floor(m / 60)) : T.tidDag(Math.floor(m / 1440));
};
export async function openKompisar({ onBack = null, nyKod = null } = {}) {
  const rita = (st) => {
    const { kod = null, lista = null, fel = '' } = st;
    return `<div class="kompis-topp">
        <div class="kompis-kod"><small>${T.minKod}</small><b>${kod ? esc(kod) : '······'}</b></div>
        <button class="btn btn-go" data-k="bjud" ${kod ? '' : 'disabled'}>${T.bjudIn}</button>
      </div>
      <div class="kompis-lagg"><input id="k-kod" maxlength="40" placeholder="${T.kodPlats}" autocomplete="off" autocapitalize="characters"><button class="btn btn-gold" data-k="lagg">${T.laggTill}</button></div>
      ${fel ? `<p class="kompis-fel">${esc(fel)}</p>` : ''}
      <div class="kompis-lista">${lista === null ? `<p class="app-intro">${T.hamtar}</p>` : !lista.length ? `<p class="app-intro">${T.ingaKompisar}</p>` : lista.map((k) => {
        const l = k.lage || {}, nu = k.spelarNu;
        return `<div class="kompis-rad ${nu ? 'nu' : ''}"><div><b>${esc(k.namn || $t('Kompis'))}</b><small>${nu ? T.spelarNu : esc(T.sedd(sedanText(k.sedd)))}${l.ar || l.butik ? ' · ' + esc(T.lageRad(l.ar, l.butik)) : ''}</small></div>
          ${nu && l.rum ? `<button class="btn btn-go btn-small" data-gamed="${esc(l.rum)}">${T.gaMed}</button>` : ''}
          <button class="btn btn-small kompis-x" data-tabort="${esc(k.pid)}" data-namn="${esc(k.namn || '')}" title="${T.taBort}">✕</button>
          <button class="btn btn-small kompis-blk" data-blockera="${esc(k.pid)}" data-namn="${esc(k.namn || '')}" data-kod="${esc(k.kod || '')}" title="${T.blockera}" aria-label="${T.blockera}">${T.blockeraKort}</button></div>`;
      }).join('')}</div>
      <h3 class="kompis-h">${T.spelaIhop}</h3>
      <div class="kompis-rum">
        <button class="btn btn-go" data-k="vard">${T.startaRum}</button>
        <div class="kompis-lagg"><input id="k-rum" maxlength="4" placeholder="${T.rumKod}" autocomplete="off" autocapitalize="characters"><button class="btn btn-gold" data-k="rum">${T.gaMedKod}</button></div>
      </div>
      <p class="extra-not">${T.startaRumSub}</p>`;
  };
  let st = { kod: K.minKod(), lista: null, fel: '' };
  const dlg = UI.openModal(T.kompisTitel, rita(st), [{ label: onBack ? $t('← Tillbaka') : $t('Stäng'), onClick: () => { UI.closeModal(); onBack?.(); } }]);
  dlg.classList.add('dlg-wide', 'app-dlg', 'kompis-dlg');
  const body = dlg.querySelector('.dlg-body');
  const visa = (ny) => { st = { ...st, ...ny }; if (!document.body.contains(dlg)) return; const v = body.querySelector('#k-kod')?.value || ''; body.innerHTML = rita(st); body.querySelector('#k-kod').value = v; koppla(); };
  const hamta = async () => {
    try {
      const id = await K.jag({ namn: api.namn(), sprak: 'sv' });
      visa({ kod: id.kod });
      const lista = await K.kompisar();
      kompisCache = lista; kompisT = Date.now();
      visa({ lista, fel: '' });
    } catch (e) { visa({ lista: st.lista || [], fel: e.message }); }
  };
  const laggTill = async (text) => {
    try {
      const r = await K.bjud(text);
      UI.toast(r.ny ? T.nyKompis(r.kompis?.namn || $t('Kompis')) : T.redanKompis(r.kompis?.namn || $t('Kompis')), 'good');
      await hamta();
      if (r.ny && document.body.contains(dlg)) setTimeout(() => fragaNotiser({ kompis: r.kompis?.namn || $t('Kompis'), efter: () => openKompisar({ onBack }) }), 700);
    } catch (e) { visa({ fel: e.message }); }
  };
  function koppla() {
    const q = (s) => body.querySelector(s);
    q('[data-k="bjud"]').onclick = async () => {
      // appens riktiga App Store-länk och koden i texten (Carl 2026-12-15), aldrig en webbsida – se delaApp nedan
      const r = await delaApp(T.bjudText(st.kod));
      if (r === 'kopierad') UI.toast(T.kopierad, 'good');
    };
    const kodIn = q('#k-kod');
    kodIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') q('[data-k="lagg"]').click(); };
    q('[data-k="lagg"]').onclick = () => { const v = kodIn.value.trim(); if (v) laggTill(v); };
    body.querySelectorAll('[data-gamed]').forEach((b) => (b.onclick = () => { UI.closeModal(); api.joinRoom(b.dataset.gamed); }));
    body.querySelectorAll('[data-tabort]').forEach((b) => (b.onclick = () => {
      if (b.dataset.sakert !== '1') { b.dataset.sakert = '1'; b.textContent = T.taBort + '?'; b.title = T.taBortFraga(b.dataset.namn); return; }
      K.taBort(b.dataset.tabort).then(hamta, (e) => visa({ fel: e.message }));
    }));
    // Ta bort och blockera (App Store-riktlinje 1.2): två tryck, sedan borta åt båda hållen och spärrad (kompis.js)
    body.querySelectorAll('[data-blockera]').forEach((b) => (b.onclick = () => {
      if (b.dataset.sakert !== '1') {
        b.dataset.sakert = '1'; b.textContent = T.blockera + '?'; b.title = T.blockeraFraga(b.dataset.namn);
        const rad = b.closest('.kompis-rad'), fr = document.createElement('p');
        fr.className = 'kompis-fel kompis-blk-fraga'; fr.textContent = T.blockeraFraga(b.dataset.namn);
        body.querySelectorAll('.kompis-blk-fraga').forEach((x) => x.remove()); rad?.after(fr);
        return;
      }
      K.blockera(b.dataset.blockera, { namn: b.dataset.namn, kod: b.dataset.kod }).then(() => { UI.toast(T.blockerad(b.dataset.namn), 'good'); visa({ fel: '' }); return hamta(); }, (e) => visa({ fel: e.message }));
    }));
    q('[data-k="vard"]').onclick = () => { UI.closeModal(); api.hostRoom(); };
    const rumIn = q('#k-rum');
    rumIn.oninput = () => { rumIn.value = rumIn.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); };
    rumIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') q('[data-k="rum"]').click(); };
    q('[data-k="rum"]').onclick = () => { if (rumIn.value.length === 4) { UI.closeModal(); api.joinRoom(rumIn.value); } };
  }
  koppla();
  await hamta();
  if (nyKod) await laggTill(nyKod);
  return dlg;
}

// 👥 Skicka kunden till en kompis (s6): kompisarna med «spelar nu» först, en knapp per kompis
export async function openKompisOrder(game, c, back = null) {
  const o = c.order, kr = KO.andel(game, o.template);
  const rita = (lista, fel = '') => `<p class="app-intro">${$t`${esc(c.name)} vill ha en dator: ${esc(o.title)}. Skicka kunden till en kompis – kompisen bygger den och får betalt, och du får ${$kr(kr)} när den är klar.`}</p>
    ${fel ? `<p class="kompis-fel">${esc(fel)}</p>` : ''}
    <div class="kompis-lista">${lista === null ? `<p class="app-intro">${T.hamtar}</p>` : !lista.length ? `<p class="app-intro">${T.ingaKompisar}</p>` : lista.map((k) => {
      const l = k.lage || {};
      return `<div class="kompis-rad ${k.spelarNu ? 'nu' : ''}"><div><b>${esc(k.namn || $t('Kompis'))}</b><small>${k.spelarNu ? T.spelarNu : esc(T.sedd(sedanText(k.sedd)))}${l.ar || l.butik ? ' · ' + esc(T.lageRad(l.ar, l.butik)) : ''}</small></div>
        <button class="btn btn-go btn-small" data-skicka="${esc(k.pid)}">${$t('Skicka')}</button></div>`;
    }).join('')}</div>`;
  const tillbaka = () => { UI.closeModal(); back?.(); };
  const dlg = UI.openModal($t('👥 Skicka till en kompis'), rita(kompisCache.length ? kompisCache : null), [{ label: $t('← Tillbaka'), onClick: tillbaka }]);
  dlg.classList.add('app-dlg', 'kompis-dlg');
  const body = dlg.querySelector('.dlg-body');
  let lista = kompisCache;
  const koppla = () => body.querySelectorAll('[data-skicka]').forEach((b) => (b.onclick = async () => {
    const k = lista.find((x) => x.pid === b.dataset.skicka);
    if (!k) return;
    body.querySelectorAll('[data-skicka]').forEach((x) => (x.disabled = true));
    try { if (await KO.skicka(game, c, k)) UI.closeModal(); else tillbaka(); }
    catch (e) { if (document.body.contains(dlg)) { body.innerHTML = rita(lista, e.message); koppla(); } }
  }));
  koppla();
  try {
    lista = await K.kompisar(); kompisCache = lista; kompisT = Date.now();
    if (document.body.contains(dlg)) { body.innerHTML = rita(lista); koppla(); }
  } catch (e) { if (document.body.contains(dlg)) { body.innerHTML = rita(lista, e.message); koppla(); } }
  return dlg;
}

// ---------- djuplänkar och notiser ----------
export function oppnaDjup(t) {
  if (!t || !api) return;
  const { mal, kod } = t;
  if (mal === 'kompis') return openKompisar({ nyKod: kod });
  if (mal === 'kompisar') return openKompisar();
  if (mal === 'rum') return api.joinRoom(kod);
  if (mal === 'extra') return openExtra();
  if (mal === 'flerspel') return openFlerspel(UI);
  if (mal === 'installningar') return openInstallningar();
  if (mal === 'gava') return api.oppnaGava();
  if (mal === 'karriar') return api.oppnaKarriar();
  if (mal === 'utmaningar') return api.oppnaUtmaningar?.();
  if (mal === 'spela') { if (!api.game()) api.fortsatt(); }
}

// ---------- kopplingen till spelet ----------
// main.js setupGame → koppla(game): betygsfrågan, första vinsten, notisfrågan, intro_klar och det köpta (kop.js)
export function koppla(game) {
  if (!game) return;
  KOP.vidSpel(game);
  if (game.mirror) return;
  BET.raknaSpeldag();
  NOT.sattLokal(game.shop.fit?.LOKAL_NAME?.[game.lokal || 1]);
  // 👥 kompisbeställningar: kunder in från kompisar och min del ut, var 30:e sekund medan butiken är öppen
  KO.koppla(game);
  clearInterval(kompisOrderT);
  const synk = () => { if (api.game?.() === game && !document.hidden) KO.synka(game); };
  kompisOrderT = setInterval(synk, 30000); setTimeout(synk, 4000);
  const tut = game.shop.tutorialCount || 0;
  game.on((typ, data) => {
    if (typ === 'glad') BET.betygOgonblick(data?.orsak || 'glad');
    if (typ === 'betald' && data?.p && !data.p.product) {
      Matt.h('forsta_vinst');
      koaNotisfraga();
    }
    if (typ === 'change' && tut && game.tutorialStep >= tut && (game.stats?.served || 0) >= tut) Matt.h('intro_klar');
    if (typ === 'fit') NOT.sattLokal(game.shop.fit?.LOKAL_NAME?.[game.lokal || 1]);
  });
  rapportera();
}

// kompisarna ser vilket år och vilken lokal man har och om man spelar nu (och ett öppet rum)
function rapportera(extra = {}, tvinga = false) {
  if (!api) return;
  const g = api.game?.();
  if (!g && extra.spelar !== false) return;
  const net = api.net?.(), host = api.coopHost?.();
  const lage = g ? {
    ar: g.year, lokal: g.lokal || 1, butik: g.shop?.fit?.LOKAL_NAME?.[g.lokal || 1] || '', rykte: g.rykte || 0,
    pengar: K.pengarNiva(g.money), spelar: !document.hidden, rum: host && net?.code ? net.code : null,
  } : { spelar: false, rum: null };
  K.installera({ namn: api.namn() });
  K.rapporteraStatus({ ...lage, ...extra }, { tvinga }).catch(() => {});
}

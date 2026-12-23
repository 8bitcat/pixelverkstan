// Pixelverkstan – startpunkt: meny, lobby, skärmbyten och spelloop.
import { SHOPS } from './shops/index.js';
import { Game, fmt, readSave, saveKeyFor } from './core/game.js';
import { Floor } from './core/floor.js';
import { BuildView } from './core/build.js';
import * as UI from './core/ui.js';
import { runCommand } from './core/session.js';
import { starsFor } from './core/build-ops.js';
import { SPOTS as WALK_SPOTS } from './core/floor-walk.js';
import { SHOPKEEPER, portrait } from './core/people.js';
// co-op: reläet på vår server, på webben MQTT-mäklarna som reserv (core/transport.js)
import { vardNat, gastNat, cleanCode } from './core/transport.js';
import { CoopHost, CoopClient, applyEcon } from './core/coop.js';
import { Play } from './games/runtime.js';
import { ArcadeRoom } from './core/arcade-room.js';
// iOS-appen Computer Store Tycoon: applaget, anonym statistik och självuppdatering (js/core/applage.js, matt.js)
import { APPLAGE } from './core/applage.js';
import { VERSION } from './version.js';
import * as Matt from './core/matt.js';
import { cityBoard } from './core/rival.js';
import { startaAppuppdatering } from './core/appuppdatering.js';
// Karriären: progressionsbanorna, dagens belöning, uppdrag och «medan du var borta» (core/karriar.js, ui-karriar.js)
import * as KA from './core/karriar.js';
import * as KUI from './core/ui-karriar.js';
import * as UT from './core/utmaning.js';
import * as UTUI from './core/ui-utmaning.js';
import * as DB8 from './core/dagens.js';
import { dagensTid } from './core/gamecenter.js';
// appen (Computer Store Tycoon): startskärm, köp, kompisar, notiser, parodinamn (docs/APP-PLAN.md)
import * as UIA from './core/ui-app.js';
import * as K from './core/kompis.js';
import { T as AT } from './core/apptext.js';
import { APP } from './core/applage.js';
import { setTextFilter } from './core/pixfont.js';
import { parodi, parodiCanvas, startDomParodi } from './shops/dator/parodi.js';
// telefon liggande: egen layout för butiken och bygget (core/mobil.js, css/mobil.css)
import * as Mob from './core/mobil.js';
// ljud och musik (core/ljud.js) kopplat till spelets händelser (core/ljudspel.js)
import * as LS from './core/ljudspel.js';
import * as FR from './core/snabbfraser.js';
import * as BL from './core/blockera.js';
import * as Lara from './core/lara.js';
import * as Flyg from './core/flyg.js';
import * as MAN from './core/manadens.js';
import * as ALB from './core/album.js';
import { $t, $kr, LANG, VALBARA, setLang, translateDom } from './core/i18n.js';   // i18n-ok: Pixel | verkstan | English | Svenska
// språket (js/core/i18n.js, docs/SPRAK.md): den statiska texten i index.html översätts en gång här
translateDom(document.body);
// appen visar parodinamn på märken och spel (Intol, NVIDEA …) – i pixeltexten, på canvas och i dialogerna
if (APPLAGE) { setTextFilter(parodi); parodiCanvas(); startDomParodi(); }

const $ = (s) => document.querySelector(s);
const esc = UI.esc;
// högerklick på butiksgolvet ska inte öppna webbläsarens meny
$('#floor').addEventListener('contextmenu', (e) => e.preventDefault());
let game = null, floor = null, build = null, arcade = null, screen = 'menu', hudDirty = true;
// golvet lägger sig under HUD:en (floor.resize läser dess höjd) – när HUD:en byter höjd (fler chips, ny knapp) skalas om
let hudH = -1;
// telefon liggande (core/mobil.js): HUD:en är två kolumner på sidorna – golvet ska mätas om när kolumnerna ändras
function hudHojd() {
  const l = document.querySelector('#hud .hud-l'), r = document.querySelector('#hud .hud-r');
  const h = Mob.telefon() ? `${l?.offsetWidth}:${r?.offsetWidth}:${l?.offsetHeight}` : document.getElementById('hud')?.offsetHeight || 0;
  Mob.ordnaButik();
  if (h !== hudH) { hudH = h; floor?.resize(); }
}
// 3D-läget (js/3d/shop3d.js) laddas först när man slår på det
let view3d = null, want3d = false;
try { want3d = localStorage.getItem('pixelverkstan_3d') === '1'; } catch {}
const hooks3d = {
  onCustomerClick: (c) => floor?.onCustomerClick?.(c),
  onShowcaseClick: (w) => floor?.onShowcaseClick?.(w),
  onBoxClick: (d) => floor?.onBoxClick?.(d),
  onStaff: () => UI.openStaff(game),
  onBench: () => benchMenu(),
  onMenu: () => openQuickMenu('phone'),   // telefonen på disken
  onServe: (order, info) => serveOrder(order, info),   // brickan lämnades till kunden, på bordet eller på disken (js/3d/carry.js)
  openOrderId: () => build?.order?.id ?? null,
  modalOpen: () => UI.modalOpen(),
  toast: (t, k = '') => UI.toast(t, k),
};
async function enable3D() {
  if (!game || !floor) return;
  const load = $('#load3d');
  try {
    if (!view3d) {
      load.classList.remove('hidden'); load.textContent = $t('Laddar 3D-butiken …');
      $('#hud3d').classList.remove('hidden');
      const mod = await import('./3d/shop3d.js');
      view3d = new mod.Shop3D($('#floor3d'), hooks3d);
      view3d.attach(game, floor);
      $('#floor3d').classList.remove('hidden');
      await view3d.init((f) => { load.textContent = $t`Laddar 3D-butiken … ${Math.round(f * 100)} %`; });
      load.classList.add('hidden');
    } else if (view3d.game !== game || view3d.floor !== floor) view3d.attach(game, floor);
    view3d.enter();
    $('#floor').classList.add('hidden');
    want3d = true; try { localStorage.setItem('pixelverkstan_3d', '1'); } catch {}
    hudDirty = true;
  } catch (e) {
    console.error(e);
    load.classList.add('hidden'); $('#hud3d').classList.add('hidden'); $('#floor3d').classList.add('hidden');
    UI.toast($t('3D-läget kunde inte startas: ') + e.message, 'bad');
    want3d = false; try { localStorage.setItem('pixelverkstan_3d', '0'); } catch {}
  }
}
function disable3D() {
  view3d?.leave();
  $('#floor').classList.remove('hidden');
  floor?.resize();
  want3d = false; try { localStorage.setItem('pixelverkstan_3d', '0'); } catch {}
  hudDirty = true;
}
const is3d = () => !!(view3d && view3d.active);
let playFrom = 'shop';   // vart man kommer tillbaka efter ett spel
let net = null, coop = null, lobbyPlayers = [];
// minispelen (arkadmaskiner och speldatorn)
const play = new Play({
  onExit: (r) => { if (screen === 'play') show(playFrom); if (r.score > 0) UI.toast($t`🕹️ ${r.score} poäng!`, 'good'); },
  onScore: (product, score, record) => { if (record) UI.toast($t`🏆 Nytt rekord på ${product.name}: ${score}!`, 'good'); },
  playerName: () => myAvatar().name,
});
function startPlay(opts) { playFrom = screen === 'arcade' ? 'arcade' : 'shop'; show('play'); play.open(opts); }
function openArcade() {
  if (!game?.hasArcadeRoom) return UI.toast($t('Arkadrummet hör till Datorhuset – bygg ut under 🏪 Butiken.'), '');
  arcade ||= new ArcadeRoom($('#arcade-canvas'), game, {
    avatar: () => myAvatar(),
    onPlay: (p) => startPlay({ mode: 'arcade', product: p, engine: p.attract, title: p.name, skin: { title: p.name, dive: p.id === 'a-galaga' } }),
    onExit: () => show('shop'),
  });
  arcade.game = game;
  show('arcade');
  const n = (game.fit.arcade || []).length;
  $('#arcade-sub').textContent = $t`${n} ${n === 1 ? $t('maskin') : $t('maskiner')} · ${$kr(game.arcadeEarned || 0)} i myntinkast hittills · klicka på ett skåp för att spela`;
}
$('#arcade-back').onclick = () => show('shop');
$('#arcade-buy').onclick = () => UI.openFittings(game, 'arkad');

// avataren (js/core/avatar.js) laddas om den finns
let AV = null;
const avatarReady = import('./core/avatar.js').then((m) => (AV = m)).catch(() => null);
function myAvatar() {
  const av = AV?.loadAvatar?.() || { name: '', look: SHOPKEEPER, color: '#7ee8fa' };
  return { name: av.name || $t('Du'), look: av.look || SHOPKEEPER, color: myColor || av.color || '#7ee8fa' };
}
let myColor = null;   // färgen värden gav oss i co-op
// en fast id per webbläsare, så att en omladdning ersätter den gamla anslutningen
const PID = (() => { try { let v = localStorage.getItem('pixelverkstan_pid'); if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem('pixelverkstan_pid', v); } return v; } catch { return Math.random().toString(36).slice(2, 10); } })();
// i co-op väljer man alltid vem man är (sparad avatar eller en ny) – annars heter alla "Du"
function requireName(then, text = $t('Välj din avatar innan ni spelar tillsammans – så ser kompisarna vem du är.')) {
  if (!AV?.openAvatarPicker) return then();
  AV.openAvatarPicker({ title: $t('🧑 Vem spelar?'), text, onPick: () => then() });
}

// Alla ändringar av spelet går via act() (i co-op skickas de till värden)
function act(name, args = {}) {
  if (coop instanceof CoopClient) return coop.act(name, args);
  const r = runCommand(game, name, args, 'me');
  if (coop instanceof CoopHost) { coop.econDirty = true; coop.ordersDirty = true; }
  return r;
}
UI.setAct((name, args) => act(name, args));
let refreshQueued = false;
function queueRefresh() { if (refreshQueued) return; refreshQueued = true; requestAnimationFrame(() => { refreshQueued = false; UI.refreshOpen(); }); }

// a8: in i verkstaden zoomar bänken fram ur dörren VERKSTAD, och ut zoomar butiken tillbaka från dörren – i stället för ett klipp
function overgang(fran, till) {
  if (!floor || is3d() || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const inn = fran === 'shop' && till === 'build', ut = fran === 'build' && till === 'shop';
  if (!inn && !ut) return;
  const el = $(inn ? '#build' : '#shop'), d = floor.tillSkarm(...WALK_SPOTS.workshop), r = el.getBoundingClientRect();
  if (!r.width) return;
  el.style.transformOrigin = `${Math.round(d.x - r.left)}px ${Math.round(d.y - r.top)}px`;
  if (inn) { const s = $('#shop'); s.classList.remove('hidden'); s.classList.add('bakom-overgang'); setTimeout(() => { s.classList.remove('bakom-overgang'); if (screen !== 'shop') s.classList.add('hidden'); }, 420); }
  el.classList.remove('in-verkstad', 'ut-verkstad'); void el.offsetWidth;
  el.classList.add(inn ? 'in-verkstad' : 'ut-verkstad');
  setTimeout(() => el.classList.remove('in-verkstad', 'ut-verkstad'), 440);
}
function show(name) {
  if (name !== 'shop') Lara.dolj();
  const fran = screen;
  screen = name;
  document.body.dataset.screen = name;
  LS.skarm(name, game?.year || menyAr());
  for (const id of ['menu', 'shop', 'build', 'lobby', 'play', 'arcade']) $('#' + id)?.classList.toggle('hidden', id !== name);
  if (name === 'shop') { floor.resize(); if (is3d()) view3d.resize(); hudDirty = true; }
  if (name === 'play') requestAnimationFrame(() => play.resize());
  if (name === 'arcade') requestAnimationFrame(() => arcade?.resize());
  if (name === 'build') { Mob.ordnaBygg(); requestAnimationFrame(() => build.resize()); }
  overgang(fran, name);
}

// året för menymusiken innan något spel är igång: senast spelade startåret
const menyAr = () => { try { return +localStorage.getItem('pixelverkstan_last_dator') || 1983; } catch { return 1983; } };
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
  keys: () => { try { return Object.keys(localStorage); } catch { return []; } },
};
// Äldre sparning (en per butik) flyttas till sitt startårs plats
function migrateSaves() {
  for (const s of SHOPS.filter((x) => x.module?.startYears)) {
    const old = readSave(s.id, null);
    if (!old) continue;
    const slot = old.startYear ?? 2021;
    if (!store.get(saveKeyFor(s.id, slot))) store.set(saveKeyFor(s.id, slot), store.get(saveKeyFor(s.id, null)));
    store.del(saveKeyFor(s.id, null));
  }
}
// spelsparningar: pixelverkstan_<butik>[_<startår>] (inte avatar, läge eller senaste år)
const SAVE_RE = new RegExp(`^pixelverkstan_(${SHOPS.map((s) => s.id).join('|')})(_[0-9]+)?$`);
const hasAnySave = () => store.keys().some((k) => SAVE_RE.test(k));
const mainShop = () => SHOPS.find((s) => s.module)?.module;

// ---------- Meny ----------
async function renderMenu() {
  migrateSaves();
  await avatarReady;
  if (APPLAGE) { UIA.renderStart(); return; }   // appens startskärm (core/ui-app.js)
  const av = myAvatar();
  $('#menu').innerHTML = `<div class="menu-card">
    <h1>Pixel<span class="r">verkstan</span></h1>
    <p class="sub">${$t`Ta emot beställningar, bygg och laga dem själv och lär dig hur saker fungerar på riktigt.`}</p>
    <div class="shop-pick">${SHOPS.map((s) => `<button class="shop-opt ${s.module ? '' : 'locked'}" data-shop="${s.id}">
      <div class="ic">${s.icon}</div><b>${s.name}</b><small>${s.desc}</small></button>`).join('')}</div>
    ${menuGava()}
    <div class="menu-row">
      <button class="btn menu-avatar" id="m-avatar"><span data-face></span><span>${$t`<b>${AV?.loadAvatar?.().name ? esc(av.name) : $t('Skapa din avatar!')}</b><small>👤 Min avatar</small>`}</span></button>
      <button class="btn btn-go" id="m-coop">${$t`👥 Spela tillsammans`}</button>
      <button class="btn btn-gold" id="m-utm">${$t('🏁 Utmaningar')}${UT.arNytt('utmaningar') ? `<i class="nytt-marke">${$t('NYTT')}</i>` : ''}</button>
    </div>
    <div class="menu-foot">${hasAnySave() ? `<span>${$t`💾 Varje startår sparas för sig – välj år när du öppnar butiken.`}</span><button class="btn btn-small" id="reset">${$t`Radera alla sparningar`}</button>` : `<span>${$t`Tips: Börja med datorbutiken – första kunderna visar hur man gör.`}</span>`}${VALBARA.length > 2 ? `<select class="btn btn-small" id="m-lang-val" aria-label="🌐">${VALBARA.map((l) => `<option value="${l.id}" lang="${l.id}"${l.id === LANG ? ' selected' : ''}>🌐 ${l.name}</option>`).join('')}</select>` : `<button class="btn btn-small" id="m-lang">🌐 ${VALBARA.find((l) => l.id !== LANG)?.name || 'English'}</button>`}</div>
  </div>`;
  $('#menu [data-face]').replaceWith(portrait(av.look));
  $('#menu').querySelectorAll('[data-shop]').forEach((b) => (b.onclick = () => {
    const s = SHOPS.find((x) => x.id === b.dataset.shop);
    if (!s.module) { UI.toast($t`${s.name} kommer snart!`); return; }
    const qYear = +new URLSearchParams(location.search).get('year');   // för tester: ?year=1990
    if (!s.module.startYears) start(s.module);
    else if (qYear) start(s.module, { fresh: true, startYear: qYear, slot: qYear });
    else chooseStartYear(s.module, (opts) => start(s.module, opts));
  }));
  $('#m-avatar').onclick = () => {
    if (!AV?.openAvatarPicker) return UI.toast('Avatarredigeraren laddas …');
    AV.openAvatarPicker({ title: $t('🧑 Mina avatarer'), text: $t('Välj vem som spelar, ändra en avatar eller skapa en ny.'), onPick: () => renderMenu(), onCancel: () => renderMenu() });
  };
  $('#m-coop').onclick = () => openCoopMenu();
  $('#m-utm').onclick = () => UTUI.openLista(utmApi);
  const mg = $('#m-gava');
  if (mg) mg.onclick = () => {
    // dagens belöning hamnar i butiken man spelade senast (eller ett nytt spel från första öppna startåret)
    const mod = mainShop(), last = +store.get('pixelverkstan_last_' + mod.id), open = KA.startarUpplasta(mod.startYears || []);
    const y = last && readSave(mod.id, last, mod.lastYear) ? last : open[0];
    if (!y) return;
    store.set('pixelverkstan_last_' + mod.id, y);
    const sv = readSave(mod.id, y, mod.lastYear);
    start(mod, sv ? { slot: y, startYear: y, gava: true } : { fresh: true, startYear: y, slot: y, gava: true });
  };
  const lb = $('#m-lang');
  if (lb) lb.onclick = () => setLang(VALBARA.find((l) => l.id !== LANG)?.id || (LANG === 'sv' ? 'en' : 'sv'));
  const lv = $('#m-lang-val');
  if (lv) lv.onchange = () => setLang(lv.value);
  const r = $('#reset');
  if (r) r.onclick = () => {
    UI.openModal($t('Radera alla sparningar?'), `<p style="font-size:18px">${$t`Alla butiker och alla startår nollställs – pengar, lager och årtal. Säker?`}</p>`, [
      { label: $t('Avbryt'), onClick: UI.closeModal },
      { label: $t('Ja, radera allt'), cls: 'btn-red', onClick: () => { for (const k of store.keys()) if (SAVE_RE.test(k)) store.del(k); UI.closeModal(); renderMenu(); } },
    ]);
  };
}

// 🎁 på startskärmen: streaken och en prick när dagens belöning väntar (Datorbutikens karriär)
function menuGava() {
  const mod = mainShop(), T = mod?.karriar?.T;
  if (!T) return '';
  const st = KA.streakNu(), ready = KA.gavaKlar();
  return `<button class="btn btn-gold menu-gava" id="m-gava"><span>${T.menuGava}</span><small>${st ? `🔥 ${st} · ` : ''}${ready ? T.menuGavaReady : T.menuGavaDone}</small>${ready ? '<i class="kar-prick"></i>' : ''}</button>`;
}
function chooseStartYear(mod, onPick, title = $t('📅 Välj startår')) {
  migrateSaves();
  const shopT = mod.text || {};   // verksamhetens egna ord (dator / burgare)
  const last = +store.get('pixelverkstan_last_' + mod.id);
  // startår som inte är upplåsta (appen: köpet «Alla startår», core/karriar.js startarUpplasta) syns med lås
  const open = mod.karriar ? KA.startarUpplasta(mod.startYears) : mod.startYears.map((y) => y.year);
  const rows = mod.startYears.map((y) => {
    const sv = readSave(mod.id, y.year, mod.lastYear);
    if (!sv && !open.includes(y.year)) return `<div class="year-row"><button class="shop-opt year-locked" data-locked="${y.year}"><b>${y.year} – ${y.title}</b><small>${y.desc}</small><span class="slot-new">${esc(UI.appKrok?.lastStartar?.() || mod.karriar.T.yearLocked)}</span></button></div>`;
    const info = sv
      ? `<span class="slot-save">${$t`▶ Fortsätt · nu år`} <span class="slot-year">${sv.year}</span> · ${$kr(sv.money)} · ${sv.served} ${sv.served === 1 ? (shopT.thing || $t('dator')) : (shopT.things || $t('datorer'))}${last === y.year ? $t(' · ⭐ senast') : ''}</span>`
      : `<span class="slot-new">${$t`✚ Nytt spel`}</span>`;
    return `<div class="year-row"><button class="shop-opt ${sv ? 'has-save' : ''}" data-year="${y.year}"><b>${y.year} – ${y.title}</b><small>${y.desc}</small>${info}</button>
      ${sv ? `<button class="btn btn-small" data-reset="${y.year}" title="${$t`Börja om från ${y.year}`}">${$t`↺ Börja om`}</button>` : ''}</div>`;
  }).join('');
  const body = `<p style="font-size:20px;margin-top:0">${esc(shopT.yearQ || $t('Vilket år öppnar du butiken? Åren går framåt när du bygger datorer – och grossisten säljer bara delar som fanns just då.'))} ${$t`Varje startår har en egen sparning.`}</p>
    <div class="plist">${rows}</div>`;
  const dlg = UI.openModal(title, body, [{ label: $t('← Till menyn'), onClick: UI.closeModal }]);
  dlg.classList.add('dlg-wide');
  dlg.querySelectorAll('[data-year]').forEach((b) => (b.onclick = () => {
    const y = +b.dataset.year, sv = readSave(mod.id, y, mod.lastYear);
    UI.closeModal();
    store.set('pixelverkstan_last_' + mod.id, y);
    onPick(sv ? { slot: y, startYear: y } : { fresh: true, startYear: y, slot: y });
  }));
  dlg.querySelectorAll('[data-locked]').forEach((b) => (b.onclick = () => { if (KA.onLastStartar?.(+b.dataset.locked) !== true) UI.toast(mod.karriar.T.yearLockedToast, ''); }));
  dlg.querySelectorAll('[data-reset]').forEach((b) => (b.onclick = () => {
    const y = +b.dataset.reset;
    UI.openModal($t`Börja om från ${y}?`, `<p style="font-size:18px">${$t`Spelet som startade ${y} nollställs – pengar, lager och årtal. De andra startåren påverkas inte.`}</p>`, [
      { label: $t('Avbryt'), onClick: () => { UI.closeModal(); chooseStartYear(mod, onPick, title); } },
      { label: $t('Ja, börja om'), cls: 'btn-red', onClick: () => { store.del(saveKeyFor(mod.id, y)); UI.closeModal(); chooseStartYear(mod, onPick, title); } },
    ]);
  }));
}

// ---------- Spelet ----------
const app = {
  get game() { return game; }, get floor() { return floor; }, get build() { return build; },
  me: () => myAvatar(),
  toast: (text, kind) => UI.toast(text, kind),
  pid: PID,
  blockerad: (pid) => BL.spelareBlockerad(pid),
  // avatarer från nätet kontrolleras innan de används; en blockerad spelares namn döljs (core/blockera.js)
  clean: (p) => {
    const c = AV?.cleanAvatar ? { ...p, ...AV.cleanAvatar(p) } : { ...p };
    if (!c.name) c.name = $t('Kompis');
    if ((p?.pid && p.pid !== PID && BL.spelareBlockerad(p.pid)) || (p?.id && BL.spelareBlockerad('id:' + p.id))) { c.name = $t('Blockerad'); c.blockerad = true; }
    return c;
  },
  onPlayers: (list) => { lobbyPlayers = list; if (screen === 'lobby') renderLobby(); hudDirty = true; },
  onWelcome: (m) => startMirror(m),
  onEvent: (type, data) => {
    if (type === 'delivery') floor?.spawnVan();
    if (type === 'levelup') KUI.koaForst({ kind: 'fn', efter: performance.now() + 900, konfetti: 70, run: () => UI.showLevelUp(game, data) });
    // värdens firanden (core/coop.js): samma ruta, konfetti och ljud som hos värden, med texten på gästens språk
    if ((type === 'karriar' || type === 'glad') && game?.mirror) game.emit(type, type === 'karriar' ? KA.karriarText(game, data) : data);
  },
  onChat: (from, key) => showChat(from, key),
  onHostLeft: (why) => { UI.toast(why === 'lost' ? $t('Tappade kontakten med värden.') : why === 'kick' ? $t('Du är inte med i rummet längre.') : $t('Värden stängde butiken.'), 'bad'); endCoop(); },
};

function setupGame(shopModule, opts) {
  game = new Game(shopModule, opts);
  floor = new Floor($('#floor'), game);
  const av = myAvatar();
  floor.players = [{ id: 'me', local: true, name: av.name, look: av.look, color: av.color, x: WALK_SPOTS.home[0], y: WALK_SPOTS.home[1], dir: 'down', seed: Math.random() * 6 }];
  if (view3d) view3d.attach(game, floor);
  build = new BuildView(game, {
    act,
    onOp: (order, op) => {
      LS.byggOp(build, op);   // ljudet för handgreppet (core/ljudspel.js)
      if (coop instanceof CoopHost) coop.localOp(order, op); else if (coop) coop.op(order, op);
    },
    onCursor: (data) => { if (coop instanceof CoopHost) coop.localCursor(data); else if (coop) coop.cursor(data); },
    onExit: () => { leaveWorkshop(); if (game?.dagens) return dagensLamna(); show('shop'); },   // dagens bygge: tillbaka till menyn
    // 3D-köket: den färdiga brickan blir ett föremål i händerna (remote = en kompis tryckte: den ställs på disken)
    carryOut: (order, remote = false) => {
      if (!is3d() || !game.shop.kitchen3d || !view3d?.carry) return false;
      build.order = null;
      leaveWorkshop();
      show('shop');
      view3d.carry.spawnOrder(order, { held: !remote });
      if (!remote) UI.toast($t`🍽️ Brickan är klar – bär ut den till ${order.name}! Klicka på kunden, eller ställ den på bordet eller disken.`, 'good');
      return true;
    },
    onDone: (order, result) => {
      if (order.dagens) return dagensKlar(order, result);   // 🔧 dagens bygge: egen resultatruta, ingen kund
      const payout = act('complete', { orderId: order.id, result });
      build.order = null;
      leaveWorkshop();
      show('shop');
      if (payout) UI.showResult(order, payout, result, undefined, game);
      else if (coop instanceof CoopClient) UI.toast(game.shop.text?.doneToast ? game.shop.text.doneToast(order.name) : $t`📦 Datorn är klar – ${order.name} hämtar den vid utlämningen!`, 'good');
    },
  });
  game.on((type, data) => {
    if (type === 'change' || type === 'fit') { hudDirty = true; queueRefresh(); }
    if (type === 'seats') { hudDirty = true; queueRefresh(); }   // någon satte sig eller gick: platsräknaren och en öppen beställningsdialog
    if (coop instanceof CoopHost && coop.onGameEvent(type, data) === false) return;
    if (type === 'toast') UI.toast(data.text, data.kind);
    if (type === 'levelup') KUI.koaForst({ kind: 'fn', efter: performance.now() + 900, konfetti: 70, run: () => UI.showLevelUp(game, data) });   // m16: i kön, en ruta åt gången
    if (type === 'delivery') floor.spawnVan();
    // lådan med delarna som kunden vid disken väntade på är uppackad: beställningen öppnas igen, redo att ta emot (u4)
    if (type === 'unpacked' && data?.show) floor.flygDelar(data.box);   // a5: delarna hoppar till montrarna
    if (type === 'byggd' && !game.mirror) albumBesked(ALB.lagg(game, data.parts));   // 📔 s4: nya kort i albumet
    if (type === 'unpacked') setTimeout(() => {
      const c = game.queue()[0];
      if (c?._kopt && c.phase === 'queue' && screen === 'shop' && !UI.modalOpen() && !game.missingFor(c.order).length) { c._kopt = false; floor.onCustomerClick?.(c); }
    }, data?.show ? 1500 : 500);   // efter att delarna landat (a5)
    if (type === 'event') setTimeout(() => UI.openEvent(game, data), 1500);
    if (type === 'review') setTimeout(() => UI.showReview(game, data), 600);
  });
  KUI.koppla(game, { hud: () => { hudDirty = true; } });
  LS.kopplaLjudTillSpel(game);
  if (APPLAGE) UIA.koppla(game);   // köpen, betygsfrågan, notisfrågan, kompisstatusen
  UTUI.koppla(game, utmApi);   // utmaningarna (1.2): målraden och resultatrutan
  floor.onBoxClick = (d) => { if (!UI.modalOpen()) UI.openDelivery(game, d); };
  floor.onCoins = (pos, n) => Flyg.mynt(game, pos, n);   // a6
  kalender(true);
  // Källarhålans avspärrade del: skylten «BYGG UT HÄR» (floor.drawExpand) visar nästa lokal och öppnar Butiken → Lokalen
  if (game.shop.fit) {
    floor.onExpandClick = () => { if (!UI.modalOpen()) UI.openFittings(game, 'lokal'); };
    floor.expandInfo = () => {
      const F = game.shop.fit, n = F.lokalOf(game.fit) + 1, it = F.ITEMS.find((x) => x.id === 'lokal' + n);   // i18n-ok: lokal
      if (!it) return null;
      const pris = F.priceFor(it.cost, game.year);
      return { namn: F.LOKAL_NAME[n], pris: $kr(pris).replace(/[\s\u00a0\u202f]/g, ' ').toUpperCase(), kan: game.money >= pris };   // pixeltypsnittet har bara vanligt mellanslag
    };
  }
  floor.onShowcaseClick = (what) => {
    if (UI.modalOpen()) return;
    if (what.empty) return UI.openFittings(game, 'platser', what.slot);
    if (what.closed) { UI.toast($t('Den här delen av lokalen är stängd – bygg ut butiken under 🏪 Butiken.'), ''); return UI.openFittings(game, 'lager'); }
    if (what.unit === 'tv') {
      const cons = floor.units[what.slot]?.shownCons || [];
      return UI.openTvMenu(game, cons, (g, con) => startPlay({ mode: 'console', product: g, console: con, engine: g.engine, title: g.name, skin: { title: g.name } }));
    }
    if (what.unit === 'spelhylla') return UI.openShowcase(game, { cats: ['spel'], title: $t('Spelhyllan') });
    if (what.unit === 'fardig') return UI.openShowcase(game, { cats: ['fardig'], title: $t('Färdiga datorer') });
    if (what.unit === 'arkad') {
      const p = game.shop.part[game.fit.slots[what.slot]?.product];
      if (!p) return;
      return startPlay({ mode: 'arcade', product: p, engine: p.attract, title: p.name, skin: { title: p.name, dive: p.id === 'a-galaga' } });
    }
    if (what.unit === 'spelbord') {
      const openMenu = () => UI.openPlayMenu(game, (g, m, ev) => startPlay({ mode: 'pc', product: g, engine: g.engine, title: g.name, skin: { title: g.name }, machine: { ...m, ...ev, year: g.year } }), () => UI.openDeskBuild(game, openMenu));
      if (!game.deskPc) return UI.openDeskBuild(game, openMenu);
      return openMenu();
    }
    if (what.unit) { UI.toast(what.unit === 'kaffe' ? $t('☕ Mmm, en kopp kaffe.') : $t('🍬 Nom nom.'), 'good'); return; }
    UI.openShowcase(game, what);
  };
  floor.onCustomerClick = (c) => {
    if (!floor.clickable(c) || UI.modalOpen()) return;
    UI.openOrderDialog(game, c, {
      onAccept: (cust) => {
        const id = act('accept', { customerId: cust.id });
        if (coop instanceof CoopClient) { UI.toast($t('Beställningen är mottagen – den dyker upp i listan.'), 'good'); return; }
        if (id === 'sale') { UI.toast($t`💰 Sålt! ${cust.name} betalar vid utlämningen.`, 'good'); return; }
        const o = game.orders.find((x) => x.id === id);
        if (!o) return;
        if (o.tutorial !== undefined && !Lara.monterForst(game)) { openBuild(o); }   // guiden ställer ut montern innan första bygget
        else if (o.consoleRepair) UI.toast(game.shop.konsol?.KTEXT.benchToast || $t('Konsolen ligger på konsolbänken – tryck på 🔍 Laga.'), 'good');
        else if (o.repair) UI.toast($t('Datorn står på bänken i verkstaden – tryck på 🔍 Laga.'), 'good');
        else UI.toast(game.shop.text?.acceptedToast || $t('Beställningen är mottagen – tryck på 🔧 Bygg när du är redo.'), 'good');
      },
      onDecline: (cust) => act('decline', { customerId: cust.id }),
      onShop: (cat, back) => UI.openShop(game, cat, back),
      kanKompis: (o) => !!UI.appKrok?.kanKompis?.(game, o) && !(coop instanceof CoopClient),
      onKompis: (cust, back) => UI.appKrok?.kompisOrder?.(game, cust, back),
    });
  };
}

async function start(shopModule, opts = {}) {
  if (shopModule.init) { UI.toast($t('Laddar delar …')); await shopModule.init(); }
  await avatarReady;
  setupGame(shopModule, opts);
  show('shop');
  KUI.vidStart(game);
  if (opts.gava && KA.harKarriar(game)) KUI.koa({ kind: 'gava' });
  if (coop instanceof CoopHost) coop.started();
  addBuildChatButton();
  if (want3d) enable3D();
}

// klient i co-op: spelet speglar värdens
async function startMirror(m) {
  try { await startMirrorInner(m); } catch (e) {
    console.error(e);
    UI.toast($t('Kunde inte öppna butiken: ') + e.message, 'bad');
    net?.send({ t: 'err', msg: e.message });
  }
}
async function startMirrorInner(m) {
  const mod = SHOPS.find((s) => s.id === m.shop)?.module || mainShop();
  if (mod.init) { UI.toast($t('Laddar delar …')); await mod.init(); }
  await avatarReady;
  myColor = m.color || null;
  setupGame(mod, { mirror: true, startYear: m.startYear });
  floor.mirror = true;
  applyEcon(game, m.econ);
  coop.custFull(m.cust);
  coop.orders(m.orders);
  UI.closeModal();
  show('shop');
  addBuildChatButton();
  if (want3d) enable3D();
  UI.toast($t`👥 Du är med i butiken (rum ${net.code})! Tryck Enter eller 💬 för att chatta.`, 'good');
}

function openBuild(order) {
  if (!game.orders.includes(order)) return;
  if (order.service) { act('doService', { orderId: order.id }); return; }   // tjänst: utförs från kortet
  // 3D-köket: en färdig bricka byggs inte om – den står framme och ska bäras ut
  if (is3d() && game.shop.kitchen3d && view3d?.carry && order.build?.phase === 'desk') {
    view3d.carry.spawnOrder(order);
    return UI.toast($t`🍽️ Brickan till ${order.name} är klar – ta den och bär ut den.`, '');
  }
  const go = (o) => {
    if (!game.orders.includes(o)) return;
    // avataren går in i verkstaden
    const me = floor.localPlayer();
    if (me) { me.path = []; me.act = null; me.x = WALK_SPOTS.workshop[0]; me.y = WALK_SPOTS.workshop[1]; me.away = 'workshop'; me.orderId = o.id; }
    act('touchOrder', { orderId: o.id });   // teknikern släpper bygget till spelaren
    Matt.h('forsta_bygget_start');   // 📊 p1: första bygget som påbörjas (forsta_bygget = första datorn klar)
    if (is3d() && !o.consoleRepair) {   // konsolbänken ritas alltid i 2D
      if (game.shop.kitchen3d) { view3d.enterKitchen(build); UI.toast($t('🍔 Vänd dig om – köket är bakom dig. Dra i bilden för att titta.'), ''); }   // restaurangen: jobba i köket med fri kamera
      else { view3d.enterBench(build); UI.toast($t('🔄 Dra i bilden (eller ⟲ ⟳) för att snurra kameran runt bygget.'), ''); }   // datorn byggs på arbetsbänken bakom disken
    }
    show('build');
    build.open(o);
  };
  if (coop instanceof CoopClient) coop.openBuild(order, go);
  else go(order);
}
// Brickan lämnades för hand i 3D: direkt till kunden / på kundens bord (direct) eller på disken (kunden hämtar).
function serveOrder(order, { direct = true, thrown = false, warnings = [] } = {}) {
  if (!game.orders.includes(order)) return;
  const j = game.shop.judge ? game.shop.judge(order, warnings) : { warnings, verdict: '' };
  const b = order.build || {}, stars = starsFor(order, j.warnings);
  const verdict = thrown && !j.warnings.length ? 'Snyggt kast! 😄' : j.verdict;
  const payout = act('complete', { orderId: order.id, result: { stars, time: b.time || 0, errors: b.errors || 0, help: b.help, warnings: j.warnings, direct, verdict } });
  UI.toast(`${'⭐'.repeat(stars)} ${order.name}: ${verdict}`, j.warnings.length ? '' : 'good');
}
function leaveWorkshop() {
  const me = floor?.localPlayer();
  if (me && me.away) { me.away = null; me.orderId = null; me.x = WALK_SPOTS.workshop[0]; me.y = WALK_SPOTS.workshop[1]; me.dir = 'left'; }
  view3d?.leaveBench();
}
// 3D: klick på arbetsbänken – bygg den enda beställningen, eller välj bland flera
function benchMenu() {
  if (!game || UI.modalOpen()) return;
  const list = game.orders.filter((o) => !o.service);
  if (!list.length) return UI.toast(game.shop.text?.noBuilds || $t('Inga datorer att bygga just nu – ta emot en kund vid disken först.'), '');
  if (list.length === 1) return openBuild(list[0]);
  const body = `<p style="font-size:19px;margin-top:0">${esc(game.shop.text?.whichBuild || $t('Vilken dator vill du bygga?'))}</p><div class="plist">${list.map((o) => `<button class="shop-opt" data-order="${o.id}">${$t`<b>${o.repair ? '🔧 ' : o.consoleRepair ? '🎮 ' : ''}${esc(o.title)}</b><small>åt ${esc(o.name)}${o.repair || o.consoleRepair ? $t(' · reparation') : ''}</small>`}</button>`).join('')}</div>`;
  const dlg = UI.openModal(`${game.shop.text?.buildIcon || '🔧'} ${game.shop.text?.benchName || $t('Arbetsbänken')}`, body, [{ label: $t('Stäng'), onClick: UI.closeModal }]);
  dlg.querySelectorAll('[data-order]').forEach((b) => (b.onclick = () => { UI.closeModal(); const o = game.orders.find((x) => String(x.id) === b.dataset.order); if (o) openBuild(o); }));
}

// ---------- Genvägar ----------
// Varje HUD-knapp har en bokstav, M öppnar snabbmenyn med allt samlat och siffrorna öppnar beställningarna.
// I 3D-läget släpps musen av sig själv när en dialog öppnas och låses igen när den stängs (js/3d/shop3d.js) –
// man behöver aldrig trycka Esc för att komma åt knapparna.
const HOT = [
  { code: 'KeyG', k: 'G', h: 'shop' }, { code: 'KeyL', k: 'L', h: 'stock' }, { code: 'KeyB', k: 'B', h: 'fit' },
  { code: 'KeyP', k: 'P', h: 'staff' }, { code: 'KeyO', k: 'O', h: 'models' }, { code: 'KeyK', k: 'K', h: 'arcade' },
  { code: 'KeyN', k: 'N', h: 'news' }, { code: 'KeyR', k: 'R', h: 'room' }, { code: 'KeyV', k: 'V', h: 'view3d' },
  { code: 'KeyM', k: 'M', h: 'quick' }, { code: 'KeyS', k: 'S', h: 'city' },
  { code: 'KeyC', k: 'C', h: 'karriar' }, { code: 'KeyD', k: 'D', h: 'gava' },
];
const hotAvailable = (h) => !!game && !!({ shop: true, stock: true, quick: true, fit: game.shop.fit, staff: game.shop.staff, models: game.shop.models, arcade: game.hasArcadeRoom, news: (game.activeEvents || []).length, room: coop, view3d: game.shop.fit, city: !!game.city, karriar: KA.harKarriar(game), gava: KA.harKarriar(game) }[h]);
function openQuickMenu(from = 'key') {
  const T = game.shop.text || {}, KT = game.shop.karriar?.T;
  const rows = [
    ...(KT ? [['karriar', ...KT.quickKarriar], ['gava', ...KT.quickGava]] : []),
    ['shop', $t('🛒 Grossist'), $t('Beställ hem varor')], ['stock', $t('📦 Lager'), $t('Förråd och skyltning')], ['fit', $t('🏪 Butiken'), $t('Inredning, utrustning och lokal')],
    ['staff', $t('👥 Personal'), $t('Anställ, kurser och löner')], ['models', $t('🧩 Modeller'), $t('Egna modeller')], ['arcade', $t('🕹️ Arkad'), $t('Gå in och spela')],
    ['city', $t('🏙 Staden'), $t('Konkurrenterna och din marknadsandel')], ['news', $t('📰 Händelser'), $t('Det som pågår just nu')], ['room', $t('👥 Rummet'), $t('Koden och spelarna')], ['view3d', is3d() ? '🗺️ 2D-vyn' : '🧊 3D-vyn', is3d() ? $t('Tillbaka till kartan') : $t('Gå in i butiken')],
  ].filter(([h]) => hotAvailable(h));
  const key = (h) => HOT.find((x) => x.h === h).k;
  const orders = game.orders.filter((o) => !(o.service && o.serviceT != null)).slice(0, 9);
  const body = `<div class="quickmenu">
    ${rows.map(([h, label, sub]) => `<button class="btn" data-key="${key(h)}" data-q="${h}"><span>${label} <kbd>${key(h)}</kbd></span><small>${esc(sub)}</small></button>`).join('')}
    ${orders.length ? `<h3>${esc(T.ordersTitle || $t('Beställningar'))}</h3>` + orders.map((o, i) => `<button class="btn btn-go" data-key="${i + 1}" data-order="${o.id}"><span>${esc(o.title)} <kbd>${i + 1}</kbd></span>${$t`<small>åt ${esc(o.name)}</small>`}</button>`).join('') : ''}
    <h3>${$t`Övrigt`}</h3>
    <button class="btn" data-key="H" data-q="menu"><span>${$t`☰ Huvudmenyn <kbd>H</kbd>`}</span>${$t`<small>Byt startår eller verksamhet (spelet sparas)</small>`}</button>
  </div>
  <p style="margin:12px 0 0;font-size:16px;opacity:.8">${$t`Bokstäverna fungerar direkt i butiken också – menyn behöver inte vara öppen. ${is3d() ? $t('Musen släpps när en ruta öppnas och låses igen när den stängs.') : ''}`}</p>`;
  const dlg = UI.openModal(from === 'phone' ? $t('📞 Telefonen') : $t('📋 Meny'), body, [{ label: $t('Stäng'), onClick: UI.closeModal }]);
  $('#modal').dataset.hotkey = 'M';
  dlg.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { UI.closeModal(); const h = b.dataset.q; hudHandlers[h](); if (UI.modalOpen() && h !== 'menu') $('#modal').dataset.hotkey = key(h); }));
  dlg.querySelectorAll('[data-order]').forEach((b) => (b.onclick = () => { UI.closeModal(); const o = game.orders.find((x) => String(x.id) === b.dataset.order); if (o) openBuild(o); }));
}
document.addEventListener('keydown', (e) => {
  const latt = game && screen === 'shop' && KUI.lattOppen();   // en firanderuta ur Karriären stängs av en genväg
  if (!game || screen !== 'shop' || (UI.modalOpen() && !latt) || UI.chatBarOpen() || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
  if (view3d?.active && (view3d.kitchen || view3d.mode === 'bench')) return;
  if (latt) {
    // rutans egen knapp (t.ex. G = Grymt!) går före; annars stänger en genväg rutan och gör sitt
    if ($('#modal').querySelector(`[data-key="${e.key.toUpperCase()}"]`) || !(HOT.some((x) => x.code === e.code) || /^Digit[1-9]$/.test(e.code))) return;
    UI.closeModal(); e.stopPropagation();
  }
  const d = /^Digit([1-9])$/.exec(e.code);
  if (d) { const b = document.querySelectorAll('#orders .ocard button')[+d[1] - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
  const hot = HOT.find((x) => x.code === e.code);
  if (!hot || !hotAvailable(hot.h)) return;
  if ((hot.code === 'KeyS' || hot.code === 'KeyD') && view3d?.active) return;   // i 3D går man med WASD – Staden och belöningen nås via M
  e.preventDefault();
  hudHandlers[hot.h]();
  if (UI.modalOpen()) $('#modal').dataset.hotkey = hot.k;
});

const hudHandlers = {
  keys: Object.fromEntries(HOT.map((x) => [x.h, x.k])),
  quick: () => openQuickMenu(),
  view3d: () => (is3d() ? disable3D() : enable3D()),
  get is3d() { return is3d(); },
  shop: () => UI.openShop(game),
  fit: () => UI.openFittings(game),
  arcade: () => openArcade(),
  models: () => UI.openModels(game),
  staff: () => UI.openStaff(game),
  news: () => UI.openNews(game),
  city: () => UI.openCity(game),
  cityBoard: (g) => cityBoard(g),
  karriar: () => KUI.openKarriar(game),
  gava: () => KUI.openGava(game),
  karriarChips: (g) => KUI.hudChips(g, g.city ? cityBoard(g) : null),
  karriarBtns: (g, kb) => KUI.hudBtns(g, kb),
  appBtns: () => (APPLAGE ? UIA.hudBtns() : ''),
  extra: () => UIA.openExtra(),
  stock: () => UI.openStock(game),
  room: () => openRoomInfo(),
  chat: () => openChat(),
  menu: () => {
    if (coop) {
      UI.openModal($t('Lämna butiken?'), `<p style="font-size:18px">${coop instanceof CoopHost ? $t('Du är värd – om du går till menyn stängs butiken för alla. Spelet sparas.') : $t('Du lämnar din kompis butik.')}</p>`, [
        { label: $t('Stanna'), onClick: UI.closeModal },
        { label: coop instanceof CoopHost ? $t('Stäng butiken') : $t('Lämna'), cls: 'btn-red', onClick: () => { UI.closeModal(); endCoop(); } },
      ]);
      return;
    }
    game.save(); build.order = null; arcade = null; if (view3d) view3d.leave(); renderMenu(); show('menu');
  },
};

// ---------- Chatt: snabbfraser (core/snabbfraser.js) – över nätet går bara en nyckel, aldrig fritext ----------
function addBuildChatButton() {
  $('#build-chat')?.remove();
  if (!coop) return;
  const b = document.createElement('button');
  b.id = 'build-chat'; b.className = 'btn'; b.textContent = '💬'; b.title = $t('Chatta (Enter)');
  b.onclick = () => openChat();
  $('#build-boot').before(b);
}
const coopPlayers = () => (coop instanceof CoopHost ? coop.playerList() : coop?.list || []);
function openChat() { if (coop) UI.openChatBar(sendChat); }
function sendChat(key) {
  if (!coop || !FR.KANDA.has(key)) return;
  if (coop instanceof CoopHost) net.broadcast({ t: 'chat', from: 'host', k: key });
  else net.send({ t: 'chat', k: key });
  showChat('me', key);
}
function showChat(from, key) {
  const text = FR.frasText(key);
  if (!text) return;   // okänd nyckel: visas inte
  const mine = from === 'me' || (coop instanceof CoopClient && from === coop.you);
  const info = mine ? myAvatar() : coopPlayers().find((p) => p.id === from);
  if (!mine && info?.blockerad) return;   // blockerad spelare: fraserna döljs
  const name = info?.name || $t('Kompis'), color = info?.color || '#7ee8fa';
  const pl = mine ? floor?.localPlayer() : floor?.players.find((p) => p.id === from);
  if (pl) pl.say = { text, emoji: FR.arEmoji(key) ? key : null, until: performance.now() + 7000 };
  if (!mine) build?.chatCursor?.(from, text);
  UI.chatLog(name, color, key);
}
document.addEventListener('keydown', (e) => {
  if (!coop || e.key !== 'Enter' || UI.modalOpen() || UI.chatBarOpen() || screen === 'play') return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
  e.preventDefault();
  openChat();
});

// ---------- Kompisar som bygger ----------
const friendAt = new Map();   // spelare → beställningen de byggde senast
function updateFriendBuilds() {
  const box = $('#friendbuilds');
  if (!coop || !floor || !game || (screen !== 'shop' && screen !== 'build')) { if (box.innerHTML) { box.innerHTML = ''; box.dataset.key = ''; } return; }
  box.classList.toggle('in-build', screen === 'build');
  const groups = new Map();
  for (const p of floor.players) {
    if (p.local || p.away !== 'workshop' || !p.orderId) {
      if (!p.local) friendAt.delete(p.id);
      continue;
    }
    const order = game.orders.find((o) => o.id === p.orderId);
    if (!order) continue;
    if (friendAt.get(p.id) !== order.id) {
      friendAt.set(p.id, order.id);
      if (!(screen === 'build' && build.order === order)) UI.toast($t`${game.shop.text?.buildIcon || '🔧'} ${p.name} började ${game.shop.text?.benchVerb || $t('bygga')} ${order.title.toLowerCase()} – tryck på ${game.shop.text?.joinBtn || $t('Bygg med')} för att hjälpa till!`, 'good');
    }
    const g = groups.get(order.id) || { order, names: [], color: p.color, text: game.shop.text, mine: screen === 'build' && build.order === order };
    g.names.push(p.name);
    groups.set(order.id, g);
  }
  UI.renderFriendBuilds([...groups.values()], (order) => {
    if (screen === 'build') { leaveWorkshop(); build.order = null; }
    openBuild(order);
  });
}

// ---------- Co-op: lobby ----------
function openCoopMenu() {
  const body = `<p style="font-size:19px;margin-top:0">${$t`Driv butiken ihop med kompisar: ta emot kunder, packa upp lådor och`} ${esc(game?.shop.text?.coopDo || $t('bygg datorer tillsammans – ni ser varandras muspekare i verkstaden'))}.</p>
    <div class="coop-pick">
      <div class="coop-card">${$t`<b>🏠 Starta ett rum</b><small>Du blir värd. Butiken och sparningen är din – kompisarna går med med en kod.</small>`}<button class="btn btn-go" id="c-host">${$t`Starta rum`}</button></div>
      <div class="coop-card">${$t`<b>🚪 Gå med</b><small>Skriv in koden din kompis fick.</small>`}<input id="c-code" maxlength="4" placeholder="ABCD" autocomplete="off" autocapitalize="characters"><button class="btn btn-gold" id="c-join">${$t`Gå med`}</button></div>
    </div>`;
  const dlg = UI.openModal($t('👥 Spela tillsammans'), body, [{ label: $t('Stäng'), onClick: UI.closeModal }]);
  dlg.classList.add('dlg-wide');
  const code = dlg.querySelector('#c-code');
  code.oninput = () => { code.value = cleanCode(code.value); };
  code.onkeydown = (e) => { if (e.key === 'Enter') dlg.querySelector('#c-join').click(); };
  dlg.querySelector('#c-host').onclick = () => {
    const mod = mainShop();
    UI.closeModal();
    requireName(() => chooseStartYear(mod, (opts) => hostRoom(mod, opts), $t('👥 Vilket spel vill ni köra?')));
  };
  dlg.querySelector('#c-join').onclick = () => {
    const c = cleanCode(code.value);
    if (c.length !== 4) return UI.toast($t('Rumskoden har fyra bokstäver.'), 'bad');
    requireName(() => joinRoom(c));
  };
}

async function hostRoom(mod, opts) {
  await avatarReady;
  UI.toast('Skapar rum …');
  try { net = await vardNat((n) => n.on('status', () => { if (lobbyState) renderLobby(); })); } catch (e) { UI.toast(e.message, 'bad'); net = null; return; }
  coop = new CoopHost(net, app);
  if (APPLAGE) K.oppnatRum(net.code).catch(() => {});   // kompisarna ser rummet i sin lista (▶ Gå med)
  lobbyPlayers = coop.playerList();
  lobbyState = { host: true, mod, opts };
  show('lobby'); renderLobby();
}

async function joinRoom(raw) {
  const code = cleanCode(raw);
  if (code.length !== 4) return UI.toast($t('Rumskoden har fyra bokstäver.'), 'bad');
  await avatarReady;
  UI.closeModal();
  lobbyState = { host: false, code, connecting: true };
  lobbyPlayers = [];
  show('lobby'); renderLobby();
  // CoopClient kopplas på varje nät som provas (reläet först, på webben MQTT som reserv)
  try { net = await gastNat(code, (n) => { net = n; n.on('status', () => { if (lobbyState) renderLobby(); }); coop = new CoopClient(n, app); }); } catch (e) { UI.toast(e.message, 'bad'); endCoop(); return; }
  if (!lobbyState) return;   // man hann lämna medan det kopplade upp
  // ta bort ?rum= så att en omladdning inte går med en gång till
  if (location.search.includes('rum=')) { const q = new URLSearchParams(location.search); q.delete('rum'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); }   // ?lang= och ?applage= står kvar
  lobbyState.connecting = false;
  const av = myAvatar();
  net.send({ t: 'hello', pid: PID, name: AV?.loadAvatar?.().name || '', look: av.look, color: av.color });
  renderLobby();
}

let lobbyState = null;
// hur kopplingen går: vilken mäklare som svarade och om spelarna pratar direkt eller via den
function netStatusText() {
  const st = net?.status?.();
  if (!st) return '';
  return `<p class="sub" style="font-size:15px;opacity:.75">${$t`📡 Signal via ${esc(st.broker)}${st.mode ? ' · ' + esc(st.mode) : ''}`}</p>`;
}
function renderLobby() {
  const L = lobbyState;
  if (!L) return;
  const code = net?.code || L.code || '····';
  const link = `${location.origin}${location.pathname}?rum=${code}`;
  const players = lobbyPlayers.length ? lobbyPlayers : [{ id: 'me', ...myAvatar(), host: L.host }];
  $('#lobby').innerHTML = `<div class="menu-card lobby-card">
    <h1>${$t`Lobby`}</h1>
    <p class="sub">${L.host ? (APPLAGE ? esc(AT.lobbyVard) : $t('Be kompisarna öppna Pixelverkstan, trycka på 👥 Spela tillsammans och skriva koden:')) : L.connecting ? $t('Ansluter till rummet …') : $t('Du är med! Väntar på att värden öppnar butiken …')}</p>
    <div class="room-code">${code.split('').map((c) => `<span>${c}</span>`).join('')}</div>
    ${L.host && APPLAGE ? `<div class="room-link"><button class="btn btn-small" id="l-dela">${AT.dela}</button></div>` : L.host ? `<div class="room-link"><input readonly value="${esc(link)}"><button class="btn btn-small" id="l-copy">${$t`📋 Kopiera länk`}</button></div>` : ''}
    ${netStatusText()}
    <h3>${$t`Spelare (${players.length})`}</h3>
    <div class="lobby-players">${players.map(spelarKort).join('')}</div>
    <div class="menu-row">
      <button class="btn" id="l-leave">${$t`← Lämna`}</button>
      ${L.host ? `<button class="btn btn-go" id="l-start">${$t`▶ Öppna butiken`}</button>` : ''}
    </div>
  </div>`;
  $('#lobby').querySelectorAll('[data-look]').forEach((el) => { const p = players.find((x) => String(x.id) === el.dataset.look); el.replaceWith(portrait(p?.look || SHOPKEEPER)); });
  kopplaBlockera($('#lobby'), players, renderLobby);
  $('#l-leave').onclick = () => endCoop();
  const copy = $('#l-copy');
  if (copy) copy.onclick = () => { navigator.clipboard?.writeText(link).then(() => UI.toast($t('Länken är kopierad!'), 'good'), () => {}); };
  const dela = $('#l-dela');
  if (dela) dela.onclick = async () => {
    if ((await UIA.delaApp(AT.delaText(code))) === 'kopierad') UI.toast(AT.kopierad, 'good');
  };
  const st = $('#l-start');
  if (st) st.onclick = () => { lobbyState = null; start(L.mod, L.opts); };
}

// en spelare i lobbyn/rummet. Alla utom en själv har knappen 🚫 Blockera (App Store-riktlinje 1.2, core/blockera.js).
const arJag = (p) => p.id === 'me' || (coop instanceof CoopHost ? p.id === 'host' : coop && p.id === coop.you);
function spelarKort(p) {
  const blk = !arJag(p) ? `<button class="btn btn-small lobby-blk" data-blk="${esc(p.id)}" title="${$t`Blockera – du ser inte längre spelarens namn eller fraser`}">${$t`🚫 Blockera`}</button>` : '';
  return `<div class="lobby-player ${p.blockerad ? 'blockerad' : ''}" style="--pc:${esc(p.color || '#7ee8fa')}"><span data-look="${esc(p.id)}"></span><b>${esc(p.name)}</b><small>${p.host ? $t('👑 värd') : $t('spelare')}</small>${p.blockerad ? '' : blk}</div>`;
}
// två tryck: «🚫 Blockera» → «Blockera?» → blockerad. Värden kastar dessutom ut spelaren.
function kopplaBlockera(rot, list, rita) {
  rot.querySelectorAll('[data-blk]').forEach((b) => (b.onclick = () => {
    const p = list.find((x) => String(x.id) === b.dataset.blk);
    if (!p) return;
    if (b.dataset.sakert !== '1') { b.dataset.sakert = '1'; b.textContent = $t('Blockera?'); return; }
    BL.blockeraSpelare(p.pid || 'id:' + p.id, p.name);
    if (coop instanceof CoopHost) coop.kick(p.id);
    else if (coop) { coop.cache?.clear(); coop.list = coop.cleanList(coop.list.map((x) => (x.id === p.id ? { ...x, pid: p.pid || 'id:' + p.id, blockerad: true } : x))); coop.syncPlayers(); lobbyPlayers = coop.list; }
    UI.toast($t`🚫 ${p.name} är blockerad.`, 'good');
    hudDirty = true;
    rita();
  }));
}

function openRoomInfo() {
  if (!coop) return;
  const list = coop instanceof CoopHost ? coop.playerList() : coop.list;
  const link = `${location.origin}${location.pathname}?rum=${net.code}`;
  const body = `<div class="room-code small">${net.code.split('').map((c) => `<span>${c}</span>`).join('')}</div>
    ${coop instanceof CoopHost && APPLAGE ? `<div class="room-link"><button class="btn btn-small" id="r-dela">${AT.dela}</button></div>` : coop instanceof CoopHost ? `<div class="room-link"><input readonly value="${esc(link)}"><button class="btn btn-small" id="r-copy">${$t`📋 Kopiera länk`}</button></div>` : ''}
    <div class="lobby-players">${list.map(spelarKort).join('')}</div>`;
  const dlg = UI.openModal($t('👥 Rummet'), body, [{ label: $t('Stäng'), onClick: UI.closeModal }]);
  dlg.querySelectorAll('[data-look]').forEach((el) => { const p = list.find((x) => String(x.id) === el.dataset.look); el.replaceWith(portrait(p?.look || SHOPKEEPER)); });
  kopplaBlockera(dlg, list, openRoomInfo);
  const copy = dlg.querySelector('#r-copy');
  if (copy) copy.onclick = () => { navigator.clipboard?.writeText(link).then(() => UI.toast($t('Länken är kopierad!'), 'good'), () => {}); };
  const dela = dlg.querySelector('#r-dela');   // i appen: koden + App Store-länken, aldrig appens interna adress
  if (dela) dela.onclick = async () => { if ((await UIA.delaApp(AT.delaText(net.code))) === 'kopierad') UI.toast(AT.kopierad, 'good'); };
}

function endCoop() {
  if (coop instanceof CoopHost) { game?.save(); net?.broadcast({ t: 'bye-host' }); }
  if (coop instanceof CoopClient) net?.send({ t: 'bye' });
  coop?.close?.();
  net?.close();
  net = null; coop = null; lobbyState = null; lobbyPlayers = []; myColor = null;
  if (build) build.order = null;
  if (floor) floor.players = floor.players.filter((p) => p.local);
  game = null; floor = null; build = null; arcade = null;
  if (view3d) view3d.leave();
  UI.closeModal(); UI.closeChatBar();
  $('#friendbuilds').innerHTML = ''; $('#friendbuilds').dataset.key = '';
  friendAt.clear();
  $('#build-chat')?.remove();
  renderMenu(); show('menu');
}

// ---------- Lärlingsmålen (core/lara.js) ----------
const laraUi = {
  synlig: () => screen === 'shop' && !UI.modalOpen() && !is3d(),
  // golvets ruta på skärmen (floor.resize: offX/offY/scale i canvasens koordinater)
  golv: () => { const r = $('#floor').getBoundingClientRect(); return { x: r.left + floor.offX, y: r.top + floor.offY, w: 512 * floor.scale, h: 480 * floor.scale }; },
  dialog: () => (screen === 'shop' && UI.modalOpen() && !is3d() ? document.querySelector('#modal .dlg') : null),
  oppna: (m) => { if (m.mal === 'fit' && m.flik) UI.openFittings(game, m.flik); else hudHandlers[m.mal]?.(); },
  // det guiden pekar på golvet (lådan vid dörren, kunden vid BESTÄLL) i skärmens koordinater, annars null
  golvMal: (id) => {
    if (!floor || !game) return null;
    const ut = (x, y) => floor.tillSkarm(x, y);
    if (id === 'packa') { if (!game.deliveries.length) return null; const [x, y] = floor.boxPos(0); return ut(x, y - 11); }   // på väg: där lådan ställs
    if (id === 'kund') { const c = game.queue()[0]; return c && c.y >= 0 ? ut(c.x, c.y - 22) : null; }   // följer kunden in till BESTÄLL
    return null;
  },
};

// ---------- 📔 Samlaralbumet (s4, core/album.js): besked om nya kort och fulla sidor ----------
function albumBesked(r) {
  if (!r?.nya?.length) return;
  const sidNamn = (dec, cat) => `${ALB.decNamn(dec)} · ${game.shop.cats?.[cat]?.name || cat}`;
  const f = r.nya[0], p = game.shop.part[f.id];
  UI.toast(r.nya.length > 1 ? $t`📔 ${r.nya.length} nya kort i albumet – ${sidNamn(f.dec, f.cat)} ${f.n}/${f.plats}` : $t`📔 Nytt kort i albumet: ${p?.name || ''} (${sidNamn(f.dec, f.cat)} ${f.n}/${f.plats})`, 'good');
  for (const s of r.sidor) KUI.koa({ kind: 'box', title: $t('📔 Sidan är full!'), text: $t`${sidNamn(s.dec, s.cat)}: +${$kr(s.kr)} i kassan.`, spr: 'pokal' });
  for (const d of r.decennier) KUI.koa({ kind: 'box', title: $t`🏆 ${ALB.decNamn(d.dec)} är komplett!`, text: $t`Alla sidor från ${ALB.decNamn(d.dec)} är fulla: +${$kr(d.kr)} i kassan.`, spr: 'pokal' });
  if (r.sidor.length || r.decennier.length) { game.save(); game.emit('change'); }
}

// ---------- 📅 Månadens händelse (s3, core/manadens.js): följer kalendern, gäller alla butiker ----------
let kalenderT = 0;
function kalender(nu = false) {
  if (!game || (!nu && performance.now() - kalenderT < 30000)) return;
  kalenderT = performance.now();
  const fore = (game.kalender || []).map((m) => m.id).join();
  game.kalender = MAN.aktiva();
  game.kalenderKund = MAN.kund;
  if (game.kalender.map((m) => m.id).join() !== fore) hudDirty = true;
  // första gången händelsen syns: en ruta i belöningskön (en gång per händelse och installation)
  for (const m of game.kalender) {
    const k = 'pixelverkstan_manadens_' + m.id;
    if (store.get(k) || game.mirror || (game.lara && !game.lara.klar)) continue;   // inte mitt i guiden
    store.set(k, '1');
    KUI.koa({ kind: 'box', title: `${m.icon} ${m.title}`, text: `${m.text} ${m.effekt}.`, spr: 'stjarna' });
    Matt.h('manadens_' + m.id);   // 📊
  }
}

// ---------- Loop ----------
let last = performance.now(), ordersTimer = 0, friendsTimer = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game && screen !== 'menu' && screen !== 'lobby') {
    game.update(dt, { shopVisible: screen === 'shop' && !UI.modalOpen() });
    floor.update(dt);
    coop?.update(dt);
    LS.kundTick(game);
    // beställningen försvann (kunden gav upp eller en kompis levererade)
    if (screen === 'build' && build.order && !game.orders.includes(build.order)) { build.order = null; leaveWorkshop(); show('shop'); }
    if (screen === 'shop') {
      kalender();
      if (is3d()) { view3d.update(dt); view3d.render(); } else floor.draw();
      ordersTimer -= dt;
      if (hudDirty) { UI.renderHud(game, hudHandlers, coop ? { code: net.code, count: (coop instanceof CoopHost ? coop.players.size + 1 : coop.list.length) } : null); hudDirty = false; hudHojd(); }
      if (ordersTimer <= 0) { UI.renderOrders(game, openBuild, floor.players); ordersTimer = 0.5; }
      KUI.tick(game, { screen });   // belöningsrutor som väntar visas när ingen annan ruta är öppen
    }
    Lara.tick(game, dt, laraUi);   // lärlingsmålen mitt på golvet (core/lara.js)
    if (screen === 'build') { build.frame(dt); if (is3d() && build.order) { if (view3d.kitchen) view3d.renderKitchen(dt); else if (view3d.mode === 'bench') view3d.renderBench(dt); } }
    if (screen === 'play') { try { play.frame(dt); } catch (e) { console.error(e); } }
    if (screen === 'arcade' && arcade) { arcade.update(dt); arcade.draw(); }
    friendsTimer -= dt;
    if (friendsTimer <= 0) { updateFriendBuilds(); friendsTimer = 0.4; }
  }
  requestAnimationFrame(loop);
}

Mob.kopplaMobil(() => { hudH = -1; hudDirty = true; });
window.addEventListener('resize', () => { Mob.ordnaBygg(); if (floor) floor.resize(); if (is3d()) view3d.resize(); if (build && screen === 'build') build.resize(); if (screen === 'play') play.resize(); if (screen === 'arcade') arcade?.resize(); });
window.addEventListener('beforeunload', () => {
  if (!(coop instanceof CoopClient)) game?.save();
  if (coop instanceof CoopClient) net?.send({ t: 'bye' });
  if (coop instanceof CoopHost) net?.broadcast({ t: 'bye-host' });
});
document.fonts?.ready.then(() => { hudDirty = true; });

// ---------- Utmaningarna (1.2, core/utmaning.js): ett eget spel per utmaning på plats 9001–9012 ----------
function utmPagar(def) {
  const mod = mainShop(), slot = UT.slotFor(def);
  try { const d = JSON.parse(store.get(saveKeyFor(mod.id, slot)) || 'null'); return d?.utm && d.utm.id === def.id && !d.utm.klar && !d.utm.miss ? { t: UT.tidKvar({ utm: d.utm }, def) } : null; } catch { return null; }
}
async function startUtmaning(def, { nytt = false } = {}) {
  if (!def || !UT.oppen(def) || coop) return;
  const mod = mainShop(), slot = UT.slotFor(def), fortsatt = !nytt && !!utmPagar(def);
  if (game) { game.save(); build.order = null; arcade = null; if (view3d) view3d.leave(); }
  UI.closeModal();
  await start(mod, fortsatt ? { slot, startYear: def.ar } : { fresh: true, startYear: def.ar, slot });
  if (!fortsatt) { UT.forbered(game, def); game.emit('change'); }
  UTUI.koppla(game, utmApi);
  UTUI.vidStart(game, utmApi);
}
// ---------- 🔧 Dagens bygge (apprapporten s2, core/dagens.js): ett engångsspel på plats 9100 med datumets bygge ----------
async function startDagens() {
  if (coop) return;
  const mod = mainShop(), datum = DB8.idag(), ar = DB8.arFor(datum, mod.startYears);
  if (game) { game.save(); build.order = null; arcade = null; if (view3d) view3d.leave(); }
  UI.closeModal();
  store.del(saveKeyFor(mod.id, DB8.SLOT));
  await start(mod, { fresh: true, startYear: ar, slot: DB8.SLOT });
  game.dagens = { datum, ar };
  game.tutorialStep = 99; if (game.lara) game.lara.klar = true;
  game.spawnTimer = 1e9;   // inga kunder medan man bygger
  const o = DB8.bestallning(game, datum);
  if (!o) { UI.toast($t('Dagens bygge gick inte att skapa – försök igen.'), 'bad'); return dagensLamna(); }
  for (const it of o.items) if (it.part) game.stock[it.part] = (game.stock[it.part] || 0) + 1;
  game.orders.push(o);
  game.emit('change');
  Matt.h('dagens_start');   // 📊
  openBuild(o);
}
function dagensKlar(order, result) {
  const d = game.dagens, mod = mainShop();
  build.order = null; leaveWorkshop();
  const r = { datum: d.datum, ar: d.ar, tid: result.time, stj: result.stars, fel: result.errors, hjalp: !!result.help };
  const { battre, basta } = DB8.spara(d.datum, r);
  if (!r.hjalp) dagensTid(r.tid);   // Game Center: bara proffsläget
  Matt.h('dagens_klar');
  store.del(saveKeyFor(mod.id, DB8.SLOT));
  UTUI.dagensResultat({ ...r, battre, basta }, utmApi);
}
function dagensLamna() {
  const mod = mainShop();
  if (game) { build.order = null; arcade = null; if (view3d) view3d.leave(); game.dagens = null; }
  game = null; floor = null; build = null;
  store.del(saveKeyFor(mod.id, DB8.SLOT));
  UI.closeModal(); renderMenu(); show('menu');
}
const dagensDela = (r) => {
  const text = $t`🔧 Dagens bygge ${r.datum} (${r.ar}): ${'⭐'.repeat(r.stj)} på ${DB8.mmss(r.tid)}, ${r.fel} misstag. Klarar du det snabbare?`;
  UIA.delaApp(text).then((s) => { if (s === 'kopierad') UI.toast($t('Kopierat – klistra in och skicka!'), 'good'); });
};
const utmApi = {
  starta: (def, o) => startUtmaning(def, o),
  dagens: () => startDagens(),
  dagensAr: (datum) => DB8.arFor(datum, mainShop()?.startYears),
  dela: (r) => dagensDela(r),
  tillMenyn: () => { if (game?.dagens || (game && store.get(saveKeyFor(mainShop().id, DB8.SLOT)))) return dagensLamna(); if (game && screen !== 'menu') hudHandlers.menu(); },
  pagar: (def) => utmPagar(def),
  lokalNamn: (n) => mainShop()?.fit?.LOKAL_NAME?.[n] || String(n),
  lastKop: () => (APPLAGE ? UIA.oppnaUtmaningKop?.() : false),
};

// ---------- appen: api till core/ui-app.js ----------
const senasteAr = (mod) => {
  const last = +store.get('pixelverkstan_last_' + mod.id);
  return last && readSave(mod.id, last, mod.lastYear) ? last : null;
};
// fortsätt senaste sparningen – eller ett nytt spel från första öppna startåret (1983)
function appFortsatt(extra = {}) {
  const mod = mainShop(), y = senasteAr(mod) || KA.startarUpplasta(mod.startYears || [])[0] || mod.startYears?.[0]?.year;
  if (!y) return Promise.resolve();
  store.set('pixelverkstan_last_' + mod.id, y);
  return start(mod, readSave(mod.id, y, mod.lastYear) ? { slot: y, startYear: y, ...extra } : { fresh: true, startYear: y, slot: y, ...extra });
}
// lämnar det egna spelet (sparat) innan man går med i en kompis rum
function lamnaEgetSpel() {
  if (!game || coop) return;
  game.save(); build.order = null; arcade = null; game = null; floor = null; build = null;
  UI.closeModal(); show('menu');
}
if (APPLAGE) UIA.init({
  game: () => game,
  net: () => net,
  coopHost: () => coop instanceof CoopHost,
  senaste: () => {
    const mod = mainShop(), y = mod && senasteAr(mod);
    const sv = y && readSave(mod.id, y, mod.lastYear);
    return sv ? { year: sv.year, money: sv.money, lokalNamn: mod.fit?.LOKAL_NAME?.[mod.fit?.lokalOf ? mod.fit.lokalOf(sv.fit || {}) : 1] || '' } : null;
  },
  fortsatt: () => appFortsatt(),
  valjAr: () => { const mod = mainShop(); chooseStartYear(mod, (opts) => start(mod, opts)); },
  oppnaGava: async () => { if (game) return KUI.openGava(game); await appFortsatt({ gava: true }); },
  oppnaKarriar: async () => { if (!game) await appFortsatt(); if (game) KUI.openKarriar(game); },
  oppnaUtmaningar: () => UTUI.openLista(utmApi),
  avatar: (tillbaka) => AV?.openAvatarPicker?.({ title: $t('🧑 Mina avatarer'), text: $t('Välj vem som spelar, ändra en avatar eller skapa en ny.'), onPick: tillbaka, onCancel: tillbaka }),
  namn: () => AV?.loadAvatar?.().name || '',
  hostRoom: () => { if (coop) return UI.toast(AT.lamnaForst, ''); const mod = mainShop(); requireName(() => chooseStartYear(mod, (opts) => { lamnaEgetSpel(); hostRoom(mod, opts); }, $t('👥 Vilket spel vill ni köra?'))); },
  joinRoom: (kod) => { if (coop) return UI.toast(AT.lamnaForst, ''); requireName(() => { lamnaEgetSpel(); joinRoom(kod); }); },
});
// appen: första starten går rakt in i spelet (1983, Källarhålan, de guidade kunderna) – startskärmen kommer sedan
const forstaAppstart = APPLAGE && !store.get('pixelverkstan_app_startad') && !hasAnySave() && !new URLSearchParams(location.search).get('rum');
if (APPLAGE) store.set('pixelverkstan_app_startad', '1');
(forstaAppstart ? (migrateSaves(), appFortsatt()) : renderMenu()).then(() => {
  // inbjudningslänk: ?rum=ABCD
  const room = cleanCode(new URLSearchParams(location.search).get('rum'));
  if (room.length === 4) requireName(() => joinRoom(room));
});
requestAnimationFrame(loop);
// ljudet: klick på knapparna, rutorna och menymusiken (spelar först efter första trycket – iOS)
LS.kopplaGranssnitt();
if (screen === 'menu') LS.skarm('menu', menyAr());

// appen: statistik (bara i appen eller med ?stats8=1), självuppdatering när första skärmen står och inget 3D-läge
Matt.starta({ version: VERSION, spel: () => game });
startaAppuppdatering(() => !!game || !!document.querySelector('#menu')?.children.length);
if (APPLAGE) { want3d = false; hudHandlers.view3d = () => {}; }
KUI.hooks.openFittings = (g, tab) => UI.openFittings(g, tab);
KUI.hooks.hud = () => { hudDirty = true; };
KUI.hooks.act = (name, args) => act(name, args);
KUI.bevakaSynlighet(() => (coop instanceof CoopClient ? null : game));

// för test/felsökning
window.PV = { Ljud: LS.Ljud, get game() { return game; }, get build() { return build; }, get floor() { return floor; }, get view3d() { return view3d; }, enable3D, disable3D, get net() { return net; }, get coop() { return coop; }, get play() { return play; }, openBuild, startPlay, fmt, KA, KUI };

// 🏆 Karriären, 🎁 Dagens belöning, belöningsrutan med pixelkonfetti och «Medan du var borta» – rutorna.
// Logiken ligger i core/karriar.js, all text i shops/<butik>/karriar-text.js (game.shop.karriar.T).
// main.js kopplar in: koppla(game) efter setupGame, vidStart(game) när butiken öppnats, tick() i loopen (visar det
// som väntar när ingen annan ruta är öppen), hudChips/hudBtns i HUD:en, openKarriar/openGava från knapparna.
import { openModal, closeModal, modalOpen, toast } from './ui.js';
import * as KA from './karriar.js';
import { cityBoard } from './rival.js';
import { skylineCanvas, openCity } from './ui-staden.js';
import { SMALL, textW, ctxText, css, mix, mul, hash } from './floor-pix.js';
import * as Ljud from './ljud.js';
import * as ART from './artionden.js';
import * as KE from './kedja.js';
import * as US from './ui-slutspel.js';   // 👑 Imperiet: slutspelet
import * as FR from './framtid.js';       // 🧪 Framtidens prototyper (1.1)
import * as ALB from './album.js';        // 📔 Samlaralbumet (s4)
import { $t, $tc, $n, $kr } from './i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => $n(Math.round(n));
const TX = (game) => game.shop.karriar.T;

// ---------- pixelsprites (12×12, ritade för Pixelverkstan) ----------
const PAL = { k: '#17151a', y: '#f5c542', Y: '#b8862a', w: '#fff6d8', r: '#e23b4a', R: '#7a1a20', b: '#3d7bd9', B: '#23477e', g: '#45b964', G: '#2a6e3a', o: '#ff9a4d', c: '#7ee8fa', C: '#3aa7c2', s: '#b9b2a6', S: '#5a5560', n: '#b07a3e', N: '#6e4520', e: '#e3dac9', p: '#b58cff', P: '#6a3fb0' };
const SPR = {
  mynt: ['....kkkk....', '..kkyyyykk..', '.kyywyyyyYk.', '.kywyyyyyYk.', 'kyyyykkkyyYk', 'kyyykyyyyyYk', 'kyyyykkyyyYk', 'kyyyyyykyyYk', '.kyykkkyyYk.', '.kYyyyyyYYk.', '..kkYYYYkk..', '....kkkk....'],
  mynt2: ['..kkkkkk....', '.kyyyyyyk...', '.kYYYYYYk...', '.kkkkkkkkkk.', '.kyyyykyyyyk', 'kkkkkkkYYYYk', 'kyyyyyykkkkk', 'kYYYYYYkyyyk', 'kkkkkkkkYYYk', 'kyyyyyyykkkk', 'kYYYYYYYYk..', 'kkkkkkkkkk..'],
  lada: ['..kkkkkkkk..', '.knnnnnnnnk.', 'knnnnyynnnnk', 'kNNNNyyNNNNk', 'knnnnnnnnnnk', 'knnnkkkknnnk', 'knnnnnnkknnk', 'knnnnnkknnnk', 'knnnnkknnnnk', 'knnnnnnnnnnk', 'kNNNNkkNNNNk', '.kkkkkkkkkk.'],
  tidning: ['kkkkkkkkkk..', 'kwwwwwwwwk..', 'kwkkkkkkwkk.', 'kwwwwwwwwkek', 'kwkkkwwwwkek', 'kwkkkwkkwkek', 'kwkkkwwwwkek', 'kwwwwwkkwkek', 'kwkkwwwwwkek', 'kwwwwwwwwkek', 'kkkkkkkkkkek', '.kkkkkkkkkk.'],
  pokal: ['.kkkkkkkkkk.', 'kkyyywyyyYkk', 'kykyyyyyyYky', 'kykyyyyyyYky', '.kkyyyyyyYk.', '..kyyyyyYk..', '...kyyyYk...', '....kyYk....', '....kYYk....', '...kkkkkk...', '..knnnnnnk..', '..kkkkkkkk..'],
  eld: ['.....kk.....', '....kook....', '...kooook.k.', '..koooyokok.', '..kooyyooook', '.kooyyyyook.', '.koyywwyyok.', '.koywwwwyok.', '.koywwwwyok.', '..koywwyok..', '...kooook...', '....kkkk....'],
  frys: ['.....c......', '..c..c..c...', '...c.c.c....', '....ccc.....', 'cccccwccccc.', '....ccc.....', '...c.c.c....', '..c..c..c...', '.....c......', '............', '............', '............'],
  las: ['...kkkkkk...', '..kssssssk..', '..ks....sk..', '..ks....sk..', '.kkkkkkkkkk.', '.kyyyyyyyYk.', '.kyyykkyyYk.', '.kyyykkyyYk.', '.kyyyykyyYk.', '.kyyyyyyyYk.', '.kYYYYYYYYk.', '.kkkkkkkkkk.'],
  bock: ['............', '..........gk', '.........ggk', '........ggk.', '.gk....ggk..', '.ggk..ggk...', '..ggkggk....', '...gggk.....', '....gk......', '............', '............', '............'],
  bygg: ['........kk..', '.......kssk.', '......kssSk.', '.....kssSkk.', '....kssSk...', '...kssSk....', '..kssSk.....', '.kssSk......', 'kssSk.......', 'kSSk........', '.kk.........', '............'],
  fel: ['..kkkkk.....', '.kccwcck....', 'kcwccccck...', 'kcccccccck..', 'kccccccck...', '.kcccccck...', '..kkkkkkk...', '......kSSk..', '.......kSSk.', '........kSSk', '.........kk.', '............'],
  konsol: ['............', '..kkkkkkkk..', '.kSSSSSSSSk.', 'kSSkSSSSrSSk', 'kSkkkSSrSrSk', 'kSSkSSSSrSSk', 'kSSSSkkSSSSk', 'kSSSSSSSSSSk', '.kSSk..kSSk.', '..kk....kk..', '............', '............'],
  mal: ['....kkkk....', '..kkrrrrkk..', '.krrwwwwrrk.', '.krwwrrwwrk.', 'krwrrwwrrwrk', 'krwrwrrwrwrk', 'krwrwrrwrwrk', 'krwrrwwrrwrk', '.krwwrrwwrk.', '.krrwwwwrrk.', '..kkrrrrkk..', '....kkkk....'],
  krona: ['............', '.k...kk...k.', 'kwk.kyyk.kwk', 'kyykkyykkyyk', 'kyyyyyyyyyyk', 'kyyryyyyryyk', 'kyyyyccyyyyk', 'kyyyyyyyyyYk', 'kYYYYYYYYYYk', 'kkkkkkkkkkkk', '............', '............'],
  stjarna: ['.....kk.....', '.....yk.....', '....kyyk....', 'kkkkyyyykkkk', 'kyyyywwyyyYk', '.kyyywyyyYk.', '..kyyyyyYk..', '..kyyYYyyk..', '.kyyk..kyYk.', '.kyk....kYk.', '.kk......kk.', '............'],
};
for (const p of FR.PROTOTYPER) SPR['prot_' + p.id] = p.spr;   // prototyperna ritas med samma palett
const spriteCache = new Map();
export function sprite(name, scale = 3) {
  const key = name + ':' + scale;
  if (!spriteCache.has(key)) {
    const rows = SPR[name] || SPR.mal, h = rows.length, w = rows[0].length;
    const cv = document.createElement('canvas'); cv.width = w * scale; cv.height = h * scale;
    const ctx = cv.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (PAL[ch]) { ctx.fillStyle = PAL[ch]; ctx.fillRect(x * scale, y * scale, scale, scale); } }));
    spriteCache.set(key, cv);
  }
  const src = spriteCache.get(key), cv = document.createElement('canvas');
  cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
  cv.className = 'kar-spr';
  return cv;
}
const sprHtml = (name, scale = 3, cls = '') => `<span class="kar-sprite ${cls}" data-spr="${name}" data-sc="${scale}"></span>`;
function mountSprites(root) { root.querySelectorAll('[data-spr]').forEach((el) => { const cv = sprite(el.dataset.spr, +el.dataset.sc || 3); el.replaceWith(cv); if (el.className) cv.classList.add(...el.className.split(/\s+/).filter((c) => c && c !== 'kar-sprite')); }); }

// ---------- konfetti i pixelstil ----------
export function konfetti(n = 90) {
  if (typeof document === 'undefined') return;
  const cv = document.createElement('canvas');
  cv.className = 'kar-konfetti';
  const W = Math.ceil(innerWidth / 4), H = Math.ceil(innerHeight / 4);
  cv.width = W; cv.height = H;
  // a4: står en ruta öppen faller konfettin bakom den (över mörkläggningen), så att siffrorna går att läsa
  const m = document.getElementById('modal');
  if (m && !m.classList.contains('hidden') && m.querySelector('.dlg')) { cv.classList.add('bakom'); m.prepend(cv); } else document.body.append(cv);
  const ctx = cv.getContext('2d'), cols = ['#f5c542', '#e23b4a', '#45b964', '#7ee8fa', '#b58cff', '#ff9a4d', '#fff6d8'];
  const P = Array.from({ length: n }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.42, vx: (Math.random() - 0.5) * W * 0.9, vy: -H * (0.5 + Math.random() * 0.7), c: cols[i % cols.length], s: Math.random() < 0.3 ? 2 : 1, t: Math.random() * 6 }));
  let last = performance.now(), age = 0;
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; age += dt;
    ctx.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += H * 1.1 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.t += dt * 8;
      ctx.fillStyle = p.c;
      const flip = Math.sin(p.t) > 0;   // vänder sig: bredd 1–2 pixlar
      ctx.fillRect(Math.round(p.x), Math.round(p.y), flip ? p.s + 1 : p.s, p.s);
    }
    if (age < 2.4) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

// ---------- belöningsrutan och kön ----------
const ko = [];   // { kind: 'box'|'gava'|'borta', … }
let current = null;
let upptagen = -1e9;          // senast en dialog var öppen (performance.now)
const PAUS_MS = 1200;
export function koa(item) { ko.push(item); }
// nytt år går först i kön (m16): rutan kommer före butiksnivån och omsprungen, en i taget; efter = tidigast (performance.now)
export function koaForst(item) { ko.unshift(item); }
export const koLangd = () => ko.length;
// testerna: töm kön och stäng en firanderuta som står öppen (t.ex. «Välkommen till Gatuplan» när testet köper lokaler)
export function tomKo() { ko.length = 0; if (document.querySelector('#modal .dlg[data-kar-ko]')) closeModal(); current = null; }
// en ruta i taget, bara när ingen annan dialog är öppen och man står i butiken
// En händelse med val (game.events.pending) går före: står en ruta ur kön öppen stängs den och kommer tillbaka efteråt.
export function tick(game, { screen } = {}) {
  if (!game) return;
  const egen = document.querySelector('#modal .dlg[data-kar-ko]');
  if (game.events?.pending) {
    if (egen && current) { ko.unshift(current); current = null; closeModal(); }
    return;
  }
  // en kort paus efter förra dialogen, så att rutan inte hoppar upp mitt i ett klick
  const nu = performance.now();
  if (modalOpen() || (screen && screen !== 'shop')) { upptagen = nu; return; }
  if (!ko.length || nu - upptagen < PAUS_MS || (ko[0].efter && nu < ko[0].efter)) return;
  const it = ko.shift();
  current = it;
  if (it.kind === 'gava') openGava(game);
  else if (it.kind === 'borta') visaBorta(game, it.res);
  else if (it.kind === 'fn') { it.run(); if (it.konfetti) setTimeout(() => konfetti(it.konfetti), 200); }
  else visaBox(game, it);
  const dlg = document.querySelector('#modal .dlg');
  if (dlg) dlg.dataset.karKo = '1';
}
// en firanderuta ur kön är "lätt": en genvägstangent stänger den och gör det spelaren bad om
export function lattOppen() { return !!document.querySelector('#modal .dlg[data-kar-ko]') && current?.kind === 'box'; }
// belöningsrutan: stor ikon med strålar, titel, text, ett tryck för att stänga
export function visaBox(game, { title, text = '', spr = 'stjarna', rows = [] }) {
  const T = TX(game);
  const body = `<div class="kar-box"><div class="kar-box-ikon"><canvas data-rays></canvas>${sprHtml(spr, 6)}</div>
    ${text ? `<p class="kar-box-text">${esc(text)}</p>` : ''}${rows.length ? `<div class="kar-box-rows">${rows.map((r) => `<div>${r}</div>`).join('')}</div>` : ''}</div>`;
  const dlg = openModal(esc(title), body, [{ label: T.great, cls: 'btn-go', onClick: closeModal }]);
  dlg.classList.add('kar-dlg-box');
  mountSprites(dlg);
  rays(dlg.querySelector('[data-rays]'));
  konfetti();
  Ljud.spela('belonning');
  return dlg;
}
// strålar bakom ikonen (pixlade, roterar sakta)
function rays(cv) {
  if (!cv) return;
  const S = 48; cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');
  let a = 0;
  const draw = () => {
    if (!cv.isConnected) return;
    ctx.clearRect(0, 0, S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - S / 2 + 0.5, dy = y - S / 2 + 0.5, r = Math.hypot(dx, dy);
      if (r > S / 2) continue;
      const ang = Math.atan2(dy, dx) + a, on = Math.floor((ang / (Math.PI * 2)) * 12 + 12) % 2 === 0;
      if (on) { ctx.fillStyle = r < S * 0.3 ? '#fff3c4' : '#f5c542'; ctx.globalAlpha = Math.max(0, 1 - r / (S / 2)); ctx.fillRect(x, y, 1, 1); }
    }
    ctx.globalAlpha = 1;
    a += 0.02;
    setTimeout(() => requestAnimationFrame(draw), 66);
  };
  draw();
}

// ---------- kopplingen till spelet ----------
let bound = null;
export function koppla(game, { hud = () => {} } = {}) {
  if (!KA.harKarriar(game)) return;
  bound = game;
  let pending = false;
  game.on((type, data) => {
    if (bound !== game) return;
    const T = TX(game);
    if (type === 'karriar') {
      if (data.typ === 'uppdrag') {
        const u = KA.dagensUppdrag(game), x = [...u.list, u.vecka].find((v) => v && v.id === data.id);
        if (x) toast(`✅ ${x.text} – ${T.claim.toLowerCase()} i 🏆`, 'good');
        hud();
      } else if (data.typ === 'fardighet') koa({ kind: 'box', title: data.title, text: data.text, spr: data.skill });
      else if (data.typ === 'lokal') koa({ kind: 'box', title: data.title, text: data.text, spr: 'pokal' });
      else if (data.typ === 'kapitel') koa({ kind: 'box', title: data.title, text: data.text, spr: 'pokal' });
      else if (data.typ === 'prototyp') koa({ kind: 'box', title: data.title, text: data.text, spr: 'prot_' + data.id });
      else if (data.typ === 'samling') koa({ kind: 'box', title: data.title, text: data.text, spr: 'pokal' });
      // slutspelet (core/slutspel.js): pokal på galan, e-sportens vinnare och titeln Legend
      else if (data.typ === 'gala') { if (data.medalj) koa({ kind: 'box', title: data.title, text: data.text, spr: 'pokal' }); else toast(`🏆 ${data.title}`, ''); }
      else if (data.typ === 'esport') koa({ kind: 'box', title: data.title, text: data.text, spr: 'pokal' });
      else if (data.typ === 'legend') koa({ kind: 'box', title: data.title, text: data.text, spr: 'krona' });
      else if (data.typ === 'niva') koa({ kind: 'box', title: data.title, text: data.text, spr: 'stjarna' });
      else if (data.typ === 'omsprungen') { const b = cityBoard(game); koa({ kind: 'box', title: data.title, text: b ? T.omsprungenText(b.me.rank, b.of) : '', spr: 'mal' }); }
    }
    if (type === 'levelup' && !game.mirror) game.emit('glad', { orsak: 'nytt_ar', year: data?.year });
    if (type === 'unpacked' && !game.mirror) { for (const id of KA.uppdragFramsteg(game, { typ: 'lada' })) game.emit('karriar', { typ: 'uppdrag', id }); }
    if ((type === 'change' || type === 'fit') && !pending && !game.mirror) { pending = true; Promise.resolve().then(() => { pending = false; if (bound === game) KA.kollaGlad(game); }); }
  });
}
// när butiken öppnats: räkna dagen, firande, medan du var borta och dagens belöning
export function vidStart(game) {
  if (!KA.harKarriar(game) || game.mirror) return;
  const T = TX(game);
  KA.kollaGlad(game);   // första gången: bara sätta vad som redan är nått
  const dag = KA.raknaDag();
  if (dag.frys) toast(T.frysUsed, 'good');
  const res = KA.bortaBerakna(game);
  if (res) koa({ kind: 'borta', res });
  if (dag.firande) { const kr = KA.firaStreak(game, dag.firande); if (kr) koa({ kind: 'box', title: T.firande(dag.firande), text: T.firandeText(fmt(kr)), spr: 'eld' }); }
  // dagens belöning visas av sig själv en gång om dagen – inte för en helt ny spelare
  let shown = null; try { shown = sessionStorage.getItem('pixelverkstan_gava_visad'); } catch { /* ok */ }
  if (KA.gavaKlar() && (game.stats?.served || 0) >= 3 && shown !== KA.datumAv()) { koa({ kind: 'gava' }); try { sessionStorage.setItem('pixelverkstan_gava_visad', KA.datumAv()); } catch { /* ok */ } }
}
// iOS: appen ligger i bakgrunden – när den kommer tillbaka efter minst tio minuter räknas «medan du var borta»
let hiddenAt = 0;
export function bevakaSynlighet(getGame) {
  if (typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', () => {
    const g = getGame();
    if (document.hidden) { hiddenAt = Date.now(); g?.save?.(); return; }
    if (!g || !hiddenAt || !KA.harKarriar(g) || g.mirror) return;
    const res = KA.bortaBerakna(g, Date.now(), hiddenAt);
    hiddenAt = 0;
    if (res) koa({ kind: 'borta', res });
    const dag = KA.raknaDag();
    if (dag.ny && dag.firande) { const kr = KA.firaStreak(g, dag.firande); if (kr) koa({ kind: 'box', title: TX(g).firande(dag.firande), text: TX(g).firandeText(fmt(kr)), spr: 'eld' }); }
  });
}

// ---------- HUD ----------
export function hudChips(game, board = null) {
  if (!KA.harKarriar(game)) return '';
  const g = KA.nastaMal(game, { board })[0];
  if (!g) return '';
  return `<button class="chip kar-mal-chip" data-h="karriar" title="${esc(TX(game).nextGoal)}: ${esc(g.text)}">🎯 <span>${esc(g.text)}</span></button>`;
}
export function hudBtns(game, kb = () => '') {
  if (!KA.harKarriar(game)) return '';
  const T = TX(game), st = KA.streakNu(), gava = !game.mirror && KA.gavaKlar(), upp = !game.mirror && KA.uppdragVantar(game);
  return `<button class="btn kar-btn" data-h="karriar" title="${$t`Karriären – tidslinje, färdigheter, lokaler, staden och uppdrag`}">${T.hudKarriar}${upp ? '<i class="kar-prick"></i>' : ''}${kb('karriar')}</button>
    <button class="btn kar-btn kar-gava-btn" data-h="gava" title="${esc(T.gavaTitle)}">🎁${st ? `<small>🔥${st}</small>` : ''}${gava ? '<i class="kar-prick"></i>' : ''}${kb('gava')}</button>`;
}

// ---------- 🎁 Dagens belöning ----------
export function openGava(game, { onBack = null } = {}) {
  const T = TX(game), L = KA.gavaLage(game);
  const body = gavaHtml(game, L);
  const btns = [];
  if (onBack) btns.push({ label: '← ' + T.title.replace(/^\S+\s/, ''), onClick: onBack });
  btns.push(L.vantar && !game.mirror ? { label: T.gavaOpen, cls: 'btn-go', onClick: () => taGava(game) } : { label: game.mirror ? T.ownShop : T.gavaDone, onClick: closeModal });
  const dlg = openModal(T.gavaTitle, body, btns);
  dlg.classList.add('dlg-wide', 'kar-dlg');
  mountSprites(dlg);
  return dlg;
}
function gavaHtml(game, L) {
  const T = TX(game);
  const cards = L.kort.map((k) => {
    const val = k.typ === 'pengar' ? `${$kr(k.belopp)}` : esc(k.info || '');
    return `<div class="kar-kort${k.tagen ? ' tagen' : ''}${k.nu ? ' nu' : ''}${k.i === 6 ? ' stor' : ''}"><div class="kar-kort-dag">${T.dag(k.dag)}</div>${sprHtml(k.ikon, 3)}<b>${esc(k.namn)}</b><small>${val}</small>${k.tagen ? sprHtml('bock', 2, 'kar-kort-bock') : ''}</div>`;
  }).join('');
  const st = L.dagar;
  return `<div class="kar-gava">
    <div class="kar-streak">${sprHtml('eld', 3)}<div><b>${T.streak(st)}</b><small>${st > 1 ? T.streakBonus(Math.round(L.bonus * 100)) : T.streakTomorrow}${L.basta > 1 ? ` · ${T.best(L.basta)}` : ''}</small>${L.frys ? `<small class="kar-frys">${T.frys}</small>` : ''}</div></div>
    <p class="kar-how">${T.gavaHow}</p>
    <div class="kar-kortrad">${cards}</div></div>`;
}
function taGava(game) {
  const T = TX(game), r = KA.oppnaGava(game);
  closeModal();
  if (!r) return;
  const rows = [];
  if (r.belopp) rows.push(`💰 <b>${T.reward.pengar(fmt(r.belopp))}</b>`);
  if (r.items) rows.push(`📦 ${esc(T.reward.ladaInne(Object.entries(r.items).map(([id, n]) => `${n > 1 ? n + ' × ' : ''}${game.shop.part[id]?.name || id}`).join(', ')))}`);
  if (r.part) rows.push(`🏛️ ${esc(T.reward.museum(game.shop.part[r.part]?.name || ''))}`);
  if (r.stars) rows.push(`⭐ ${T.reward.stars(r.stars)}`);
  visaBox(game, { title: `${T.got}: ${r.kort.namn}!`, spr: r.kort.ikon, rows });
}

// ---------- 🌙 Medan du var borta ----------
export function visaBorta(game, r) {
  const T = TX(game), h = Math.floor(r.min / 60), m = r.min % 60;
  const rows = [];
  if (r.staffKr) rows.push(`<span>${T.bortaStaff(r.staffN)}</span><b>+${$kr(r.staffKr)}</b>`);
  if (r.postN) rows.push(`<span>${T.bortaPost(r.postN)}</span><b>+${$kr(r.postKr)}</b>`);
  rows.push(`<span><b>${T.bortaTotal}</b></span><b class="ok">+${$kr(r.total)}</b>`);
  const body = `<div class="kar-borta"><canvas data-natt></canvas>
    <p>${T.bortaAway(T.bortaTime(h, m))}</p>
    <div class="bgrid kar-borta-rows">${rows.join('')}</div>
    <p class="kar-how">${T.bortaCap(r.tak, esc(r.lokalName))}${r.next ? ' ' + T.bortaCapNext(r.next.h, esc(r.next.name)) : ''}</p>
    <div class="xpbar kar-bar"><i style="width:${Math.round(Math.min(1, r.h / r.tak) * 100)}%"></i></div></div>`;
  const dlg = openModal(T.bortaTitle, body, [{ label: T.bortaOk, cls: 'btn-go', onClick: closeModal }]);
  dlg.classList.add('kar-dlg');
  nattCanvas(dlg.querySelector('[data-natt]'), game);
  Ljud.spela('kassa');
  return dlg;
}
// butiken på natten: månen, tänt i fönstret, personalen syns som skuggor
function nattCanvas(cv, game) {
  if (!cv) return;
  const W = 180, H = 64; cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  for (let y = 0; y < H; y++) px(0, y, W, 1, css(mix(0x101830, 0x2b2350, y / H)));
  for (let i = 0; i < 30; i++) px(Math.floor(hash(i, 3) * W), Math.floor(hash(i, 5) * 30), 1, 1, hash(i, 7) > 0.5 ? '#fff6d8' : '#9fb0ff');
  px(W - 26, 6, 8, 8, '#fff3c4'); px(W - 23, 7, 5, 6, '#2b2a4a');
  px(0, 54, W, 10, '#2a2730'); px(0, 54, W, 1, '#4a4550');
  const x0 = 50, w = 80;
  px(x0, 18, w, 36, '#3d5a80'); px(x0, 16, w, 3, '#2c4463'); px(x0 + w - 3, 18, 3, 36, '#2c4463');
  px(x0 + 6, 28, 40, 20, '#ffe08a'); px(x0 + 6, 28, 40, 2, '#fff4c8'); px(x0 + 54, 30, 14, 24, '#5a3a22');
  const n = Math.min(4, (game.staff || []).length);
  for (let i = 0; i < n; i++) { const sx = x0 + 10 + i * 9; px(sx, 37, 5, 11, '#3a2f2a'); px(sx + 1, 33, 3, 4, '#3a2f2a'); }
  const sign = (game.shop.sign || $t('BUTIKEN')).slice(0, 14);
  px(x0 + 4, 20, w - 8, 7, '#17151a');
  ctxText(ctx, SMALL, sign, x0 + Math.round((w - textW(SMALL, sign)) / 2), 21, '#7ee8fa');
  cv.className = 'kar-natt';
}

// ---------- 🏆 Karriären ----------
const ST = { tab: 'tid', albumDec: null };
export function openKarriar(game, tab = null) {
  if (!KA.harKarriar(game)) return null;
  if (tab) ST.tab = tab;
  const T = TX(game), board = game.city ? cityBoard(game) : null;
  const goals = KA.nastaMal(game, { board });
  if (ST.tab === 'samling') FR.settNytt('samling');
  if (ST.tab === 'kapitel' && game.year >= FR.FRAMTID_FRAN) FR.settNytt('kapitel30');
  // 🧪 Samlingen (1.1) läggs in efter Årtionden
  const flikar = [...Object.entries(T.tabs).flatMap((e) => (e[0] === 'kapitel' ? [e, ['samling', SAM.tab]] : [e])), ['album', ALBT.tab]];
  const nytt = (id) => (id === 'samling' && FR.arNytt('samling')) || (id === 'kapitel' && game.year >= FR.FRAMTID_FRAN && FR.arNytt('kapitel30'));
  const tabs = flikar.filter(([id]) => (id !== 'stad' || board) && (id !== 'kapitel' || game.shop.artionden) && (id !== 'imperiet' || US.imperietSyns(game)) && (id !== 'samling' || FR.samlingSyns(game))).map(([id, label]) => {
    const dot = (id === 'uppdrag' && !game.mirror && KA.uppdragVantar(game)) || (id === 'gava' && !game.mirror && KA.gavaKlar());
    // «📅 Tidslinjen» → ikonen och texten var för sig; på telefon visas ikonen över den korta texten (T.tabsKort)
    const [ikon, ...rest] = String(label).split(' '), kort = (id === 'samling' ? SAM.kort : id === 'album' ? ALBT.kort : T.tabsKort?.[id]) || rest.join(' ');
    return `<button class="tab ${ST.tab === id ? 'on' : ''}" data-tab="${id}" title="${esc(rest.join(' '))}"><span class="tab-ikon">${ikon}</span> <span class="tab-lang">${esc(rest.join(' '))}</span><span class="tab-kort">${esc(kort)}</span>${nytt(id) ? `<i class="nytt-marke">${esc(SAM.nytt)}</i>` : dot ? '<i class="kar-prick"></i>' : ''}</button>`;
  }).join('');
  const top = goals[0] ? `<div class="kar-nasta" data-goto="${goals[0].tab}">${sprHtml('mal', 3)}<div><small>${T.nextGoal}</small><b>${esc(goals[0].text)}</b><div class="xpbar kar-bar"><i style="width:${Math.round(Math.min(1, goals[0].frac) * 100)}%"></i></div></div></div>
    ${goals.length > 1 ? `<div class="kar-sedan"><small>${T.alsoGoals}</small>${goals.slice(1, 3).map((g) => `<button class="kar-sedan-mal" data-goto="${g.tab}">${g.ikon} ${esc(g.text)}</button>`).join('')}</div>` : ''}` : '';
  const pane = { tid: tidHtml, brev: brevHtml, lokal: lokalHtml, stad: stadHtml, uppdrag: uppdragHtml, kapitel: kapitelHtml, samling: samlingHtml, album: albumHtml, imperiet: US.imperietHtml, gava: (g) => gavaHtml(g, KA.gavaLage(g)) }[ST.tab] || tidHtml;
  const body = `${game.mirror ? `<p class="kar-how">${T.coopNote}</p>` : ''}${top}<div class="tabs kar-tabs">${tabs}</div><div class="kar-pane kar-pane-${ST.tab}">${pane(game, board)}</div>`;
  const btns = [{ label: T.close, onClick: closeModal }];
  if (ST.tab === 'gava' && KA.gavaKlar() && !game.mirror) btns.push({ label: T.gavaOpen, cls: 'btn-go', onClick: () => taGava(game) });
  const dlg = openModal(T.title, body, btns);
  dlg.classList.add('dlg-wide', 'kar-dlg');
  mountSprites(dlg);
  try { dlg.querySelector('.kar-tabs .tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* äldre webbläsare */ }
  dlg.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { ST.tab = b.dataset.tab; openKarriar(game); }));
  dlg.querySelectorAll('[data-goto]').forEach((b) => (b.onclick = () => { ST.tab = b.dataset.goto; openKarriar(game); }));
  dlg.querySelectorAll('[data-albumdec]').forEach((b) => (b.onclick = () => { ST.albumDec = +b.dataset.albumdec; openKarriar(game); }));
  // ritningarna i flikarna
  const tl = dlg.querySelector('[data-tidslinje]'); if (tl) tl.replaceWith(tidslinjeCanvas(game));
  sigill(dlg.querySelector('[data-sigill]'));
  dlg.querySelectorAll('[data-lokal]').forEach((el) => el.replaceWith(lokalCanvas(+el.dataset.lokal, el.dataset.st)));
  dlg.querySelectorAll('[data-pokal]').forEach((el) => el.replaceWith(pokalCanvas(+el.dataset.pokal, el.dataset.st)));
  dlg.querySelectorAll('[data-filial]').forEach((b) => (b.onclick = () => { (hooks.act ? hooks.act('openFilial', { staffId: +b.dataset.filial, plats: b.dataset.plats }) : KE.openFilial(game, +b.dataset.filial, b.dataset.plats)); openKarriar(game); }));
  dlg.querySelectorAll('[data-filialstang]').forEach((b) => (b.onclick = () => { (hooks.act ? hooks.act('closeFilial', { id: +b.dataset.filialstang }) : KE.closeFilial(game, +b.dataset.filialstang)); openKarriar(game); }));
  dlg.querySelectorAll('[data-upplas]').forEach((b) => (b.onclick = () => { closeModal(); hooks.openFittings?.(game, 'lager'); }));
  const sky = dlg.querySelector('[data-sky]'); if (sky && board) sky.replaceWith(skylineCanvas(game, board, { scale: 2 }));
  dlg.querySelectorAll('[data-icon]').forEach((el) => { const p = game.shop.part[el.dataset.icon]; if (p) el.replaceWith(game.shop.icon(p, 44, 38)); });
  US.mount(dlg, game, { act: hooks.act, redraw: () => { if (dlg.isConnected) openKarriar(game); } });   // slutspelets ritningar och knappar
  dlg.querySelector('[data-city]')?.addEventListener('click', () => { closeModal(); openCity(game); });
  dlg.querySelector('[data-lokalbuy]')?.addEventListener('click', () => { closeModal(); hooks.openFittings?.(game, 'lokal'); });
  dlg.querySelectorAll('[data-claim]').forEach((b) => (b.onclick = () => {
    const r = KA.hamtaUppdrag(game, b.dataset.claim);
    if (!r) return;
    closeModal();
    visaBox(game, { title: T.uppdragKlart, text: r.text, spr: 'pokal', rows: [`💰 <b>+${$kr(r.belopp)}</b>`, ...(r.stars ? [`⭐ ${T.reward.stars(r.stars)}`] : [])] });
    hooks.hud?.();
  }));
  return dlg;
}
export const hooks = { openFittings: null, hud: null, act: null };

// 🧪 Samlingen: Framtidens prototyper (core/framtid.js)
const SAM = {
  tab: $t('🧪 Samlingen'), kort: $tc('flik', 'Samling'), nytt: $t('NYTT'),
  rubrik: (n, max) => $t`Framtidens prototyper: ${n} av ${max}`,
  how: $t('Från 2027 hittar du en prototyp för varje bygge du levererar. Den första robotkollegan och 30-talets mål ger två till. Hela samlingen tänder Holoskylten i skyltfönstret.'),
  klar: (ar) => $t`Komplett ${ar}! Holoskylten lyser i skyltfönstret.`,
  belonar: (kr) => $t`Hela samlingen: Holoskylten (+${FR.HOLO_DRAG} dragningskraft), ${$kr(kr)} och ${FR.SAMLING_STJARNOR} stjärnor.`,
  kosm: $t('Avataren får nya kläder på vägen: VR-visir vid 4, neonjacka vid 8 och antenn vid 12 prototyper.'),
  hittad: (ar) => $t`Hittad ${ar}`,
};
// ---------- 📔 Samlaralbumet (s4, core/album.js) ----------
const ALBT = {
  tab: $t('📔 Album'), kort: $tc('flik', 'Album'),
  rubrik: (n, max) => $t`Albumet: ${n} av ${max} kort`,
  how: (per) => $t`Varje del du bygger in första gången blir ett kort. En sida rymmer ${per} kort av en sort från ett årtionde. Full sida ger pengar, och ett helt årtionde ger mer.`,
  belon: (s, d) => $t`Full sida: ${$kr(s)} · helt årtionde: ${$kr(d)}`,
  full: $t('✓ Full'),
};
function albumHtml(game) {
  const L = ALB.lage(game), tot = L.reduce((t, d) => ({ k: t.k + d.kort, p: t.p + d.plats }), { k: 0, p: 0 });
  const dec = L.find((d) => d.dec === ST.albumDec) || L.find((d) => d.dec === ALB.decOf(game.year)) || L[0];
  if (!dec) return '';
  const chips = L.map((d) => `<button class="btn btn-small alb-dec ${d === dec ? 'on' : ''} ${d.full ? 'full' : ''}" data-albumdec="${d.dec}">${esc(ALB.decNamn(d.dec))} <small>${d.kort}/${d.plats}</small></button>`).join('');
  const sida = (s) => {
    const cat = game.shop.cats?.[s.cat];
    const kort = Array.from({ length: s.plats }, (_, i) => { const id = s.kort[i], p = id && game.shop.part[id]; return p ? `<span class="alb-kort har" title="${esc(p.name)}"><span data-icon="${p.id}"></span></span>` : '<span class="alb-kort">?</span>'; }).join('');
    return `<div class="alb-sida ${s.full ? 'full' : ''}"><div class="alb-topp"><b>${esc(cat?.icon || '')} ${esc(cat?.name || s.cat)}</b><small>${s.full ? esc(ALBT.full) : `${s.kort.length}/${s.plats}`}</small></div><div class="alb-rad">${kort}</div></div>`;
  };
  return `<p class="kar-sum"><b>${esc(ALBT.rubrik(tot.k, tot.p))}</b></p>
    <div class="xpbar kar-bar wide"><i style="width:${Math.round((tot.k / Math.max(1, tot.p)) * 100)}%"></i></div>
    <p class="kar-how">${esc(ALBT.how(ALB.PER_SIDA))} ${esc(ALBT.belon(KA.skala(game, ALB.SIDA_BAS), KA.skala(game, ALB.DECENNIUM_BAS)))}</p>
    <div class="alb-decs">${chips}</div>
    <div class="alb-grid">${dec.sidor.map(sida).join('')}</div>`;
}
function samlingHtml(game) {
  const L = FR.samlingLista(game), n = L.filter((p) => p.har).length, f = FR.ensureFram(game);
  const kr = game.shop.fit?.priceFor ? Math.round(game.shop.fit.priceFor(FR.SAMLING_BAS, game.year) / 50) * 50 : FR.SAMLING_BAS;
  const kort = L.map((p) => `<div class="fram-kort${p.har ? ' har' : ''}">${sprHtml(p.har ? 'prot_' + p.id : 'las', 3)}<b>${esc(p.har ? p.namn : '???')}</b><small>${esc(p.har ? p.text : p.hur)}</small>${p.har ? `<em>${esc(SAM.hittad(p.har))}</em>` : ''}</div>`).join('');
  return `<p class="kar-sum"><b>${esc(SAM.rubrik(n, L.length))}</b></p>
    <div class="xpbar kar-bar wide"><i style="width:${Math.round((n / L.length) * 100)}%"></i></div>
    <p class="kar-how">${esc(f.klar ? SAM.klar(f.klar) : SAM.how)}</p>
    ${f.klar ? '' : `<p class="kar-how">${esc(SAM.belonar(kr))}</p>`}
    <div class="fram-grid">${kort}</div>
    <p class="kar-how">${esc(SAM.kosm)}</p>`;
}

// a) tidslinjen
function tidHtml(game) {
  const T = TX(game), y = game.year, last = game.lastYear ?? 2026, era = game.shop.eraOf ? game.shop.eraOf(y) : { title: '' };
  const rem = 30 - (game.xp % 30);
  const yearCard = (yy, dim) => {
    const s = KA.slapps(game, yy);
    const lines = [...s.os.map((n) => `🪟 ${esc(T.osLine(n))}`), ...s.consoles.slice(0, dim ? 2 : 4).map((p) => `🎮 ${esc(T.consoleLine(p.name))}`), ...s.events.slice(0, dim ? 1 : 2).map((e) => `${e.icon} ${esc(e.title)}`)];
    const parts = s.parts.slice(0, dim ? 3 : 6);
    return `<div class="kar-ar${dim ? ' dim' : ''}"><h4>${$t`${dim ? T.releasesLater(yy) : T.releasesNext(yy)} <small>${s.count} nyheter</small>`}</h4>
      ${parts.length ? `<div class="kar-delar">${parts.map((p) => `<div class="kar-del"><span data-icon="${p.id}"></span><small>${esc(p.name)}</small></div>`).join('')}</div>` : ''}
      ${lines.length ? `<div class="kar-rader">${lines.map((l) => `<div>${l}</div>`).join('')}</div>` : (!parts.length ? `<small>${T.nothingNew}</small>` : '')}</div>`;
  };
  const coming = [];
  for (let yy = y + 1; yy <= Math.min(last, y + 3); yy++) coming.push(yearCard(yy, yy > y + 1));
  return `<span data-tidslinje></span>
    <p class="kar-sum">${T.youAre(y, esc(era.title || ''))} ${y < last ? `<b>${T.xpTo(rem, y + 1)}</b>` : ''}</p>
    ${y < last ? `<div class="xpbar kar-bar wide"><i style="width:${Math.round(((game.xp % 30) / 30) * 100)}%"></i></div><p class="kar-how">${T.xpHow}</p>` : `<p class="kar-how">${T.lastYear}</p>`}
    ${coming.join('')}`;
}
function tidslinjeCanvas(game) {
  const first = game.shop.firstYear ?? 1983, last = game.lastYear ?? 2026, n = last - first + 1;
  const SEG = 8, W = n * SEG + 16, H = 58, x0 = 8, ry = 30;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'kar-tidslinje';
  cv.style.aspectRatio = `${W} / ${H}`;
  const ctx = cv.getContext('2d'), px = (x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css(c) : c; ctx.fillRect(x, y, w, h); };
  px(0, 0, W, H, 0x241f2c);
  for (let i = 0; i < 26; i++) px(Math.floor(hash(i, 1, 9) * W), Math.floor(hash(i, 2, 9) * 18), 1, 1, '#4a4466');
  const y = game.year, start = game.startYear ?? first;
  const ERA_COL = [0x3d7bd9, 0x2c9a8a, 0x45b964, 0xc9a13a, 0xe0703a, 0xc9323a, 0xb05ad0, 0x6a6ae0, 0x3aa7c2, 0xe23b9a];
  let eraIdx = -1, prevTitle = null;
  for (let i = 0; i < n; i++) {
    const yy = first + i, x = x0 + i * SEG, t = game.shop.eraOf ? game.shop.eraOf(yy).title : '';
    if (t !== prevTitle) { eraIdx++; prevTitle = t; }
    const base = ERA_COL[eraIdx % ERA_COL.length];
    let c = base;
    if (yy < start) c = mix(base, 0x241f2c, 0.75);
    else if (yy > y) c = mix(base, 0x241f2c, yy <= y + 3 ? 0.45 : 0.7);
    px(x, ry, SEG - 1, 10, c);
    px(x, ry, SEG - 1, 1, mix(c, 0xffffff, 0.35));
    px(x, ry + 9, SEG - 1, 1, mul(c, 0.6));
    if (yy <= y && yy >= start) px(x + 3, ry + 4, 1, 1, '#fff6d8');
    if (yy > y && yy <= y + 3) for (let k = 0; k < SEG - 1; k += 2) px(x + k, ry - 2, 1, 1, '#f5c542');   // det som kommer snart
    if (yy % 10 === 0 || yy === first || yy === last) {
      const s = String(yy), lx = Math.max(1, Math.min(W - textW(SMALL, s) - 1, x + 3 - Math.floor(textW(SMALL, s) / 2)));
      px(x + 3, ry + 10, 1, 3, '#6d6660');
      ctxText(ctx, SMALL, s, lx, ry + 15, '#b9b2a6');
    }
  }
  // startåret: en liten stolpe, nuvarande år: flagga med årtalet och XP-staplen i rutan
  const sx = x0 + (start - first) * SEG;
  px(sx - 1, ry - 4, 1, 14, '#7ee8fa');
  const cx = x0 + (y - first) * SEG, frac = (game.xp % 30) / 30;
  px(cx, ry + 1, Math.max(1, Math.round((SEG - 1) * (y >= last ? 1 : frac))), 8, '#f5c542');
  px(cx + 3, 6, 1, ry - 5, '#fff6d8');
  const label = String(y), lw = textW(SMALL, label) + 4, lx = Math.max(0, Math.min(W - lw - 1, cx + 4));
  px(lx, 6, lw, 8, '#e23b4a'); px(lx, 13, lw, 1, '#7a1a20');
  ctxText(ctx, SMALL, label, lx + 2, 7, '#fff6d8');
  return cv;
}

// c) Verkstadsbrevet
function brevHtml(game) {
  const T = TX(game);
  const rows = KA.SKILL_IDS.map((id) => {
    const s = KA.skillInfo(game, id);
    const pips = [1, 2, 3, 4, 5].map((n) => `<i class="${n <= s.lvl ? 'on' : ''}"></i>`).join('');
    const ladder = s.def.niva.map((nv, i) => `<li class="${i < s.lvl ? 'ok' : ''}">${i < s.lvl ? '✓' : '🔒'} <b>${T.level(i + 1)}</b> ${esc(nv.text)}</li>`).join('');
    return `<div class="kar-skill">
      <div class="kar-skill-head">${sprHtml(id, 3)}<div><b>${esc(s.def.name)}</b><span class="kar-pips">${pips}</span></div><small>${s.next == null ? T.maxed : T.pts(s.x, s.next)}</small></div>
      <div class="xpbar kar-bar wide"><i style="width:${Math.round(s.frac * 100)}%"></i></div>
      <div class="kar-skill-now"><span>${T.nowUnlock}</span> ${esc(s.now.text)}</div>
      ${s.up ? `<div class="kar-skill-next"><span>${T.nextUnlock}</span> <b>${T.level(s.lvl + 1)}: ${esc(s.up.text)}</b> – ${esc(s.up.more)} <small>(${T.jobsTo(s.jobs, s.def.jobb[s.jobs === 1 ? 0 : 1], s.lvl + 1, s.def.name)})</small></div>` : ''}
      <ul class="kar-stege">${ladder}</ul></div>`;
  }).join('');
  return `<div class="kar-brev"><div class="kar-brev-head"><b>${T.brevTitle}</b><small>${T.brevSub}</small><canvas data-sigill></canvas></div>${rows}<p class="kar-how">${T.brevHow}</p></div>`;
}

// b) lokalen
function lokalHtml(game) {
  const T = TX(game), list = KA.lokalStege(game);
  const rows = list.map((l) => {
    const facts = [T.lokalSlots(l.slots), T.lokalStaff(l.staff), T.lokalAway(l.borta), ...(l.filialer ? [$t`${l.filialer} filialer`] : l.arcade ? [T.lokalArcade] : [])].join(' · ');
    let right = '';
    if (l.status === 'nu') right = `<span class="kar-tag nu">${T.lokalNow}</span>`;
    else if (l.status === 'klar') right = `<span class="kar-tag ok">✓ ${T.lokalOwned}</span>`;
    else if (l.status === 'nasta' && l.krav) right = `<span class="kar-pris dim">${$kr(l.cost)}</span><small class="kar-krav">🔒 ${esc(l.krav)}</small>`;
    else if (l.status === 'nasta') right = `<span class="kar-pris">${$kr(l.cost)}</span>${l.afford ? `<small class="ok">${T.lokalAfford}</small>` : `<small>${T.lokalMoney(fmt(l.cost - game.money))}</small>`}<button class="btn btn-small ${l.afford ? 'btn-go' : ''}" data-lokalbuy>${T.lokalBuy}</button>`;
    else right = `<span class="kar-pris dim">${$kr(l.cost)}</span><small>🔒 ${!l.yearOk ? T.lokalYear(l.year) : T.lokalNeeds(esc(l.needs))}</small>`;
    return `<div class="kar-lokal ${l.status}"><span data-lokal="${l.n}" data-st="${l.status}"></span><div><b>${l.n}. ${esc(l.name)}</b><small>${esc(facts)}</small>${l.status === 'nasta' ? `<small class="kar-desc">${esc(l.desc)}</small>` : ''}</div><div class="kar-lokal-r">${right}</div></div>`;
  }).join('');
  return `<p class="kar-how">${T.lokalHow}</p><div class="kar-lokaler">${rows}${US.legendStegHtml(game)}</div>${filialHtml(game)}`;
}
// Kedjan: filialerna i staden (core/kedja.js) – visas när Kedjan är nästa steg eller redan köpt
function filialHtml(game) {
  const F = game.shop.fit, lokal = game.lokal || 1;
  if (!F?.FILIAL_MAX || lokal < 7) return '';
  const list = KE.filialer(game), max = KE.filialMax(game), why = KE.kanOppna(game), cands = KE.chefKandidater(game), free = KE.ledigaPlatser(game);
  const rows = list.map((f) => { const p = KE.PLATSER.find((x) => x.id === f.plats) || {}; const net = KE.filialNetto(game, f);
    return `<div class="kar-filial"><span class="kar-filial-ikon">${p.icon || '🏙️'}</span><div>${$t`<b>${esc(p.name || '')}</b><small>Butikschef ${esc(f.chef.name)} · ${net >= 0 ? '+' : '−'}${$kr(Math.abs(net))}/mån · sedan ${f.year}</small>`}</div><div class="kar-filial-knappar">${US.uppKnapp(game, f)}<button class="btn btn-small btn-red" data-filialstang="${f.id}">${$t`Stäng`}</button></div></div>`; }).join('');
  const oppna = !why && free.length ? `<div class="kar-filial-ny">${$t`<small>Öppna på <b>${esc(free[0].name)}</b> för ${$kr(KE.filialCost(game))} – välj butikschef:</small>`}<div class="kar-filial-chefer">${cands.map((s) => `<button class="btn btn-small btn-go" data-filial="${s.id}" data-plats="${free[0].id}">${$t`${esc(s.name.split(' ')[0])} (nivå ${s.level || 1})`}</button>`).join('')}</div></div>`
    : `<small class="kar-krav">🔒 ${esc(why || $t('Alla platser har en filial.'))}</small>`;
  return `<h3 class="kar-filial-rubrik">${$t`🏙️ Filialer <small>${list.length}/${max || F.FILIAL_MAX[8]}</small>`}</h3>
    <p class="kar-how">${$t`Varje filial drar in pengar varje månad och tar marknadsandelar i staden. En anställd på nivå 2 eller högre flyttar dit som butikschef.`}${list.length ? $t` Just nu: <b>${KE.kedjaNetto(game) >= 0 ? '+' : '−'}${$kr(Math.abs(KE.kedjaNetto(game)))}/mån</b>.` : ''}</p>
    <div class="kar-filialer">${rows}${lokal >= 8 ? oppna : $t`<small class="kar-krav">🔒 Filialer kräver ${esc(F.LOKAL_NAME[8])}</small>`}</div>`;
}
// 📚 Årtionden: kapitlen med mål, pokal och vad som låses upp längs vägen
function kapitelHtml(game) {
  const A = game.shop.artionden, list = ART.artLista(game);
  if (!A) return '';
  const tagCls = { klar: 'ok', aktiv: 'nu', fore: 'fore', stangd: 'stangd', kommande: '' };
  const kap = list.map((K) => {
    const goals = K.status === 'fore' ? '' : `<div class="kar-mal-lista">${K.mal.map((m) => `<div class="kar-mal ${m.klar ? 'klar' : ''}"><span>${m.klar ? '✅' : m.ikon}</span><div><b>${esc(m.text)}</b>${m.klar ? '' : `<div class="xpbar kar-bar"><i style="width:${Math.round((m.har / m.n) * 100)}%"></i></div>`}</div><small>${m.har}/${m.n}</small></div>`).join('')}</div>`;
    return `<div class="kar-kapitel ${K.status}"><div class="kar-kapitel-head"><span data-pokal="${K.color}" data-st="${K.status}"></span><div><b>${esc(K.name)} <small>${K.from}–${K.to}</small></b><small>${esc(K.title)} · ${K.status === 'fore' ? $t('räknas som klarat före ditt startår') : $t`${K.klara}/${K.mal.length} mål`}</small>${K.status === 'aktiv' ? `<small class="kar-desc">${esc(K.intro)}</small>` : ''}</div><span class="kar-tag ${tagCls[K.status] || ''}">${esc(A.AT.status[K.status])}</span></div>${K.status === 'aktiv' || K.status === 'klar' || K.status === 'stangd' ? goals : ''}</div>`;
  }).join('');
  // upplåsningarna längs vägen: grossistavtalet, filialerna och den egna märkesserien
  const F = game.shop.fit, ctx = game.kravCtx ? game.kravCtx() : {};
  const up = ['oemavtal', 'lokal8', 'egenserie'].map((id) => F?.itemInfo?.(id)).filter(Boolean).map((it) => {
    const har = !!game.fit.items[it.id], krav = har ? '' : F.kravFor(it, ctx), ar = it.year > game.year;
    return `<div class="kar-upplas ${har ? 'har' : ''}"><span>${it.icon}</span><div><b>${esc(it.name)}</b><small>${har ? $t('✓ upplåst') : ar ? $t`finns från ${it.year}` : krav ? `🔒 ${esc(krav)}` : $t('kan köpas under 🏪 Butiken')}</small></div>${!har && !krav && !ar ? `<button class="btn btn-small btn-go" data-upplas>${$t`Till Butiken`}</button>` : ''}</div>`;
  }).join('');
  return `<p class="kar-how">${esc(A.AT.how)}</p><div class="kar-kapitlen">${kap}${US.legendKapitelHtml(game)}</div><h3 class="kar-filial-rubrik">🔓 ${esc(A.AT.unlocks)}</h3><div class="kar-upplasningar">${up}</div>`;
}
// pokal i kapitlets färg (sockeln) – grå med hänglås när kapitlet inte är klart
function pokalCanvas(color, st) {
  const rows = SPR.pokal, S = 3, cv = document.createElement('canvas'); cv.width = 12 * S + 8; cv.height = 12 * S + 4; cv.className = 'kar-pokal';
  const ctx = cv.getContext('2d'), dim = st !== 'klar';
  const pal = { ...PAL, n: css(color), N: css(mul(color, 0.6)) };
  rows.forEach((r, y) => [...r].forEach((ch, x) => { let c = pal[ch]; if (!c) return; if (dim && ch !== 'k') c = css(mix(parseInt(c.slice(1), 16), 0x9a958c, st === 'aktiv' ? 0.55 : 0.8)); ctx.fillStyle = c; ctx.fillRect(4 + x * S, 2 + y * S, S, S); }));
  if (st === 'stangd' || st === 'kommande') { const L = sprite('las', 1); ctx.drawImage(L, cv.width - 13, cv.height - 13); }
  if (st === 'fore') { ctx.fillStyle = 'rgba(23,21,26,.55)'; ctx.fillRect(0, cv.height / 2 - 1, cv.width, 2); }
  return cv;
}
// en liten butiksfasad per lokal: större och finare för varje steg, låsta är gråa med hänglås
function lokalCanvas(n, st) {
  const W = 56, H = 40, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'kar-fasad';
  const ctx = cv.getContext('2d'), px = (x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css(c) : c; ctx.fillRect(x, y, w, h); };
  const locked = st === 'last';
  const g = (c) => (locked ? mix(c, 0x8a8478, 0.75) : c);
  px(0, 0, W, H, g(st === 'nu' ? 0x3b3456 : 0x2b2738));
  if (n >= 7) return storFasad(cv, ctx, px, g, n, st, W, H);
  const bw = 18 + n * 6, bh = 12 + n * 4, x = Math.floor((W - bw) / 2), y = H - 4 - bh;
  const WALL = [0, 0x6e5a48, 0x8a6a4a, 0x3d5a80, 0x46708f, 0x2f3d58, 0xd8cfc0][Math.min(6, n)] ?? 0x2f3d58;
  const AWN = [0, 0x6e6658, 0xb0453a, 0x2f8f46, 0xc9323a, 0x7ee8fa, 0xe8b230][Math.min(6, n)] ?? 0xe8b230;
  px(0, H - 4, W, 4, g(0x5a5560));
  px(x, y, bw, bh, g(WALL)); px(x + bw - 2, y, 2, bh, g(mul(WALL, 0.75)));
  if (n >= 4) px(x, y - 2, bw, 2, g(mul(WALL, 0.6)));
  // markis med ränder
  for (let i = 0; i < bw; i++) px(x + i, y + 3, 1, 3, g(i % 4 < 2 ? AWN : 0xf1ebe0));
  // fönster (Källarhålan: brädor för)
  const wy = y + 8, ww = Math.max(6, Math.floor(bw / 2) - 3);
  if (n === 1) { px(x + 2, wy, ww, 6, g(0x8a6a4a)); px(x + 2, wy + 2, ww, 1, g(0x5a3a22)); }
  else { px(x + 2, wy, ww, Math.min(8, bh - 10), g(0xffe08a)); px(x + 2, wy, ww, 1, g(0xfff4c8)); }
  if (n >= 3) px(x + bw - ww - 4, wy, ww - 2, Math.min(8, bh - 10), g(0xffe08a));
  px(x + Math.floor(bw / 2) - 2, y + bh - 8, 5, 8, g(0x5a3a22));
  // våningar ovanför (Datorhuset, Megastore)
  for (let fy = y + 18; fy < y + bh - 12 && n >= 5; fy += 6) for (let fx = x + 3; fx < x + bw - 5; fx += 6) px(fx, fy, 3, 3, g(0xffe08a));
  if (n === 6) { px(x - 2, y - 4, bw + 4, 2, g(0xe8b230)); }
  if (locked) {
    const L = sprite('las', 2); ctx.drawImage(L, W - 26, 2);
  }
  if (st === 'nu') { ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, H - 2); }
  return cv;
}

// Varuhuset, Kedjan och Imperiet: större byggnader än vad 56×40 rymmer med samma recept
function storFasad(cv, ctx, px, g, n, st, W, H) {
  px(0, 0, W, H, g(st === 'nu' ? 0x3b3456 : 0x2b2738));
  px(0, H - 4, W, 4, g(0x5a5560));
  const win = (x0, y0, w, h, step = 5) => { for (let fy = y0; fy < y0 + h; fy += step) for (let fx = x0; fx < x0 + w - 2; fx += step) px(fx, fy, 3, 3, g(0xffe08a)); };
  if (n === 7) {
    // Varuhuset: brett ljust hus i tre våningar med röd skyltlist och glasentré
    const x = 3, y = 4, bw = 50, bh = H - 8;
    px(x, y, bw, bh, g(0xd8cfc0)); px(x + bw - 2, y, 2, bh, g(0xa8a090)); px(x, y - 2, bw, 2, g(0x8a8478));
    px(x, y + 2, bw, 4, g(0xc9323a)); for (let i = x + 3; i < x + bw - 3; i += 6) px(i, y + 3, 3, 2, g(0xfff2a0));
    win(x + 3, y + 9, bw - 4, bh - 20);
    px(x + 17, y + bh - 9, 16, 9, g(0x7ab0e0)); px(x + 24, y + bh - 9, 1, 9, g(0x3a4050));
  } else if (n === 8) {
    // Kedjan: flaggskeppet i mitten och två små filialer med samma markis
    const x = 16, y = 3, bw = 24, bh = H - 7;
    px(x, y, bw, bh, g(0x3d5a80)); px(x + bw - 2, y, 2, bh, g(0x2c4463)); px(x, y + 2, bw, 3, g(0x5a8ad8));
    win(x + 3, y + 8, bw - 4, bh - 18); px(x + 9, y + bh - 8, 6, 8, g(0x5a3a22));
    for (const fx of [2, 43]) { const fy = H - 18; px(fx, fy, 11, 14, g(0x3d5a80)); for (let i = 0; i < 11; i++) px(fx + i, fy + 2, 1, 2, g(i % 4 < 2 ? 0x5a8ad8 : 0xf1ebe0)); px(fx + 2, fy + 6, 7, 4, g(0xffe08a)); }
    px(x + 4, 0, bw - 8, 3, g(0xf0b030));
  } else {
    // Imperiet: högt glastorn med guldkrona och två lägre flyglar
    const x = 18, y = 6, bw = 20, bh = H - 10;
    for (const [fx, fw] of [[3, 14], [39, 14]]) { px(fx, H - 20, fw, 16, g(0xd8cfc0)); win(fx + 2, H - 17, fw - 2, 10); px(fx, H - 21, fw, 1, g(0xd8b24a)); }
    px(x, y, bw, bh, g(0x2a3a5a)); for (let fy = y + 2; fy < y + bh - 2; fy += 3) px(x + 2, fy, bw - 4, 1, g(0x7ab0e0));
    px(x + bw - 2, y, 2, bh, g(0x1a2438));
    px(x - 1, y - 2, bw + 2, 2, g(0xd8b24a)); for (const dx of [1, 6, 10, 14, 19]) px(x + dx - 1, y - 5, 2, 3, g(0xe8c26a));
    px(x + 7, y + bh - 7, 6, 7, g(0xd8b24a));
  }
  if (st === 'last') { const L = sprite('las', 2); ctx.drawImage(L, W - 26, 2); }
  if (st === 'nu') { ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, H - 2); }
  return cv;
}

// d) staden
function stadHtml(game, board) {
  const T = TX(game);
  if (!board) return `<p>${T.stadNone}</p>`;
  const rows = board.rows.slice(0, 6).map((r) => `<div class="prow stad-row${r.du ? ' du' : ''}" style="grid-template-columns:34px 1fr auto"><span class="stad-rank" style="background:${esc(r.color)}">${r.rank}</span><div><div class="nm">${esc(r.du ? T.stadYou : r.name)}${r.passed ? ' <small class="ok">✓</small>' : ''}</div></div><b class="stad-pct">${r.pct} %</b></div>`).join('');
  const next = board.next ? `<div class="news"><b>🎯 ${esc(T.passGoal(board.next.name, board.me.pct, board.next.pct))}</b>${board.next.needs.slice(0, 3).map((n) => `<i>${n.icon} ${esc(n.text)}</i>`).join('')}</div>` : `<div class="news"><b>👑 ${T.stadFirst}</b></div>`;
  return `<div class="staden"><span data-sky></span></div>${next}<div class="plist">${rows}</div><div class="kar-mitt"><button class="btn btn-small" data-city>🏙 ${T.stadOpen}</button></div>`;
}

// uppdragen
function uppdragHtml(game) {
  const T = TX(game), u = KA.dagensUppdrag(game);
  const row = (x) => {
    const money = x.id === 'salj' || x.id === 'v_salj';
    const prog = money ? `${fmt(x.har)}/${$kr(x.n)}` : `${x.har}/${x.n}`;
    const btn = x.tagen ? `<span class="kar-tag ok">${T.claimed}</span>` : x.klar ? (game.mirror ? `<small>${T.ownShop}</small>` : `<button class="btn btn-small btn-go" data-claim="${x.vecka ? 'vecka' : x.id}">${T.claim} +${$kr(x.bel)}</button>`) : `<small class="kar-bel">+${$kr(x.bel)}${x.stars ? ` +${x.stars}⭐` : ''}</small>`;
    return `<div class="kar-uppdrag${x.klar ? ' klar' : ''}${x.tagen ? ' tagen' : ''}"><span class="kar-u-ikon">${x.ikon}</span><div><b>${esc(x.text)}</b><div class="xpbar kar-bar wide"><i style="width:${Math.round(Math.min(1, x.har / x.n) * 100)}%"></i></div><small>${prog}</small></div><div class="kar-u-r">${btn}</div></div>`;
  };
  return `<p class="kar-how">${T.uppdragHow}</p><h3>${T.uppdragTitle}</h3><div class="kar-uppdragslista">${u.list.map(row).join('')}</div>
    ${u.vecka ? `<h3>${T.veckaTitle}</h3><div class="kar-uppdragslista">${row(u.vecka)}</div>` : ''}${u.list.every((x) => x.tagen) ? `<p class="kar-how">${T.newTomorrow}</p>` : ''}`;
}

// sigillet på verkstadsbrevet (ritas när fliken öppnas)
function sigill(cv) {
  if (!cv) return;
  const S = 26; cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x - S / 2 + 0.5, y - S / 2 + 0.5);
    const wob = 11 + Math.round(Math.sin(Math.atan2(y - S / 2, x - S / 2) * 9));
    if (r <= wob) { ctx.fillStyle = r > wob - 1.5 ? '#7a1a20' : r > 7 ? '#c9323a' : '#e23b4a'; ctx.fillRect(x, y, 1, 1); }
  }
  const st = sprite('stjarna', 1); ctx.drawImage(st, 7, 7);
  cv.className = 'kar-sigill';
}

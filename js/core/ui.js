// DOM-gränssnitt: HUD, beställningskort, dialoger (kund, grossist, resultat).
import { portrait } from './people.js';
import { fmt } from './game.js';
import * as PR from './floor-props.js';
import { SLOT_DEPTH } from './floor-layout.js';
import { SLOT_SIZES } from './floor-plans.js';
import { hex, mix, mul } from './floor-pix.js';
import { cabinetSprite } from '../shops/dator/art-products.js';
import { machineOf, evaluate, fmtMb } from '../games/specs.js';
import { telefon, MAX_TOASTS, TOAST_MS } from './mobil.js';
import * as FR from './snabbfraser.js';
import { pengVisas } from './flyg.js';
import { pixlaEmoji } from './pixikon.js';
import { AV as LARA_AV } from './lara.js';
import { MAX_STAFF } from './staff.js';

const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Alla ändringar av spelet går via kommandon (i co-op skickas de till värden)
let act = null;
export function setAct(fn) { act = fn; }
export const doAct = (name, args) => act(name, args);
// Öppen dialog som ska ritas om när spelet ändras (t.ex. när värden svarat)
let liveRefresh = null;
export function refreshOpen() { if (liveRefresh && modalOpen()) liveRefresh(); }
const live = (fn) => { liveRefresh = fn; };

// m16: lapparna väntar medan en firanderuta ur kön står öppen och kommer när den stängts (högst tre, inga dubbletter)
const lappKo = [];
let lappTimer = 0;
export function toast(text, kind = '') {
  if (document.querySelector('#modal .dlg[data-kar-ko]')) {
    if (!lappKo.some((l) => l[0] === text)) { lappKo.push([text, kind]); if (lappKo.length > 3) lappKo.shift(); }
    if (!lappTimer) lappTimer = setInterval(() => { if (document.querySelector('#modal .dlg[data-kar-ko]')) return; clearInterval(lappTimer); lappTimer = 0; for (const [t, k] of lappKo.splice(0)) toast(t, k); }, 400);
    return;
  }
  const box = $('#toasts'), tel = telefon();
  // telefon liggande: högst två små besked åt gången, kortare tid (core/mobil.js) – samma besked två gånger visas en gång
  if (tel) {
    for (const t of box.children) if (t.dataset.text === text) t.remove();
    while (box.children.length >= MAX_TOASTS) box.firstElementChild.remove();
  }
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.textContent = text; el.dataset.text = text;
  pixlaEmoji(el);
  box.append(el);
  setTimeout(() => el.remove(), tel ? TOAST_MS + 100 : 3100);
}

// ---------- Chatt (co-op): bara snabbfraser och pixelemojis (core/snabbfraser.js – App Store-riktlinje 1.2) ----------
// chatLog(namn, färg, nyckel): raden i hörnet. Texten slås upp på det här språket; en emoji visas som pixelbild.
export function chatLog(name, color, key) {
  const text = FR.frasText(key);
  if (!text) return;
  const log = $('#chatlog');
  const el = document.createElement('div');
  el.className = 'chatline';
  const inner = FR.arEmoji(key) ? `<img class="pix-emoji" src="${FR.emojiUrl(key)}" alt="${esc(text)}">` : esc(text);
  el.innerHTML = `<b style="background:${esc(color || '#7ee8fa')}">${esc(name)}</b> ${inner}`;
  log.append(el);
  while (log.children.length > 6) log.firstChild.remove();
  setTimeout(() => el.classList.add('old'), 14000);
  setTimeout(() => el.remove(), 15000);
}
// panelen med fraserna: ett tryck skickar (onSend(nyckel)). Siffrorna 1–9 väljer de första fraserna, Esc stänger.
export function openChatBar(onSend) {
  const bar = $('#chatbar');
  bar.setAttribute('aria-label', $t('Snabbfraser'));
  bar.innerHTML = `<div class="chat-head"><b>${$t`💬 Säg till kompisarna`}</b><button class="btn btn-small" data-chat-x aria-label="${$t`Stäng`}">✕</button></div>
    <div class="chat-fraser">${FR.FRASER.map((f, i) => `<button class="btn chat-fras" data-fras="${f.k}">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${esc(f.t)}</button>`).join('')}</div>
    <div class="chat-emoji">${FR.EMOJI.map((e) => `<button class="btn chat-em" data-fras="${e.k}" aria-label="${esc(e.e)}"></button>`).join('')}</div>`;
  bar.querySelectorAll('.chat-em').forEach((b) => b.append(FR.emojiBild(b.dataset.fras, 3)));
  bar.classList.remove('hidden');
  const send = (k) => { closeChatBar(); if (FR.KANDA.has(k)) onSend(k); };
  bar.querySelectorAll('[data-fras]').forEach((b) => (b.onclick = () => send(b.dataset.fras)));
  bar.querySelector('[data-chat-x]').onclick = closeChatBar;
  chatKeys = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeChatBar(); return; }
    const d = /^Digit([1-9])$/.exec(e.code);
    if (d && FR.FRASER[+d[1] - 1]) { e.preventDefault(); e.stopPropagation(); send(FR.FRASER[+d[1] - 1].k); }
  };
  document.addEventListener('keydown', chatKeys, true);
}
let chatKeys = null;
export function closeChatBar() {
  $('#chatbar').classList.add('hidden');
  if (chatKeys) { document.removeEventListener('keydown', chatKeys, true); chatKeys = null; }
}
export const chatBarOpen = () => !$('#chatbar').classList.contains('hidden');

// Kompisar som bygger just nu → kort i hörnet med "Bygg med"
export function renderFriendBuilds(list, onJoin) {
  const box = $('#friendbuilds');
  const key = list.map((x) => `${x.order.id}:${x.names.join(',')}:${x.mine}`).join('|');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.innerHTML = '';
  for (const x of list) {
    const el = document.createElement('div');
    el.className = 'friendbuild';
    el.style.setProperty('--pc', x.color || '#7ee8fa');
    el.innerHTML = `<div>${$t`<b>${x.text?.buildIcon || '🔧'} ${x.names.map(esc).join($t(' och '))} ${x.text?.buildingVerb || 'bygger'}</b><small>${esc(x.order.title)} åt ${esc(x.order.name)}</small>`}</div>
      ${x.mine ? `<span class="fb-here">${$t`Du är med`}</span>` : `<button class="btn btn-go btn-small">${esc(x.text?.joinBtn || $t('Bygg med'))}</button>`}`;
    el.querySelector('button')?.addEventListener('click', () => onJoin(x.order));
    box.append(el);
  }
}

// ---------- Modal ----------
export function openModal(title, bodyHtml, buttons = [], { closable = true } = {}) {
  const m = $('#modal');
  liveRefresh = null;
  const same = m.querySelector('.dlg')?.dataset.title === title;
  const keepScroll = same ? m.querySelector('.dlg')?.scrollTop : 0;
  const keepBody = same ? m.querySelector('.dlg-body')?.scrollTop : 0;   // telefon liggande: kroppen rullar, inte rutan (css/mobil.css)
  m.innerHTML = `<div class="dlg"><div class="dlg-head"><h2>${title}</h2>${closable ? '<button class="btn btn-small x" data-close>✕</button>' : ''}</div>
    <div class="dlg-body">${bodyHtml}</div><div class="dlg-foot"></div></div>`;
  const foot = m.querySelector('.dlg-foot');
  for (const b of buttons) {
    if (b.hidden) continue;
    const el = document.createElement('button');
    el.className = 'btn ' + (b.cls || ''); el.innerHTML = b.label; el.disabled = !!b.disabled;
    if (b.id) el.dataset.btn = b.id;   // språkoberoende namn på knappen (testerna: [data-btn="accept"])
    el.onclick = () => b.onClick?.();
    foot.append(el);
  }
  const x = m.querySelector('[data-close]');
  if (x) x.onclick = closeModal;
  m.onclick = (e) => { if (e.target === m && closable) closeModal(); };
  m.classList.remove('hidden');
  const dlg = m.querySelector('.dlg');
  dlg.dataset.title = title;
  if (keepScroll) dlg.scrollTop = keepScroll;
  if (keepBody) dlg.querySelector('.dlg-body').scrollTop = keepBody;
  assignKeys(dlg);
  pixlaEmoji(dlg.querySelector('.dlg-head h2')); pixlaEmoji(foot); dlg.querySelectorAll('.tabs').forEach(pixlaEmoji);
  return dlg;
}
export function closeModal() { liveRefresh = null; $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; delete $('#modal').dataset.hotkey; }
// Bokstavsgenvägar: varje knapp i dialogens fot får en bokstav ur sin egen text (visas som en liten tangent),
// flikarna får siffror. Knappar som redan har data-key (snabbmenyn) behåller sin.
function assignKeys(dlg) {
  const used = new Set([...dlg.querySelectorAll('[data-key]')].map((b) => b.dataset.key));
  // den gröna huvudknappen väljer först, och ordens första bokstäver går före bokstäver mitt i ord
  const foot = [...dlg.querySelectorAll('.dlg-foot .btn')].sort((a, b) => b.classList.contains('btn-go') - a.classList.contains('btn-go'));
  for (const el of foot) {
    if (el.dataset.key) continue;
    const txt = el.textContent.toUpperCase(), ok = (c) => /[A-ZÅÄÖ]/.test(c) && !used.has(c);
    const ch = txt.split(/[^A-ZÅÄÖ]+/).map((w) => w[0]).find((c) => c && ok(c)) || [...txt].find(ok);
    if (!ch) continue;
    used.add(ch); el.dataset.key = ch; el.insertAdjacentHTML('beforeend', ` <kbd>${ch}</kbd>`);
  }
  [...dlg.querySelectorAll('[data-tab]')].slice(0, 9).forEach((t, i) => { if (t.dataset.key) return; t.dataset.key = String(i + 1); t.insertAdjacentHTML('beforeend', ` <kbd>${i + 1}</kbd>`); });
}
// Tangenter i en öppen dialog: bokstaven på knappen, siffran på fliken, Enter = den gröna knappen (om den är ensam),
// Esc = stäng. Samma bokstav som öppnade dialogen stänger den igen (main.js sätter data-hotkey).
const typingNow = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || !!document.activeElement?.isContentEditable;
window.addEventListener('keydown', (e) => {
  if (!modalOpen() || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const m = $('#modal');
  let el = null;
  if (e.key === 'Escape') el = m.querySelector('[data-close]');
  else if (typingNow()) return;
  else if (e.key === 'Enter') { const go = [...m.querySelectorAll('.dlg-foot .btn-go:not(:disabled)')]; if (go.length === 1) el = go[0]; }
  else if (e.key.length === 1) {
    const k = e.key.toUpperCase();
    el = [...m.querySelectorAll('[data-key]')].find((b) => b.dataset.key === k && !b.disabled) || null;
    if (!el && m.dataset.hotkey === k) el = m.querySelector('[data-close]');
  }
  if (!el) return;
  e.preventDefault(); e.stopImmediatePropagation();
  el.click();
}, true);
export const modalOpen = () => !$('#modal').classList.contains('hidden');

// ---------- HUD ----------
export function renderHud(game, h, room = null) {
  const li = game.levelInfo();
  const kb = (n) => (h.keys?.[n] ? ` <kbd>${h.keys[n]}</kbd>` : '');   // tangenten som öppnar samma sak (main.js)
  // .hud-l (chipsen) och .hud-r (knapparna) är display: contents på dator/iPad – samma rad som förut –
  // och blir två kolumner på sidorna av golvet på en telefon liggande (css/mobil.css). 🏙 Staden står bland knapparna
  // (en ruta i högerkolumnen på telefon); på dator/iPad flyttar css (order) tillbaka den bland chipsen som förut.
  $('#hud').innerHTML = `<div class="hud-l">
    <div class="chip money">💰 <span class="peng">${$kr(pengVisas(game))}</span></div>
    <div class="chip" title="${li.next ? $t`Nästa år: ${esc(li.next.title)}` : $t('Nutid!')}">📅 ${li.year ?? li.level} <small style="font-family:var(--font);font-size:15px">${esc(li.era?.title || li.title)}</small> <span class="xpbar"><i style="width:${Math.round(li.frac * 100)}%"></i></span></div>
    <div class="chip">😊 ${game.stats.served}</div>
    ${game.shop.dineIn && game.seatInfo ? (() => { const s = game.seatInfo(); return `<button class="chip fit-chip" data-h="fit" style="${s.free <= 0 ? 'background:#e23b5a;color:#fff' : ''}" title="${$t`Sittplatser: ${s.used} av ${s.total} upptagna. Fulla bord ger kö – bygg ut under Butiken, Lokal.`}">🪑 ${s.used}/${s.total}</button>`; })() : ''}
    ${game.shop.fit ? `<button class="chip fit-chip" data-h="fit" title="${$t`Butiken: dragningskraft, trivsel och rykte`}">🪧${game.fitStats.drag} 😊${game.fitStats.trivsel} ⭐${game.rykte}</button>` : ''}
    ${h.karriarChips ? h.karriarChips(game) : ''}
    ${(() => { const alla = [...(game.kalender || []), ...(game.activeEvents || []).map((a) => a.ev)]; return alla.length ? `<button class="chip news-chip" data-h="news" title="${$t`Pågående händelser`}">${game.kalender?.length ? esc(game.kalender[0].icon) : '📰'} ${esc(alla[0].title)}${alla.length > 1 ? ` +${alla.length - 1}` : ''}</button>` : ''; })()}
    ${room ? `<button class="chip room-chip" data-h="room" title="${$t`Rummet – koden och spelarna`}">👥 ${esc(room.code)} · ${room.count}</button><button class="btn" data-h="chat" title="${$t`Chatta (Enter)`}">💬</button>` : ''}
    </div><div class="hud-spacer"></div><div class="hud-r">
    ${game.city && h.city ? (() => { const b = h.cityBoard?.(game); return b ? `<button class="chip city-chip" data-h="city" title="${$t`Staden – konkurrenterna och din marknadsandel (${b.me.pct} %)`}">🏙 ${$t`${$ord(b.me.rank)} av ${b.of}`}${kb('city')}</button>` : ''; })() : ''}
    ${h.karriarBtns ? h.karriarBtns(game, kb) : ''}
    ${h.appBtns ? h.appBtns(game) : ''}
    ${game.shop.fit ? `<button class="btn" data-h="fit" title="${$t`Bås, hyllor, inredning och lokal`}">${$t`🏪 Butiken`}` + kb('fit') + '</button>' : ''}
    ${game.hasArcadeRoom ? `<button class="btn" data-h="arcade" title="${$t`Arkadrummet – gå in och spela`}">${$t`🕹️ Arkad`}` + kb('arcade') + '</button>' : ''}
    ${game.shop.models ? `<button class="btn" data-h="models" title="${$t`Egna datormodeller – lansera, recenseras, sälj`}">${$t`🧩 Modeller`}` + kb('models') + '</button>' : ''}
    ${game.shop.staff ? `<button class="btn" data-h="staff" title="${$t`Personal – tekniker och säljare`}">${$t`👥 Personal`}${game.staff?.length ? ` ${game.staff.length}` : ''}${kb('staff')}</button>` : ''}
    <button class="btn" data-h="stock" title="${$t`Förråd och skyltning`}">${$t`📦 Lager${kb('stock')}`}</button>
    <button class="btn" data-h="shop">${$t`🛒 Grossist${kb('shop')}`}</button>
    ${game.shop.fit ? `<button class="btn" data-h="view3d" title="${h.is3d ? $t('Tillbaka till 2D-vyn') : $t('Gå in i butiken i 3D')}">${h.is3d ? '🗺️ 2D' : '🧊 3D'}${kb('view3d')}</button>` : ''}
    ${h.quick ? `<button class="btn hud-quick" data-h="quick" title="${$t`Snabbmenyn – allt går att nå med tangenterna`}">${$t`📋 Meny${kb('quick')}`}</button>` : ''}
    <button class="btn" data-h="menu" title="${$t`Meny – byt startår eller butik`}">☰</button></div>`;
  $('#hud').querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => h[b.dataset.h]()));
  // knappar som bara är en ikon får ett kort ord som syns på telefon (där knapparna är rutor med ikon + ord)
  const KORT = { gava: $t('Belöning'), extra: $t('Extra'), menu: $t('Meny'), chat: $t('Chatt'), city: $t('Staden') };
  for (const b of $('#hud').querySelectorAll('.hud-r [data-h]')) if (KORT[b.dataset.h]) b.insertAdjacentHTML('beforeend', `<span class="hl-kort${KORT[b.dataset.h].length > 8 ? ' hl-lang' : ''}">${KORT[b.dataset.h]}</span>`);
  // knapparnas ord i en egen span: på en låg skärm (iPhone liggande) visas bara ikonen (css: #hud .btn .hl)
  for (const b of $('#hud').querySelectorAll('.btn')) {
    for (const n of [...b.childNodes]) {
      if (n.nodeType !== 3) continue;
      const m = n.textContent.match(/\p{L}[\p{L}\p{M}' ’-]*\p{L}/u);
      if (!m) continue;
      const rest = n.splitText(m.index), efter = rest.splitText(m[0].length);
      const s = document.createElement('span'); s.className = m[0].length > 8 ? 'hl hl-lang' : 'hl'; s.textContent = rest.textContent;
      const antal = b.dataset.h === 'staff' && efter.textContent.match(/^\s*\d+/);   // «Personal 4»: siffran hör till ordet och bryts med det
      if (antal) { s.textContent += ' ' + antal[0].trim(); efter.textContent = efter.textContent.slice(antal[0].length); }
      rest.replaceWith(s);
    }
  }
  pixlaEmoji($('#hud'));
}

// appen (core/ui-app.js): ett verktyg som inte kommit än visar köpet Proffsverkstaden i stället för 📅 år
export const appKrok = { verktygLas: null, oppnaKop: null, lastStartar: null, erbjudande: null, kapitalKnapp: null };

// ---------- Beställningskort ----------
export function renderOrders(game, onBuild, players = []) {
  const box = $('#orders');
  const cards = [];
  for (const o of game.orders) {
    const c = game.customers.find((x) => x.id === o.customerId);
    const n = o.build ? Object.keys(o.build.placed).length : 0;
    const f = c && isFinite(c.patienceMax) ? Math.max(0, c.patience / c.patienceMax) : 1;
    const builders = players.filter((p) => p.away === 'workshop' && p.orderId === o.id);
    const who = builders.length ? ` · ${game.shop.text?.buildIcon || '🔧'} ${builders.map((p) => `<i style="color:${esc(p.color || '#555')};font-style:normal">■</i>${esc(p.name)}`).join(' ')}` : '';
    const st = o.staff ? (game.staff || []).find((x) => x.id === o.staff) : null;
    const who2 = st ? ` · ${o.consoleRepair ? '🎮' : o.repair ? '🔍' : (game.shop.text?.buildIcon || '🔧')} ${esc(st.name.split(' ')[0])} ${Math.round((st.progress || 0) * 100)} %` : '';
    cards.push({ o, c, html: `<div><b>${esc(o.title)}</b><small>${esc(o.name)} · ${o.consoleRepair ? `🎮 ${o.build?.kon?.ok ? $t('lagad') : $t('på konsolbänken')}` : $t`${n}/${o.items.length} delar`}${who}${who2}</small>
      <div class="pbar ${f < 0.35 ? 'low' : ''}"><i style="width:${Math.round(f * 100)}%"></i></div></div>
      <button class="btn btn-go btn-small" ${o.service && o.serviceT != null ? 'disabled' : ''}>${o.service ? (o.serviceT != null ? `⏳ ${Math.round(o.serviceT / (game.serviceOf(o)?.time || 1) * 100)} %` : st ? $t('👀 Ta över') : $t('🛠️ Utför')) : st ? $t('👀 Ta över') : o.repair || o.consoleRepair ? (game.shop.text?.repairBtn || $t('🔍 Laga')) : (game.shop.text?.buildBtn || $t('🔧 Bygg'))}</button>` });
  }
  const front = game.queue()[0];
  // lärlingsmålen (core/lara.js) visar guiden mitt på golvet; den gamla raden här bara när den är avstängd eller klar
  const gd = game.guide && (LARA_AV || !game.lara || game.lara.klar || game.shop?.id !== 'dator') ? game.guide() : null;
  const key = cards.map((x) => x.html).join('|') + (front?.phase === 'queue' ? 'Q' + front.id : '') + (gd ? gd.title : '');
  if (key === box.dataset.key) return;
  box.dataset.key = key;
  box.innerHTML = '';
  if (gd && !(front?.phase === 'queue')) {
    box.insertAdjacentHTML('beforeend', `<div class="ocard guide-card" style="grid-template-columns:1fr"><div><b>${gd.icon} ${esc(gd.title)}</b><small>${esc(gd.text)}</small></div></div>`);
  }
  if (front?.phase === 'queue' && !game.orders.length) {
    box.insertAdjacentHTML('beforeend', `<div class="ocard" style="grid-template-columns:1fr"><div>${$t`<b>👆 En kund väntar!</b><small>Tryck på kunden med ❗ vid disken för att ta beställningen.</small>`}</div></div>`);
  }
  for (const [ix, { o, c, html }] of cards.entries()) {
    const el = document.createElement('div'); el.className = 'ocard';
    el.append(portrait(c?.look || game.customers[0]?.look || {}));
    el.insertAdjacentHTML('beforeend', html);
    const bt = el.querySelector('button'); bt.onclick = () => onBuild(o);
    if (ix < 9) bt.insertAdjacentHTML('beforeend', ` <kbd>${ix + 1}</kbd>`);   // siffran öppnar beställningen (main.js)
    box.append(el);
  }
  pixlaEmoji(box);
}

// ---------- Kunddialog ----------
export function openOrderDialog(game, c, h) {
  const render = () => {
    if (!game.customers.includes(c) && !game.customers.some((x) => x.id === c.id)) { closeModal(); return; }
    c = game.customers.find((x) => x.id === c.id) || c;
    if (c.phase !== 'queue') { closeModal(); return; }
    const shop = game.shop, o = c.order;
    const prod = o.product ? shop.part[o.product] : null;
    const miss = game.missingFor(o), missChoice = game.missingChoices(o), toBuy = game.toBuyFor(o);
    const buyCost = toBuy.reduce((s, m) => s + shop.part[m.id].cost * m.buy, 0);
    const needLeft = {};
    let rows = '';
    for (const it of o.items) {
      if (it.part) {
        const p = shop.part[it.part];
        needLeft[p.id] = (needLeft[p.id] || 0) + 1;
        const n = needLeft[p.id];
        const st = game.shownFree(p.id) >= n ? ['ok', $t('✓ framme')]
          : game.stockFree(p.id) >= n ? ['ok', $t('✓ i förrådet')]
            : game.stockFree(p.id) + game.incoming(p.id) >= n ? ['wait', $t('🚚 på väg<br><small>packa upp lådan</small>')]
              : !game.onSale(p) ? ['bad', $t('✗ säljs inte längre<br><small>går inte att köpa in</small>')]
              : !game.canSell(p) ? ['bad', $t`🔒 ${esc(game.needFor(p))}<br><small>se 🏪 Butiken</small>`]
                : ['bad', $t`✗ saknas<br><small>inköp ${$kr(p.cost)}</small>`];
        rows += `<div class="prow"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)}</div><div class="sp">${esc(shop.cats[p.cat].name)} · ${esc(shop.specLine(p))}</div></div>
          <div class="st ${st[0]}">${st[1]}</div></div>`;
      } else {
        const n = Object.keys(game.stock).filter((id) => shop.part[id]?.cat === it.cat).reduce((s, id) => s + game.stockFree(id), 0);
        rows += `<div class="prow"><span style="font-size:26px;text-align:center">${shop.cats[it.cat].icon}</span><div><div class="nm">${$t`Valfri: ${esc(shop.cats[it.cat].name.toLowerCase())}`}</div><div class="sp">${$t`Du väljer vilken när du bygger`}</div></div>
          <div class="st ${n ? 'ok' : 'bad'}">${n ? $t`✓ ${n} i lager` : $t('✗ inget i lager')}</div></div>`;
      }
    }
    const locked = miss.filter((m) => game.onSale(shop.part[m.id]) && !game.canSell(shop.part[m.id])).map((m) => game.needFor(shop.part[m.id]));
    const kr = !!o.consoleRepair, krNeed = kr ? (shop.consoleNeeds?.(game, o) || '') : '', KT = shop.konsol?.KTEXT;
    const repair = !!o.repair || kr, svc = game.serviceOf ? game.serviceOf(o) : null, canSvc = svc ? game.canDoService(o) : false;
    if (svc) rows = `<div class="prow" style="grid-template-columns:44px 1fr auto"><span style="font-size:30px;text-align:center">${svc.icon}</span><div><div class="nm">${esc(svc.name)}</div><div class="sp">${$t`${esc(svc.desc)} · ca ${svc.time} s`}</div></div><div class="st ${canSvc ? 'ok' : 'bad'}">${canSvc ? $t('✓ utrustning finns') : $t`🔒 kräver ${esc(shop.fit?.itemInfo?.(svc.needs)?.name || svc.needs)}<br><small>🏪 Butiken → Verkstad</small>`}</div></div>`;
    if (repair) rows = o.items.map((it) => { const p = shop.part[it.part]; return p ? `<div class="prow"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)}</div><div class="sp">${esc(shop.cats[p.cat].name)} · ${esc(shop.specLine(p))}</div></div><div class="st ${krNeed ? 'bad' : ''}">${krNeed ? $t`🔒 ${esc(krNeed)}<br><small>🏪 Butiken → Verkstad</small>` : $t('kundens')}</div></div>` : ''; }).join('');
    const gone = game.hasGone(o) || miss.some((m) => !game.onSale(shop.part[m.id]));
    const waiting = miss.length && !toBuy.length && !gone && !locked.length;
    const full = !o.product && game.seatsFull, seats = full ? game.seatInfo() : null;
    let tip = '';
    if (full) tip = $t`🪑 Alla ${seats.total} platser är upptagna. ${esc(c.name)} väntar i kön tills någon ätit klart. Blir kön full kommer inga nya kunder – bygg ut med fler bord under 🏪 Butiken → Lokal.`;
    else if (o.tutorial === 0) tip = $t('💡 Allt kunden vill ha finns i lagret (✓). Tryck på <b>Ta emot beställningen</b>.');
    else if (o.tutorial !== undefined && toBuy.length) tip = $t('💡 Grafikkortet finns inte i lagret! Köp in det från grossisten – det kommer i en låda som du packar upp.');
    else if (gone) tip = $t('🛑 En del i beställningen säljs inte längre och går inte att köpa in. Tacka nej till kunden – nya kunder kommer snart.');
    else if (locked.length) tip = $t`🔒 Kunden vill ha något finare än butiken får sälja (${esc([...new Set(locked)].join(', '))}). Tacka nej – önskemålet hamnar på efterfrågantavlan i 🏪 Butiken.`;
    else if (waiting) { const eta = Math.max(0, ...game.deliveries.filter((d) => d.state === 'coming').map((d) => Math.ceil(d.eta - game.time))); tip = eta ? $t`🚚 Delarna är på väg – lådan är framme om ca ${eta} s. ${esc(c.name)} väntar vid disken. Packa upp lådan, så öppnas beställningen igen.` : $t('🚚 Lådan står vid dörren. Packa upp den, så öppnas beställningen igen.'); }
    else if (prod && !miss.length && o.fardig && shop.fardiga) { const j = shop.fardiga.jamforelse(prod, game.year, game.fit, shop.part); tip = `<span data-fardig-jamf>${$t`🖥️ Färdigbyggd – sälj direkt över disk. Du tjänar <b>+${$kr(j.vinst)}</b> · ett eget bygge med samma delar hade gett ca <b>+${$kr(j.eget)}</b>.`}</span>`; }
    else if (prod && !miss.length) tip = $t('💰 Färdig vara – sälj direkt över disk, kunden hämtar vid utlämningen.');
    else if (svc) tip = canSvc ? $t`🛠️ Ta emot jobbet – utför det från beställningskortet (eller låt en tekniker göra det). Fast pris.` : $t`🔒 Butiken saknar utrustningen. Köp den under 🏪 Butiken → Verkstad, eller tacka nej – önskemålet hamnar på efterfrågantavlan.`;
    else if (kr) tip = krNeed ? $t`🔒 ${esc(krNeed)}. Köp det under 🏪 Butiken → Verkstad, eller tacka nej – önskemålet hamnar på efterfrågantavlan.` : `🎮 ${esc(KT.dialogTip(fmt(shop.diagnosisFee || 150), o.consoleRepair.diff || 1))} ${esc(KT.dialogRow)}`;
    else if (repair) tip = $t`🔧 Kunden lämnar in datorn. Diagnosavgiften (${$kr(shop.diagnosisFee || 150)}) får du direkt, resten när den fungerar. Ställ den på bänken, koppla in och starta – symptomet visar var felet sitter. Svårighet: ${'★'.repeat(o.repair.stars || 1)}`;
    else if (toBuy.length && buyCost > game.money) tip = $t`😬 Du har inte råd att köpa in det som saknas (${$kr(buyCost)}). Tacka nej, eller sälj fler ${game.shop.text?.things || $t('datorer')} först.`;
    const price = shop.priceFor(o, {});
    const canEdit = !prod && !repair && !svc && o.tutorial !== 0;
    // tillval på bygget: överklocka, burn-in, garanti
    const optList = canEdit && shop.optsFor ? shop.optsFor(game.year) : [];
    const optBar = optList.length ? `<div class="optbar">${$t`<b>⚙️ Tillval</b>`}${optList.map((x) => `<button class="opt ${o.opts?.[x.id] ? 'on' : ''}" data-opt="${x.id}" title="${esc(x.desc)}">${x.icon} ${esc(x.name)} <small>${x.pct ? `+${Math.round(x.pct * 100)} %` : `+${$kr(shop.fit?.priceFor ? shop.fit.priceFor(x.fee, game.year) : x.fee)}`}</small></button>`).join('')}</div>` : '';
    const hasGpu = o.items.some((it) => it.cat === 'gpu');
    const body = `<div class="who">${'<span data-face></span>'}<div class="speech">${esc(o.msg)}</div></div>
      <h3 style="margin:4px 0 8px">${prod ? $t('Vill köpa') : repair ? $t('Lämnar in') : svc ? $t('Vill ha hjälp') : $t('Beställning')}: ${esc(o.title)}</h3>
      <div class="plist">${rows}</div>
      ${optBar}
      ${canEdit ? `<div class="swapbar"><button class="btn btn-small" data-stockpick>${esc(shop.text?.swapBtn || $t('📦 Byt del ur lagret'))}</button>${!hasGpu && shop.cats.gpu ? `<button class="btn btn-small btn-gold" data-addgpu>${$t`➕ Lägg till grafikkort`}</button>` : ''}<small>${esc(shop.text?.swapNote || $t('Kunden betalar delarnas pris – ett bättre kort ger mer betalt.'))}</small></div>` : ''}
      <div class="sum"><span>${$t`Kunden betalar${o.items.some((i) => i.choice) ? ' ca' : ''}${repair ? $t(' när den är lagad') : ''}`}</span><b>${$kr(price)}</b></div>
      <div class="sp" style="color:var(--muted)">${svc ? $t('Fast pris för tjänsten.') : prod ? `${esc(shop.specLine(prod))}${shop.products && shop.products.valueAt(prod, game.year) < 1 ? $t(' · <b>värdet har sjunkit</b> – gammalt lager') : ''}` : repair ? (kr ? $t('Arbete efter svårighet + reservdelar.') : $t('Arbetskostnad efter svårighet – delarna är kundens egna.')) : o.model ? $t('🧩 Din egen modell – fast pris, som i Datormagazin.') : $t`Delarnas pris + ${$kr(shop.feeFor(o))} i montering.`}</div>
      ${tip ? `<div class="speech" style="margin:10px 0 0;background:#fff4c7">${tip}</div>` : ''}`;
    const buttons = [
      { label: $t('Tacka nej'), cls: 'btn-red', onClick: () => { closeModal(); h.onDecline(c); } },
      { label: $t`🛒 Köp in det som saknas (${$kr(buyCost)})`, id: 'buymissing', cls: toBuy.length && !gone && !locked.length && buyCost <= game.money ? 'btn-go' : 'btn-gold', hidden: !toBuy.length, disabled: buyCost > game.money,
        onClick: () => { if (act('buyMissing', { customerId: c.id }) !== false) c._kopt = true; render(); } },
      { label: $t('🛒 Till grossisten'), hidden: !missChoice.length, onClick: () => h.onShop(missChoice[0], () => openOrderDialog(game, c, h)) },
      // kompisbeställning (core/kompisorder.js): skicka kunden till en kompis butik – bara i appen och med kompisar
      { label: $t('👥 Skicka till en kompis'), id: 'kompis', hidden: !h.kanKompis?.(o), onClick: () => h.onKompis(c, () => openOrderDialog(game, c, h)) },
      { hidden: !!toBuy.length && !gone && !locked.length, label: gone ? $t('🛑 Går inte att bygga') : locked.length ? $t('🔒 Får inte säljas') : waiting ? $t('🚚 Väntar på lådan …') : prod ? $t`💰 Sälj för ${$kr(price)}` : svc ? (canSvc ? $t('🛠️ Ta emot jobbet') : $t('🔒 Saknar utrustning')) : repair ? (kr ? (krNeed ? $t('🔒 Saknar utrustning') : KT.acceptBtn) : $t('🔧 Ta emot jobbet')) : full ? $t('🪑 Inget ledigt bord') : $t('✓ Ta emot beställningen'), id: 'accept', cls: 'btn-go', disabled: miss.length || missChoice.length || (svc && !canSvc) || full || !!krNeed, onClick: () => { closeModal(); h.onAccept(c); } },
    ];
    const dlg = openModal($t`Ny kund: ${esc(c.name)}`, body, buttons);
    dlg.querySelector('[data-face]').replaceWith(portrait(c.look));
    dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
    const back = () => openOrderDialog(game, c, h);
    dlg.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => { const opts = { ...(o.opts || {}) }; opts[b.dataset.opt] = !opts[b.dataset.opt]; act('setOpts', { customerId: c.id, opts }); render(); }));
    dlg.querySelector('[data-stockpick]')?.addEventListener('click', () => openPartPicker(game, { order: o, target: { customerId: c.id }, onDone: back }));
    dlg.querySelector('[data-addgpu]')?.addEventListener('click', () => openPartPicker(game, { order: o, target: { customerId: c.id }, cats: ['gpu'], add: true, onDone: back }));
    live(render);
  };
  render();
}

// ---------- Lagret som delväljare: byt en del i beställningen mot en som finns hemma ----------
// opts: { order, target: { customerId } | { orderId }, cats?, add?, onDone }
export function openPartPicker(game, opts) {
  const shop = game.shop, o = opts.order, y = game.year;
  const cats = opts.cats || shop.catOrder.filter((c) => !(shop.productCats || []).includes(c) && !shop.cats[c]?.spare);
  const owned = Object.keys(game.stock).filter((id) => game.stockFree(id) > 0).map((id) => shop.part[id]).filter((p) => p && cats.includes(p.cat));
  const groups = cats.map((cat) => [cat, owned.filter((p) => p.cat === cat).sort((a, b) => b.cost - a.cost)]).filter(([, l]) => l.length);
  const rowsFor = (cat, list) => list.map((p) => {
    const idx = o.items.findIndex((it) => it.cat === cat);
    const it = idx >= 0 ? o.items[idx] : null;
    const others = o.items.filter((x, i) => i !== idx && x.part).map((x) => shop.part[x.part]).filter(Boolean);
    const fits = !shop.fitsWith || shop.fitsWith(p, others, y);
    const placed = it?.part && game.isPlaced(o, it.part);
    const same = it?.part === p.id;
    const canAdd = !it && ['gpu', 'sound'].includes(cat);
    let st, btn;
    if (same) { st = `<span class="ok">${$t`✓ i beställningen`}</span>`; btn = ''; }
    else if (!it && !canAdd) { st = `<span style="color:var(--muted)">${$t`inte i beställningen`}</span>`; btn = ''; }
    else if (placed) { st = `<span style="color:var(--muted)">${esc(game.shop.text?.alreadyIn || $t('sitter redan i datorn'))}</span>`; btn = ''; }
    else if (!fits) { st = `<span class="bad">${$t`✗ passar inte ihop`}</span>`; btn = ''; }
    else btn = `<button class="btn btn-small btn-go" data-pick="${p.id}" data-idx="${idx}">${it ? $t('Byt in') : $t('➕ Lägg till')}</button>`;
    return `<div class="prow gamerow"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)}</div><div class="sp">${$t`${esc(shop.specLine(p))} · i lager ${game.stockFree(p.id)} · kund betalar ${$kr(shop.retail(p))}`}</div>${st ? `<div class="sp">${st}</div>` : ''}</div>${btn}</div>`;
  }).join('');
  const body = `<p style="font-size:18px;margin:0 0 8px">${opts.add ? $t('Välj ett grafikkort ur lagret att lägga till i beställningen.') : $t('Allt som finns hemma. Byt in en del i beställningen – den måste passa ihop med de andra delarna.')}</p>
    ${groups.length ? groups.map(([cat, list]) => `<h3 style="margin:10px 0 4px">${shop.cats[cat].icon} ${esc(shop.cats[cat].name)}</h3><div class="plist">${rowsFor(cat, list)}</div>`).join('') : `<p style="font-size:19px">${$t`Inget passande i lagret – köp in hos 🛒 Grossisten.`}</p>`}`;
  const dlg = openModal($t('📦 Lagret'), body, [{ label: $t('← Tillbaka'), onClick: () => { closeModal(); opts.onDone?.(); } }]);
  dlg.classList.add('dlg-wide');
  dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
  dlg.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => {
    const idx = +b.dataset.idx;
    const r = idx >= 0 ? act('swapItem', { ...opts.target, index: idx, part: b.dataset.pick }) : act('addItem', { ...opts.target, part: b.dataset.pick });
    if (r === false) return;
    closeModal(); opts.onDone?.();
  }));
}


// ---------- Leveranslåda ----------
export function openDelivery(game, box, onClose) {
  const shop = game.shop;
  const render = () => {
    const d = game.deliveries.find((x) => x.id === box.id);
    if (!d) { closeModal(); return; }
    const items = Object.entries(d.items).map(([id, n]) => [shop.part[id], n]).filter(([p]) => p);
    const count = items.reduce((s, [, n]) => s + n, 0);
    const rows = items.map(([p, n]) => `<div class="prow"><span data-icon="${p.id}"></span><div><div class="nm">${n > 1 ? `${n} × ` : ''}${esc(p.name)}</div><div class="sp">${esc(shop.cats[p.cat].name)} · ${esc(shop.specLine(p))}</div></div><div class="own">${$t`i lager<br><b>${game.stockFree(p.id)}</b>`}</div></div>`).join('');
    const coming = d.state !== 'arrived';
    const body = `<div class="box-label">${$t`<b>GROSSISTEN AB</b>`}<span>${$t`Leverans #${d.id} · ${count} ${count === 1 ? $t('del') : $t('delar')}`}</span></div>
      <div class="plist">${rows}</div>
      <p class="sp" style="color:var(--muted);margin-top:8px">${coming ? $t('🚚 Lådan är fortfarande på väg.') : $t('Kunderna ser bara det som står framme i butiken. Det du lägger i förrådet kan du ställa ut senare under 📦 Lager.')}</p>`;
    const dlg = openModal($t`📦 Låda från grossisten`, body, [
      { label: $t('Stäng'), onClick: () => { closeModal(); onClose?.(); } },
      { id: 'unpack-store', label: $t('Lägg i förrådet'), hidden: coming, onClick: () => {
        act('unpack', { box: d.id, show: false }); closeModal(); onClose?.();
        // guiden: tomma montrar = inga kunder (rapporten 17 dec, m4)
        if (game.lara && !game.lara.klar && !Object.values(game.shown || {}).some((n) => n > 0)) game.emit('toast', { text: $t('Delarna ligger i förrådet. Kunderna köper bara det som står framme – ställ ut dem under 📦 Lager.'), kind: 'bad' });
      } },
      { id: 'unpack-show', label: $t('🏛️ Packa upp och ställ ut'), cls: 'btn-go', hidden: coming, onClick: () => { act('unpack', { box: d.id, show: true }); closeModal(); onClose?.(); } },
    ]);
    dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
    live(render);
  };
  render();
}

// ---------- Lager och skyltning ----------
const STOCK_STATE = { tab: 'all' };
export function openStock(game) {
  const shop = game.shop, st = STOCK_STATE;
  const render = () => {
    const owned = Object.keys(game.stock).filter((id) => game.stock[id] > 0).map((id) => shop.part[id]).filter(Boolean);
    const cats = shop.catOrder.filter((c) => owned.some((p) => p.cat === c));
    if (st.tab !== 'all' && !cats.includes(st.tab)) st.tab = 'all';
    const list = owned.filter((p) => st.tab === 'all' || p.cat === st.tab).sort((a, b) => shop.catOrder.indexOf(a.cat) - shop.catOrder.indexOf(b.cat) || b.cost - a.cost);
    const boxes = game.deliveries.length;
    const tabs = [`<button class="tab ${st.tab === 'all' ? 'on' : ''}" data-tab="all">${$t`Allt (${owned.length})`}</button>`,
      ...cats.map((c) => `<button class="tab ${c === st.tab ? 'on' : ''}" data-tab="${c}">${shop.cats[c].icon} ${esc(shop.cats[c].name)}</button>`)].join('');
    const rows = list.map((p) => {
      const n = game.stockFree(p.id), sh = game.shownFree(p.id);
      // produkter: hett just nu, gammalt lager (värdet har sjunkit) eller samlarobjekt
      let tag = '';
      if (shop.isProduct?.(p)) { const v = shop.products.valueAt(p, game.year), h = shop.hypeAt(p, game.year); tag = v > 1.5 ? ' · <b style="color:#8a6a2a">💎 samlarobjekt</b>' : v < 1 ? $t` · <b style="color:var(--red2)">🏷 REA – värde ${Math.round(v * 100)} %</b>` : h >= 0.85 ? ' · <b style="color:#c9323a">🔥 hett</b>' : ''; }
      return `<div class="prow stockrow"><span data-icon="${p.id}"></span>
        <div><div class="nm">${esc(p.name)}</div><div class="sp">${esc(shop.cats[p.cat].name)} · ${p.year}${tag}</div></div>
        <div class="own">${$t`framme<br><b>${sh}</b> / ${n}`}</div>
        <div class="stock-btns"><button class="btn btn-small" data-less="${p.id}" ${sh ? '' : 'disabled'} title="${$t`Ta in en till förrådet`}">−</button><button class="btn btn-small btn-go" data-more="${p.id}" ${sh < n ? '' : 'disabled'} title="${$t`Ställ ut en till`}">+</button></div></div>`;
    }).join('');
    const hidden = owned.reduce((s, p) => s + game.stockFree(p.id) - game.shownFree(p.id), 0);
    const body = `<p style="font-size:18px;margin-top:0">${$t`Kunderna beställer det de ser i montrarna och på hyllan. Det som ligger i förrådet kan du fortfarande bygga med.`}${boxes ? $t` <b>${boxes} ${boxes === 1 ? $t('låda väntar') : $t('lådor väntar')}</b> vid dörren.` : ''}</p>
      <div class="tabs">${tabs}</div>
      <div class="plist">${rows || `<p style="font-size:19px">${$t`Lagret är tomt – köp in delar hos 🛒 grossisten.`}</p>`}</div>`;
    const dlg = openModal($t('📦 Lager och skyltning'), body, [
      { label: $t('Stäng'), onClick: closeModal },
      { label: $t`🏛️ Ställ ut allt (${hidden})`, cls: 'btn-go', hidden: !hidden, onClick: () => { for (const p of owned) if (game.shownFree(p.id) < game.stockFree(p.id)) act('setShown', { id: p.id, n: game.stockFree(p.id) }); render(); } },
    ]);
    dlg.classList.add('dlg-wide');
    dlg.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { st.tab = b.dataset.tab; render(); }));
    dlg.querySelectorAll('[data-more]').forEach((b) => (b.onclick = () => { act('setShown', { id: b.dataset.more, n: game.shownFree(b.dataset.more) + 1 }); render(); }));
    dlg.querySelectorAll('[data-less]').forEach((b) => (b.onclick = () => { act('setShown', { id: b.dataset.less, n: game.shownFree(b.dataset.less) - 1 }); render(); }));
    dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
    live(render);
  };
  render();
}

// ---------- Grossist ----------
// Grossisten: tusentals delar → kategori, sökning, filter och sidor
const SHOP_STATE = { tab: null, q: '', filter: 'sale', sort: 'new', page: 0 };
// delar som en kund i kön eller en tagen beställning behöver och som inte finns i lagret eller är på väg
function vantarPa(game) {
  const ut = new Set();
  const orders = [...(game.orders || []), ...game.queue().slice(0, 3).map((c) => c.order)].filter(Boolean);
  for (const o of orders) { try { for (const m of game.missingFor(o)) if (game.stockFree(m.id) + game.incoming(m.id) < m.need) ut.add(m.id); } catch { /* kunden utan delar */ } }
  return ut;
}
const KAT_KORT = { case: $t('Chassi'), mb: $t('Moderkort'), cpu: $t('CPU'), cooler: $t('Kylare'), ram: $t('RAM'), storage: $t('Lagring'), media: $t('Skivor'), gpu: $t('Grafik'), sound: $t('Ljud'), psu: $t('Nätagg'), fans: $t('Fläktar'), fardig: $t('Färdiga'), konsol: $t('Konsoler'), spel: $t('Spel'), reservdel: $t('Reserv') };
export function openShop(game, tab = null, onClose = null) {
  const shop = game.shop, st = SHOP_STATE, PER = 20;
  if (tab) { st.tab = tab; st.page = 0; }
  st.tab ||= shop.catOrder[0];
  const render = (keepFocus = false) => {
    const y = game.year, q = st.q.trim().toLowerCase();
    let list = shop.parts.filter((p) => p.cat === st.tab);
    const counts = { sale: 0, soon: 0, own: 0 };
    for (const p of list) { if (game.onSale(p)) counts.sale++; else if (p.year > y && p.year <= y + 2) counts.soon++; if (game.stockFree(p.id) || game.incoming(p.id)) counts.own++; }
    if (st.filter === 'sale') list = list.filter((p) => game.onSale(p));
    if (st.filter === 'soon') list = list.filter((p) => p.year > y && p.year <= y + 2);
    if (st.filter === 'own') list = list.filter((p) => game.stockFree(p.id) > 0 || game.incoming(p.id) > 0);
    if (q) list = list.filter((p) => (p.name + ' ' + p.brand + ' ' + shop.specLine(p)).toLowerCase().includes(q));
    const sorters = { new: (a, b) => b.year - a.year || b.tier - a.tier, cheap: (a, b) => a.cost - b.cost, dear: (a, b) => b.cost - a.cost, name: (a, b) => a.name.localeCompare(b.name, 'sv') };
    // det man får sälja först, låsta delar sist
    const lockOf = (p) => (game.onSale(p) && !game.canSell(p) ? 1 : 0);
    list.sort((a, b) => lockOf(a) - lockOf(b) || sorters[st.sort](a, b));
    const pages = Math.max(1, Math.ceil(list.length / PER));
    st.page = Math.min(st.page, pages - 1);
    const shown = list.slice(st.page * PER, st.page * PER + PER);
    // på telefon: korta namn så att alla kategorier syns i två rader (rapporten 17 dec, u3); en kategori med något som en kund väntar på får en prick
    const vantar = vantarPa(game), catVantar = new Set([...vantar].map((id) => shop.part[id]?.cat));
    const tabs = shop.catOrder.map((c) => `<button class="tab ${c === st.tab ? 'on' : ''}${catVantar.has(c) ? ' cat-vantar' : ''}" data-tab="${c}">${shop.cats[c].icon} <span class="ct-lang">${esc(shop.cats[c].name)}</span><span class="ct-kort">${esc(KAT_KORT[c] || shop.cats[c].name)}</span></button>`).join('');
    let rows = '';
    for (const p of shown) {
      const sale = game.onSale(p), lock = sale && !game.canSell(p);
      const btn = lock
        ? `<button class="btn btn-small" data-lock="1" title="${esc(game.needFor(p))}">🔒 ${$kr(game.costOf(p))}</button>`
        : sale
          ? `<button class="btn btn-small btn-gold" data-buy="${p.id}" ${game.costOf(p) > game.money ? 'disabled' : ''}>${$t`Köp ${$kr(game.costOf(p))}`}${game.costOf(p) !== p.cost ? ` <small title="${game.costOf(p) > p.cost ? $t('händelse: dyrare än vanligt') : $t('händelse: billigare än vanligt')}">${game.costOf(p) > p.cost ? '📈' : '📉'}</small>` : ''}</button>`
          : `<button class="btn btn-small" disabled>${p.year > y ? `📅 ${p.year}` : $t('Utgången')}</button>`;
      rows += `<div class="prow shoprow ${lock ? 'locked' : ''}" style="${sale ? '' : 'opacity:.55'}"><span data-icon="${p.id}"></span>
        <div><div class="nm">${esc(p.name)}${vantar.has(p.id) ? ` <b class="kund-vantar">${$t('kunden väntar')}</b>` : ''}</div><div class="sp">${esc(shop.specLine(p))} · ${p.year}${lock ? ` · <b class="lock-need">🔒 ${esc(game.needFor(p))}</b>` : ''}</div></div>
        <div class="own">${$t`i lager<br><b>${game.stockFree(p.id)}</b>`}${game.incoming(p.id) ? ` <small title="på väg">+${game.incoming(p.id)}🚚</small>` : ''}</div>${btn}</div>`;
    }
    if (!shown.length) rows = `<p style="font-size:19px">${$t`Inga delar matchar.${st.filter === 'sale' ? $t(' Prova filtret "Kommande".') : ''}`}</p>`;
    const chip = (f, label) => `<button class="tab ${st.filter === f ? 'on' : ''}" data-filter="${f}">${label}</button>`;
    const kit = shop.starterKit ? shop.starterKit(game) : [];
    const kitCost = kit.reduce((s, [id, n]) => s + game.costOf(shop.part[id]) * n, 0);
    const kitBox = kit.length && game.tutorialStep < (shop.tutorialCount || 0)
      ? `<div class="kit"><div>${$t`<b>📦 Startpaket</b><small>${kit.reduce((s, [, n]) => s + n, 0)}`} ${esc(game.shop.text?.kitDesc || $t('delar till dina första kunders datorer – allt i en låda.'))}</small></div><button class="btn btn-gold" data-kit ${kitCost > game.money ? 'disabled' : ''}>${$t`Köp ${$kr(kitCost)}`}</button></div>` : '';
    const pending = game.deliveries.filter((d) => d.state === 'coming');
    const body = `${kitBox}${pending.length ? `<div class="sp" style="margin:0 0 8px">${$t`🚚 ${pending.reduce((s, d) => s + Object.values(d.items).reduce((a, n) => a + n, 0), 0)} delar på väg – de kommer i en låda till butiken.`}</div>` : ''}<div class="tabs cat-tabs">${tabs}</div>
      <div class="shopbar">
        <input id="shop-q" type="search" placeholder="${esc(game.shop.text?.searchHint || $t('Sök märke, modell, sockel …'))}" value="${esc(st.q)}">
        ${chip('sale', $t`Till salu ${y} (${counts.sale})`)}${chip('soon', $t`Kommande (${counts.soon})`)}${chip('own', $t`I lager (${counts.own})`)}${chip('all', $t('Alla'))}
        <select id="shop-sort"><option value="new">${$t`Nyast`}</option><option value="cheap">${$t`Billigast`}</option><option value="dear">${$t`Dyrast`}</option><option value="name">${$t`Namn`}</option></select>
        ${shop.suppliers ? `<button class="btn btn-small" data-avtal title="${$t`Grossist och märkesprogram`}">🤝 <span class="avtal-namn">${esc(game.supplierInfo.name)}</span>${game.partners?.length ? ` +${game.partners.length}` : ''}</button>` : ''}
      </div>
      <div class="plist">${rows}</div>
      <div class="pager"><button class="btn btn-small" data-page="-1" ${st.page ? '' : 'disabled'}>${$t`← Föregående`}</button><span>${$t`Sida ${st.page + 1} av ${pages} · ${list.length} delar`}</span><button class="btn btn-small" data-page="1" ${st.page < pages - 1 ? '' : 'disabled'}>${$t`Nästa →`}</button></div>`;
    const dlg = openModal($t`🛒 Grossisten ${y} <small style="font-size:15px;margin-left:8px">💰 ${$kr(game.money)}</small>`, body,
      [{ label: onClose ? $t('← Tillbaka till kunden') : $t('Stäng'), onClick: () => { closeModal(); onClose?.(); } }]);
    dlg.classList.add('dlg-wide');
    dlg.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { st.tab = b.dataset.tab; st.page = 0; render(); }));
    dlg.querySelectorAll('[data-filter]').forEach((b) => (b.onclick = () => { st.filter = b.dataset.filter; st.page = 0; render(); }));
    dlg.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => { st.page += +b.dataset.page; render(); dlg.scrollTop = 0; const kb = dlg.querySelector('.dlg-body'); if (kb) kb.scrollTop = 0; }));
    dlg.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (act('buy', { id: b.dataset.buy }) !== false) { toast($t`🚚 ${shop.part[b.dataset.buy].name} kommer i nästa låda`, 'good'); render(); } }));
    dlg.querySelectorAll('[data-lock]').forEach((b) => (b.onclick = () => { toast($t`🔒 ${b.title}. Köp bås under 🏪 Butiken.`, 'bad'); }));
    dlg.querySelector('[data-kit]')?.addEventListener('click', () => { act('buyMany', { list: kit }); toast($t('🚚 Startpaketet är beställt – lådan kommer snart!'), 'good'); closeModal(); onClose?.(); });
    live(() => render());
    dlg.querySelector('[data-avtal]')?.addEventListener('click', () => openSuppliers(game, () => openShop(game, null, onClose)));
    dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
    const sort = dlg.querySelector('#shop-sort'); sort.value = st.sort;
    sort.onchange = () => { st.sort = sort.value; st.page = 0; render(); };
    const input = dlg.querySelector('#shop-q');
    let timer = null;
    input.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { st.q = input.value; st.page = 0; render(true); }, 220); };
    if (keepFocus) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  };
  render();
}

// ---------- Resultat ----------
export function showResult(order, payout, result, onClose, game = null) {
  const tx = { ...(game?.shop.text || {}), ...(game?.shop.textFor?.(order) || {}) };   // konsolreparation har egna texter
  const stars = '⭐'.repeat(payout.stars) + '<span style="opacity:.25">' + '⭐'.repeat(3 - payout.stars) + '</span>';
  const body = `<div style="text-align:center;font-size:44px;letter-spacing:4px">${stars}</div>
    <p style="text-align:center;font-size:18px;margin:6px 0 14px">${esc(tx.pickup ? tx.pickup(order.name) : $t`${order.name} kommer och hämtar datorn vid utlämningen.`)}</p>
    <div class="plist">
      <div class="prow" style="grid-template-columns:1fr auto"><span>${esc(tx.resultParts || $t('Delar + montering'))}</span><b>${$kr(payout.price)}</b></div>
      <div class="prow" style="grid-template-columns:1fr auto"><span>${$t`Dricks ${payout.stars >= 3 ? $t('(snabbt och felfritt!)') : payout.stars === 2 ? '(bra jobbat)' : ''}`}</span><b>${$kr(payout.tip)}</b></div>
      ${payout.bonus ? `<div class="prow" style="grid-template-columns:1fr auto"><span>${$t`😎 Proffsbonus (utan hjälp)`}</span><b>${$kr(payout.bonus)}</b></div>` : ''}
      <div class="prow" style="grid-template-columns:1fr auto"><span>${$t`Erfarenhet`}</span><b>+${payout.xp} XP</b></div>
    </div>
    ${result.warnings?.length ? `<p class="sp" style="color:var(--red2);margin-top:10px">⚠️ ${result.warnings.map(esc).join(' ')}</p>` : ''}
    <p class="sp" style="color:var(--muted);margin-top:10px">${$t`${esc(tx.resultTime || $t('Byggtid'))} ${Math.round(result.time)} s · ${result.errors} misstag · ${result.help ? $t('med hjälp') : $t('utan hjälp')}`}</p>`;
  // p4: efter tredje sålda datorn visas Välkomstpaketet en gång här (core/ui-app.js)
  const erbj = game && !game.mirror ? appKrok.erbjudande?.(game, result) : null;
  const dlg = openModal(tx.resultTitle || $t('🎉 Datorn fungerar!'), erbj ? body.replace('<div class="plist">', erbj.html + '<div class="plist">') : body, [{ label: $t('Till butiken'), id: 'tillbutiken', cls: 'btn-go', onClick: () => { closeModal(); onClose?.(); } }]);
  const eb = erbj && dlg.querySelector('[data-erbj]');
  if (eb) eb.onclick = () => { closeModal(); onClose?.(); erbj.oppna(); };
}

export function showLevelUp(game, info) {
  const shop = game.shop, y = info.year;
  const fresh = shop.parts.filter((p) => p.year === y).sort((a, b) => b.tier - a.tier || b.cost - a.cost);
  const top = [];
  for (const cat of shop.catOrder) { const p = fresh.find((x) => x.cat === cat); if (p) top.push(p); }
  const gone = shop.parts.filter((p) => p.until === y - 1).length;
  // tidningsnotiser: konsoler och arkadmaskiner som lanseras i år
  const launches = shop.parts.filter((p) => (p.cat === 'konsol' || p.cat === 'arkad') && p.year === y);
  const news = launches.length ? `<div class="news"><b>${esc(game.shop.text?.newsTitle || $t('📰 Datortidningen:'))}</b> ${launches.map((p) => p.cat === 'arkad' ? $t`<i>${esc(p.brand || 'Spelhallen')} ställer ut ${esc(p.name)} – köerna ringlar långa.</i>` : $t`<i>${esc(p.brand ? p.brand[0].toUpperCase() + p.brand.slice(1) : '')} lanserar ${esc(p.name)}${p.cost ? $t` för ${$kr(Math.round(p.cost * 1.3 / 10) * 10)}` : ''}.</i>`).join(' ')} ${launches.some((p) => p.cat === 'konsol') ? $t('Kunderna kommer att fråga efter den – ha en TV-hörna och köp in.') : ''}</div>` : '';
  // bokslut för året som gick, och gala vid decennieskifte
  const bk = (game.years || []).find((e) => e.year === info.from) || (game.years || []).at(-1);
  const bokslut = bk ? `<div class="bokslut">${$t`<b>📒 Bokslut ${bk.year}</b>`}<div class="bgrid"><span>${$t`Intäkter`}</span><b>${$kr(bk.revenue)}</b><span>${$t`Utgifter`}</span><b>${$kr(bk.expenses)}</b><span>${$t`Resultat`}</span><b class="${bk.profit >= 0 ? 'ok' : 'bad'}">${bk.profit >= 0 ? '+' : ''}${$kr(bk.profit)}</b><span>${$t`Kunder`}</span><b>${$t`${bk.served} betjänade`}${bk.lost ? $t` · ${bk.lost} tröttnade` : ''}</b>${bk.sold ? `<span>${$t`Modeller`}</span>${$t`<b>${bk.sold} sålda</b>`}` : ''}${bk.wages ? `<span>${$t`Löner`}</span><b>${$kr(bk.wages)}</b>` : ''}${bk.rea ? `<span>${$t`Restlager`}</span>${$t`<b>${bk.rea.n} gamla delar · +${$kr(bk.rea.kr)}</b>`}` : ''}<span>${$t`Rykte`}</span><b>⭐ ${bk.rykte}</b>${bk.city ? bokslutCityRows(bk) : bk.rival ? `<span>${$t`Konkurrent`}</span><b>${esc(bk.rival.name)} ${'▮'.repeat(Math.round(bk.rival.strength * 5))}${'▯'.repeat(5 - Math.round(bk.rival.strength * 5))}</b>` : ''}</div></div>` : '';
  const ga = game.gala ? game.gala(y) : null;
  const gala = ga ? `<div class="gala"><b>🏆 ${y >= game.lastYear ? $t('Slutgalan') : $t`Galan ${y}`}: ${esc(ga.title)}</b><div class="medals">${ga.medals.map((m) => `<div><span class="md">${m.medal}</span><b>${m.icon} ${esc(m.name)}</b><small>${esc(m.text)}</small></div>`).join('')}</div>${ga.gold ? $t`<small>${ga.gold} guld → ryktet växer.</small>` : ''}</div>` : '';
  const body = `<p style="font-size:21px;margin-top:0">${$t`Det har blivit <b>${y}</b>`}${info.era?.title ? ` – ${esc(info.era.title)}` : ''}${$t`! Grossisten har <b>${fresh.length}</b> nya delar`}${gone ? $t` och ${gone} gamla har slutat säljas` : ''}.</p>${gala}${bokslut}${news}
    ${top.length ? `<h3>${$t`Nyheter i år`}</h3><div class="plist">${top.map((p) => `<div class="prow" style="grid-template-columns:44px 1fr"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)}</div><div class="sp">${esc(shop.cats[p.cat].name)} · ${esc(shop.specLine(p))}</div></div></div>`).join('')}</div>` : ''}`;
  const dlg = openModal($t`📅 Nytt år: ${y}`, body, [{ label: $t('Grymt!'), cls: 'btn-go', onClick: closeModal }]);
  dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
}

// ---------- Museivy: titta på delarna i en monter på nära håll ----------
export function openShowcase(game, what) {
  const shop = game.shop, dpr = Math.min(3, window.devicePixelRatio || 1);
  let title, body, parts;
  if (what.hero) {
    const p = shop.part[what.hero];
    parts = [[p, 580, 340]];
    title = $t('⭐ Stjärnobjektet');
    body = `<div class="museum"><span data-big="0"></span>
      <h3 style="margin:8px 0 2px">${esc(p.name)}</h3>
      <div class="sp" style="font-size:18px">${esc(shop.specLine(p))}</div>
      <p style="font-size:19px;margin:8px 0 0">${$t`Årets finaste grafikkort – bara till för att titta på. Det kom ut <b>${p.year}</b> och kostar ${$kr(p.cost)} hos grossisten.`}</p></div>`;
  } else {
    const F = shop.fit;
    const list = Object.keys(game.shown).filter((id) => game.shownFree(id) > 0).map((id) => shop.part[id])
      .filter((p) => p && (what.cat ? p.cat === what.cat : !what.cats || what.cats.includes(p.cat)) && (!what.brand || !F || F.brandKey(p) === what.brand) && game.canSell(p)).sort((a, b) => b.cost - a.cost);
    parts = list.map((p) => [p, 270, 170]);
    title = `🏛️ ${esc(what.title || shop.cats[what.cat]?.name || 'Hyllan')}`;
    body = list.length
      ? `<div class="museum grid">${list.map((p, i) => `<div class="mcard"><span data-big="${i}"></span><div class="nm">${esc(p.name)}</div><div class="sp">${esc(shop.specLine(p))}</div><div class="own">${$t`framme: <b>${game.shownFree(p.id)}</b>`}</div></div>`).join('')}</div>`
      : `<p style="font-size:20px">${$t`Montern är tom – köp in delar hos 🛒 grossisten och ställ ut dem.`}</p>`;
  }
  const dlg = openModal(title, body, [{ label: $t('Stäng'), onClick: closeModal }]);
  dlg.classList.add('dlg-wide');
  dlg.querySelectorAll('[data-big]').forEach((el) => {
    const [p, w, h] = parts[+el.dataset.big];
    const c = shop.icon(p, Math.round(w * dpr), Math.round(h * dpr));
    c.style.width = w + 'px'; c.style.maxWidth = '100%'; c.style.height = 'auto';
    el.replaceWith(c);
  });
}


// ---------- Butiken: platser, bås, prylar och lokal ----------
const FIT_STATE = { tab: 'platser' };
const previewCache = new Map();
// pixelförhandsvisning av det som går att köpa (samma ritfunktioner som butiksgolvet)
function fitPreview(F, o, size) {
  const key = `${o.id}|${size}|${o.year || 0}`;
  if (previewCache.has(key)) return previewCache.get(key).cloneNode ? cloneCanvas(previewCache.get(key)) : previewCache.get(key);
  let img;
  if (o.kind === 'unit' && o.unit === 'arkad') { const p = F.ARKAD?.find((a) => a.id === o.product) || F.arkadInfo?.(o.product); img = p ? cabinetSprite(p, 2) : PR.makeVendor('godis'); }
  else if (o.kind === 'unit' && o.unit === 'tv') img = PR.makeTvCorner(size === 'wide' ? 156 : 118, o.year || 1991).img;
  else if (o.kind === 'unit' && o.unit === 'spelhylla') img = PR.makeGameShelf(size === 'wide' ? 156 : 118).img;
  else if (o.kind === 'unit' && o.unit === 'fardig') img = PR.makeFardigMonter(size === 'wide' ? 156 : 118, o.year || 2000).img;
  else if (o.kind === 'unit' && o.unit === 'spelbord') img = PR.makeGameDesk(156, o.year || 1991).img;
  else if (o.kind === 'unit') img = PR.makeVendor(o.unit);
  else {
    const brand = o.kind === 'brand' ? F.brandInfo(o.cat, o.brand) : null;
    const catColor = { gpu: '#3f9b3a', cpu: '#2c6fb7', ram: '#c9323a', storage: '#7a5bc9', sound: '#c86a2a' }[o.cat] || '#7a2e3e';
    const velvet = mix(mul(hex(brand?.color || catColor, 0x7a2e3e), 0.5), 0x1a1030, 0.35);
    const title = (F.CAT_NAME[o.cat] || o.cat).toUpperCase();
    const f = size === 'small' ? PR.makeTower(title, velvet, brand, o.level) : PR.makeVitrine(size === 'wide' ? 156 : 118, title, velvet, brand, o.level);
    img = document.createElement('canvas'); img.width = f.W; img.height = f.H + 6;
    const x = img.getContext('2d'); x.drawImage(f.under, 0, 6); x.drawImage(f.over, 0, 6);
  }
  previewCache.set(key, img);
  return cloneCanvas(img);
}
function cloneCanvas(c) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; }
function statChips(o, F = null) {
  const parts = [];
  if (o.drag) parts.push(`<i>🪧 +${o.drag}</i>`); if (o.trivsel) parts.push(`<i>😊 +${o.trivsel}</i>`); if (o.rykte) parts.push(`<i>⭐ +${o.rykte}</i>`);
  if (o.queue) parts.push($t`<i>🧍 kö +${o.queue}</i>`); if (o.lager) parts.push($t`<i>🗄️ tier ${o.lager + 1}</i>`); if (o.lokal) parts.push($t`<i>🏬 ${F?.SLOTS_PER_LOKAL?.[o.lokal] || (o.lokal === 2 ? 7 : 8)} platser</i>`); if (o.lokal && F?.FILIAL_MAX?.[o.lokal]) parts.push($t`<i>🏙️ ${F.FILIAL_MAX[o.lokal]} filialer</i>`);
  if (o.cap) parts.push($t`<i>🔓 tier ≤ ${o.cap}</i>`);
  return parts.join(' ');
}

export function openFittings(game, tab = null, slot = null) {
  const shop = game.shop, F = shop.fit, st = FIT_STATE;
  if (!F) return;
  if (tab) st.tab = tab;
  if (slot !== null) st.pick = slot; else st.pick = null;
  const render = () => {
    const y = game.year, fit = game.fit, lokal = F.lokalOf(fit), open = F.SLOTS_PER_LOKAL[lokal], S = game.fitStats;
    const head = `<div class="fit-head"><div>${$t`<b>🏬 ${esc(F.LOKAL_NAME[lokal])}</b><small>${open} platser · lokal ${lokal} av ${F.LOKAL_MAX || 6}`}${lokal < (F.LOKAL_MAX || 6) ? $t` · nästa: ${esc(F.LOKAL_NAME[lokal + 1])}` : ''}</small></div>
      <div class="fit-stats"><span title="${$t`Dragningskraft: fler kunder`}">🪧 ${S.drag}</span><span title="${$t`Trivsel: kunderna väntar längre`}">😊 ${S.trivsel}</span><span title="${$t`Rykte: stjärnor från nöjda kunder`}">⭐ ${game.rykte}</span></div></div>`;
    const dem = Object.entries(game.demand || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const demand = dem.length ? `<div class="demand">${$t`<b>📋 Kunder har frågat efter:</b>`} ${dem.map(([t, n]) => `<span>${esc(t)} <i>×${n}</i></span>`).join(' ')}</div>` : '';
    const tabs = [['platser', $t('🏬 Platser')], ['lokal', $t('🏗️ Lokalen')], ['skylt', $t('🪧 Skyltning')], ['trivsel', $t('😊 Trivsel')], ['verkstad', game.shop.text?.workshopTab || $t('🔧 Verkstad')], ['lager', $t('🗄️ Lager')], ...(game.hasArcadeRoom ? [['arkad', $t('🕹️ Arkadrummet')]] : [])]
      .map(([id, label]) => `<button class="tab ${st.tab === id ? 'on' : ''}" data-tab="${id}">${label}</button>`).join('');
    let body = '';
    if (st.tab === 'platser' && st.pick !== null) {
      // väljaren för en plats
      const i = st.pick, sl = { size: SLOT_SIZES[i] }, cur = fit.slots[i];
      const opts = F.optionsFor(fit, i, sl.size, y);
      const groups = [['Hyllor', opts.filter((o) => o.kind === 'cat')], [$t('Märkesbås'), opts.filter((o) => o.kind === 'brand')], ['Annat', opts.filter((o) => o.kind === 'unit')]];
      body = `<p style="font-size:18px;margin:0 0 8px">${$t`<b>Plats ${i + 1}</b> (`}${sl.size === 'small' ? $t('liten – torn eller automat') : sl.size === 'wide' ? $t('bred monter') : $t('monter')}${$t`) · nu: <b>${esc(F.slotTitle(cur))}</b>`}${cur ? ` <button class="btn btn-small btn-red" data-sell="${i}">${$t`Riv (+${$kr(Math.round(F.slotValue(cur, y) * 0.4 / 50) * 50)})`}</button>` : ''}</p>
        <div class="fit-groups">${groups.filter(([, l]) => l.length).map(([name, list]) => `<h3>${name}</h3><div class="fit-grid">${list.map((o) => `<div class="fit-card ${o.current ? 'cur' : ''}" style="--pc:${esc(o.color || '#d8b24a')}">
          <span data-prev="${esc(o.id)}"></span><b>${esc(o.title)}</b><small>${esc(o.desc)}</small><div class="chips">${statChips(o)}</div>
          ${o.current ? `<span class="owned">${$t`✓ står här`}</span>` : `<button class="btn btn-small ${o.upgrade ? 'btn-go' : 'btn-gold'}" data-opt="${esc(o.id)}" ${o.pay > game.money ? 'disabled' : ''}>${o.upgrade ? $t('Uppgradera') : $t('Köp')} ${$kr(o.pay)}</button>`}
        </div>`).join('')}</div>`).join('')}</div>`;
    } else if (st.tab === 'platser') {
      // platserna först, förklaringen bakom ⓘ (rapporten 17 dec, u5: på telefonen låg platserna under kanten)
      body = `<div class="slot-grid">${SLOT_SIZES.map((size, i) => {
          const sl = { size }, cur = fit.slots[i], isOpen = F.slotOpen(fit, i);
          const prev = !isOpen ? '<span class="slot-closed">🔒</span>' : cur ? `<span data-slot-prev="${i}"></span>` : '<span class="slot-empty">＋</span>';
          return `<button class="slot-card ${!isOpen ? 'closed' : cur ? '' : 'empty'}" data-slot="${i}" ${!isOpen ? 'disabled' : ''}>
            <div class="slot-prev">${prev}</div>${$t`<b>Plats ${i + 1}</b><small>${!isOpen ? $t('större lokal krävs') : esc(F.slotTitle(cur))}</small>`}</button>`;
        }).join('')}</div>
        <details class="fit-info"><summary>${$t('ⓘ Hur fungerar platserna?')}</summary><p>${$t`Det du visar är det du får sälja. En <b>kategorihylla</b> tar instegsvaror, ett <b>märkesbås</b> höjer taket för det märket – nivå 1 → klass 3, nivå 2 → klass 4, nivå 3 → klass 5. Tryck på en plats för att köpa eller byta.`}</p></details>`;
    } else if (st.tab === 'lokal') {
      // trappan genom lokalerna (Carl 2026-12-13: «man måste kunna skaffa större butik»): där man är, nästa steg, resten
      const max = F.LOKAL_MAX || 6, rad = [];
      for (let n = 1; n <= max; n++) {
        const it = F.ITEMS.find((x) => x.id === 'lokal' + n), cost = it ? F.priceFor(it.cost, y) : 0;   // i18n-ok: lokal
        const info = $t`${F.SLOTS_PER_LOKAL[n]} platser · ${MAX_STAFF[Math.min(MAX_STAFF.length - 1, n)] || 0} anställda · ${F.ORDERS_PER_LOKAL?.[n] || 3} jobb samtidigt`;
        let knapp = '', kls = '';
        if (n < lokal) { knapp = `<span class="owned">${$t`✓ klar`}</span>`; kls = 'klar'; }
        else if (n === lokal) { knapp = `<span class="owned">${$t`📍 Här är du`}</span>`; kls = 'nu'; }
        else if (n === lokal + 1 && it) {
          const krav = F.kravFor && game.kravCtx ? F.kravFor(it, game.kravCtx()) : '';
          knapp = it.year > y ? `<button class="btn btn-small" disabled>📅 ${it.year}</button>`
            : krav ? `<button class="btn btn-small" disabled title="${esc(krav)}">🔒 ${$kr(cost)}</button>`
            : `<button class="btn btn-go" data-item="${it.id}" ${cost > game.money ? 'disabled' : ''}>${$t`🏗️ Flytta hit ${$kr(cost)}`}</button>`;
          kls = 'nasta' + (krav ? ' las' : '');
          if (krav) knapp += `<small class="krav-las">🔒 ${esc(krav)}</small>`;
          else if (cost > game.money) knapp += `<small class="krav-las">${$t`Du har ${$kr(game.money)}`}</small>${appKrok.kapitalKnapp?.(game, cost - game.money) || ''}`;   // p5: startkapitalet där flytten kostar för mycket
        } else { knapp = `<span class="lok-las">🔒</span>`; kls = 'sen'; }
        rad.push(`<div class="lok-rad ${kls}"><span class="lok-nr">${n}</span><div class="lok-txt"><b>${it?.icon || '🕳️'} ${esc(F.LOKAL_NAME[n])}</b><small>${info}</small>${n > lokal && n <= lokal + 1 && it ? `<p>${esc(it.desc)}</p>` : ''}</div><div class="lok-knapp">${knapp}</div></div>`);
      }
      body = `<p style="font-size:18px;margin:0 0 8px">${$t`En större lokal ger fler platser för montrar, plats för personal och fler kunder. Flytta ett steg i taget.`}</p><div class="lok-trappa">${rad.join('')}</div>`;
    } else if (st.tab === 'arkad') {
      const owned = (fit.arcade || []).map((id) => shop.part[id]).filter(Boolean);
      const forSale = shop.parts.filter((p) => p.cat === 'arkad' && game.onSale(p)).sort((a, b) => shop.hypeAt(b, y) - shop.hypeAt(a, y));
      body = `<p style="font-size:18px;margin:0 0 8px">${$t`Arkadrummet rymmer <b>${F.ARCADE_MAX}</b> maskiner (${owned.length} nu). De drar folk till butiken, drar in mynt varje minut och går att spela på. Heta maskiner drar in mest – gamla blir samlarobjekt.`}</p>
        ${owned.length ? `<h3>${$t`I rummet`}</h3><div class="plist">${owned.map((p, i) => `<div class="prow gamerow"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)}</div><div class="sp">${$t`${esc(shop.specLine(p))} · het ${Math.round(shop.hypeAt(p, y) * 100)} %`}</div></div><button class="btn btn-small btn-red" data-sellarc="${i}">${$t`Sälj`}</button></div>`).join('')}</div>` : ''}
        <h3>${$t`Att köpa ${y}`}</h3><div class="plist">${forSale.map((p) => `<div class="prow gamerow"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)} <small style="color:var(--muted)">${p.year}</small></div><div class="sp">${esc(p.desc || '')} ${esc(shop.specLine(p))}</div></div><button class="btn btn-small btn-gold" data-buyarc="${p.id}" ${p.cost > game.money || owned.length >= F.ARCADE_MAX ? 'disabled' : ''}>${$t`Köp ${$kr(p.cost)}`}</button></div>`).join('')}</div>`;
    } else {
      const group = { skylt: ['skylt'], trivsel: ['trivsel'], lager: ['lager'], verkstad: ['verkstad'] }[st.tab] || [];
      // lokalerna: bara den man har och nästa steg visas
      const list = F.ITEMS.filter((it) => group.includes(it.group) && (it.group !== 'lokal' || fit.items[it.id] || !it.needs || fit.items[it.needs]));
      body = `<div class="plist">${list.map((it) => {
        const owned = !!fit.items[it.id], cost = F.priceFor(it.cost, y), soon = it.year > y, need = it.needs && !fit.items[it.needs];
        // krav utöver pengar (lokal, Datorbygge-nivå, personal, filialer – upgrades.js kravFor)
        const krav = !owned && !need && F.kravFor && game.kravCtx ? F.kravFor(it, game.kravCtx()) : '';
        const btn = owned ? `<span class="owned">${$t`✓ har`}</span>` : soon ? (appKrok.verktygLas?.(it, y) || `<button class="btn btn-small" disabled>📅 ${it.year}</button>`) : need ? `<button class="btn btn-small" disabled title="${$t`kräver ${esc(F.itemInfo(it.needs)?.name || '')}`}">🔒 ${$kr(cost)}</button>`
          : krav ? `<button class="btn btn-small" disabled title="${esc(krav)}">🔒 ${$kr(cost)}</button>`
          : `<button class="btn btn-small btn-gold" data-item="${it.id}" ${cost > game.money ? 'disabled' : ''}>${$t`Köp ${$kr(cost)}`}</button>`;
        return `<div class="prow itemrow ${owned ? 'owned-row' : ''}"><span class="ico">${it.icon}</span><div><div class="nm">${esc(it.name)}</div><div class="sp">${esc(it.desc)}${need ? $t` · <b>kräver ${esc(F.itemInfo(it.needs)?.name || '')}</b>` : ''}${krav ? ` · <b class="krav-las">🔒 ${esc(krav)}</b>` : ''}</div><div class="chips">${statChips(it, F)}</div></div>${btn}</div>`;
      }).join('')}</div>`;
    }
    const dlg = openModal($t`🏪 Butiken <small style="font-size:15px;margin-left:8px">💰 ${$kr(game.money)}</small>`, `${head}${demand}<div class="tabs">${tabs}</div>${body}`,
      [st.pick !== null ? { label: $t('← Alla platser'), onClick: () => { st.pick = null; render(); } } : { label: $t('Stäng'), onClick: closeModal }]);
    dlg.classList.add('dlg-wide');
    dlg.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { st.tab = b.dataset.tab; st.pick = null; render(); }));
    dlg.querySelectorAll('[data-appkop]').forEach((b) => (b.onclick = () => appKrok.oppnaKop?.(b.dataset.appkop, render)));
    dlg.querySelectorAll('[data-slot]').forEach((b) => (b.onclick = () => { st.pick = +b.dataset.slot; render(); }));
    dlg.querySelectorAll('[data-slot-prev]').forEach((el) => {
      const i = +el.dataset.slotPrev, cur = fit.slots[i], sl = { size: SLOT_SIZES[i] };
      const o = cur.kind === 'unit' ? { id: 'unit:' + cur.unit, kind: 'unit', unit: cur.unit } : cur.kind === 'cat' ? { id: 'cat:' + cur.cat, kind: 'cat', cat: cur.cat, level: 0 } : { id: `brand:${cur.cat}:${cur.brand}:${cur.level}`, kind: 'brand', cat: cur.cat, brand: cur.brand, level: cur.level };
      el.replaceWith(fitPreview(F, o, sl.size));
    });
    dlg.querySelectorAll('[data-prev]').forEach((el) => {
      const o = F.optionsFor(fit, st.pick, SLOT_SIZES[st.pick], y).find((x) => x.id === el.dataset.prev);
      if (o) el.replaceWith(fitPreview(F, o, SLOT_SIZES[st.pick]));
    });
    dlg.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => {
      const cur = fit.slots[st.pick], o = F.optionsFor(fit, st.pick, SLOT_SIZES[st.pick], y).find((x) => x.id === b.dataset.opt);
      const go = () => { act('buySlot', { slot: st.pick, option: b.dataset.opt }); render(); };
      if (!cur || !o || o.upgrade) return go();
      // platsen är upptagen: fråga innan det gamla rivs (40 % tillbaka är redan avdraget från priset)
      const back = Math.round(F.slotValue(cur, y) * 0.4 / 50) * 50;
      openModal($t('🔁 Byta ut?'), `<p style="font-size:18px;margin:0 0 8px">${$t`På <b>plats ${st.pick + 1}</b> står redan <b>${esc(F.slotTitle(cur))}</b>. Vill du verkligen byta ut den mot <b>${esc(o.title)}</b>?`}</p>
        <p style="margin:0">${$t`Den gamla rivs och du får <b>${$kr(back)}</b> tillbaka – det är avdraget från priset, så bytet kostar <b>${$kr(o.pay)}</b>.`}</p>`, [
        { label: $t`Ja, byt ut (${$kr(o.pay)})`, cls: 'btn-go', onClick: go },
        { label: $t('Nej, välj en annan plats'), onClick: () => { st.pick = null; render(); } },
      ]);
    }));
    dlg.querySelectorAll('[data-sell]').forEach((b) => (b.onclick = () => { act('sellSlot', { slot: +b.dataset.sell }); render(); }));
    dlg.querySelectorAll('[data-item]').forEach((b) => (b.onclick = () => { act('buyItem', { id: b.dataset.item }); render(); }));
    dlg.querySelectorAll('[data-buyarc]').forEach((b) => (b.onclick = () => { act('buyArcade', { id: b.dataset.buyarc }); render(); }));
    dlg.querySelectorAll('[data-sellarc]').forEach((b) => (b.onclick = () => { act('sellArcade', { i: +b.dataset.sellarc }); render(); }));
    dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
    live(render);
  };
  render();
}


// ---------- Speldatorn: sätt ihop av delar i lagret ----------
const DESK_CATS = ['case', 'mb', 'cpu', 'cooler', 'ram', 'gpu', 'storage', 'sound', 'psu'];
export function openDeskBuild(game, onDone) {
  const shop = game.shop;
  const pick = { ...(game.deskPc?.parts || {}) };
  const render = () => {
    const owned = (cat) => Object.keys(game.stock).filter((id) => game.stockFree(id) > 0 && shop.part[id]?.cat === cat).map((id) => shop.part[id]).sort((a, b) => b.cost - a.cost);
    const rows = DESK_CATS.map((cat) => {
      const list = owned(cat), cur = pick[cat] || '';
      const opts = [`<option value="">${$t`– ingen –`}</option>`, ...list.map((p) => `<option value="${p.id}" ${p.id === cur ? 'selected' : ''}>${esc(p.name)} (${game.stockFree(p.id)} st)</option>`)].join('');
      const need = ['case', 'mb', 'cpu', 'ram', 'storage', 'psu'].includes(cat);
      return `<div class="deskrow"><b>${shop.cats[cat].icon} ${esc(shop.cats[cat].name)}</b><select data-cat="${cat}">${opts}</select><span class="st ${cur ? 'ok' : need ? 'bad' : ''}">${cur ? '✓' : need ? $t('krävs') : $t('valfri')}</span></div>`;
    }).join('');
    const problems = game.deskProblems(pick);
    const parts = {}; for (const [cat, id] of Object.entries(pick)) if (id) parts[cat] = shop.part[id];
    const m = machineOf(parts, game.year);
    const status = problems.length ? `<div class="speech" style="background:#ffe3e3">✗ ${esc(problems[0])}</div>` : `<div class="speech" style="background:#effbef">${$t`✓ Datorn går ihop: <b>${esc(m.name)}</b> · ${fmtMb(m.ram)} minne · ${m.gfx}${m.vram ? ' ' + fmtMb(m.vram) : ''}${m.sound ? $t(' · ljudkort') : $t(' · bara pipljud')}`}</div>`;
    const body = `<p style="font-size:18px;margin:0 0 8px">${$t`Välj delar ur lagret till butikens egen dator. Den står på spelbordet – och du kan gå dit och spela på den. Bättre delar = fler bildrutor per sekund.`}</p>
      <div class="plist">${rows}</div>${status}`;
    const dlg = openModal($t('🖥️ Sätt ihop speldatorn'), body, [
      { label: $t('Avbryt'), onClick: closeModal },
      { label: $t('🔩 Plocka isär'), cls: 'btn-red', hidden: !game.deskPc, onClick: () => { act('deskUnbuild'); closeModal(); } },
      { label: $t('✓ Sätt ihop'), cls: 'btn-go', disabled: problems.length > 0, onClick: () => { act('deskBuild', { parts: pick }); closeModal(); onDone?.(); } },
    ]);
    dlg.classList.add('dlg-wide');
    dlg.querySelectorAll('[data-cat]').forEach((sel) => (sel.onchange = () => { if (sel.value) pick[sel.dataset.cat] = sel.value; else delete pick[sel.dataset.cat]; render(); }));
  };
  render();
}

// ---------- Spelmenyn på speldatorn: vilka spel går, och hur bra? ----------
export function openPlayMenu(game, onPlay, onRebuild) {
  const shop = game.shop, y = game.year;
  const m = machineOf(game.deskParts(), y);
  const games = shop.parts.filter((p) => p.cat === 'spel' && p.platform === 'pc' && p.year <= y).sort((a, b) => b.year - a.year);
  const rows = games.map((p) => {
    const ev = evaluate(p.id, m);
    const badge = ev.error ? `<span class="fpsbadge err" title="${esc(ev.hint || '')}">✗ ${esc(ev.error.length > 22 ? ev.error.slice(0, 20) + '…' : ev.error)}</span>` : `<span class="fpsbadge ${ev.fps >= 50 ? 'good' : ev.fps >= 25 ? 'mid' : 'bad'}">${ev.fps} FPS</span>`;
    return `<div class="prow gamerow"><span data-icon="${p.id}"></span><div><div class="nm">${esc(p.name)} <small style="color:var(--muted)">${p.year}</small></div><div class="sp">${ev.error ? esc(ev.hint || '') : esc(ev.smooth) + (ev.software ? $t(' · mjukvaruläge (inget 3D-kort)') : '')}</div></div>
      <div style="display:flex;gap:6px;align-items:center">${badge}<button class="btn btn-small ${ev.error ? '' : 'btn-go'}" data-play="${p.id}">▶ ${ev.error ? $t('Prova') : $t('Spela')}</button></div></div>`;
  }).join('');
  const body = `<div class="fit-head"><div>${$t`<b>🖥️ ${esc(m.name)}</b><small>${fmtMb(m.ram)} minne · ${m.gfx}${m.vram ? ' · ' + fmtMb(m.vram) + ' videominne' : ''}${m.sound ? $t(' · ljudkort') : $t(' · PC-högtalare')}</small>`}</div><button class="btn btn-small" data-rebuild>${$t`🔩 Byt delar`}</button></div>
    <p style="font-size:18px;margin:0 0 8px">${$t`Tidstypiska spel. FPS-räknaren visar hur datorn orkar – för lite minne eller fel grafikkort ger felmeddelande, precis som förr.`}</p>
    <div class="plist">${rows || `<p>${$t`Inga PC-spel än det här året.`}</p>`}</div>`;
  const dlg = openModal($t('🎮 Spela på speldatorn'), body, [{ label: $t('Stäng'), onClick: closeModal }]);
  dlg.classList.add('dlg-wide');
  dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
  dlg.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { closeModal(); onPlay(shop.part[b.dataset.play], m, evaluate(b.dataset.play, m)); }));
  dlg.querySelector('[data-rebuild]').onclick = () => { closeModal(); onRebuild?.(); };
}


// ---------- TV-hörnan: välj konsol och spel att prova ----------
export function openTvMenu(game, shownConsoles, onPlay) {
  const shop = game.shop, y = game.year;
  const cons = shownConsoles.length ? shownConsoles : [];
  if (!cons.length) { toast($t('Inga konsoler står i TV-hörnan – köp in hos 🛒 Grossisten och ställ ut dem.'), ''); return openShowcase(game, { cats: ['konsol'], title: $t('TV-hörnan') }); }
  const blocks = cons.map((c) => {
    const all = shop.products.gamesFor(c.look.shape).filter((g) => g.year <= y);
    const owned = all.filter((g) => game.stockFree(g.id) > 0);
    const demo = !owned.length && all.length ? [all.sort((a, b) => shop.hypeAt(b, y) - shop.hypeAt(a, y))[0]] : [];
    const list = owned.length ? owned : demo;
    const rows = list.map((g) => `<div class="prow gamerow"><span data-icon="${g.id}"></span><div><div class="nm">${esc(g.name)} <small style="color:var(--muted)">${g.year}</small></div><div class="sp">${owned.length ? $t`${game.stockFree(g.id)} i lager` : $t('demoexemplar – köp in spelet så säljer det')}</div></div><button class="btn btn-small btn-go" data-play="${g.id}" data-con="${c.id}">${$t`▶ Spela`}</button></div>`).join('');
    return `<h3 style="margin:10px 0 4px"><span data-icon="${c.id}" style="display:inline-block;vertical-align:middle"></span> ${esc(c.name)}</h3><div class="plist">${rows || `<p class="sp">${$t`Inga spel till den här konsolen än.`}</p>`}</div>`;
  }).join('');
  const body = `<p style="font-size:18px;margin:0 0 6px">${$t`Prova konsolerna som står framme. Kunder som ser dig spela vill köpa – och den som köper konsolen kommer tillbaka efter spel.`}</p>${blocks}`;
  const dlg = openModal($t('📺 TV-hörnan'), body, [{ label: $t('Stäng'), onClick: closeModal }]);
  dlg.classList.add('dlg-wide');
  dlg.querySelectorAll('[data-icon]').forEach((el) => el.replaceWith(shop.icon(shop.part[el.dataset.icon], 44, 38)));
  dlg.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { closeModal(); onPlay(shop.part[b.dataset.play], shop.part[b.dataset.con]); }));
}

// egna modeller och händelser (ui-models.js)
export { openModels, showReview, openEvent, openNews } from './ui-models.js';
export { openStaff } from './ui-staff.js';
import { openSuppliers } from './ui-avtal.js';
export { openSuppliers };
// staden: konkurrenterna (ui-staden.js)
import { bokslutCityRows } from './ui-staden.js';
import { $t, $kr, $ord } from './i18n.js';
export { openCity } from './ui-staden.js';

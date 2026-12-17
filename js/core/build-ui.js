// Byggvyns DOM-delar: låda (delar/kablar/kontakter), checklista, guide och lägesval.
import { portrait } from './people.js';
import { fmt } from './game.js';
import { openModal, closeModal } from './ui.js';
import { hjalpradKnappar } from './mobil.js';
import { $t, $kr } from './i18n.js';

const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const PREF = 'pixelverkstan_mode';
export function modePref() { try { return localStorage.getItem(PREF) || 'help'; } catch { return 'help'; } }

export function chooseMode(view, onPick) {
  const pref = modePref();
  const T = view.T;
  const body = `<p style="font-size:21px;margin-top:0">${$t`Hur vill du ${esc(T.modeVerb || $t('bygga'))} <b>${esc(view.order.title.toLowerCase())}</b> åt ${esc(view.order.name)}?`}</p>
    <div class="plist">
      <div class="prow" style="grid-template-columns:44px 1fr"><span style="font-size:32px">${T.guideFace || '🧑‍🔧'}</span><div><div class="nm">${$t`Med hjälp`}</div><div class="sp">${esc(T.modeHelp || $t('Gula markeringar visar var allt ska sitta, checklista steg för steg och förklaringar när något blir fel.'))}</div></div></div>
      <div class="prow" style="grid-template-columns:44px 1fr"><span style="font-size:32px">😎</span><div><div class="nm">${$t`Utan hjälp – proffsläge`}</div><div class="sp">${esc(T.modePro || $t('Inga markeringar eller tips. Glömmer du en kabel märks det först när du startar datorn.'))} ${$t`<b>+15 % betalt.</b>`}</div></div></div>
    </div>`;
  const pick = (m) => { try { localStorage.setItem(PREF, m); } catch {} closeModal(); onPick(m === 'help'); };
  openModal(T.modeTitle || $t('Välj byggläge'), body, [
    { label: $t`${T.guideFace || '🧑‍🔧'} Med hjälp`, id: 'help', cls: pref === 'help' ? 'btn-go' : '', onClick: () => pick('help') },
    { label: $t('😎 Utan hjälp'), id: 'pro', cls: pref === 'pro' ? 'btn-go' : 'btn-gold', onClick: () => pick('pro') },
  ], { closable: false });
}

// ---------- Låda ----------
export function renderTray(view) {
  const tray = $('#build-tray');
  tray.innerHTML = '';
  const entries = view.trayEntries();
  const hint = view.help ? view.nextStep() : null;
  let lastGroup = null;
  for (const e of entries) {
    const group = e.group || (e.kind === 'part' ? (e.choice ? 'choice:' + e.part.cat : 'parts') : e.kind);
    if (group !== lastGroup) {
      lastGroup = group;
      const title = e.groupTitle || (e.kind === 'cable' ? $t('🔌 Kablar:') : e.kind === 'plug' ? $t('🖱️ Koppla in:') : e.choice ? $t`Välj ${esc(view.shop.cats[e.part.cat].name.toLowerCase())}:` : '');
      if (title) { const lab = document.createElement('div'); lab.className = 'tray-empty'; lab.innerHTML = title; tray.append(lab); }
    }
    const el = document.createElement('div');
    const isHint = hint && hint.entryKey === e.key;
    el.className = 'tray-item' + (e.choice ? ' choice' : '') + (e.kind !== 'part' ? ' cable' : '') + (view.selected === e.key ? ' sel' : '') + (isHint ? ' hint' : '');
    el.append(view.entryIcon(e, 64, 54));
    const tag = e.kind === 'part' ? view.shop.partTag?.(e.part) : '';
    const sub = e.sub != null ? e.sub : e.kind === 'part' ? (e.choice ? $t`i lager: ${e.count}` : tag || view.shop.cats[e.part.cat].name) : (e.sub || '');
    el.insertAdjacentHTML('beforeend', `<div class="nm">${esc(e.name)}</div><div class="ct">${esc(sub)}</div>`);
    el.addEventListener('pointerdown', (ev) => view.onTrayDown(ev, e));
    tray.append(el);
  }
  if (!entries.length) tray.insertAdjacentHTML('beforeend', `<div class="tray-empty">${esc(view.trayEmptyText())}</div>`);
  // lagret: byt ut delar i beställningen mot sådana som finns hemma
  if (view.phase === 'build' && !view.order?.repair && view.order?.tutorial !== 0) {
    const b = document.createElement('button');
    b.className = 'btn tray-stock'; b.innerHTML = $t('📦<br><small>Lagret</small>'); b.title = $t('Alla delar som finns hemma – byt in i beställningen');
    b.onclick = () => view.openStock?.();
    tray.prepend(b);
  }
}

// ---------- Checklista ----------
export function renderSheet(view) {
  const o = view.order, b = view.b;
  const step = (done, now, text, extra = '') => `<div class="step ${done ? 'done' : now ? 'now' : ''}"><span class="bx">${done ? '✓' : ''}</span><span>${text}</span>${extra}</div>`;
  const placed = view.itemsPlaced();
  const doneN = placed.filter(Boolean).length;
  const own = view.finale?.sheetHtml?.(step);   // konsolbänken har en egen checklista
  // sammanfattningen (smal skärm/telefon): bitarna bryts hela, aldrig mitt i «8 s»
  const sum = (own ? own.sum : $t`📋 ${doneN}/${o.items.length} delar · ${Math.floor(b.time)} s · ${b.errors} fel`).split(' · ').map((x) => `<span class="ss">${x}</span>`).join(' · ');
  let h = `<div class="sheet-sum"><span>${sum}</span><button class="btn btn-small" id="sheet-toggle">${view.sheetOpen ? $t('Dölj ▴') : $t('Lista ▾')}</button></div>`;
  h += `<div class="sheet-h">${$t`Beställning`}</div><div class="who" style="margin-bottom:6px"><span id="sheet-face"></span><div><b>${esc(o.name)}</b><br><small>${esc(o.title)}</small><br><small>${b.help ? $t('🧑‍🔧 Med hjälp') : $t('😎 Utan hjälp')}</small></div></div>`;
  if (own) h += own.body;
  else h += `<div class="sheet-h">${$t`Delar`}</div>`;
  if (!own) o.items.forEach((it, i) => {
    const pp = it.part ? view.shop.part[it.part] : null, tag = pp ? view.shop.partTag?.(pp) : '';
    const name = pp ? pp.name + (tag ? ` · ${tag}` : '') : (o.chosen[it.cat] ? view.shop.part[o.chosen[it.cat]].name + $t(' (ditt val)') : it.trasig ? $t`Ny: ${view.shop.cats[it.cat].name.toLowerCase()} ur lagret` : $t`Valfri: ${view.shop.cats[it.cat].name.toLowerCase()}`);
    h += step(placed[i], false, esc(name));
  });
  if (own) { /* stegen står redan i checklistan */ }
  else if (b.help) {
    const steps = view.steps().filter((s) => s.kind !== 'slot');
    const next = view.nextStep();
    const acts = steps.filter((s) => s.kind === 'act'), cables = steps.filter((s) => s.kind === 'cable');
    if (acts.length) { h += `<div class="sheet-h">${$t`Montering`}</div>`; for (const s of acts) h += step(s.done, next && next.key === s.key, esc(s.label)); }
    if (cables.length) { h += `<div class="sheet-h">${$t`Kablar`}</div>`; for (const s of cables) h += step(s.done, next && next.key === s.key, '🔌 ' + esc(s.label)); }
    h += `<div class="sheet-h">${esc(view.T.testHead)}</div>`;
    h += step(b.phase === 'desk', next?.kind === 'stand', esc(view.T.standStep));
    if (view.finale) for (const s of view.finale.steps()) h += step(s.done, s.now, esc(s.label));
  } else {
    h += `<div class="sheet-h">${esc(view.T.testHead)}</div>`;
    h += step(b.phase === 'desk', false, esc(view.T.standBtn));
    h += step(false, false, $t('⏻ Starta och kontrollera'));
  }
  h += `<div class="sheet-h">${$t`Betalning`}</div><div class="step"><span>${$t`Kunden betalar${o.items.some((i) => i.choice) ? ' ca' : ''}`}</span><b style="margin-left:auto">${$kr(view.shop.priceFor(o, o.chosen))}</b></div>`;
  if (!b.help) h += `<div class="step"><span>${$t`😎 Proffsbonus`}</span><b style="margin-left:auto">+15 %</b></div>`;
  $('#build-sheet').innerHTML = h;
  $('#build-sheet').classList.toggle('open', !!view.sheetOpen);
  view.finale?.sheetBind?.($('#build-sheet'));
  $('#sheet-toggle').onclick = () => { view.sheetOpen = !view.sheetOpen; renderSheet(view); requestAnimationFrame(() => view.resize()); };
  const cust = view.game.customers.find((c) => c.id === o.customerId);
  if (cust) $('#sheet-face').append(portrait(cust.look));
}

// ---------- Guide ----------
export function renderGuide(view) {
  const el = $('#build-guide');
  let html = '', kind = 'info';
  const m = view.msg;
  // (m.live: besked som räknas om varje gång – t.ex. hur brynt biffen är just nu)
  if (m && (view.t - m.t < 7 || m.kind !== 'info' || !view.help)) { html = (m.live && m.live()) || m.html; kind = m.kind; }
  else if (view.help) { html = view.hintText() || ''; }
  const key = kind + html;
  if (key === view.guideKey) return;
  view.guideKey = key;
  const me = view.T?.guideFace || '🧑‍🔧';   // verksamhetens egen figur i hjälprutan (kocken i hamburgerbaren)
  const face = { info: me, fact: '📘', err: '⚠️', good: '🎉' }[kind] || me;
  el.innerHTML = html ? `<div class="guide ${kind}"><span class="face">${face}</span><span>${html}</span></div>` : '';
  el.classList.remove('open');
  hjalpradKnappar(el);   // telefon liggande: texten två rader, knapparna bredvid (core/mobil.js)
  el.querySelectorAll('[data-act]').forEach((btn) => (btn.onclick = () => view.guideAction(btn.dataset.act)));
}

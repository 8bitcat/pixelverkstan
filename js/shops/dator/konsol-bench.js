// Konsolbänken – finalen för en konsolreparation (byggvyn byter till den här i stället för
// skrivbordet när beställningen har consoleRepair). Samma gränssnitt som Desk (desk.js):
// enter, trayEntries, steps, nextStep, hintText, resize, onDrop, onPointerDown, guideAction,
// pressPower, frame, draw – plus topLabel/topAction för knappen uppe till höger och
// sheetHtml/sheetBind för checklistan.
//
// Stegen: testa på TV:n → skruva loss (rätt bits) → lyft av locket → titta/mät → laga
// (rengör, löd, värm, sätt i eller byt reservdel) → lock och skruvar tillbaka → testa igen.
import { arbetsbank } from '../../core/bakgrund.js';
import * as K from './konsolrep.js';
import { benchLayout, drawBench, benchIcon, LW, LH } from './konsol-art.js';
import { telefon } from '../../core/mobil.js';
import { $t } from '../../core/i18n.js';

const { KTEXT: T, SPOTS, SCREW_TOOLS, FIX_TOOLS, RESERVDEL, RESERVDELAR } = K;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LOOK = { lupp: { name: $t('Lupp'), icon: '🔍' }, multi: { name: $t('Multimeter'), icon: '📟' } };
const uid = () => Math.random().toString(36).slice(2, 10);

export class ConsoleFinale {
  constructor(view) {
    this.view = view;
    this.s = 1; this.ox = 0; this.oy = 0;
    this.low = null; this.bootAt = null; this.pending = null; this.anim = null; this.shake = 0;
  }
  get order() { return this.view.order; }
  get b() { return this.view.b; }
  get kon() { return (this.b.kon ||= K.newKon(this.order)); }
  get shape() { return this.order.consoleRepair.console; }
  get con() { return K.KONSOL[this.shape]; }
  get fault() { return K.faultOf(this.order); }
  get L() { if (this._Lshape !== this.shape) { this._L = benchLayout(this.shape); this._Lshape = this.shape; } return this._L; }
  get screwType() { return K.CONSOLE[this.shape]?.screw || 'phillips'; }
  get game() { return this.view.game; }
  owns(item) { return !item || !!this.game.fit?.items?.[item]; }

  enter() {
    const v = this.view, o = this.order;
    this.pending = null; this.anim = null;
    if (!this.kon.tests) v.say($t`<b>${esc(o.name)} lämnade in sin ${esc(this.con?.name || $t('konsol'))}:</b> «${esc(o.msg || '')}» ${v.help ? T.welcome : T.pro}`, 'info');
    this.resize(v.cw, v.ch, window.innerWidth <= 760 && !telefon(), telefon());
  }

  // ---------- Låda ----------
  trayEntries() {
    const out = [], g = this.game;
    const tool = (key, name, sub, icon, extra = {}) => out.push({ key, kind: 'tool', group: 'tool', groupTitle: $t('🧰 Verktyg:'), name, sub, icon: (W, H) => benchIcon(icon, W, H), ...extra });
    for (const [id, t] of Object.entries(SCREW_TOOLS)) {
      const own = this.owns(t.item);
      if (!own && id !== this.screwType) continue;
      tool('tool:' + id, t.name, own ? (id === this.screwType ? $t('passar skruvarna') : '') : $t('🔒 saknas'), id, { screw: id, locked: !own });
    }
    for (const [id, t] of Object.entries(LOOK)) tool('look:' + id, t.name, $t('titta och mät'), id, { look: id });
    for (const [id, t] of Object.entries(FIX_TOOLS)) {
      const own = this.owns(t.item);
      if (!own && !this.fault?.fix.some((opt) => opt.some((s) => s.a === id))) continue;
      tool('fix:' + id, t.name, own ? t.verb.toLowerCase() : $t('🔒 saknas'), id, { fix: id, locked: !own });
    }
    for (const p of RESERVDELAR) {
      const n = g.stockFree(p.id);
      if (n > 0) out.push({ key: 'part:' + p.id, kind: 'part', group: 'spare', groupTitle: $t('🧩 Reservdelar:'), part: p, name: p.name, sub: $t`i lager: ${n}` });
    }
    return out;
  }

  // ---------- Checklista och tips ----------
  steps() {
    const rows = K.konChecklist(this.order, this.kon), now = rows.find((r) => !r.done);
    return rows.map((r) => ({ ...r, now: r === now }));
  }
  nextStep() {
    const kon = this.kon, stage = K.konStage(this.order, kon);
    const st = { key: stage, kind: stage };
    if (stage === 'unscrew' || stage === 'screwIn') st.entryKey = 'tool:' + this.screwType;
    if (stage === 'look') st.entryKey = 'look:' + this.fault.tool;
    if (stage === 'fix') {
      const s = K.nextFixStep(this.order, kon);
      if (s) st.entryKey = s.a === 'replace' ? 'part:' + s.part : 'fix:' + s.a;
      st.fix = s;
    }
    return stage === 'done' ? null : st;
  }
  hintText() {
    const s = this.nextStep();
    if (!s) return '';
    const tool = SCREW_TOOLS[this.screwType], f = this.fault;
    switch (s.kind) {
      case 'test': return T.hintPower;
      case 'unscrew': return this.owns(tool.item) ? T.hintScrew(tool) : esc(T.noTool(tool));
      case 'lid': return T.hintLid;
      case 'look': return $t`${T.hintLook} Börja med <b>${esc(SPOTS[f.spot].name.toLowerCase())}</b> (${LOOK[f.tool].icon}).`;
      case 'fix': {
        const st = s.fix, need = st?.a === 'replace' ? RESERVDEL[st.part] : null;
        if (need && this.game.stockFree(need.id) < 1) return `${esc(f.todo)} ${esc(T.noStock(need.name))} <button class="btn btn-small btn-gold" data-act="buy">🛒 ${esc(need.name)}</button>`;
        if (st && FIX_TOOLS[st.a]?.item && !this.owns(FIX_TOOLS[st.a].item)) return `${esc(f.todo)} ${esc(T.needReflow)}`;
        return `${esc(f.todo)} ${st ? $t`Välj <b>${st.a === 'replace' ? esc(need.name) : FIX_TOOLS[st.a].icon + ' ' + esc(FIX_TOOLS[st.a].name)}</b> och tryck på ${esc(SPOTS[st.spot].name.toLowerCase())}.` : ''}`;
      }
      case 'lidOn': return T.hintLidOn;
      case 'screwIn': return T.hintScrewIn(tool);
      case 'retest': return T.hintRetest;
    }
    return '';
  }
  emptyText() { return ''; }
  topLabel() { return $t('📺 Testa'); }
  topAction() { this.pressPower(); }

  // checklistan till höger (ersätter delarna och kablarna)
  sheetHtml(step) {
    const o = this.order, kon = this.kon, b = this.b, rows = this.steps(), help = !!b.help;
    const done = rows.filter((r) => r.done).length;
    let h = `<div class="sheet-h">${esc(T.sheetHead)}</div>`;
    h += step(false, false, `🎮 <b>${esc(this.con?.name || '')}</b> (${this.con?.year || ''})`);
    h += step(false, false, `<i>«${esc(o.msg || '')}»</i>`);
    if (help) for (const r of rows) h += step(r.done, r.now, esc(r.label));
    else {
      h += step(kon.tests > 0, false, esc(T.steps.test));
      h += step(!kon.lid || K.konFixed(o, kon), false, $t('🪛 Skruva isär'));
      h += step(kon.found || K.konFixed(o, kon), false, $t('🔍 Hitta felet'));
      h += step(K.konFixed(o, kon), false, $t('🛠️ Laga'));
      h += step(kon.ok, false, esc(T.steps.retest));
    }
    if (help && this.fault) {
      const parts = K.partsOf(K.bestOption(o, kon)).filter((id) => !(kon.parts || []).includes(id));
      if (parts.length) {
        h += `<div class="sheet-h">${esc(T.sheetSpare)}</div>`;
        for (const id of parts) {
          const p = RESERVDEL[id], n = this.game.stockFree(id), inc = this.game.incoming(id);
          h += step(n > 0, false, $t`${esc(p.name)} · i lager ${n}${inc ? ` (+${inc} 🚚)` : ''}`, n > 0 || inc ? '' : ` <button class="btn btn-small btn-gold" data-buy="${id}">🛒 ${this.game.costOf ? this.game.costOf(p) : p.cost} kr</button>`);
        }
      }
    }
    return { sum: $t`📋 ${done}/${rows.length} steg · ${Math.floor(b.time)} s · ${kon.wrong.length} fel`, body: h };
  }
  sheetBind(el) { el.querySelectorAll('[data-buy]').forEach((btn) => (btn.onclick = () => this.buy(btn.dataset.buy))); }
  buy(id) {
    const p = RESERVDEL[id];
    if (!p) return;
    if (this.view.act('buy', { id }) !== false) this.view.say(esc(T.ordered(p.name)), 'info');
    this.view.refresh();
  }

  // ---------- Layout ----------
  resize(cw, ch, narrow, tel = false) {
    if (!cw) return;
    // telefon liggande (core/mobil.js): bänken fyller arbetsytan, skalan i kvartssteg så att inget går till spillo
    const top = narrow ? 58 : tel ? 4 : 6, availW = cw - 8, availH = ch - top - (tel ? 4 : 8);
    let s = Math.min(availW / LW, availH / LH);
    if (s >= 3) s = Math.floor(s); else if (tel) s = Math.max(0.5, Math.floor(s * 4) / 4); else if (s >= 1.5) s = Math.floor(s * 2) / 2;
    this.s = s;
    this.ox = Math.round((cw - LW * s) / 2);
    this.oy = Math.round(top + (availH - LH * s) / 2);
  }
  toLocal(pt) { return [(pt[0] - this.ox) / this.s, (pt[1] - this.oy) / this.s]; }
  // logisk punkt → skärm (testerna använder den för att klicka på rätt ställe)
  screenOf(x, y) { return [this.ox + x * this.s, this.oy + y * this.s]; }
  // var saker ligger (för testerna och markeringarna)
  where(what) {
    const L = this.L;
    if (what === 'power') return L.power;
    if (what === 'body') return [L.body.x + L.body.w / 2, L.body.y + L.body.h / 2];
    if (what === 'lid') return [L.lid.x + L.lid.w / 2, L.lid.y + L.lid.h / 2];
    if (what === 'tv') return [L.tv.x + L.tv.w / 2, L.tv.y + L.tv.h / 2];
    if (what.startsWith('screw:')) return L.screws[+what.slice(6)];
    return L.spots[what] || null;
  }
  nearest(pt, list, r) { let best = null, bd = r; for (const [id, q] of list) { if (!q) continue; const d = Math.hypot(q[0] - pt[0], q[1] - pt[1]); if (d < bd) { bd = d; best = id; } } return best; }
  spotAt(lp) { return this.nearest(lp, K.spotsOf(this.shape).map((id) => [id, this.L.spots[id]]), 16); }
  screwAt(lp) { return this.nearest(lp, this.L.screws.map((q, i) => [i, q]), 8); }
  inRect(lp, R) { return lp[0] >= R.x && lp[0] <= R.x + R.w && lp[1] >= R.y && lp[1] <= R.y + R.h; }

  // ---------- Handlingar ----------
  op(o) { this.view.op({ t: 'kon', ...o }); }
  onDrop(entry, pt) {
    const v = this.view, kon = this.kon, lp = this.toLocal(pt);
    const keep = () => { v.selected = entry.key; };   // verktyget stannar i handen
    if (entry.screw) {
      const tool = SCREW_TOOLS[entry.screw];
      if (entry.locked) return v.say(esc(T.noTool(tool)), 'err');
      const i = this.screwAt(lp);
      if (i === null) { keep(); return v.say(v.help ? $t('Tryck precis på en skruv.') : $t('Där finns ingen skruv.'), 'info'); }
      if (!kon.lid) return v.say(esc(T.closeFirst), 'info');
      if (entry.screw !== this.screwType) { this.shake = 0.3; return v.say($t`${tool.name} passar inte – skruvarna är ${SCREW_TOOLS[this.screwType].name.toLowerCase().replace(/-?(bits|mejsel)$| (screwdriver|bit)$/, '')}-skruvar.`, 'err'); }
      const out = kon.screws[i];   // sitter i → skruva ur
      const all = this.game.fit?.items?.skruvdragare;
      for (let j = 0; j < kon.screws.length; j++) if (j === i || (all && kon.screws[j] === out)) this.op({ a: 'screw', i: j, v: !out });
      this.anim = { icon: entry.screw, at: this.L.screws[i], t: 0 };
      keep();
      const left = kon.screws.filter(Boolean).length;
      v.say(out ? (left ? $t`Skruven är ute – ${left} kvar.` : $t('Alla skruvar är ute! Lyft av locket.')) : (left === kon.screws.length ? $t('Alla skruvar sitter. Testa konsolen!') : $t`Skruven sitter – ${kon.screws.length - left} kvar.`), 'info');
      return v.refresh();
    }
    if (entry.look) {
      if (kon.lid) return v.say(esc(T.lidFirst), 'info');
      const id = this.spotAt(lp);
      if (!id) { keep(); return v.say($t('Tryck på en del på kortet.'), 'info'); }
      this.op({ a: 'look', spot: id, tool: entry.look });
      this.anim = { icon: entry.look, at: this.L.spots[id], t: 0 };
      keep();
      const f = this.fault;
      if (f.spot === id && f.tool === entry.look) v.say(`<b>${esc(T.found(SPOTS[id].name))}</b> ${esc(f.clue)}${v.help ? ' ' + esc(f.todo) : ''}`, 'fact');
      else if (f.spot === id) v.say(esc(T.suspicious(LOOK[f.tool])), 'info');
      else v.say(`<b>${esc(SPOTS[id].name)}:</b> ${esc(SPOTS[id].normal)}`, 'info');
      return v.refresh();
    }
    if (entry.fix || entry.part) {
      if (entry.locked) return v.say(esc(T.needReflow), 'err');
      if (kon.lid) return v.say(esc(T.lidFirst), 'info');
      const id = this.spotAt(lp);
      if (!id) { if (entry.fix) keep(); return v.say($t('Tryck på delen du vill åtgärda.'), 'info'); }
      let partId = null;
      if (entry.part) {
        partId = entry.part.id;
        if (v.act('konsolPart', { orderId: this.order.id, part: partId }) === false) return v.refresh();
      }
      const before = kon.wrong.length;
      this.op({ a: 'fix', act: entry.part ? 'replace' : entry.fix, spot: id, ...(partId ? { part: partId } : {}), key: uid() });
      this.anim = { icon: entry.part ? entry.part.icon : entry.fix, at: this.L.spots[id], t: 0 };
      if (kon.wrong.length > before) {
        this.shake = 0.35;
        const what = entry.part ? T.wrongPart(entry.part.name) : $t`${FIX_TOOLS[entry.fix].verb.toLowerCase()} ${SPOTS[id].name.toLowerCase()} var inte felet`;
        v.say(`⏱️ ${esc(entry.part ? what : T.wrongFix(what))} (−1 ⭐)`, 'err');
      } else {
        if (entry.fix) keep();
        const fixed = K.konFixed(this.order, kon);
        v.say(`🛠️ ${esc(T.fixed(K.stepLabel({ a: entry.part ? 'replace' : entry.fix, spot: id, part: partId })))}${fixed ? ' ' + esc(T.hintLidOn.replace(/<[^>]+>/g, '')) : ''}`, 'good');
      }
      return v.refresh();
    }
  }
  onPointerDown(pt) {
    const v = this.view, kon = this.kon, L = this.L, lp = this.toLocal(pt);
    // strömknappen (eller TV:n) = testa
    if (Math.hypot(lp[0] - L.power[0], lp[1] - L.power[1]) < 9 || (!L.hand && this.inRect(lp, L.tv))) return this.pressPower();
    // locket: av när skruvarna är ute, på igen från platsen bredvid
    if (!kon.lid && this.inRect(lp, L.lid)) { this.op({ a: 'lid', on: true }); v.say(esc(K.konFixed(this.order, kon) ? T.hintScrewIn(SCREW_TOOLS[this.screwType]).replace(/<[^>]+>/g, '') : $t('Locket är på.')), 'info'); return v.refresh(); }
    if (this.screwAt(lp) !== null && kon.lid) return v.say($t`Välj ${SCREW_TOOLS[this.screwType].icon} ${esc(SCREW_TOOLS[this.screwType].name)} i lådan för att skruva.`, 'info');
    if (this.inRect(lp, L.body) || (L.ctrl && this.inRect(lp, L.ctrl))) {
      if (kon.lid) {
        if (!K.screwsOut(kon)) return v.say(esc(T.screwsFirst), 'info');
        this.op({ a: 'lid', on: false });
        v.say(v.help ? $t('Locket är av. ') + T.hintLook : $t('Locket är av.'), 'info');
        return v.refresh();
      }
      const id = this.spotAt(lp);
      if (id) return v.say($t`<b>${esc(SPOTS[id].name)}</b> – välj 🔍 lupp eller 📟 multimeter för att undersöka.`, 'info');
    }
  }
  guideAction(act) {
    if (act === 'deliver') this.view.finish({ warnings: this.kon.wrong.map(() => $t('Fel åtgärd')) });
    if (act === 'retry') this.pressPower();
    if (act === 'buy') { const s = K.nextFixStep(this.order, this.kon); if (s?.part) this.buy(s.part); }
  }
  pressPower(remote = false) {
    const v = this.view, kon = this.kon;
    if (this.pending) return;
    if (!remote) {
      if (!K.closed(kon)) { this.shake = 0.25; return v.say(esc(T.closeFirst), 'err'); }
      this.op({ a: 'test', n: kon.tests + 1 });
    }
    this.bootAt = v.t;
    this.pending = { local: !remote, at: v.t };
    v.msg = null; v.guideKey = null;
    v.refresh();
  }
  remote(o) { if (o.a === 'test') { this.bootAt = this.view.t; this.pending = { local: false, at: this.view.t }; } }
  report() {
    const v = this.view, kon = this.kon, f = this.fault;
    if (kon.ok) {
      const warn = kon.wrong.length ? (kon.wrong.length > 1 ? $t`<br>⚠️ ${kon.wrong.length} fel åtgärder (−${kon.wrong.length} ⭐)` : $t`<br>⚠️ ${kon.wrong.length} fel åtgärd (−${kon.wrong.length} ⭐)`) : '';
      v.say(`<b>${esc(T.testOk)}</b> ${esc(T.report(f.cause))}${warn} <button class="btn btn-small btn-go" data-act="deliver">${esc(T.deliver)}</button>`, 'good');
    } else if (kon.tests <= 1) {
      v.say(`<b>${esc(this.symptom())}</b> ${v.help ? $t`Nu skruvar vi isär den. ${T.hintScrew(SCREW_TOOLS[this.screwType])}` : $t('Vad kan vara fel?')}`, 'err');
    } else v.say(`<b>${esc(T.testSame)}</b> ${esc(this.symptom())} <button class="btn btn-small" data-act="retry">${$t`↻ Testa igen`}</button>`, 'err');
    v.refresh();
  }
  symptom() {
    const f = this.fault;
    const S = { grafik: $t('Bilden är full av trasiga rutor.'), knapp: $t('Kontrollen svarar inte när du trycker.'), svart: $t('Skärmen är svart.'), brus: $t('Bilden är full av brus.'), blink: $t('Skärmen blinkar grått och lampan blinkar.'), disk: $t('Den ber om en diskett hela tiden.'), gron: $t('Skärmen lyser bara grön.'), ljud: $t('Bilden är bra men ljudet är borta.'), svag: $t('Bilden är nästan svart.'), tid: $t('Den vill att man ställer in datum.'), skiva: $t('Skivan läses inte.'), ylod: $t('Lampan blinkar gult och sen rött – den stänger av sig.'), varm: $t('Efter en stund blir den för varm.'), stick: $t('Figuren går av sig själv.'), rader: $t('Det saknas lodräta rader på skärmen.'), halv: $t('Den övre skärmen är svart.'), ladd: $t('Den laddar inte.'), lucka: $t('Skivluckan går inte att öppna.'), stang: $t('Den stänger av sig efter ett par sekunder.'), frag: $t('Lampan blinkar rött och grönt.'), spar: $t('Den tappar spårningen.'), rrod: $t('Tre röda lampor runt strömknappen!') };
    return S[f?.tv] || $t('Den fungerar inte.');
  }

  // ---------- Animation och rendering ----------
  frame(dt) {
    if (this.shake > 0) this.shake -= dt;
    if (this.anim) { this.anim.t += dt; if (this.anim.t > 0.5) this.anim = null; }
    if (this.pending && this.view.t - this.pending.at > 1.3) { const p = this.pending; this.pending = null; if (p.local || true) this.report(); }
  }
  state() {
    const o = this.order, kon = this.kon, f = this.fault, v = this.view, L = this.L;
    const fixedSpots = new Set(kon.done.map((k) => k.split(':')[1]));
    const help = !!v.help, stage = K.konStage(o, kon);
    const hints = [];
    if (help && !this.pending) {
      const s = this.nextStep();
      if (stage === 'test' || stage === 'retest') hints.push([...L.power, 6]);
      if (stage === 'unscrew') kon.screws.forEach((x, i) => x && hints.push([...L.screws[i], 4]));
      if (stage === 'screwIn') kon.screws.forEach((x, i) => !x && hints.push([...L.screws[i], 4]));
      if (stage === 'lid') hints.push([L.body.x + L.body.w / 2, L.body.y + L.body.h / 2, 14]);
      if (stage === 'lidOn') hints.push([L.lid.x + L.lid.w / 2, L.lid.y + L.lid.h / 2, 12]);
      if (stage === 'look' || stage === 'fix') { const sp = s?.fix?.spot || f.spot; hints.push([...L.spots[sp], 12]); }
    }
    const cleanStep = f.fix.some((opt) => opt.some((s) => s.a === 'clean' && s.spot === f.spot));
    const faultCue = ['amigabatt', 'battkontakt', 'xboxcap'].includes(f.id) ? 'syra' : f.id === 'psp-batt' ? 'svall' : f.spot === 'kond' ? 'lack' : cleanStep ? 'smuts' : null;
    const show = K.closed(kon) && kon.tests ? kon.lastTest : null;
    return {
      shape: this.shape, look: this.con.look, kind: L.kind, year: o.year || this.con.year, conYear: this.con.year, kon, t: v.t,
      show: this.pending && !this.pending.local ? show : show, boot: this.bootAt == null ? 9 : v.t - this.bootAt,
      hints, open: !kon.lid, spots: K.spotsOf(this.shape), fixedSpots, faultSpot: f.spot, faultCue, screwType: this.screwType, fault: f.id,
    };
  }
  draw(ctx) {
    const v = this.view;
    if (!this.low) { this.low = document.createElement('canvas'); this.low.width = LW; this.low.height = LH; }
    const g = this.low.getContext('2d');
    g.clearRect(0, 0, LW, LH);
    drawBench(g, this.L, this.state());
    arbetsbank(ctx, v.cw, v.ch); ctx.fillStyle = '#5a3228'; ctx.fillRect(this.ox - 3, this.oy - 3, LW * this.s + 6, LH * this.s + 6);
    const dx = this.shake > 0 ? Math.round(Math.sin(v.t * 70) * 3) : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.low, this.ox + dx, this.oy, LW * this.s, LH * this.s);
    // verktyget syns en kort stund där det användes
    if (this.anim?.at) {
      const [x, y] = this.screenOf(...this.anim.at), k = Math.max(24, Math.round(16 * this.s));
      ctx.globalAlpha = Math.max(0, 1 - this.anim.t * 2);
      ctx.drawImage(benchIcon(this.anim.icon, 64, 54), x - k * 0.2, y - k, k * 1.2, k);
      ctx.globalAlpha = 1;
    }
  }
}

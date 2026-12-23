// Finalen för datorbutiken: datorn står på ett skrivbord. Koppla in ström, skärm,
// tangentbord och mus på baksidan, slå på nätagget och tryck på startknappen.
// Startsekvensen avslöjar det man glömt – då får man felsöka och försöka igen.
import { Raster, hex, shade, mix, rainbow } from '../../core/raster.js';
import { drawText, textBitmap } from '../../core/pixfont.js';
import { deskEra, plugsFor, rearPorts } from './desk-era.js';
import { drawCaseStanding, standDims } from './art-case.js';
import { drawMonitor, drawKeyboard, drawMouse, drawDeskDecor, monitorFace, screenSize } from './desk-props.js';
import { fan, hash } from './art-common.js';
import { drawInternals, drawScreen, drawRear, switchRect, plugIcon, drawPlugHead } from './desk-art.js';
import { Fx, heatShimmer } from '../../core/fx.js';
import { telefon } from '../../core/mobil.js';
import { $t } from '../../core/i18n.js';
import { kontorsrum } from '../../core/bakgrund.js';

const DV = { w: 840, h: 612, k: 18, hz: 14, ox: 256, oy: 200 };
const CASE_AT = [20, 2.5, 6];
const ID_CASE = 7, ID_MONITOR = 8;   // i klickbufferten: sladdar göms bakom datorn och skärmen
// pipkoder för trasiga delar (Felsökningsdisken): [ms efter starten, fart] – POST-pipet långsamt = långt pip (core/ljudspel.js)
const PIP = { minne: [[650, 0.45], [1450, 0.45], [2250, 0.45]], grafik: [[650, 0.45], [1400, 1], [1700, 1], [2000, 1]] };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class Desk {
  static DV = DV; static CASE_AT = CASE_AT;
  constructor(view) {
    this.view = view;
    this.R = new Raster(DV.w, DV.h); Object.assign(this.R, DV, { edges: true });
    this.redraw = 0;
    this.side = document.createElement('canvas'); this.side.width = 200; this.side.height = 214;
    this.screen = document.createElement('canvas'); this.screen.width = 160; this.screen.height = 90;
    this.rear = document.createElement('canvas'); this.rear.width = 270; this.rear.height = 480;   // 3× – den sitter som textur på datorns baksida i 3D
    this.t = 0;
    this.fx = new Fx();
  }
  get b() { return this.view.b; }
  get L() { return this.view.L; }
  get PLUGS() { return this.plugs || (this.setupEra(), this.plugs); }
  get SWITCH() { return switchRect(this.L.geo.kind); }
  setupEra() {
    this.era = deskEra(this.L, this.b.placed); this.plugs = plugsFor(this.era);
    const sz = screenSize(this.era);
    if (this.screen && this.screen.width !== sz.w) { this.screen.width = sz.w; this.screen.height = sz.h; }
  }
  get dims() { return standDims(this.b.placed.case); }
  // grenuttaget flyttar in när en liggande skrivbordslåda tar plats
  get STRIP() { return this.dims.W > 6 ? [14.5, 11.9, 6.4] : [25, 11.1, 6.4]; }
  ports() { return rearPorts(this.b, this.era || (this.setupEra(), this.era), this.L); }
  get d() {
    return (this.b.desk ||= { plugs: {}, psuOn: false, attempts: {}, success: false });
  }

  enter() {
    this.run = null;
    this.setupEra();
    this.Rs = null; this.staticKey = null;
    for (const id of Object.keys(this.d.plugs)) if (!this.plugs[id]) delete this.d.plugs[id];
    this.state = { powered: false, lit: {}, screen: 'off', mouse: false, t: 0 };
    this.d.success = false;
    this.fx.clear();
    this.key3 = null; this.cableKey3 = null;
    const v = this.view;
    v.gl?.attachDesk?.(this);   // 3D-läget: skrivbordet står på arbetsbänken
    this.showRear = false;
    const rearHow = this.gl ? $t('tryck på <b>🔌 Baksidan</b> så flyttas kameran bakom datorn') : window.innerWidth <= 760 ? $t('knappen 🔌 Baksidan') : $t('till vänster');
    if (v.order?.repair) v.say($t`<b>${esc(v.order.name)} lämnade in datorn:</b> «${esc(v.order.msg || '')}» Koppla in den på baksidan (${rearHow}), starta – och se vad som händer. Sedan öppnar du lådan och letar.`, 'info');
    else v.say(v.help
      ? $t`Datorn står på skrivbordet! Börja på <b>datorns baksida</b>: ${rearHow}. Koppla in kablarna, slå på nätagget och tryck på startknappen.`
      : $t`Datorn står på skrivbordet. Koppla in allt${this.gl ? $t(' (🔌 Baksidan tar dig bakom datorn)') : ''} och starta den!`, 'info');
    this.resize(v.cw, v.ch, window.innerWidth <= 760 && !telefon(), telefon());
  }

  // ---------- Låda & checklista ----------
  trayEntries() {
    const d = this.d;
    return Object.entries(this.PLUGS).filter(([id]) => !d.plugs[id]).map(([id, p]) => ({
      key: 'plug:' + id, kind: 'plug', plug: id, name: p.name, sub: p.sub, icon: (W, H) => plugIcon(id, W, H, p.type, this.era),
    }));
  }
  steps() {
    const d = this.d, gpu = this.b.placed.gpu, next = this.nextStep(), P = this.PLUGS;
    const list = [
      ['pc_power', $t('Strömkabel → nätagget'), !!d.plugs.pc_power],
      ['switch', this.era?.at ? $t('Slå på den röda strömbrytaren') : $t('Slå på nätagget (I)'), this.era?.at ? d.success : d.psuOn],
      ['video', `${P.video.name} → ${gpu ? $t('grafikkortet') : $t('moderkortet')}`, !!d.plugs.video],
      ['mon_power', $t('Skärmens ström → grenuttaget'), !!d.plugs.mon_power],
      ['kb', $t`Tangentbord → ${P.kb.sub}`, !!d.plugs.kb],
      ...(P.mouse ? [['mouse', $t`Mus → ${P.mouse.sub}`, !!d.plugs.mouse]] : []),
      ...(this.era?.at ? [] : [['power', $t('Tryck på startknappen'), d.success]]),
    ];
    return list.map(([id, label, done]) => ({ id, label, done, now: next?.id === id }));
  }
  nextStep() {
    const d = this.d;
    for (const id of ['pc_power', 'video', 'mon_power', 'kb', 'mouse']) if (this.PLUGS[id] && !d.plugs[id]) return { id, kind: 'plug', key: 'plug:' + id, entryKey: 'plug:' + id };
    if (!d.psuOn) return { id: 'switch', kind: 'switch', key: 'switch' };
    if (this.era?.at) return d.success ? null : { id: 'switch', kind: 'switch', key: 'switch' };
    if (!d.success) return { id: 'power', kind: 'power', key: 'power' };
    return null;
  }
  emptyText() { return this.era?.at ? $t('Allt är inkopplat! Slå på den röda strömbrytaren på nätagget.') : $t('Allt är inkopplat! Tryck på startknappen på datorn.'); }
  hintText() {
    const s = this.nextStep();
    if (!s) return '';
    const goRear = this.gl && !this.showRear ? $t(' Tryck på <b>🔌 Baksidan</b> för att titta bakom datorn.') : '';
    if (s.kind === 'plug') return $t`Dra <b>${esc(this.PLUGS[s.id].name)}</b> till ${this.PLUGS[s.id].target === 'strip' ? $t('grenuttaget på bordet') : $t('rätt uttag på baksidan')} (gul markering).${this.PLUGS[s.id].target === 'strip' ? '' : goRear}`;
    if (s.kind === 'switch') return (this.era?.at ? $t('Slå på den <b>röda strömbrytaren</b> på nätagget – på AT-datorer startar datorn direkt!') : $t('Slå på nätaggets strömbrytare på baksidan – tryck så den visar <b>I</b>.')) + goRear;
    return $t('Tryck på <b>startknappen</b> uppe på datorns front!');
  }

  // ---------- Layout ----------
  resize(cw, ch, narrow, tel = false) {
    if (!cw) return;
    this.compact = narrow;
    if (narrow) {
      // smal skärm: skrivbord och baksida visas växelvis
      this.si = Math.max(1, Math.floor(Math.min((ch - 130) / 160, (cw - 24) / 90)));
      this.insetX = Math.round((cw - 90 * this.si) / 2); this.insetY = 92;
      const s = Math.min((cw - 10) / DV.w, (ch - 130) / DV.h);
      this.s = s; this.ox = Math.round((cw - DV.w * s) / 2); this.oy = Math.round(70 + (ch - 130 - DV.h * s) / 2);
      this.toggleBtn = [cw - 150, ch - 46, 140, 38];
      return;
    }
    this.toggleBtn = null;
    const si = Math.max(1, Math.floor(Math.min((ch - 110) / 160, (cw * 0.26) / 90)));
    this.si = si;
    this.insetX = 12; this.insetY = narrow ? 64 : 34;
    const left = this.insetX + 90 * si + 16;
    // telefon liggande (core/mobil.js): hjälpraden ligger i toppraden, inget behöver plats under skrivbordet
    const under = tel ? 10 : narrow ? 70 : 80;
    const s = Math.min((cw - left - 10) / DV.w, (ch - under) / DV.h);
    this.s = s >= 2 ? Math.floor(s * 4) / 4 : s;
    this.ox = Math.round(left + (cw - left - DV.w * this.s) / 2);
    this.oy = Math.round((tel ? 4 : narrow ? 60 : 8) + (ch - under - DV.h * this.s) / 2);
    if (this.gl) this.toggleBtn = [12, 12, 200, 40];   // 3D: kameragenväg bakom datorn
  }
  // ---------- 3D: datorns baksida som yta på chassit ----------
  // tre hörn av baksidan (sedd bakifrån: övre vänster, övre höger, nedre vänster) i scenens enheter
  rearFace() { const S = this.dims, [u, v, z] = CASE_AT; return [[u, v, z + S.H], [u, v + S.W, z + S.H], [u, v, z]]; }
  // ruta i baksidesbildens px (90×160) → fyra hörn på baksidan
  rearBox3(x, y, w, h) { const S = this.dims, [u, v, z] = CASE_AT; const X = (px) => v + px / 90 * S.W, Z = (py) => z + S.H - py / 160 * S.H; return [[u, X(x), Z(y)], [u, X(x + w), Z(y)], [u, X(x + w), Z(y + h)], [u, X(x), Z(y + h)]]; }
  // samma ruta som skärmrektangel [x, y, w, h] (2D: panelen till vänster, 3D: projicerad på chassit)
  rearPx(x, y, w, h) {
    if (this.gl) { const pts = this.rearBox3(x, y, w, h).map((p) => this.proj(...p)); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const x0 = Math.min(...xs), y0 = Math.min(...ys); return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0]; }
    const si = this.si; return [this.insetX + x * si, this.insetY + y * si, w * si, h * si];
  }
  proj(u, v, z) { const [x, y] = this.R.proj(u, v, z); return [this.ox + x * this.s, this.oy + y * this.s]; }
  rearRect(port) { return this.rearPx(port.x, port.y, port.w, port.h); }
  powerButton() { const S = this.dims; return this.proj(CASE_AT[0] + S.D - 0.55, CASE_AT[1] + 1.0, CASE_AT[2] + S.H); }

  // ---------- Input ----------
  onDrop(entry, pt) {
    if (entry.kind !== 'plug') return;
    const id = entry.plug, plug = this.PLUGS[id], v = this.view, d = this.d;
    this.run = null; d.success = false;
    if (plug.target === 'strip') {
      const [sx, sy] = this.proj(...this.STRIP);
      if (Math.hypot(sx - pt[0], sy - pt[1]) > 60 * Math.max(0.6, this.s / 2)) return v.say($t('Stickkontakten ska i grenuttaget på bordet.'), 'err');
      v.op({ t: 'plug', id, key: 'STRIP' });
      v.say($t('Skärmen har fått ström.'), 'info');
      return v.refresh();
    }
    const port = this.portAt(pt, 6);
    if (!port) return v.say($t('Släpp kontakten på ett uttag på datorns baksida.'), 'err');
    if (Object.values(d.plugs).includes(port.key)) return v.fail($t`${port.label} är redan upptaget.`);
    if (port.type !== plug.type) {
      const why = port.type === 'dp' && plug.type === 'hdmi' ? $t('DisplayPort ser nästan likadan ut, men har ett hack i ena hörnet – HDMI passar inte.')
        : port.type === 'ps2m' && plug.type === 'ps2k' ? $t('Musens PS/2-uttag (grönt) ser likadant ut – tangentbordet ska i det lila.')
          : port.type === 'serial' && plug.type === 'de9' ? $t('Serieporten har också 9 stift, men den har stift – skärmkabeln ska till grafikkortets uttag.')
            : $t`${plug.name} passar inte i ${port.label.toLowerCase()}.`;
      return v.fail($t`Fel uttag! ${why}`);
    }
    if (id === 'video' && port.owner === 'mb' && this.b.placed.gpu && v.help) {
      return v.fail($t('Den passar, men datorn har ett grafikkort – koppla skärmen till grafikkortets uttag längre ner, annars blir det ingen bild.'));
    }
    v.op({ t: 'plug', id, key: port.key });
    v.say($t`Klick! ${esc(plug.name)} sitter i ${esc(port.label.toLowerCase())}.`, 'info');
    v.refresh();
  }
  // närmaste uttag inom marginalen: på telefonen är baksidan liten och marginalen täcker grannuttaget
  // (PS/2-musen ligger 2 px under tangentbordet – förut vann alltid det första i listan)
  portAt(pt, pad = 0) {
    let best = null, bestD = Infinity;
    for (const port of this.ports()) {
      const [x, y, w, h] = this.rearRect(port);
      if (!(pt[0] >= x - pad && pt[0] <= x + w + pad && pt[1] >= y - pad && pt[1] <= y + h + pad)) continue;
      const dx = Math.max(x - pt[0], 0, pt[0] - (x + w)), dy = Math.max(y - pt[1], 0, pt[1] - (y + h)), d = Math.hypot(dx, dy);
      if (d < bestD) { best = port; bestD = d; }
    }
    return best;
  }
  onPointerDown(pt) {
    const v = this.view, d = this.d, si = this.si;
    const inRect = (r) => pt[0] >= r[0] && pt[0] <= r[0] + r[2] && pt[1] >= r[1] && pt[1] <= r[1] + r[3];
    if (this.toggleBtn && inRect(this.toggleBtn)) { this.showRear = !this.showRear; return; }
    const rearVisible = this.gl ? this.showRear : (!this.compact || this.showRear), deskVisible = this.gl ? !this.showRear : (!this.compact || !this.showRear);
    if (rearVisible) {
      // strömbrytare
      const SW = this.SWITCH, swr = this.rearPx(SW.x, SW.y, SW.w, SW.h);
      if (inRect([swr[0] - 4, swr[1] - 4, swr[2] + 8, swr[3] + 8])) {
        v.op({ t: 'psu', on: !d.psuOn }); this.run = null; this.state.powered = false;
        if (this.era?.at && d.psuOn) { v.refresh(); return this.pressPower(); }
        v.say(d.psuOn ? $t('Nätagget är påslaget (I).') : $t('Nätagget är avslaget (O).'), 'info');
        return v.refresh();
      }
      // dra ur en kontakt
      const port = this.portAt(pt, 2);
      const plugged = port && Object.entries(d.plugs).find(([, k]) => k === port.key);
      if (plugged) { v.op({ t: 'unplugd', id: plugged[0] }); this.run = null; this.state.powered = false; v.say($t`${esc(this.PLUGS[plugged[0]].name)} är urdragen.`, 'info'); return v.refresh(); }
    }
    if (deskVisible) {
      const [bx, by] = this.powerButton();
      if (Math.hypot(bx - pt[0], by - pt[1]) < Math.max(18, 10 * this.s)) {
        if (this.era?.at) return v.say($t('AT-datorer har ingen mjuk startknapp – slå på den röda strömbrytaren på nätagget (på baksidan).'), 'info');
        return this.pressPower();
      }
      const [px, py] = this.proj(...this.STRIP);
      if (d.plugs.mon_power && Math.hypot(px - pt[0], py - pt[1]) < 30) { v.op({ t: 'unplugd', id: 'mon_power' }); this.run = null; v.say($t('Skärmens stickkontakt är urdragen.'), 'info'); return v.refresh(); }
    }
  }
  guideAction(act) {
    if (act === 'retry') { if (this.era?.at && !this.d.psuOn) this.view.op({ t: 'psu', on: true }); this.pressPower(); }
    if (act === 'deliver') this.view.finish({ warnings: this.warnings || [] });
  }

  // ---------- Starta ----------
  // remote = en kompis tryckte på startknappen
  pressPower(remote = false) {
    if (this.run && !this.run.done) return;
    if (!remote) this.view.op({ t: 'power' });
    this.run = { t: 0, local: !remote, ...this.evaluate() };
    this.pressAnim = 0.25;
    this.view.msg = null; this.view.guideKey = null;
  }

  evaluate() {
    const L = this.L, b = this.b, p = b.placed, d = this.d, era = this.era, ok = (id) => L.cableOk(b, id);
    const has = (id) => !!L.CABLE[id] && L.cableNeeded(L.CABLE[id], b) && L.cableReady(L.CABLE[id], b);
    const fail = (kind, symptom, cause, where) => ({ kind, fail: { symptom, cause, where, key: kind + cause.slice(0, 12) } });
    const post = (symptom, cause, where, errorText) => ({ ...fail('post', symptom, cause, where), errorText });
    const y = era.year;
    const dead = $t('Ingenting händer när du trycker på startknappen.');
    if (!d.plugs.pc_power) return fail('dead', dead, $t('Datorns strömkabel är inte inkopplad i nätagget på baksidan.'), 'outside');
    if (!d.psuOn) return fail('dead', dead, $t('Nätaggets strömbrytare står på O (av).'), 'outside');
    // Felsökningsdisken (faults.js, kind 'trasig'): en del är sönder – symptom och pipkod pekar ut vilken
    const tr = b.trasig && !b.trasigUt && p[b.trasig] ? b.trasig : null, byt = $t('Ta ur delen och sätt i en ny ur lagret. Kunden betalar för den nya delen.');
    if (tr === 'psu') return fail('dead', $t('Ingenting händer – inte ens fläkten i nätagget snurrar, fast allt är inkopplat.'), $t`Nätagget är trasigt. ${byt}`, 'inside');
    if (L.profile === 'AT') {
      if (!b.cables.has('p8') || !b.cables.has('p9')) return fail('dead', dead, $t`${!b.cables.has('p8') ? 'P8' : 'P9'}-kontakten från nätagget sitter inte i moderkortet.`, 'inside');
      if (!ok('p8') || !ok('p9')) return fail('smoke', $t('Det small till och luktar bränt ur datorn!'), $t('P8 och P9 sitter omvända – de svarta sladdarna ska sitta mot varandra i mitten. Tur att kortet klarade sig!'), 'inside');
    } else {
      if (!ok('fpanel')) return fail('dead', dead, $t('Frontpanelens kablar sitter inte i F_PANEL – startknappen är inte kopplad till moderkortet.'), 'inside');
      if (!ok('main_pwr')) return fail('dead', dead, $t`${L.PORTS.ATX_PWR?.label || 'ATX'}-kabeln till moderkortet saknas.`, 'inside');
    }
    const need = L.wattNeed(b);
    if (p.psu.watt < need) return fail('blip', $t('Fläktarna snurrar en halv sekund – sen stängs datorn av.'), $t`Nätagget ger ${p.psu.watt} W, men delarna behöver runt ${need} W.`, 'inside');
    if (L.CABLE.cpu_pwr && !ok('cpu_pwr')) return fail('black', $t('Fläktarna snurrar, men skärmen förblir svart.'), $t`${L.PORTS.CPU_PWR?.label || 'CPU'}-strömmen saknas – processorn startar inte.`, 'inside');
    if (!p.ram) return fail('beep', $t('Datorn piper – ett långt och två korta – och skärmen är svart.'), $t('Det sitter inget minne i moderkortet.'), 'inside');
    if (tr === 'ram') return { ...fail('beep', $t('Datorn piper långa pip, om och om igen, och skärmen är svart.'), $t`Långa pip om och om igen betyder minnesfel: minnet är trasigt. ${byt}`, 'inside'), pip: PIP.minne };
    if (L.ACTION.jumpers && !L.actDone(b, 'jumpers')) return fail('black', $t('Hårddisken surrar, men skärmen förblir svart.'), L.mb.form === 'XT' ? $t('DIP-switcharna på kortet är inte inställda – datorn vet inte hur mycket minne och vilket grafikkort den har.') : $t('Jumprarna på moderkortet är inte inställda för processorn (klockfrekvens och spänning).'), 'inside');
    if (!p.gpu && era.needsGpu) return fail('nosignal', $t('Skärmen får ingen bild.'), $t('Moderkortet har ingen inbyggd grafik – datorn behöver ett grafikkort.'), 'inside');
    if (p.gpu?.pwr && !ok('gpu_pwr')) return fail('nosignal', $t('Fläktarna snurrar, men skärmen får ingen bild.'), $t('Grafikkortet saknar sin strömkabel från nätagget.'), 'inside');
    if (tr === 'gpu') return { ...fail('beep', $t('Datorn piper ett långt och tre korta, och skärmen får ingen bild.'), $t`Ett långt och tre korta pip betyder grafikfel: grafikkortet är trasigt. ${byt}`, 'inside'), pip: PIP.grafik };
    if (!d.plugs.mon_power) return fail('monoff', $t('Datorn låter som att den är igång, men skärmen är helt släckt.'), $t('Skärmens strömkabel sitter inte i grenuttaget.'), 'outside');
    if (!d.plugs.video) return fail('nosignal', $t('Skärmen får ingen bild.'), $t('Skärmkabeln är inte inkopplad i datorn.'), 'outside');
    const vport = this.ports().find((q) => q.key === d.plugs.video);
    if (vport?.owner === 'mb' && p.gpu) return fail('nosignal', $t('Skärmen får ingen bild.'), $t('Skärmkabeln sitter i moderkortet – men datorn har ett grafikkort. Koppla skärmen till grafikkortets uttag!'), 'outside');
    if (has('cpu_fan') && !ok('cpu_fan')) {
      if (L.fanHdr) return post($t('Skärmen visar "CPU FAN ERROR!".'), $t('Kylarens fläktkabel sitter inte i CPU_FAN på moderkortet.'), 'inside', 'CPU FAN ERROR! PRESS F1');
      return fail('overheat', $t('Datorn börjar ladda – men hänger sig plötsligt!'), $t('Kylarens fläkt har ingen ström – den ska kopplas till en Molex-kontakt från nätagget.'), 'inside');
    }
    if (!d.plugs.kb) return post($t('Skärmen visar "Keyboard error".'), $t('Tangentbordet är inte inkopplat.'), 'outside', 'KEYBOARD ERROR OR NO KEYBOARD PRESENT');
    const bootErr = y < 1996 ? 'NON-SYSTEM DISK OR DISK ERROR' : y < 2008 ? 'DISK BOOT FAILURE, INSERT SYSTEM DISK' : 'NO BOOT DEVICE FOUND';
    if (L.ACTION.ctrl_card && !L.actDone(b, 'ctrl_card')) return post($t('Skärmen visar "HDD controller failure".'), $t('Kontrollerkortet för hårddisken sitter inte i en kortplats.'), 'inside', 'HDD CONTROLLER FAILURE');
    if (p.bay && (!ok('bay_pwr') || !ok('bay_data'))) {
      const what = !ok('bay_pwr') ? $t('strömkabeln') : $t('datakabeln');
      const right = L.CABLE.bay_data.wants.map(L.portLabel).join(' / ');
      return post($t`Skärmen visar "${bootErr}".`, $t`Hårddisken hittas inte – ${what} saknas eller sitter fel (datakabeln ska till ${right}).`, 'inside', bootErr);
    }
    if (tr === 'bay' || tr === 'm2') return post($t`Det klickar inne i datorn, och skärmen visar "${bootErr}".`, $t`Kablarna sitter rätt, men disken klickar: den är trasig. ${byt}`, 'inside', bootErr);
    if (p.cooler && p.cooler.maxW < p.cpu.watt) return fail('overheat', $t('Datorn börjar ladda – men stängs plötsligt av!'), $t`Processorn blev för varm: ${p.cooler.name} klarar ${p.cooler.maxW} W men ${p.cpu.name} blir ${p.cpu.watt} W varm.`, 'inside');
    if (this.PLUGS.mouse && !d.plugs.mouse) return fail('nomouse', $t('Datorn startar, men muspekaren syns inte och rör sig inte.'), $t('Musen är inte inkopplad.'), 'outside');
    const warnings = [];
    const miss = (list) => list.filter(([id]) => has(id) && !ok(id)).map(([, n]) => n);
    const rgbMiss = miss([['argb_cooler', $t('kylaren')], ['argb_case', $t('chassifläktarna')], ['argb_fans', $t('fläktarna')]]);
    if (rgbMiss.length) warnings.push($t`Lamporna lyser inte på ${rgbMiss.join($t(' och '))}.`);
    const fanMiss = miss([['case_fans', $t('chassifläktarna')], ['top_fans', $t('fläktarna')]]);
    if (fanMiss.length) warnings.push($t`${fanMiss.join($t(' och '))} snurrar inte – datorn blir varm.`);
    if (has('usb_front') && !ok('usb_front')) warnings.push($t('USB-uttagen på framsidan fungerar inte.'));
    if (has('audio_front') && !ok('audio_front')) warnings.push($t('Hörlursuttaget på framsidan fungerar inte.'));
    if (L.profile === 'AT' && has('fpanel') && !ok('fpanel')) warnings.push($t('Reset-knappen, turbolampan och högtalaren fungerar inte.'));
    for (const sid of ['media', 'media2', 'floppy']) {
      if (!p[sid] || (ok(sid + '_pwr') && ok(sid + '_data'))) continue;
      warnings.push(p[sid].iface === 'floppy' ? $t('Diskettstationen fungerar inte.') : $t`${p[sid].kind?.startsWith('dvd') ? 'DVD' : p[sid].kind === 'bd' ? 'Blu-ray' : 'CD'}-enheten syns inte i datorn.`);
    }
    if (has('cd_audio') && !ok('cd_audio')) warnings.push($t('Musiken från CD-skivan hörs inte.'));
    return { kind: 'ok', warnings };
  }

  // ---------- Tid ----------
  frame(dt) {
    this.t += dt;
    if (this.pressAnim > 0) this.pressAnim -= dt;
    const st = this.state, run = this.run, b = this.b, d = this.d;
    st.t += dt;
    if (!run) { st.powered = false; st.screen = d.plugs.mon_power ? 'black' : 'off'; st.mouse = false; return; }
    run.t += dt;
    const k = run.kind, t = run.t;
    const L = this.L;
    const lit = { cooler: L.cableOk(b, 'argb_cooler'), case: L.cableOk(b, 'argb_case'), fans: L.cableOk(b, 'argb_fans'), ram: true, gpu: true, mb: true, power: true };
    const monOn = !!d.plugs.mon_power;
    let end = 1.4;
    if (k === 'smoke') { st.powered = t < 0.35; st.screen = monOn ? 'black' : 'off'; st.smoke = t; end = 3; }
    else if (k === 'dead') { st.powered = false; st.screen = monOn ? 'black' : 'off'; end = 1.4; }
    else if (k === 'blip') { st.powered = t < 0.6; st.lit = lit; st.screen = monOn ? 'black' : 'off'; end = 1.8; }
    else {
      st.powered = true; st.lit = lit;
      if (k === 'black') { st.screen = monOn ? 'black' : 'off'; end = 2.6; }
      else if (k === 'beep') { st.screen = monOn ? 'black' : 'off'; st.beep = t; end = 3.2; }
      else if (k === 'nosignal') { st.screen = t > 0.8 ? 'nosignal' : 'black'; end = 3; }
      else if (k === 'monoff') { st.screen = 'off'; end = 2.6; }
      else {
        const postT = 2.2, loadT = 2.4;
        if (t < 0.6) st.screen = 'black';
        else if (t < 0.6 + postT) { st.screen = 'post'; st.t = t - 0.6; }
        else if (k === 'post') { st.screen = 'error'; st.errorText = run.errorText || $t('CPU FAN ERROR! TRYCK F1'); end = 0.6 + postT + 1.6; }
        else if (t < 0.6 + postT + loadT) st.screen = 'loading';
        else if (k === 'overheat') { st.screen = t < 0.6 + postT + loadT + 1 ? 'overheat' : 'off'; st.powered = t < 0.6 + postT + loadT + 1; end = 0.6 + postT + loadT + 1.8; }
        else { st.screen = 'desktop'; st.mouse = k === 'ok'; end = 0.6 + postT + loadT + (k === 'nomouse' ? 2 : 1.2); }
        if (k === 'post') end = 0.6 + postT + 1.6;
      }
    }
    if (!run.done && t >= end) { run.done = true; this.report(run); }
  }

  report(run) {
    const v = this.view, d = this.d;
    if (run.kind === 'ok') {
      if (run.local) v.op({ t: 'result', success: true });
      this.warnings = run.warnings;
      const warn = run.warnings.length ? $t`<br>⚠️ ${run.warnings.map(esc).join(' ')} <i>(${run.warnings.length} ⭐ mindre – eller öppna datorn och fixa)</i>` : '';
      v.say(`${$t`<b>Datorn fungerar!</b>${warn}`} <button class="btn btn-small btn-go" data-act="deliver">${$t`📦 Leverera till ${esc(v.order.name)}`}</button>`, 'good');
      return v.refresh();
    }
    const f = run.fail;
    if (run.local) v.op({ t: 'err' });
    d.attempts[f.key] = (d.attempts[f.key] || 0) + 1;
    const showCause = v.help || d.attempts[f.key] >= 2 || !!v.game?.fit?.items?.testbank;
    const where = f.where === 'inside' ? $t('Felet sitter <b>inne i datorn</b> – tryck på 🔧 Öppna datorn.') : $t('Felet sitter <b>utanför datorn</b> – kolla kablarna på baksidan och bordet.');
    v.say(`<b>${esc(f.symptom)}</b> ${showCause ? esc(f.cause) + ' ' + (v.help ? where : '') : $t('Vad kan vara fel?')} <button class="btn btn-small" data-act="retry">${$t`↻ Starta igen`}</button>`, 'err');
    v.refresh();
  }

  // ---------- Rendering ----------
  draw(ctx) {
    const v = this.view, b = this.b, d = this.d, st = this.state, t = this.t;
    const cw = v.cw, ch = v.ch;
    if (this.compact || this.gl) {
      // vald/dragen kontakt bestämmer vyn: bakom datorn för uttagen där, skrivbordet för grenuttaget
      const sel = v.selected && v.trayEntries().find((e) => e.key === v.selected);
      if (sel?.plug) this.showRear = this.PLUGS[sel.plug].target === 'rear';
    }
    const gl = this.gl;   // 3D-läget (js/3d/bench.js): scenen står på arbetsbänken, hit ritas bara det som ligger ovanpå
    const staticKey = `${!!d.plugs.mon_power}|${st.powered}|${this.era?.monitor}|${this.dims.W}`;
    const dynKey = `${st.powered}|${Object.keys(d.plugs).length}|${JSON.stringify(st.lit)}`;
    const S = this.dims, win = b.placed.case.look?.window ?? (b.placed.case.id !== 'pop-mini-silent');
    if (gl) {
      ctx.clearRect(0, 0, cw, ch);
      // hela scenen byggs om när något ändras (fläkten står stilla – en texturatlas per bildruta är för dyrt)
      const key3 = staticKey + '#' + dynKey;
      if (this.key3 !== key3) {
        const o = { id: ID_CASE, t, spin: 0.3, powered: st.powered, lit: { ...st.lit, power: st.powered } };
        gl.renderWith((R) => { this.drawStatic(R); this.drawDynamic(R); drawCaseStanding(R, b.placed.case, o, CASE_AT); });
        this.key3 = key3;
      }
    } else {
      // bakgrund: vägg + golv
      kontorsrum(ctx, cw, ch, this.era?.year || 2020, ch * 0.62);
      // bordets skugga på golvet
      const sk = [[0, 0], [32, 0], [32, 13], [0, 13]].map(([u, w]) => this.proj(u, w, 0));
      ctx.fillStyle = 'rgba(60,22,38,.34)'; ctx.beginPath(); sk.forEach(([x, y], i) => (i ? ctx.lineTo(x - 8, y + 9) : ctx.moveTo(x - 8, y + 9))); ctx.fill();
      // scenen i två lager: statiskt (bord, skärm, mugg) och rörligt (dator, tangentbord, mus)
      if (!this.Rs || this.staticKey !== staticKey) {
        this.Rs ||= Object.assign(new Raster(DV.w, DV.h), DV, { edges: true });
        this.Rs.clear(); this.drawStatic(this.Rs); this.Rs.kontur(); this.Rs.flush();
        this.staticKey = staticKey;
      }
      this.redraw -= 1 / 60;
      if (this.dynKey !== dynKey || (st.powered && this.redraw <= 0)) {
        const R = this.R;
        R.clear();
        const o = { id: ID_CASE, t, spin: st.powered ? t * 14 : 0.3, powered: st.powered, lit: { ...st.lit, power: st.powered } };
        this.drawDynamic(R);
        drawCaseStanding(R, b.placed.case, o, CASE_AT);
        R.kontur(); R.flush();
        this.dynKey = dynKey; this.redraw = 1 / 15;
      }
      ctx.imageSmoothingEnabled = this.s * v.dpr < 1;
      ctx.drawImage(this.Rs.canvas, this.ox, this.oy, DV.w * this.s, DV.h * this.s);
      ctx.drawImage(this.R.canvas, this.ox, this.oy, DV.w * this.s, DV.h * this.s);
    }
    // glassida med insidan
    const sctx = this.side.getContext('2d');
    const sideFace = [[CASE_AT[0] + 0.25, CASE_AT[1] + S.W, CASE_AT[2] + S.H - 0.25], [CASE_AT[0] + S.D - 0.25, CASE_AT[1] + S.W, CASE_AT[2] + S.H - 0.25], [CASE_AT[0] + 0.25, CASE_AT[1] + S.W, CASE_AT[2] + 0.6]];
    if (win) {
      drawInternals(sctx, b, st, t);
      if (gl) gl.setQuad('side', this.side, ...sideFace); else this.mapFace(ctx, this.side, ...sideFace);
    }
    // skärmen
    const scr = this.screen.getContext('2d');
    drawScreen(scr, st, this.info(), t);
    if (gl) gl.setQuad('screen', this.screen, ...monitorFace(this.era), { emissive: true }); else this.mapFace(ctx, this.screen, ...monitorFace(this.era));
    // sladdar på bordet
    if (gl) {
      const key = JSON.stringify([d.plugs, this.era?.monitor, this.era?.keyboard, this.era?.videoType, this.dims]);
      if (this.cableKey3 !== key) { this.cableKey3 = key; const c = this.cablePaths(); gl.setCables(c.cables, c.plugs); }
      // baksidan sitter på chassit
      const rc = this.rear.getContext('2d');
      drawRear(rc, b, { ...st, psuOn: d.psuOn }, t, Object.fromEntries(Object.entries(d.plugs).filter(([, k]) => k !== 'STRIP')), { ports: this.ports(), plugs: this.PLUGS, era: this.era, rig: this.L });
      gl.setQuad('rear', this.rear, ...this.rearFace());
    } else this.drawDeskCables(ctx);
    this.drawFx(ctx);
    // startknapp (tryckt)
    const [bx, by] = this.powerButton();
    if (this.pressAnim > 0) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill(); }
    // baksidan (på smal skärm: egen vy)
    if (this.compact && this.showRear && !gl) { kontorsrum(ctx, cw, ch, this.era?.year || 2020, ch * 0.8); ctx.fillStyle = 'rgba(48,20,34,.35)'; ctx.fillRect(0, 0, cw, ch); }
    if (!gl && (!this.compact || this.showRear)) this.drawInset(ctx);
    // hjälpmarkeringar
    if (v.help) this.drawHelp(ctx);
    if (this.toggleBtn) {
      const [tx, ty, tw, th] = this.toggleBtn;
      ctx.save();
      ctx.fillStyle = '#2a1c1e'; ctx.fillRect(tx + 3, ty + 3, tw, th);
      ctx.fillStyle = '#f5c542'; ctx.fillRect(tx, ty, tw, th);
      ctx.strokeStyle = '#2a1c1e'; ctx.lineWidth = 3; ctx.strokeRect(tx + 1.5, ty + 1.5, tw - 3, th - 3);
      ctx.font = '20px "Jersey 10", "DotGothic16", monospace'; ctx.fillStyle = '#2a1c1e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((this.showRear ? $t('🖥️ Skrivbordet') : $t('🔌 Baksidan')).replace(/^[^\p{L}]+/u, ''), tx + tw / 2, ty + th / 2 + 1);
      ctx.restore();
      // hint: nästa steg är bakom datorn men vi tittar på skrivbordet (eller tvärtom)
      const nx = this.nextStep(), wantRear = nx && (nx.kind === 'switch' || (nx.kind === 'plug' && this.PLUGS[nx.id]?.target === 'rear')), wantDesk = nx && (nx.kind === 'power' || (nx.kind === 'plug' && this.PLUGS[nx.id]?.target === 'strip'));
      if (v.help && this.gl && ((wantRear && !this.showRear) || (wantDesk && this.showRear))) {
        ctx.save(); ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -this.t * 30; ctx.strokeRect(tx - 5 - Math.sin(this.t * 5) * 2, ty - 5 - Math.sin(this.t * 5) * 2, tw + 10 + Math.sin(this.t * 5) * 4, th + 10 + Math.sin(this.t * 5) * 4); ctx.restore();
        ctx.save(); ctx.font = '18px "Jersey 10", "DotGothic16", monospace'; ctx.fillStyle = '#2a1c1e'; ctx.textBaseline = 'middle'; ctx.fillText(wantRear ? $t('← börja här: kablarna sitter bakom datorn') : $t('← tillbaka till skrivbordet'), tx + tw + 12, ty + th / 2 + 1); ctx.restore();
      }
    }
  }

  // rök, gnistor, pipnoter och värmedaller ur datorn (partiklar i skärmpixlar)
  drawFx(ctx) {
    const run = this.run, st = this.state, S = this.dims, s = Math.max(1, Math.round(this.s * 1.5));
    const top = this.proj(CASE_AT[0] + S.D * 0.5, CASE_AT[1] + S.W * 0.5, CASE_AT[2] + S.H);
    const rear = this.proj(CASE_AT[0] + S.D * 0.2, CASE_AT[1] + S.W * 0.5, CASE_AT[2] + S.H * 0.8);
    const dt = 1 / 60;
    if (run && !run.done) {
      const k = run.kind, t = run.t;
      if (k === 'smoke') { if (t > 0.3 && t < 2.1) this.fx.spawn('smoke', rear[0], rear[1], 2 + (Math.random() < 0.5 ? 1 : 0), s * 1.5); if (t > 0.25 && t < 0.55) this.fx.spawn('spark', rear[0], rear[1], 4, s); }
      if (k === 'beep' && t > 0.6 && t < 3 && Math.floor(t * 4) % 4 !== 3 && Math.random() < 0.35) this.fx.spawn('note', rear[0] - 6 * s, rear[1] + 8 * s, 1, s);
      if (k === 'overheat' && t > 3.5) heatShimmer(ctx, top[0], top[1], S.D * 8 * this.s, 22 * this.s, this.t, s);
      if (k === 'blip' && t > 0.5 && t < 0.7) this.fx.spawn('spark', rear[0], rear[1], 1, s);
    }
    this.fx.update(dt);
    this.fx.draw(ctx);
  }

  mapFace(ctx, img, p00, p10, p01) {
    const [ax, ay] = this.proj(...p00), [bx, by] = this.proj(...p10), [cx, cy] = this.proj(...p01);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.transform((bx - ax) / img.width, (by - ay) / img.width, (cx - ax) / img.height, (cy - ay) / img.height, ax, ay);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  info() {
    const p = this.b.placed, o = this.view.order, era = this.era || {};
    const st = p.m2 || p.bay;
    const now = new Date();
    const ramMB = p.ram?.mb ?? (p.ram?.gb || 0) * 1024;
    const ramText = ramMB < 1 ? `${Math.round(ramMB * 1024)} KB` : ramMB < 1024 ? `${ramMB} MB` : `${Math.round(ramMB / 1024)} GB`;
    const mhz = p.cpu?.mhz ? (p.cpu.mhz >= 1000 ? `${(p.cpu.mhz / 1000).toFixed(1)} GHZ` : `${Math.round(p.cpu.mhz)} MHZ`) : '';
    return {
      template: o.template, year: era.year, os: era.os, monitor: era.monitor, era,
      ramKB: Math.round(ramMB * 1024),
      clock: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      postLines: [
        `CPU: ${p.cpu.name} ${mhz}`.toUpperCase().slice(0, 38),
        `MINNE: ${p.ram ? ramText + ' ' + p.ram.type + ' OK' : 'SAKNAS'}`.toUpperCase(),
        `LAGRING: ${st ? st.name : 'SAKNAS'}`.toUpperCase().slice(0, 38),
        `GRAFIK: ${p.gpu ? p.gpu.name.replace(/^(NVIDIA|AMD|ASUS|MSI|PowerColor) /, '') : 'INBYGGD'}`.toUpperCase().slice(0, 38),
        ...(p.gpu?.vram ? [`VIDEOMINNE: ${this.view.shop.partTag(p.gpu).replace(' videominne', '')}`.toUpperCase()] : []),
        $t`NÄTAGG: ${p.psu.watt} W`,
      ],
    };
  }

  drawStatic(R) {
    const wood = 0xb06c40, woodDk = 0x7c4630, woodLt = 0xe0a468;
    R.box(0, 32, 0, 13, 0, 6, (f, x, y, W, H) => {
      if (f === 'top') {
        if (x < 0.12 || y < 0.12 || x > W - 0.12 || y > H - 0.12) return woodLt;
        const grain = Math.sin(y * 3.2 + Math.sin(x * 0.7) * 1.3 + Math.sin(x * 2.3) * 0.15);
        if (grain > 0.9) return shade(wood, 0.84);
        if (grain > 0.72) return shade(wood, 0.93);
        if (grain < -0.88) return shade(wood, 1.08);
        return hash(x * 8 | 0, y * 8 | 0) > 0.97 ? shade(wood, 0.9) : wood;
      }
      if (f === 'left') {
        if (y < 0.5) return y < 0.1 ? woodLt : shade(wood, 1.02);
        if (x > 3 && x < 12 && y > 1.2 && y < 5.4) {
          if (x < 3.12 || x > 11.88 || y < 1.32 || y > 5.28) return woodDk;
          if (Math.abs(y - 2.2) < 0.1 && x > 6.4 && x < 8.6) return y < 2.2 ? 0xf0cf6a : 0xb8902e;   // handtag
          return ((x * 2 + Math.sin(y * 3)) % 2.5 < 0.08) ? shade(wood, 0.88) : shade(wood, 0.97);
        }
        return ((x * 2 + Math.sin(y * 2)) % 3 < 0.08) ? woodDk : wood;
      }
      return y < 0.5 ? woodLt : ((y * 2 + Math.sin(x * 3)) % 3 < 0.08 ? woodDk : shade(wood, 0.92));
    }, 0, { noEdges: true });
    // mugg med handtag och kaffe
    R.box(1.2, 2.4, 9.6, 10.8, 6, 7.1, (f, x, y, W, H) => {
      if (f === 'top') { const d = Math.hypot(x - 0.6, y - 0.6); return d < 0.42 ? (d < 0.2 ? 0x6a4020 : 0x4a2a14) : 0xf7f3ec; }
      if (f === 'left' && x > 0.3 && x < 0.9 && y > 0.3 && y < 0.62) return (y < 0.4 || y > 0.54) ? 0xc9323a : 0xffffff;
      return 0xf0ece4;
    });
    R.box(2.4, 2.6, 10.0, 10.4, 6.3, 6.9, () => 0xe6e2da);
    R.defaultId = ID_MONITOR;
    drawMonitor(R, this.era, { monPower: !!this.d.plugs.mon_power, powered: this.state.powered });
    R.defaultId = 0;
    drawDeskDecor(R, this.era, this.t, this.view.order?.template);
  }
  drawDynamic(R) {
    const t = this.t, st = this.state, d = this.d;
    // grenuttag med strömbrytare och uttag
    const [su, sv] = this.STRIP, s0 = su - 4, v0s = sv - 0.5;
    R.box(s0, s0 + 8, v0s, v0s + 1.1, 6, 6.4, (f, x, y) => {
      if (f !== 'top') return 0xdedede;
      if (x > 0.25 && x < 0.95 && y > 0.25 && y < 0.85) return y < 0.55 ? 0xe84a52 : 0xb82830;
      for (let i = 0; i < 4; i++) {
        const cx = 1.9 + i * 1.7, dd = Math.hypot(x - cx, y - 0.55);
        if (dd < 0.4) return (Math.abs(x - cx - 0.15) < 0.05 || Math.abs(x - cx + 0.15) < 0.05) && Math.abs(y - 0.55) < 0.1 ? 0x2a2a2a : (dd > 0.33 ? 0xbdbdbd : 0x9a9a9a);
      }
      return 0xf2f2f0;
    });
    const lit = st.powered && !!d.plugs.kb;
    drawKeyboard(R, this.era, lit, t);
    if (this.era.mouse) drawMouse(R, this.era, st.powered && !!d.plugs.mouse, t);
  }

  // Sladdar på skrivbordet: pixlade i scenens egen upplösning, hänger mot bordet och
  // försvinner bakom datorn och skärmen. Stickkontakterna sitter i grenuttagets uttag.
  drawDeskCables(ctx) {
    const d = this.d, era = this.era || {};
    const key = JSON.stringify([d.plugs, era.monitor, era.keyboard, era.videoType, this.dims, this.dynKey, this.staticKey]);
    if (this.cableKey !== key) { this.cableKey = key; this.renderCables(); }
    ctx.save();
    ctx.imageSmoothingEnabled = this.s * this.view.dpr < 1;
    ctx.drawImage(this.cableCv, this.ox, this.oy, DV.w * this.s, DV.h * this.s);
    ctx.restore();
  }
  // uttag nr i på grenuttaget (0–3) i världskoordinater
  stripSocket(i) { const [su, sv] = this.STRIP; return [su - 4 + 1.9 + i * 1.7, sv - 0.5 + 0.55, 6.4]; }
  // sladdarna i 3D: samma start- och slutpunkter som i 2D, men som kurvor i världen som ligger på
  // bordet emellan. { cables: [{ pts, color, r }], plugs: [{ at, color }] }
  cablePaths() {
    const d = this.d, era = this.era || {}, S = this.dims;
    const face = monitorFace(era), crt = !String(era.monitor).startsWith('lcd');
    const mu = (face[0][0] + face[1][0]) / 2, mvBack = face[0][1] - (crt ? 5.2 : 0.7), mz = face[2][2];
    const caseIn = (dv, dz) => [CASE_AT[0] + 0.5, CASE_AT[1] + S.W * dv, CASE_AT[2] + dz];
    const retro = ['pc-83', 'model-m', 'beige-104'].includes(era.keyboard);
    const COL = { black: '#26262b', beige: '#d8d0b6', white: '#e6e4de' };
    const periph = retro ? COL.beige : COL.black;
    const cables = [], plugs = [];
    const onDesk = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 6.08];
    const cable = (a, b, color, r) => cables.push({ pts: [a, onDesk(a, b, 0.3), onDesk(a, b, 0.5), onDesk(a, b, 0.72), b], color, r });
    if (d.plugs.kb) cable([8.5, 6.05, 6.35], caseIn(0.35, 1.2), periph, 0.07);
    if (d.plugs.mouse) cable([16.9, 7.15, 6.45], caseIn(0.55, 1.1), periph, 0.06);
    if (d.plugs.video) cable([mu - 1, mvBack, mz + 0.6], caseIn(0.45, 2.2), era.year < 2005 ? COL.beige : COL.black, 0.1);
    if (d.plugs.mon_power) { const s = this.stripSocket(1); plugs.push({ at: s, color: crt ? COL.beige : COL.white }); cable([mu + 1.2, mvBack, mz + 0.4], [s[0], s[1], s[2] + 0.5], crt ? COL.beige : COL.white, 0.1); }
    if (d.plugs.pc_power) { const s = this.stripSocket(2); plugs.push({ at: s, color: COL.black }); cable(caseIn(0.7, 1.4), [s[0], s[1], s[2] + 0.5], COL.black, 0.1); }
    return { cables, plugs };
  }
  renderCables() {
    if (!this.cableCv) { this.cableCv = document.createElement('canvas'); this.cableCv.width = DV.w; this.cableCv.height = DV.h; }
    const x = this.cableCv.getContext('2d');
    x.clearRect(0, 0, DV.w, DV.h);
    const d = this.d, era = this.era || {}, S = this.dims;
    const P = (u, v, z) => { const [px, py] = this.R.proj(u, v, z); return [Math.round(px), Math.round(py)]; };
    const idsDyn = this.R.ids, idsStat = this.Rs?.ids;
    const hidden = (px, py) => px < 0 || py < 0 || px >= DV.w || py >= DV.h || idsDyn[py * DV.w + px] === ID_CASE || (idsStat && idsStat[py * DV.w + px] === ID_MONITOR);
    const rect = (px, py, w, h, c) => { x.fillStyle = c; x.fillRect(px, py, w, h); };
    const retro = ['pc-83', 'model-m', 'beige-104'].includes(era.keyboard);
    const PAL = {
      black: ['#26262b', '#0b0b0d', '#50505a'],
      beige: ['#d8d0b6', '#857c64', '#f1ebd8'],
      white: ['#e6e4de', '#8f8c84', '#fbfaf6'],
      grey:  ['#9a9ea6', '#4a4d54', '#c8ccd2'],
    };
    // sladd från a till b som hänger ner (sag px) – w pixlar tjock
    const cable = (a, b, pal, w, sag) => {
      const [ax, ay] = a, [bx, by] = b;
      const cx = (ax + bx) / 2, cy = Math.max(ay, by) + sag;
      const n = Math.ceil((Math.hypot(bx - ax, by - ay) + sag * 2) * 1.6);
      const pts = [];
      let lx = null, ly = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, it = 1 - t;
        const px = Math.round(it * it * ax + 2 * it * t * cx + t * t * bx), py = Math.round(it * it * ay + 2 * it * t * cy + t * t * by);
        if (px === lx && py === ly) continue;
        lx = px; ly = py; pts.push([px, py]);
      }
      const h = w >> 1;
      for (const [px, py] of pts) if (!hidden(px, py)) rect(px - h - 1, py - h - 1, w + 2, w + 2, pal[1]);
      for (const [px, py] of pts) if (!hidden(px, py)) rect(px - h, py - h, w, w, pal[0]);
      for (const [px, py] of pts) if (!hidden(px, py)) rect(px - h, py - h, 1, 1, pal[2]);
    };
    // stickkontakt i ett uttag på grenuttaget (sedd uppifrån, sladden går uppåt)
    const plug = (sock, pal) => {
      const [px, py] = P(...sock);
      rect(px - 5, py - 5, 11, 9, pal[1]);                 // kontur
      rect(px - 4, py - 4, 9, 7, pal[0]);                  // kropp
      rect(px - 4, py - 4, 9, 1, pal[2]); rect(px - 4, py - 4, 1, 7, pal[2]);
      rect(px - 4, py + 2, 9, 1, pal[1]);                  // skugga
      for (const gx of [-2, 0, 2]) rect(px + gx, py - 2, 1, 3, pal[1]);   // grepprillor
      rect(px - 2, py - 9, 5, 5, pal[1]); rect(px - 1, py - 8, 3, 4, pal[0]); rect(px - 1, py - 8, 1, 4, pal[2]); // dragavlastning
      return [px, py - 9];
    };
    // var sladdarna börjar
    const face = monitorFace(era), crt = !String(era.monitor).startsWith('lcd');
    const mu = (face[0][0] + face[1][0]) / 2, mvBack = face[0][1] - (crt ? 5.2 : 0.7), mz = face[2][2];
    const caseIn = (dv, dz) => P(CASE_AT[0] + 0.5, CASE_AT[1] + S.W * dv, CASE_AT[2] + dz);
    const periph = retro ? PAL.beige : PAL.black;
    if (d.plugs.kb) cable(P(8.5, 6.05, 6.35), caseIn(0.35, 1.2), periph, 2, 16);
    if (d.plugs.mouse) cable(P(16.9, 7.15, 6.45), caseIn(0.55, 1.1), periph, 2, 12);
    if (d.plugs.video) cable(P(mu - 1, mvBack, mz + 0.6), caseIn(0.45, 2.2), era.year < 2005 ? PAL.beige : PAL.black, 3, 14);
    if (d.plugs.mon_power) { const top = plug(this.stripSocket(1), crt ? PAL.beige : PAL.white); cable(P(mu + 1.2, mvBack, mz + 0.4), top, crt ? PAL.beige : PAL.white, 3, 20); }
    if (d.plugs.pc_power) { const top = plug(this.stripSocket(2), PAL.black); cable(caseIn(0.7, 1.4), top, PAL.black, 3, 18); }
  }

  drawInset(ctx) {
    const si = this.si, x0 = this.insetX, y0 = this.insetY, d = this.d;
    const rc = this.rear.getContext('2d');
    drawRear(rc, this.b, { ...this.state, psuOn: d.psuOn }, this.t, Object.fromEntries(Object.entries(d.plugs).filter(([, k]) => k !== 'STRIP')), { ports: this.ports(), plugs: this.PLUGS, era: this.era, rig: this.L });
    ctx.save();
    // trätavla med ljus överkant; rubriken krymper tills den får plats på alla språk
    const bw = 90 * si + 8, bh = 160 * si + 30, rubrik = $t('DATORNS BAKSIDA');
    ctx.fillStyle = 'rgba(60,22,38,.4)'; ctx.fillRect(x0 - 2, y0 - 22, bw + 2, bh + 4);
    for (const [k, c] of [[4, '#4a2a26'], [2, '#b87a50'], [0, '#4a2a26']]) { ctx.fillStyle = c; ctx.fillRect(x0 - 4 - k, y0 - 26 - k, bw + k * 2, bh + k * 2); }
    ctx.fillStyle = '#dca878'; ctx.fillRect(x0 - 6, y0 - 28, bw + 4, 2);
    let fs = 18; ctx.fillStyle = '#fff8ec'; ctx.textBaseline = 'middle';
    do ctx.font = `${fs}px "Jersey 10", "DotGothic16", monospace`; while (ctx.measureText(rubrik).width > bw - 8 && --fs > 9);
    ctx.fillText(rubrik, x0, y0 - 13);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.rear, x0, y0, 90 * si, 160 * si);
    ctx.restore();
  }

  drawHelp(ctx) {
    const s = this.nextStep(), v = this.view, t = this.t;
    const ring = (x, y, w, h) => { ctx.save(); ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -t * 30; ctx.strokeRect(x - 4, y - 4, w + 8, h + 8); ctx.restore(); };
    const sel = v.selected && v.trayEntries().find((e) => e.key === v.selected);
    const plugId = sel?.plug || (s?.kind === 'plug' ? s.id : null);
    const rearVisible = this.gl ? this.showRear : (!this.compact || this.showRear), deskVisible = this.gl ? !this.showRear : (!this.compact || !this.showRear);
    if (plugId) {
      const plug = this.PLUGS[plugId];
      if (plug.target === 'strip') { if (!deskVisible) return; const [x, y] = this.proj(...this.STRIP); ring(x - 30, y - 12, 60, 24); }
      else if (rearVisible) for (const port of this.ports()) {
        if (port.type !== plug.type || Object.values(this.d.plugs).includes(port.key)) continue;
        if (plugId === 'video' && this.b.placed.gpu && port.owner === 'mb') continue;
        ring(...this.rearRect(port));
      }
    }
    if (!sel && s?.kind === 'switch' && rearVisible) { const SW = this.SWITCH; ring(...this.rearPx(SW.x, SW.y, SW.w, SW.h)); }
    if (!sel && s?.kind === 'power' && deskVisible && !(this.run && !this.run.done)) {
      const [x, y] = this.powerButton();
      ctx.save(); ctx.fillStyle = 'rgba(245,197,66,.45)'; ctx.beginPath(); ctx.arc(x, y, 14 + Math.sin(t * 6) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.font = '20px "VT323", "DotGothic16", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#2a1c1e'; ctx.fillText('⏻', x, y + 6); ctx.restore();
    }
  }
}


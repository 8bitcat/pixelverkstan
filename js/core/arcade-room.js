// Arkadrummet: ett mörkt rum bakom butiken (Datorhuset) med kabinetten i rad längs
// väggen. Allt ljus kommer från maskinerna – marquiserna glöder, skärmarna kör
// attract-läge och varje skåp kastar sin egen färgade ljuspöl på neonmattan.
// Förebild: amerikanska arkadhallar 1978–1999 (docs/KONSOLER.md del 3).
import { drawPerson, makeLook, SHOPKEEPER } from './people.js';
import { Pix, hex, mix, mul, hash, bayer, SMALL, BIG, textW, text, ctxText, css } from './floor-pix.js';
import { cabinetSprite, cabinetScreen, attractFrame, CAB_BOX } from '../shops/dator/art-products.js';
import { $t } from './i18n.js';
import { M, INK, blanda } from './farg.js';

export const AW = 512, AH = 300;
const FLOOR_Y = 150;            // väggens fot
const SLOT_X = (i) => 26 + i * 58;   // åtta skåp i rad
export const ARCADE_MAX = 8;
const WALK_SEQ = [1, 3, 2, 3];

export class ArcadeRoom {
  constructor(canvas, game, hooks) {
    this.canvas = canvas; this.game = game; this.shop = game.shop; this.hooks = hooks;
    this.buf = document.createElement('canvas'); this.RES = 1; this.buf.width = AW; this.buf.height = AH;
    this.ctx = this.buf.getContext('2d');
    this.t = 0; this.kids = []; this.sig = null;
    this.me = { x: 256, y: 250, dir: 'up', walk: 0, moving: false, path: null, act: null };
    this.room = this.paintRoom();
    if (canvas._arcadeOff) canvas._arcadeOff();
    const down = (e) => this.click(e);
    const move = (e) => { canvas.style.cursor = this.cabAt(e) !== null || this.exitAt(e) ? 'pointer' : 'default'; };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
    canvas._arcadeOff = () => { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); };
  }
  get list() { return (this.game.fit?.arcade || []).map((id) => this.shop.part[id]).filter(Boolean); }

  // ---------- statiskt: vägg, matta, inventarier ----------
  paintRoom() {
    const P = new Pix(AW, AH);
    // tegelvägg i plommon, ljusare under neonlisten
    for (let y = 0; y < FLOOR_Y; y++) for (let x = 0; x < AW; x++) {
      const rad = Math.floor(y / 6), xx = x + (rad & 1) * 7, tegel = Math.floor(xx / 14), fog = y % 6 === 5 || xx % 14 === 13;
      let c = blanda(0x5a3064, 0x72407a, hash(tegel, rad, 2));
      if (fog) c = 0x3c1e48; else if (y % 6 === 0) c = blanda(c, 0xffa8c8, 0.14);
      const d = Math.abs(y - 40) + (bayer(x, y) - 0.5) * 10; c = d < 14 ? blanda(c, 0xff78c8, 0.26) : d < 32 ? blanda(c, 0xff78c8, 0.12) : y > 118 ? blanda(c, 0x240c2c, 0.3) : c;
      P.px(x, y, c);
    }
    // tak med balk, spotlights och en neonlist längs hela väggen
    P.rect(0, 0, AW, 9, 0x2c1834); P.hl(0, 8, AW, 0x7a4a80); P.hl(0, 9, AW, 0x1c0e22);
    for (const lx of [40, 150, 260, 370, 470]) { P.rect(lx - 6, 6, 12, 6, 0x40384a); P.hl(lx - 6, 6, 12, 0x94909e); P.hl(lx - 5, 12, 10, 0xffe8a8); }
    P.rect(0, 38, AW, 3, 0x9c2c78); P.hl(0, 39, AW, 0xffb0e0); for (let x = 30; x < AW; x += 60) P.rect(x, 37, 3, 5, 0x40384a);
    // affischer
    [[36, M.turkos, M.gul], [96, M.rod, M.gul], [410, M.bla, M.orange]].forEach(([x, A, B], i) => {
      P.rect(x, 50, 32, 42, M.svart[3]); P.rect(x + 1, 51, 30, 40, A[2]); P.rect(x + 1, 51, 30, 12, A[1]); P.hl(x + 1, 51, 30, A[0]);
      if (i === 0) { P.oval(x + 16, 72, 8, 8, B[1]); P.oval(x + 14, 70, 4, 4, B[0]); P.rect(x + 6, 80, 20, 3, M.vit?.[0] || 0xfff8ec); }
      else if (i === 1) { for (let k = 0; k < 9; k++) P.hl(x + 16 - k, 66 + k, 1 + k * 2, B[k < 3 ? 0 : 1]); P.rect(x + 12, 75, 9, 8, B[2]); }
      else { P.rect(x + 7, 68, 18, 10, B[1]); P.hl(x + 7, 68, 18, B[0]); P.rect(x + 10, 71, 3, 3, INK); P.rect(x + 19, 71, 3, 3, INK); P.rect(x + 5, 78, 4, 5, B[2]); P.rect(x + 23, 78, 4, 5, B[2]); }
      P.rect(x + 5, 86, 22, 2, 0xfff8ec);
    });
    // bröstpanel i trä med mässingslist
    P.rect(0, 124, AW, 26, M.valnot[2]); P.rect(0, 124, AW, 2, M.massing[1]); P.hl(0, 124, AW, M.massing[0]); P.hl(0, 126, AW, M.valnot[4]);
    for (let x = 0; x < AW; x += 12) { P.vl(x, 127, 23, M.valnot[3]); P.vl(x + 1, 127, 23, M.valnot[1]); } P.rect(0, 146, AW, 4, M.valnot[3]); P.hl(0, 146, AW, M.valnot[1]);
    // 90-talsmattan: midnattsblå med stora former i neon, i ett lugnt upprepat mönster
    const neon = [0x3cc8d4, 0xe45cb0, 0xf4cc50, 0x7ccc60, 0xf08c4c];
    for (let y = FLOOR_Y; y < AH; y++) for (let x = 0; x < AW; x++) P.px(x, y, (x + y) % 8 === 0 && (x - y) % 8 === 0 ? 0x4c3c84 : hash(x >> 1, y >> 1, 3) > 0.9 ? 0x342a62 : 0x2c2256);
    for (let r = 0; r * 38 < AH - FLOOR_Y; r++) for (let k = -1; k < 11; k++) {
      const x = k * 52 + (r & 1) * 26 + 8, y = FLOOR_Y + 12 + r * 38, c = neon[(k + r * 2 + 10) % 5], m2 = blanda(c, 0x2c2256, 0.45), typ = (k + r + 9) % 3, put = (a, b, w, h, f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (b + j < AH && a + i >= 0 && a + i < AW) P.px(a + i, b + j, f); };
      if (typ === 0) for (let i = 0; i < 24; i++) put(x + i, y + Math.abs((i % 12) - 6), 1, 3, i % 12 < 6 ? c : m2);
      else if (typ === 1) for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = i * i + j * j; if (d <= 38 && d >= 14) put(x + 12 + i, y + 4 + j, 1, 1, i + j < 0 ? c : m2); }
      else for (let j = 0; j < 9; j++) { put(x + 8, y + j, 1 + j, 1, m2); put(x + 8, y + j, 1, 1, c); if (j === 8) put(x + 8, y + j, 9, 1, c); }
      put(x + 34, y + 14, 3, 3, neon[(k + r + 12) % 5]); put(x + 42, y + 2, 2, 2, neon[(k + r + 13) % 5]);
    }
    P.rect(0, FLOOR_Y, AW, 2, 0x1c0e22); P.dith?.(0, FLOOR_Y + 2, AW, 6, 0x1c0e22, 0.5);
    // växlingsautomaten
    P.skugga?.(17, 138, 13, 3);
    P.block(5, 86, 24, 52, M.rod); P.rect(8, 90, 18, 10, INK); text(P, SMALL, $t('VÄXEL'), 9, 93, 0xf8cc48);
    P.block(8, 103, 18, 10, M.stal); P.rect(11, 106, 8, 2, INK); P.px(23, 107, 0x7cf088); P.rect(8, 117, 18, 12, M.stal[3]); P.rect(10, 120, 14, 8, INK); P.hl(10, 127, 14, M.massing[1]);
    // utgången till butiken, till höger
    P.rect(468, 60, 40, 90, M.tra[3]); P.rect(470, 62, 36, 88, M.tra[1]); P.vl(470, 62, 88, M.tra[0]); P.hl(470, 62, 36, M.tra[0]);
    P.rect(474, 66, 28, 84, M.turkos[2]); P.hl(474, 66, 28, M.turkos[1]); P.vl(474, 66, 84, M.turkos[1]);
    P.rect(479, 71, 18, 24, M.svart[2]); P.rect(480, 72, 16, 22, 0xf8dc98); P.rect(480, 72, 16, 8, 0xfff0c8); P.rect(487, 72, 2, 22, M.turkos[3]);
    P.box(479, 102, 18, 38, M.turkos[3]); P.rect(476, 104, 2, 8, M.massing[1]); P.px(476, 104, M.massing[0]);
    P.rect(464, 44, 48, 13, M.svart[3]); P.box(464, 44, 48, 13, 0x68bc58); P.box(465, 45, 46, 11, 0x2e7844);
    text(P, SMALL, $t('BUTIKEN'), 470, 48, 0xb0f090);
    // neonskylten
    const nt = $t('ARKADRUMMET'), nb = textW(BIG, nt) + 16, nx = Math.round((AW - nb) / 2);
    P.rect(nx, 15, nb, 17, 0x2c1434); P.box(nx, 15, nb, 17, 0xe45cb0); P.box(nx + 1, 16, nb - 2, 15, 0x7c2c68);
    text(P, BIG, nt, nx + 9, 21, 0x7c2c68); text(P, BIG, nt, nx + 8, 20, 0xffc0e8);
    return P.flush();
  }

  // ---------- logik ----------
  refresh() {
    const sig = (this.game.fit?.arcade || []).join(',');
    if (sig === this.sig) return;
    this.sig = sig;
    const n = this.list.length;
    // ungar som hänger vid maskinerna: fler ju fler och hetare skåp
    const want = Math.min(6, Math.round(n * 0.8));
    while (this.kids.length < want) { const i = Math.floor(Math.random() * Math.max(1, n)); this.kids.push({ look: makeLook(), at: i, x: SLOT_X(i) + 20 + (Math.random() - 0.5) * 14, y: FLOOR_Y + 28 + Math.random() * 10, t: Math.random() * 6 }); }
    this.kids = this.kids.slice(0, want).filter((k) => k.at < n);
  }
  update(dt) {
    this.t += dt;
    this.refresh();
    for (const k of this.kids) { k.t += dt; if (Math.random() < dt * 0.05) { k.at = Math.floor(Math.random() * Math.max(1, this.list.length)); k.tx = SLOT_X(k.at) + 20 + (Math.random() - 0.5) * 14; } if (k.tx !== undefined) { const d = k.tx - k.x; if (Math.abs(d) > 1) { k.x += Math.sign(d) * 30 * dt; k.moving = true; k.walk = (k.walk || 0) + dt * 8; } else { k.moving = false; } } }
    const me = this.me;
    if (me.path && me.path.length) {
      const [tx, ty] = me.path[0], dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy), sp = 92 * dt;
      if (d > 0.01) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      if (d <= sp) { me.x = tx; me.y = ty; me.path.shift(); } else { me.x += dx / d * sp; me.y += dy / d * sp; }
      me.moving = true; me.walk += dt * 10;
    } else { me.moving = false; if (me.act) { const fn = me.act; me.act = null; me.dir = 'up'; fn(); } }
  }
  goTo(x, y, fn) { const me = this.me; me.path = [[x, y]]; me.act = fn; }

  // ---------- input ----------
  toLocal(e) { const r = this.canvas.getBoundingClientRect(); return [(e.clientX - r.left - this.offX) / this.scale, (e.clientY - r.top - this.offY) / this.scale]; }
  cabAt(e) {
    const [x, y] = this.toLocal(e), n = this.list.length;
    for (let i = 0; i < n; i++) { const cx = SLOT_X(i); if (x >= cx && x < cx + CAB_BOX.w && y >= FLOOR_Y - CAB_BOX.h + 8 && y <= FLOOR_Y + 10) return i; }
    return null;
  }
  exitAt(e) { const [x, y] = this.toLocal(e); return x >= 468 && x <= 508 && y >= 46 && y <= 160; }
  click(e) {
    const i = this.cabAt(e);
    if (i !== null) { const p = this.list[i]; return this.goTo(SLOT_X(i) + 20, FLOOR_Y + 22, () => this.hooks.onPlay?.(p)); }
    if (this.exitAt(e)) return this.goTo(488, FLOOR_Y + 12, () => this.hooks.onExit?.());
    const [x, y] = this.toLocal(e);
    if (y > FLOOR_Y + 6 && y < AH - 6 && x > 6 && x < AW - 6) this.goTo(x, y, null);
  }

  // ---------- skalning & rendering ----------
  resize() {
    const dpr = window.devicePixelRatio || 1, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.dpr = dpr;
    let sc = Math.max(0.2, Math.min((w - 16) / AW, (h - 16) / AH));
    if (sc >= 2) sc = Math.floor(sc * 2) / 2;
    this.scale = sc; this.offX = Math.round((w - AW * sc) / 2); this.offY = Math.round((h - AH * sc) / 2);
    const res = Math.max(1, Math.min(4, Math.round(sc * dpr)));
    if (res !== this.RES) { this.RES = res; this.buf.width = AW * res; this.buf.height = AH * res; this.ctx = this.buf.getContext('2d'); }
  }
  draw() {
    const ctx = this.ctx, t = this.t, RES = this.RES, list = this.list;
    ctx.setTransform(RES, 0, 0, RES, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.room, 0, 0);
    // takarmaturens flimmer
    const flick = (t % 5) < 0.12 || Math.sin(t * 31) > 0.97;
    if (flick) { ctx.fillStyle = '#6a5a60'; ctx.fillRect(465, 12, 10, 1); }
    // ljuspölar på golvet (adderas, pulserar svagt)
    ctx.globalCompositeOperation = 'lighter';
    list.forEach((p, i) => {
      const cx = SLOT_X(i) + 20, col = hex(p.look.text, 0xf0e030), a = 0.14 + 0.05 * Math.sin(t * 1.3 + i);
      for (let r = 3; r >= 1; r--) { ctx.globalAlpha = a / r; ctx.fillStyle = css(col); ctx.beginPath(); ctx.ellipse(cx, FLOOR_Y + 14, 22 * r, 9 * r, 0, 0, Math.PI * 2); ctx.fill(); }
      // marquisens sken på väggen
      ctx.globalAlpha = 0.18; ctx.fillStyle = css(hex(p.look.marquee, 0xf0e030)); ctx.fillRect(SLOT_X(i) - 6, FLOOR_Y - CAB_BOX.h - 10, CAB_BOX.w + 12, 14);
    });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // skåpen med attract-läge
    const S = [];
    list.forEach((p, i) => {
      const x = SLOT_X(i), y = FLOOR_Y - CAB_BOX.h + 1;
      S.push([FLOOR_Y, () => {
        const img = cabinetSprite(p, RES);
        ctx.drawImage(img, x, y, CAB_BOX.w, CAB_BOX.h);
        const s = cabinetScreen(p);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        attractFrame(ctx, p.attract, (x + s.x) * RES, (y + s.y) * RES, s.w * RES, s.h * RES, t + i * 2.3);
        ctx.restore();
        // staplade mynt på kontrollpanelen (kö)
        if (i % 3 === 1) { ctx.fillStyle = '#d8b24a'; ctx.fillRect(x + 30, y + 47, 3, 1); ctx.fillRect(x + 30, y + 45, 3, 1); ctx.fillStyle = '#8a6a24'; ctx.fillRect(x + 30, y + 46, 3, 1); }
      }]);
    });
    for (const k of this.kids) S.push([k.y, () => drawPerson(ctx, k.x, k.y, k.look, k.moving ? (k.tx > k.x ? 'right' : 'left') : 'up', k.moving ? WALK_SEQ[Math.floor(k.walk || 0) % 4] : (Math.sin(k.t * 2) > 0.6 ? 4 : 0))]);
    const me = this.me, av = this.hooks.avatar?.() || { look: SHOPKEEPER, name: $t('Du') };
    S.push([me.y, () => drawPerson(ctx, me.x, me.y, av.look, me.dir, me.moving ? WALK_SEQ[Math.floor(me.walk) % 4] : 0)]);
    S.sort((a, b) => a[0] - b[0]);
    for (const s of S) s[1]();
    // blått CRT-flimmer på folk nära skärmarna
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.06 + 0.04 * Math.sin(t * 17);
    ctx.fillStyle = '#7ab0ff'; ctx.fillRect(0, FLOOR_Y - 20, AW, 60);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // tom rad: skylt
    if (!list.length) { const s = $t('INGA MASKINER ÄN – KÖP UNDER 🏪 BUTIKEN'); const tw = textW(SMALL, $t('INGA MASKINER AN - KOP UNDER BUTIKEN')); ctx.fillStyle = '#e45cb0'; ctx.fillRect(255 - tw / 2 - 9, 97, tw + 18, 19); ctx.fillStyle = '#2c1434'; ctx.fillRect(255 - tw / 2 - 8, 98, tw + 16, 17); ctxText(ctx, SMALL, $t('INGA MASKINER AN - KOP UNDER BUTIKEN'), Math.round(255 - tw / 2), 104, '#f8cc48'); }
    // ut till skärmen
    const out = this.canvas.getContext('2d');
    out.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    out.fillStyle = '#241030'; out.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    out.imageSmoothingEnabled = false;
    out.drawImage(this.buf, this.offX, this.offY, AW * this.scale, AH * this.scale);
  }
}

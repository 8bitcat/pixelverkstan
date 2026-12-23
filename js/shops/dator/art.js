// Samlar pixelgrafiken + gör ikoner till menyer, lådan och montrarna.
import { Raster } from '../../core/raster.js';
import { VIEW, MAX_K } from './geom.js';
import { drawMat, drawCase, drawBoard } from './art-base.js';
import {
  drawCpu, drawCooler, drawRam, drawStorage, drawGpu, drawPsu, drawFans, drawScrews, drawScrewHoles,
  drawMedia, drawSound, drawFanBox, mediaFront, cpuTop, cpuKind, gpuBox, cardLen, driveDims, psuDims,
} from './art-parts.js';
import { drawCaseStanding, standDims } from './art-case.js';
import { productIcon } from './art-products.js';
import { isProduct } from './products.js';
import { spareIcon } from './konsol-art.js';

export {
  drawMat, drawScrews, drawScrewHoles, drawCaseStanding, standDims,
  drawMedia, drawSound, drawFanBox, mediaFront, cpuTop, cpuKind, gpuBox, cardLen, driveDims, psuDims,
};

// o.at = ankare i världskoordinater (se kommentaren överst i art-parts.js)
export function drawPart(R, part, o) {
  switch (part.cat) {
    case 'case': return drawCase(R, part, o);
    case 'mb': return drawBoard(R, part, o);
    case 'cpu': return drawCpu(R, part, o);
    case 'cooler': return drawCooler(R, part, o);
    case 'ram': return drawRam(R, part, o);
    case 'storage': return drawStorage(R, part, o);
    case 'media': return drawMedia(R, part, o);
    case 'gpu': return drawGpu(R, part, o);
    case 'sound': return drawSound(R, part, o);
    case 'psu': return drawPsu(R, part, o);
    case 'fans': return drawFans(R, part, o);
  }
}

// ---------- Ikoner ----------
const ICONS = new Map();

function makeRaster(scale = 1) {
  const R = new Raster(VIEW.w + 40, VIEW.h + 60);
  R.k = VIEW.k * scale; R.hz = VIEW.hz * scale; R.ox = VIEW.ox + 20; R.oy = VIEW.oy + 40; R.edges = true;
  R.clear();
  return R;
}
function bbox(R) {
  let x0 = R.w, y0 = R.h, x1 = -1, y1 = -1;
  const d = R.data, w = R.w;
  for (let y = 0; y < R.h; y++) for (let x = 0, p = y * w * 4 + 3; x < w; x++, p += 4) {
    if (d[p]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function drawIconPart(R, part, o) {
  if (part.cat === 'case') return drawCaseStanding(R, part, o, [0, 0, 0]);
  if (part.cat === 'ram') return drawRam(R, { ...part, sticks: part.type === 'DIP' ? Math.min(part.sticks || 9, 9) : 1 }, o);
  if (part.cat === 'fans') return drawFans(R, { ...part, count: 1 }, o);
  // grafik- och ljudkort visas med kontaktfingrarna, lagring/media för sig
  return drawPart(R, part, o);
}

// Ritar delen isolerat (RGB tänt som i en butiksmonter) och beskär till W×H.
// Stora ikoner ritas med upp till MAX_K pixlar per enhet (full detalj).
export function iconCanvas(part, W = 64, H = 54) {
  if (isProduct(part)) return productIcon(part, W, H);
  if (part.cat === 'reservdel') return spareIcon(part, W, H);
  const key = part.id + ':' + W + 'x' + H;
  let src = ICONS.get(key);
  if (!src) {
    const o = { ids: {}, id: 0, spin: 0.4, t: 1.2, showroom: true, loose: true, leverClosed: true };
    // mät storleken billigt i låg upplösning
    const q = 0.25, Rq = makeRaster(q);
    drawIconPart(Rq, part, o);
    const bq = bbox(Rq);
    const s = Math.min(MAX_K / VIEW.k, (W - 2) / (bq.w / q), (H - 2) / (bq.h / q)) * 0.98;
    // tät raster precis runt delen i skala s
    const pad = 4 + Math.ceil(2 * s / q);
    const R = new Raster(Math.ceil(bq.w * s / q) + pad * 2, Math.ceil(bq.h * s / q) + pad * 2);
    Object.assign(R, { k: VIEW.k * s, hz: VIEW.hz * s, edges: true, ox: pad - (bq.x - Rq.ox) * s / q, oy: pad - (bq.y - Rq.oy) * s / q });
    R.clear(); drawIconPart(R, part, o); R.kontur(); R.flush();
    const bb = bbox(R);
    const f = Math.min((W - 2) / bb.w, (H - 2) / bb.h);
    const up = f >= 2 ? Math.min(4, Math.floor(f)) : 1;
    const dw = Math.min(W, bb.w * up), dh = Math.min(H, bb.h * up);
    src = document.createElement('canvas'); src.width = W; src.height = H;
    const cx = src.getContext('2d'); cx.imageSmoothingEnabled = f < 1;
    cx.drawImage(R.canvas, bb.x, bb.y, bb.w, bb.h, Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh);
    ICONS.set(key, src);
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

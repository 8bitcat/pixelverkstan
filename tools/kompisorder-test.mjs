// Kompisbeställningar på servern (server/src/kompisar.js, s6), i minnet utan Cloudflare och utan push:
// skicka → kompisens inkorg → ta in → klar → den som skickade ser den klar → hämta. Gränser, fel och utgångna kunder.
// node tools/kompisorder-test.mjs
import { KompisLogik, MAX_ORDER_IN, MAX_ORDER_UT, ORDER_MS } from '../server/src/kompisar.js';

const m = new Map(), kopia = (v) => (v === undefined ? undefined : structuredClone(v));
const lager = {
  async get(k) { return Array.isArray(k) ? new Map(k.filter((x) => m.has(x)).map((x) => [x, kopia(m.get(x))])) : kopia(m.get(k)); },
  async put(k, v) { if (typeof k === 'string') m.set(k, kopia(v)); else for (const [a, b] of Object.entries(k)) m.set(a, kopia(b)); },
  async delete(k) { if (Array.isArray(k)) { for (const x of k) m.delete(x); return; } return m.delete(k); },
};
let nu = Date.UTC(2026, 11, 17, 12);
const L = new KompisLogik(lager, {}, () => nu);
let fel = 0;
const ok = (c, t) => { console.log((c ? 'OK   ' : 'FEL  ') + t); if (!c) fel++; };
const anrop = async (vag, data) => (await L.svara(new Request('https://x' + vag, { method: 'POST', body: JSON.stringify(data) }))).json();
const spelare = async (namn) => { const r = await anrop('/spelare', { namn, sprak: 'sv' }); return { pid: r.pid, hemlig: r.hemlig, kod: r.kod }; };

const a = await spelare('Anna'), b = await spelare('Bosse'), c = await spelare('Cilla');
await anrop('/bjud', { ...a, kod: b.kod });

// inte kompisar → nej
let r = await anrop('/order-skicka', { ...a, kompis: c.pid, tpl: 'gamer', kund: 'Kim', ar: 1999 });
ok(!r.ok && r.fel === 'kompis', `bara till kompisar (${r.fel})`);
r = await anrop('/order-skicka', { ...a, kompis: b.pid, tpl: 'ful mall!', kund: 'Kim', ar: 1999 });
ok(!r.ok && r.fel === 'tpl', `mallen kontrolleras (${r.fel})`);

// skicka → inkorgen
r = await anrop('/order-skicka', { ...a, kompis: b.pid, tpl: 'gamer', kund: 'Kim<script>', ar: 1999 });
ok(r.ok && /^[0-9a-f]{16}$/.test(r.id), `skickad (${r.id})`);
const id = r.id;
let ib = await anrop('/ordrar', b);
ok(ib.in.length === 1 && ib.in[0].fran === 'Anna' && ib.in[0].tpl === 'gamer' && !/[<>]/.test(ib.in[0].kund), `Bosses inkorg: ${JSON.stringify(ib.in)}`);
let ia = await anrop('/ordrar', a);
ok(ia.ute === 1 && !ia.klara.length, `Anna har en ute (${ia.ute})`);

// ta in → syns inte i inkorgen igen; bara mottagaren får ta och klarmarkera
r = await anrop('/order-ta', { ...a, id });
ok(!r.ok, 'den som skickade kan inte ta in sin egen kund');
r = await anrop('/order-ta', { ...b, id });
ib = await anrop('/ordrar', b);
ok(r.ok && !ib.in.length && ib.tagna.includes(id), 'Bosse tog in kunden – inkorgen är tom, kunden står som tagen');
r = await anrop('/order-klar', { ...b, id, stj: 3 });
ia = await anrop('/ordrar', a);
ok(r.ok && ia.klara.length === 1 && ia.klara[0].stj === 3 && ia.klara[0].till === 'Bosse' && ia.ute === 0, `Anna ser den klar: ${JSON.stringify(ia.klara)}`);
r = await anrop('/order-hamta', { ...b, ids: [id] });
ok(r.ok && r.hamtade === 0, 'Bosse kan inte hämta Annas del');
r = await anrop('/order-hamta', { ...a, ids: [id] });
ia = await anrop('/ordrar', a);
ok(r.hamtade === 1 && !ia.klara.length && !m.has('o:' + id), 'Anna hämtade – posten är borta');

// gränser: Bosses inkorg rymmer MAX_ORDER_IN, Anna får ha MAX_ORDER_UT ute
const ids = [];
for (let i = 0; i < MAX_ORDER_IN; i++) ids.push((await anrop('/order-skicka', { ...a, kompis: b.pid, tpl: 'kontor', kund: 'K' + i, ar: 2005 })).id);
r = await anrop('/order-skicka', { ...a, kompis: b.pid, tpl: 'kontor', kund: 'X', ar: 2005 });
ok(!r.ok && r.fel === (MAX_ORDER_IN >= MAX_ORDER_UT ? 'ordermanga' : 'orderfull'), `full efter ${MAX_ORDER_IN} (${r.fel})`);

// utgångna: inte tagna på ORDER_MS → klara med utg, stj 0
nu += ORDER_MS + 1000;
ia = await anrop('/ordrar', a);
ib = await anrop('/ordrar', b);
ok(ia.klara.length === MAX_ORDER_IN && ia.klara.every((o) => o.utg && o.stj === 0) && !ib.in.length, `utgångna efter ${ORDER_MS / 3600000} h: ${ia.klara.length} klara med utg, Bosses inkorg tom`);
await anrop('/order-hamta', { ...a, ids });
ok(!(await anrop('/ordrar', a)).klara.length, 'utgångna hämtade');

// kunden gick (stj 0) och blockerad kompis
r = await anrop('/order-skicka', { ...a, kompis: b.pid, tpl: 'gamer', kund: 'Y', ar: 1999 });
await anrop('/order-ta', { ...b, id: r.id }); await anrop('/order-klar', { ...b, id: r.id, stj: 0 });
ia = await anrop('/ordrar', a);
ok(ia.klara[0]?.stj === 0 && !ia.klara[0].utg, 'kunden gick hos Bosse: klar med 0 stjärnor');
await anrop('/blockera', { ...b, kompis: a.pid });
r = await anrop('/order-skicka', { ...a, kompis: b.pid, tpl: 'gamer', kund: 'Z', ar: 1999 });
ok(!r.ok && r.fel === 'kompis', `blockerad – kan inte skicka (${r.fel})`);

// index.js skickar bara vägarna i KOMPISVAGAR vidare till Kompisar – alla vägar i kompisar.js måste stå där
// (1.1.7: /order-* saknades först, och servern svarade «adress»)
import fs from 'fs';
const idx = fs.readFileSync(new URL('../server/src/index.js', import.meta.url), 'utf8'), kom = fs.readFileSync(new URL('../server/src/kompisar.js', import.meta.url), 'utf8');
const vagar = [...kom.matchAll(/case '(\/[a-z-]+)':/g)].map((x) => x[1]), lista = /KOMPISVAGAR = new Set\(\[([^\]]+)\]/.exec(idx)?.[1] || '';
const saknas = vagar.filter((v) => !lista.includes(`'${v}'`));
ok(vagar.length >= 13 && !saknas.length, `index.js skickar alla ${vagar.length} vägar till Kompisar${saknas.length ? ` – saknas: ${saknas.join(', ')}` : ''}`);

console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);

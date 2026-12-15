// Utmaningarna (1.2, docs/UTMANINGAR.md): spelar varje utmanings startår headless med balans.mjs riktiga spelmotor och
// simulerade spelare, och visar läget år för år – underlaget för målen och tidsgränserna.
//   node tools/utmaning-sim.mjs                 alla startår, vanlig + skicklig, 2 körningar, 6 år framåt
//   node tools/utmaning-sim.mjs 1991 vanlig 3   ett startår, en spelare, 3 körningar
//   node tools/utmaning-sim.mjs --prov          spelar varje utmaning i js/core/utmaning.js och visar stjärnorna per spelare
import { korning, PROFILER } from './balans.mjs';

const args = process.argv.slice(2);
const fmt = (n) => Math.round(n).toLocaleString('sv-SE');

if (args.includes('--prov')) {
  const U = await import('../js/core/utmaning.js');
  const prof = ['slarvig', 'vanlig', 'skicklig'];
  const bara = args.find((a) => /^u\d+$/.test(a));
  console.log('utmaning                 ' + prof.map((p) => p.padEnd(22)).join(''));
  let fel = 0;
  for (const def of U.UTMANINGAR.filter((u) => !bara || u.id === bara)) {
    const rad = [];
    for (const p of prof) {
      const st = [];
      for (let s = 1; s <= 3; s++) {
        let res = null;
        korning(p, s, {
          startYear: def.ar, till: Math.min(2036, def.ar + 15),
          forbered: (game) => { U.forbered(game, def); game.on((t, d) => { if (t === 'utmaning' && !res) res = d; }); },
          stopp: () => !!res,
        });
        st.push(res?.typ === 'klar' ? `${res.stjarnor}:${Math.round(res.t / 60)}` : res ? `x:${Math.round(res.t / 60)}` : '-');
        for (const k of Object.keys(globalThis.localStorage._mem || {})) void k;
      }
      rad.push(st.join(' ').padEnd(22));
    }
    console.log(`${(def.nr + ' ' + def.id).padEnd(25)}${rad.join('')}`);
  }
  process.exit(fel ? 1 : 0);
}

const ar = args.find((a) => /^\d{4}$/.test(a));
const profiler = args.filter((a) => PROFILER[a]);
const n = +(args.find((a) => /^\d$/.test(a)) || 2);
const START = ar ? [+ar] : [1983, 1991, 1999, 2008, 2016, 2021, 2027];
for (const y of START) {
  for (const p of profiler.length ? profiler : ['vanlig', 'skicklig']) {
    const runs = Array.from({ length: n }, (_, i) => korning(p, i + 1, { startYear: y, till: y + 6 }));
    console.log(`\n=== ${y} ${PROFILER[p].namn} (${n} körningar) ===`);
    console.log('  år    min   kassa    intäkt  lokal pers serv  plats');
    const per = {};
    for (const r of runs) for (const a of r.ar) (per[a.y] ||= []).push(a);
    const sn = (xs, k) => xs.reduce((s, a) => s + (a[k] ?? 0), 0) / xs.length;
    for (const [yy, xs] of Object.entries(per)) console.log(`  ${yy} ${sn(xs, 't').toFixed(0).padStart(5)} ${fmt(sn(xs, 'money')).padStart(9)} ${fmt(sn(xs, 'intakt')).padStart(9)}  ${sn(xs, 'lokal').toFixed(1)}  ${sn(xs, 'staff').toFixed(1)} ${sn(xs, 'served').toFixed(0).padStart(4)}  ${sn(xs, 'rank').toFixed(1)}`);
  }
}

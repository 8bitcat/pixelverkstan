// LJUD OCH MUSIK – Computer Store Tycoon. Allt är gjort av vår lokala AI (D:\GamesProjects\ai-ljud: ACE-Step för musiken,
// Stable Audio Open för ljuden, kedjan cst_kedja.sh) och ligger i assets/audio/ som .m4a (AAC, spelar i iOS/Safari).
// assets/audio/manifest.json listar det som finns: { version, musik: { namn: { fil, sek, slinga } }, sfx: { namn: { fil, sek } } }.
// Saknas manifestet eller en fil händer ingenting (inga fel, ingen 404 i konsolen när manifestet är tomt).
//
// MUSIK (musikFor(år, läge) väljer låt; byte sker med korstoning, samma låt startas inte om):
//   e80_butik e80_meny  (–1989, chiptune)        e90_butik e90_meny  (1990–99, 16-bit/FM)
//   e00_butik e00_meny  (2000–09, elektroniskt)  e10_butik e10_meny  (2010–, synthwave/lo-fi)
//   verkstad            (bygg- och reparationsvyn, alla år)
//   nyar                (kort fanfar: nytt år och nya produkter, spelas av nyar() ovanpå musiken som tonas ner en stund)
// LJUD (spela('namn')):
//   klick oppna stang last                    gränssnittet: knapp, dialog öppnas/stängs, låst/nekad
//   kassa mynt dorrklocka nojd sur            betalt, dricks, kund kommer in, nöjd kund, sur kund
//   kund_ja personal_klar                     kunden får beställningen mottagen, teknikern är klar med ett jobb
//     (nöjd/sur/kund_ja/personal_klar är riktiga visslingar, flera varianter i manifestets «filer»: LJUDVAL 16 dec)
//   leverans uppackning                       budbilen tutar (tut-tut) + lådan, packa upp kartongen
//   skruvdragare skruv kortplats kabel        bygget: skruvdragare (00-tal och framåt), skruv i, kort i kortplats, kabel in
//   start post felpip bildror os_start modem  provstart: fläkt + hårddisk, POST-pip, felpip (pip-kod), bildrör, OS-start, modem
//   lodkolv konsol_start konsol_ok            konsolbänken: löda, konsolen startar, konsolen fungerar
//   nyttar belonning                          nivå upp / nytt år (fanfar), belöning/konfetti
//
// SÅ KOPPLAS DET IN (gjort i core/ljudspel.js, anropas från main.js – den här filen rör inget annat):
//   main.js setupGame(), när game finns:  import * as Ljud from './core/ljud.js';
//       Ljud.kopplaTillSpel(game);        // game.on: 'delivery' → leverans, 'unpacked' → uppackning, 'levelup' → nyar()
//                                         //   + rätt epoks musik, 'toast' med "+… kr" → kassa, 'toast' kind 'bad' → last
//       Ljud.kopplaKnappar();             // klick på varje <button>/.btn (delegerat på document)
//       Ljud.musikFor(game.year, 'butik');
//   show('shop') / leaveWorkshop()        → Ljud.musikFor(game.year, 'butik')
//   startsidan / välj sparfil / meny       → Ljud.musikFor(år, 'meny')
//   openBuild(), Laga, konsolbänken        → Ljud.musikFor(game.year, 'verkstad')
//   modal öppnas / stängs                  → Ljud.spela('oppna') / Ljud.spela('stang')
//   floor: kund kommer in genom dörren     → spela('dorrklocka');  betald: stjärnor ≥ 4 → 'nojd', ≤ 2 → 'sur'
//   kund som går (game 'walkout': tröttnade, nekad) → 'sur';  beställningen mottagen → 'kund_ja';  teknikern klar → 'personal_klar'
//   bygget (build-ops.js): kort monterat → 'kortplats', skruva fast → 'skruv' (år ≥ 2000: 'skruvdragare'),
//     kabel ansluten → 'kabel', provstart → 'start' och sedan 'post' (går) eller 'felpip' (fel), skärmen tänds på
//     CRT-år → 'bildror', operativsystemet startar → 'os_start', mallen «internet» ringer upp → 'modem' (28.8-modemet)
//   konsolrep: löda → 'lodkolv', slå på → 'konsol_start', lagad → 'konsol_ok'
//   upplåst/belöning → 'belonning';  låst sak klickad → 'last'
//   Inställningar: Ljud.installningar() → { musik, ljud, miljo, musikVol, ljudVol, miljoVol }; Ljud.sattMusik(på),
//     sattLjud(på), sattMiljo(på), sattMusikVolym(0–1), sattLjudVolym(0–1), sattMiljoVolym(0–1).
//     Sparas i localStorage 'pixelverkstan_ljud'.
// MILJÖLJUD (LJUDVAL 16 dec, Carl: verkstadsmusiken blir «verkstadsljud för mindre saker»): en låt i manifestet med
//   "miljo": true är en inspelad miljöslinga. Den spelar på en egen buss (eget av/på, Ljud.harMiljo() visar knappen),
//   «filer» ger flera slingor att slumpa mellan och "gain" sätter nivån (standard MILJO_GAIN, ≈ −12 dB under effekterna,
//   uppmätt med tools/ljud/mixprov.py). Slingorna läggs in med tools/ljud/aktivera-miljo.mjs.
// iOS: ljudet låses upp vid första tryck/tangent (lasUpp() kan också anropas direkt i en klickhanterare).
// Med musiken på spelar appen som en musikapp (hörs i ljudlöst läge); med musiken av blandas ljuden med annat ljud.

const KEY = 'pixelverkstan_ljud';
const MAPP = 'assets/audio/';
const KORSTONING = 1.6;   // s mellan två låtar
const MAX_MUSIK_I_MINNET = 3;   // avkodade låtar (en 100 s-låt ≈ 35 MB som flyttal)
const MILJO_GAIN = 0.25;        // miljöslingan (−23 LUFS) mot effekterna: alla ≥ 11 dB över (BESLUT.md 16 dec)

export const MUSIK_NAMN = ['e80_butik', 'e80_meny', 'e90_butik', 'e90_meny', 'e00_butik', 'e00_meny', 'e10_butik', 'e10_meny', 'verkstad', 'nyar'];
export const SFX_NAMN = ['klick', 'oppna', 'stang', 'last', 'kassa', 'mynt', 'dorrklocka', 'nojd', 'sur', 'kund_ja', 'personal_klar', 'leverans', 'uppackning',
  'skruvdragare', 'skruv', 'kortplats', 'kabel', 'start', 'post', 'felpip', 'bildror', 'os_start', 'modem', 'lodkolv',
  'konsol_start', 'konsol_ok', 'nyttar', 'belonning'];

// ---------- inställningar ----------
const STD = { musik: true, ljud: true, miljo: true, musikVol: 0.55, ljudVol: 0.8, miljoVol: 1 };
let inst = (() => {
  try { return { ...STD, ...(JSON.parse(localStorage.getItem(KEY) || 'null') || {}) }; } catch { return { ...STD }; }
})();
function sparaInst() { try { localStorage.setItem(KEY, JSON.stringify(inst)); } catch { /* privat läge */ } }
export const installningar = () => ({ ...inst });
export function sattMusik(pa) { inst.musik = !!pa; sparaInst(); volymer(); ljudlage(); if (pa) startaOnskad(); else if (!arMiljo(nu?.namn)) stoppaMusik(0.4); }
export function sattMiljo(pa) { inst.miljo = !!pa; sparaInst(); volymer(); ljudlage(); if (pa) startaOnskad(); else if (arMiljo(nu?.namn)) stoppaMusik(0.4); }
export function sattMiljoVolym(v) { inst.miljoVol = klamp(v); sparaInst(); volymer(); }
export function sattLjud(pa) { inst.ljud = !!pa; sparaInst(); volymer(); }
export function sattMusikVolym(v) { inst.musikVol = klamp(v); sparaInst(); volymer(); }
export function sattLjudVolym(v) { inst.ljudVol = klamp(v); sparaInst(); volymer(); }
const klamp = (v) => Math.max(0, Math.min(1, Number(v) || 0));

// ---------- WebAudio ----------
let ac = null, musikBus = null, sfxBus = null, miljoBus = null, upplast = false;
let manifest = null, manifestP = null;
const sfxBuf = new Map();     // fil → Promise<AudioBuffer|null> (ett ljud kan ha flera filer: manifestets «filer»)
const sfxSenast = new Map();  // namn → senast spelade fil (samma variant spelas inte två gånger i rad)
const musikBuf = new Map();   // namn → Promise<AudioBuffer|null> (högst MAX_MUSIK_I_MINNET)
let nu = null;                // { namn, src, gain }
let onskad = null;            // låten som ska spela (även när musiken är av eller ljudet inte är upplåst än)
let lage = 'butik';
let duckTills = 0;
const senast = new Map();     // namn → tid (samma ljud tätare än 40 ms spelas inte igen)
// de senaste ljuden och låtarna som faktiskt startade (felsökning och tools/ljud-test.mjs)
export const spelat = [];
function logga(namn) { spelat.push(namn); if (spelat.length > 60) spelat.shift(); }

const bas = () => { try { return new URL(MAPP, document.baseURI).href; } catch { return MAPP; } };

export function laddaManifest() {
  if (!manifestP) {
    manifestP = fetch(bas() + 'manifest.json', { cache: 'no-cache' })
      .then((r) => ((r.ok || r.status === 0) ? r.json() : null))   // status 0: Capacitors filserver på iPhone (se avkoda)
      .catch(() => null)
      .then((m) => { manifest = { musik: (m && m.musik) || {}, sfx: (m && m.sfx) || {} }; return manifest; });
  }
  return manifestP;
}
export const finns = (namn) => !!(manifest && (manifest.sfx[namn] || manifest.musik[namn]));
const arMiljo = (namn) => !!(namn && manifest?.musik[namn]?.miljo);
const tillatet = (namn) => (arMiljo(namn) ? inst.miljo : inst.musik);   // miljöslingan har sin egen av/på
// finns det någon miljöslinga i manifestet? (Inställningarna visar då knappen Miljöljud)
export const harMiljo = () => !!manifest && Object.values(manifest.musik).some((e) => e.miljo);

function skapaAc() {
  if (ac) return ac;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try { ac = new AC({ latencyHint: 'interactive' }); } catch { try { ac = new AC(); } catch { ac = null; return null; } }
  musikBus = ac.createGain(); musikBus.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.connect(ac.destination);
  miljoBus = ac.createGain(); miljoBus.connect(ac.destination);
  volymer();
  return ac;
}

function volymer() {
  if (!ac) return;
  const t = ac.currentTime;
  musikBus.gain.setTargetAtTime(inst.musik ? inst.musikVol : 0, t, 0.05);
  sfxBus.gain.setTargetAtTime(inst.ljud ? inst.ljudVol : 0, t, 0.02);
  miljoBus.gain.setTargetAtTime(inst.miljo ? inst.miljoVol : 0, t, 0.05);
}

// iPhone på ljudlöst: med musiken på spelar appen som en musikapp, annars blandas ljuden (Safari 16.4+, annars inget)
function ljudlage() {
  try { const s = navigator.audioSession; if (s) { const typ = inst.musik || (inst.miljo && arMiljo(onskad)) ? 'playback' : 'ambient'; if (s.type !== typ) s.type = typ; } } catch { /* ok */ }
}

// Måste anropas i ett tryck/klick första gången (iOS). Görs automatiskt av lyssnarna nedan.
export function lasUpp() {
  if (!skapaAc()) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  if (!upplast) {
    upplast = true;
    try {   // ett tyst sampel låser upp iOS-ljudet helt
      const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource();
      s.buffer = b; s.connect(ac.destination); s.start(0);
    } catch { /* ok */ }
    ljudlage();
    laddaManifest().then(() => {
      startaOnskad();
      for (const e of Object.values(manifest.sfx)) for (const f of filerFor(e)) hamtaFil(f);   // små filer: avkoda alla i förväg
    });
  }
}

if (typeof window !== 'undefined') {
  const forsta = () => { lasUpp(); for (const e of ['pointerdown', 'touchend', 'keydown']) window.removeEventListener(e, forsta, true); };
  for (const e of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(e, forsta, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {   // appen i bakgrunden: tyst; tillbaka: fortsätt
    if (!ac || !upplast) return;
    if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {});
  });
}

// Capacitors filserver på iPhone (WebViewAssetHandler) svarar ljudfiler utan HTTP-status: fetch() ger status 0 och
// ok = false fast filen kom. Godta därför status 0 och kolla i stället att filen inte är tom (LJUDFIX 16 dec).
function avkoda(url) {
  return fetch(url).then((r) => ((r.ok || r.status === 0) ? r.arrayBuffer() : null)).then((ab) => {
    if (!ab || !ab.byteLength || !ac) return null;
    return new Promise((ok) => {   // äldre Safari har bara callback-formen
      try { const p = ac.decodeAudioData(ab, ok, () => ok(null)); if (p && p.catch) p.catch(() => ok(null)); } catch { ok(null); }
    });
  }).catch(() => null);
}
const filerFor = (e) => (Array.isArray(e.filer) && e.filer.length ? e.filer : [e.fil]);
const filFor = (e) => (Array.isArray(e.filer) ? e.filer[Math.floor(Math.random() * e.filer.length)] : e.fil);

function hamtaFil(fil) {
  if (!sfxBuf.has(fil)) sfxBuf.set(fil, avkoda(bas() + fil));
  return sfxBuf.get(fil);
}
// en slumpad variant av ljudet varje gång (inte samma som förra gången när det finns flera)
function hamtaSfx(namn) {
  const e = manifest && manifest.sfx[namn];
  if (!e) return Promise.resolve(null);
  const filer = filerFor(e), forra = sfxSenast.get(namn);
  const val = filer.length > 1 ? filer.filter((f) => f !== forra) : filer;
  const fil = val[Math.floor(Math.random() * val.length)];
  sfxSenast.set(namn, fil);
  return hamtaFil(fil);
}
function hamtaMusik(namn) {
  if (!musikBuf.has(namn)) {
    const e = manifest && manifest.musik[namn];
    musikBuf.set(namn, e ? avkoda(bas() + filFor(e)) : Promise.resolve(null));   // «filer»: en slumpad slinga
    for (const k of musikBuf.keys()) {   // släpp gamla låtar (inte den som spelar eller den som är önskad)
      if (musikBuf.size <= MAX_MUSIK_I_MINNET) break;
      if (k !== namn && k !== nu?.namn && k !== onskad) musikBuf.delete(k);
    }
  }
  return musikBuf.get(namn);
}

// ---------- ljudeffekter ----------
// spela('klick'), spela('kassa', { vol: 0.7, fart: 1.05 }). Tyst om ljudet är av, ej upplåst eller filen saknas.
export function spela(namn, { vol = 1, fart = 1 } = {}) {
  if (!inst.ljud || !upplast || !ac || !manifest || !manifest.sfx[namn]) return;
  const t = performance.now();
  if (t - (senast.get(namn) || 0) < 40) return;
  senast.set(namn, t);
  hamtaSfx(namn).then((buf) => {
    if (!buf || !inst.ljud) return;
    try {
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = buf; s.playbackRate.value = fart; g.gain.value = vol;
      s.connect(g).connect(sfxBus); s.start();
      logga(namn);
    } catch { /* ok */ }
  });
}

// ---------- musik ----------
export const epokFor = (ar) => (ar < 1990 ? 'e80' : ar < 2000 ? 'e90' : ar < 2010 ? 'e00' : 'e10');
const EPOKER = ['e80', 'e90', 'e00', 'e10'];

// låten för år + läge; saknas den tas närmaste som finns (andra läget i samma epok, sedan grannepoker)
function latFor(ar, l) {
  if (l === 'verkstad') return 'verkstad';
  const ep = epokFor(ar), typ = l === 'meny' ? 'meny' : 'butik', annan = typ === 'meny' ? 'butik' : 'meny';
  const kand = [`${ep}_${typ}`, `${ep}_${annan}`];
  const i = EPOKER.indexOf(ep);
  for (let d = 1; d < EPOKER.length; d++) for (const j of [i - d, i + d]) if (EPOKER[j]) kand.push(`${EPOKER[j]}_${typ}`);
  if (!manifest) return kand[0];
  return kand.find((n) => manifest.musik[n]) || Object.keys(manifest.musik).find((n) => n !== 'nyar' && n !== 'verkstad') || null;
}

// musikFor(game.year, 'butik' | 'meny' | 'verkstad')
export function musikFor(ar, l = 'butik') {
  lage = l;
  laddaManifest().then(() => {
    let namn = latFor(ar, l);
    if (l === 'verkstad' && !manifest.musik.verkstad) namn = latFor(ar, 'butik');   // ingen verkstadslåt än
    onskad = namn;
    startaOnskad();
  });
}
export const aktuelltLage = () => lage;
// felsökning: vad spelar och vad finns
export const status = () => ({ upplast, ac: ac ? ac.state : null, spelar: nu ? nu.namn : null, onskad, lage,
  musik: manifest ? Object.keys(manifest.musik).length : null, sfx: manifest ? Object.keys(manifest.sfx).length : null });

function startaOnskad() {
  if (!onskad || !upplast || !ac || !manifest) return;
  // t.ex. musiken av: butikslåten tystnar, men verkstadens miljöljud kan ändå spela (och tvärtom)
  if (!tillatet(onskad)) { if (nu && nu.namn !== onskad) stoppaMusik(KORSTONING); return; }
  if (nu && nu.namn === onskad) return;
  const namn = onskad;
  hamtaMusik(namn).then((buf) => {
    if (!buf || onskad !== namn || !tillatet(namn) || (nu && nu.namn === namn)) return;
    const e = manifest.musik[namn] || {};
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    const topp = e.miljo ? (Number(e.gain) || MILJO_GAIN) : 1, lag = topp * 0.25;
    s.buffer = buf; s.loop = e.slinga !== false;
    g.gain.setValueAtTime(0.0001, t);
    const duck = t + KORSTONING < duckTills;   // jingeln spelar: börja nertonad, upp när den är slut
    g.gain.exponentialRampToValueAtTime(duck ? lag : topp, t + KORSTONING);
    if (duck) { g.gain.setValueAtTime(lag, duckTills); g.gain.exponentialRampToValueAtTime(topp, duckTills + 1); }
    s.connect(g).connect(e.miljo ? miljoBus : musikBus);
    // en miljöslinga börjar på ett slumpat ställe, så att verkstaden inte låter likadant varje gång
    s.start(0, e.miljo ? Math.random() * buf.duration * 0.9 : 0);
    stoppaMusik(KORSTONING);
    nu = { namn, src: s, gain: g, topp };
    logga('♪' + namn);
  });
}

export function stoppaMusik(tona = 0.8) {
  if (!nu || !ac) { nu = null; return; }
  const { src, gain } = nu, t = ac.currentTime;
  try {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + tona);
    src.stop(t + tona + 0.05);
  } catch { /* ok */ }
  nu = null;
}

// Nyår/nya produkter: jingeln ovanpå musiken, som tonas ner under tiden. Utan jingelfil: ljudet 'nyttar'.
export function nyar() {
  if (!upplast || !ac || !manifest) return;
  if (!manifest.musik.nyar || (!inst.musik && !inst.ljud)) { spela('nyttar'); return; }
  hamtaMusik('nyar').then((buf) => {
    if (!buf) { spela('nyttar'); return; }
    const t = ac.currentTime, lang = buf.duration;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf;
    s.connect(g).connect(inst.musik ? musikBus : sfxBus);   // musiken av men ljudet på: jingeln som ett ljud
    s.start();
    logga('♪nyar') /* i18n-ok */;
    duckTills = t + lang;
    if (nu) {
      const gg = nu.gain.gain;
      gg.cancelScheduledValues(t); gg.setValueAtTime(Math.max(gg.value, 0.0001), t);
      const topp = nu.topp || 1;
      gg.exponentialRampToValueAtTime(topp * 0.25, t + 0.4);
      gg.setValueAtTime(topp * 0.25, t + Math.max(0.5, lang - 1.2));
      gg.exponentialRampToValueAtTime(topp, t + lang + 1.0);
    }
  });
}

// ---------- inkoppling ----------
// Spelets händelser → ljud. aret: funktion som ger spelåret (standard game.year).
export function kopplaTillSpel(game, { aret = () => game.year } = {}) {
  laddaManifest();
  let utgang = -1e9;
  game.on((typ, data) => {
    if (typ === 'walkout') { utgang = performance.now(); spela('sur'); }   // kunden går: vissling nedåt (inte «nej»-pipet)
    else if (typ === 'delivery') spela('leverans');
    else if (typ === 'unpacked') spela('uppackning');
    else if (typ === 'levelup') {   // nytt år (game.pay: året steg) – fanfar, sedan nya epokens musik om den bytts
      nyar();
      if (lage !== 'verkstad') setTimeout(() => musikFor(aret(), lage), 1500);
    } else if (typ === 'toast' && data) {
      if (data.kind === 'bad') { if (performance.now() - utgang > 80) spela('last'); }   // en kund som gick har redan visslat surt
      else if (/^\+\s?\d/.test(data.text || '')) spela('kassa');   // "+1 200 kr" när kunden betalar (game.pay)
    }
  });
}

// Klickljud på alla knappar (delegerat, en lyssnare). Knappar med data-tyst får inget ljud.
let knapparKopplade = false;
export function kopplaKnappar(rot = document) {
  if (knapparKopplade) return;
  knapparKopplade = true;
  rot.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('button, .btn, [role="button"]');
    if (!b || b.disabled || b.hasAttribute('data-tyst')) return;
    // en låst sak (startår, lokal, hylla som inte går att köpa än) låter «nej»
    if (b.closest('[data-locked], .year-locked, .locked, .closed')) spela('last');
    else spela('klick', { fart: 0.97 + Math.random() * 0.06 });
  }, { capture: true, passive: true });
}

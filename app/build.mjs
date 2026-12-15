// Bygger app/www/ – spelet som det ligger i iOS-appen Computer Store Tycoon (Capacitor):
//   - bara Datorbutiken i 2D: js/3d/, assets/3d/ och Hamburgerbaren (js/shops/restaurang/) följer inte med, och
//     registret js/shops/index.js skrivs om i KOPIAN så att bara datorbutiken finns kvar (källan är orörd)
//   - index.html: allt mellan <!-- webb --> och <!-- /webb --> stryks (Google Fonts, three.js-importmappen, 3D-canvasen
//     och 3D-kontrollerna); typsnitten VT323 och Jersey 10 ligger lokalt (app/vendor/fonts → www/fonts);
//     window.PV_APPLAGE = 'app' skrivs före spelets skript (js/core/applage.js)
//   - inga externa adresser får finnas kvar utom vitlistan nedan – bygget stoppar annars
//   - andras varumärken som inskickskoll varnar för (APPLE-FEL 2.3.10: Nintendo, PlayStation, Mario …) byts i KOPIAN
//     mot spelets egna parodinamn, i alla filer på en gång (docs/SPRAK-1.2.md)
// Webbversionen (GitHub Pages, gren main) påverkas inte: den läser repot direkt.
//   node app/build.mjs          (körs av "npm run build" / "npm run sync" i app/ och i codemagic.yaml)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKEN, SERIER, TITLAR, GENERISKA } from '../js/shops/dator/parodi.js';
const PARODI = [...MARKEN, ...SERIER, ...TITLAR, ...(Array.isArray(GENERISKA) ? GENERISKA : [])];

const APP = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(APP, '..');
const WWW = path.join(APP, 'www');
const FONTS = path.join(APP, 'vendor', 'fonts');

// det som bara behövs på webben (relativt repots rot)
// net.js (MQTT via jsdelivr) behövs inte: appen kör samarbetsläget via reläet (core/transport.js)
const BARA_WEBB = ['js/3d', 'js/shops/restaurang', 'js/core/net.js'];
const fel = [], varningar = [];
// raden börjar med en kommentar (// … eller ett /* … */-block) före träffen
const kommentar = (t, i) => /^\s*(\/\/|\*|\/\*)/.test(t.slice(t.lastIndexOf('\n', i) + 1, i)) || /\/\/[^'"`]*$/.test(t.slice(t.lastIndexOf('\n', i) + 1, i));

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
for (const rel of ['index.html', 'css', 'js']) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) throw new Error(`saknas i spelet: ${rel}`);
  fs.cpSync(src, path.join(WWW, rel), {
    recursive: true,
    filter: (p) => { const r = path.relative(ROOT, p).split(path.sep).join('/'); return !BARA_WEBB.some((b) => r === b || r.startsWith(b + '/')); },
  });
}
for (const b of BARA_WEBB) if (fs.existsSync(path.join(WWW, b))) throw new Error(`${b} kom med i appen`);
// typsnitten lokalt
fs.cpSync(FONTS, path.join(WWW, 'fonts'), { recursive: true });
// appens bilder: loggan på startskärmen och ikonerna i 🎮 Fler spel (core/ui-app.js, core/flerspel.js)
// och ljuden (core/ljud.js läser assets/audio/manifest.json – utan mappen blir det en 404 i konsolen)
// assets/fonts: DotGothic16 för japanskan (css/style.css)
for (const rel of ['assets/app', 'assets/flerspel', 'assets/audio', 'assets/fonts']) {
  if (!fs.existsSync(path.join(ROOT, rel))) throw new Error(`saknas i spelet: ${rel}`);
  fs.cpSync(path.join(ROOT, rel), path.join(WWW, rel), { recursive: true });
}

// ---------- registret över verksamheter: bara Datorbutiken
const regFil = path.join(WWW, 'js', 'shops', 'index.js');
let reg = fs.readFileSync(regFil, 'utf8');
reg = reg.split(/\r?\n/).filter((rad) => !/restaurang|bilverkstad/.test(rad)).join('\n');
if (/restaurang|bilverkstad/.test(reg) || !/id: 'dator'/.test(reg) || !/import dator from/.test(reg)) {
  throw new Error('js/shops/index.js: kunde inte skriva om registret till bara Datorbutiken – uppdatera app/build.mjs');
}
fs.writeFileSync(regFil, '// app/build.mjs: appen Computer Store Tycoon har bara Datorbutiken\n' + reg);
// ingen annan fil får ladda det som togs bort
(function gå(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { gå(p); continue; }
    if (!/\.js$/.test(e.name)) continue;
    const t = fs.readFileSync(p, 'utf8');
    for (const m of t.matchAll(/(?:from\s+|import\s*\(\s*)['"`]([^'"`]+)['"`]/g)) {
      const mal = m[1];
      if (kommentar(t, m.index)) continue;
      if (!mal.startsWith('.')) { if (!/^three/.test(mal) || !p.includes(`${path.sep}3d${path.sep}`)) fel.push(`${path.relative(WWW, p)}: importerar «${mal}» utifrån`); continue; }
      if (mal.includes('${')) continue;   // dynamisk sökväg (delarna laddas per kategori)
      const abs = path.resolve(path.dirname(p), mal);
      if (fs.existsSync(abs)) continue;
      const relRot = path.relative(WWW, abs).split(path.sep).join('/');
      // 3D-läget laddas bara när man slår på det (main.js enable3D), och det går inte i appen
      if (relRot === 'js/core/net.js') { varningar.push(`${path.relative(WWW, p).split(path.sep).join('/')}: ${mal} finns inte i appen (bara webbens MQTT-reserv)`); continue; }
      if (relRot.startsWith('js/3d/')) { varningar.push(`${path.relative(WWW, p).split(path.sep).join('/')}: ${mal} finns inte i appen (3D-läget är avstängt där)`); continue; }
      fel.push(`${path.relative(WWW, p)}: importerar ${mal}, som inte finns i appen`);
    }
  }
})(path.join(WWW, 'js'));

// ---------- index.html
const idx = path.join(WWW, 'index.html');
let html = fs.readFileSync(idx, 'utf8');
html = html.replace(/[ \t]*<!-- webb -->[\s\S]*?<!-- \/webb -->[ \t]*\r?\n?/g, '');
for (const [vad, re] of [['Google Fonts', /fonts\.(googleapis|gstatic)\.com/], ['three.js-importmappen', /importmap/], ['3D-canvasen', /id="floor3d"/], ['3D-kontrollerna', /id="hud3d"/]]) {
  if (re.test(html)) fel.push(`index.html: ${vad} kom med i appen – lägg raden i ett <!-- webb -->-block`);
}
// webbläsarikonen (svg-data med w3.org-namnrymd) behövs inte i appen
html = html.replace(/^[ \t]*<link rel="icon".*\r?\n/m, '');
// typsnitten lokalt + 3D-knappen dold (main.js stänger av 3D-läget när applaget är satt)
html = html.replace('<link rel="stylesheet" href="css/style.css">', `<link rel="stylesheet" href="fonts/fonts.css">
  <link rel="stylesheet" href="css/style.css">
  <style>/* appen: inget 3D-läge */ [data-h="view3d"], [data-q="view3d"] { display: none !important; }</style>`);
if (!html.includes('fonts/fonts.css')) fel.push('index.html: hittade inte css/style.css-raden för typsnitten');
html = html.replace('<title>Pixelverkstan</title>', '<title>Computer Store Tycoon</title>');
const mainRad = /<script src="js\/stats8\.js"><\/script>|<script type="module" src="js\/main\.js"><\/script>/;
html = html.replace(mainRad, (m) => `<script>window.PV_APPLAGE = 'app';</script>\n  ${m}`);
if (!html.includes("window.PV_APPLAGE = 'app'")) fel.push('index.html: hittade inte main.js-raden för applaget');
if (!html.includes('js/stats8.js')) fel.push('index.html: js/stats8.js laddas inte (statistiken)');
if (!html.includes('js/flerspel8.js')) fel.push('index.html: js/flerspel8.js laddas inte (Fler spel och delningen)');
fs.writeFileSync(idx, html);

// ---------- andras varumärken (APPLE-FEL 2.3.10)
// Spelet visar redan parodinamnen i appen (shops/dator/parodi.js körs när spelet går), men de riktiga namnen stod kvar i
// filerna, och inskickskoll varnar för dem. Här byts de i hela kopian: kod, data, ordböcker och kommentarer. Samma ord byts
// på samma sätt överallt, så att en nyckel i koden och samma nyckel i ordboken fortfarande är lika. Bytet skiljer på stora och
// små bokstäver: id:n och logikens nycklar är gemener ('k-playstation', 'nintendo') och lämnas orörda. Ingen logik jämför
// med märkesnamnen med stor bokstav (kontrollerat 2026-12-14). Parodinamnen är desamma som spelet visar, så det spelaren ser
// ändras inte. Webben (källan) behåller de riktiga namnen.
// Orden är inskickskolls lista (mobilfabriken/ios-linux/inskickskoll.py, MARKEN). Parodin hämtas ur parodi.js.
const SKANNAS = ['PlayStation', 'Xbox', 'Nintendo', 'Game Boy', 'GameBoy', 'GameCube', 'Sega', 'Dreamcast', 'Google Play', 'Fortnite',
  'Victory Royale', 'VICTORY ROYALE', 'Minecraft', 'Roblox', 'Pokémon', 'Pokemon', 'Steam Deck', 'Switch OLED', 'Grinch', 'Disney',
  'Marvel', 'Mario', 'Zelda', 'Sonic'];
const EGNA = { 'GameBoy': 'GameBoi', 'Google Play': 'Gogle Play', 'Victory Royale': 'Victory Royal', 'VICTORY ROYALE': 'VICTORY ROYAL', 'Roblox': 'Roblax', 'Switch OLED': 'Swich OLED', 'Grinch': 'Grynch', 'Disney': 'Disnej' };
const BYT = new Map(SKANNAS.map((m) => [m, PARODI.find(([r]) => r === m)?.[1] ?? EGNA[m]]));
for (const [m, ny] of BYT) if (!ny || ny === m) throw new Error(`app/build.mjs: inget parodinamn för «${m}» – lägg till i shops/dator/parodi.js eller EGNA`);
const MARK_RE = new RegExp(`(?<![A-Za-zÅÄÖåäö])(${[...BYT.keys()].sort((a, b) => b.length - a.length).map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
const BIBLIOTEK = /capacitor|native-bridge|cordova|node_modules|\.min\.js$|vendor|polyfill/i;   // samma undantag som inskickskoll
let markenBytta = 0, markenFiler = 0;
(function gå(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { gå(p); continue; }
    if (!/\.(js|mjs|html|json)$/.test(e.name) || BIBLIOTEK.test(p)) continue;
    const t = fs.readFileSync(p, 'utf8');
    let n = 0;
    const u = t.replace(MARK_RE, (m) => { n++; return BYT.get(m); });
    if (n) { fs.writeFileSync(p, u); markenBytta += n; markenFiler++; }
  }
})(WWW);
// ingen träff får finnas kvar (samma ord som inskickskoll letar efter)
const KVAR_RE = /PlayStation|Xbox|Nintendo|Game ?Boy|GameCube|Sega |Dreamcast|Google Play|Fortnite|Victory Royale|VICTORY ROYALE|Minecraft|Roblox|Pok[eé]mon|Steam Deck|Switch OLED|Grinch|Disney|Marvel|Mario|Zelda|Sonic the/;
(function gå(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { gå(p); continue; }
    if (!/\.(js|mjs|html|json)$/.test(e.name) || BIBLIOTEK.test(p)) continue;
    const m = fs.readFileSync(p, 'utf8').match(KVAR_RE);
    if (m) fel.push(`${path.relative(WWW, p)}: «${m[0]}» står kvar efter märkesbytet`);
  }
})(WWW);

// ---------- externa adresser
// Inget i appen får hämta något utifrån utom: länkar till App Store (öppnas i App Store-appen), vår egen server för
// kompisar och samarbetsläget (pixelverkstan.8bitcat.io), den anonyma statistiken (js/stats8.js → stats.8bitcat.io),
// listan i 🎮 Fler spel (js/flerspel8.js → appar.8bitcat.io, ikonerna från Apples mzstatic)
// och självuppdateringen (js/core/appuppdatering.js: version.json på Pages + paketet på GitHub-releasen).
const VITLISTA = ['https://apps.apple.com/', 'https://appar.8bitcat.io', 'https://pixelverkstan.8bitcat.io', 'wss://pixelverkstan.8bitcat.io', 'https://stats.8bitcat.io/', 'https://8bitcat.github.io/pixelverkstan/'];
const OTA = ['https://api.github.com/repos/8bitcat/pixelverkstan/', 'https://github.com/8bitcat/pixelverkstan/releases/'];
// net.js laddar MQTT från jsdelivr för samarbetsläget – byts mot reläet på pixelverkstan.8bitcat.io (etapp 6, APP-PLAN.md)
const VARNA_BARA = [];
(function gå(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { gå(p); continue; }
    if (!/\.(js|mjs|css|html)$/.test(e.name)) continue;
    const rel = path.relative(WWW, p).split(path.sep).join('/');
    const t = fs.readFileSync(p, 'utf8');
    for (const m of t.matchAll(/\b(?:https?|wss?):\/\/[^\s'"`)<>\\]+/g)) {
      if (kommentar(t, m.index)) continue;
      const u = m[0];
      if (VITLISTA.some((v) => u.startsWith(v))) continue;
      if (rel === 'js/core/appuppdatering.js' && OTA.some((v) => u.startsWith(v))) continue;
      if (VARNA_BARA.includes(rel)) { varningar.push(`${rel}: ${u} (byts mot reläet på pixelverkstan.8bitcat.io)`); continue; }
      fel.push(`${rel}: ${u}`);
    }
  }
})(WWW);

for (const v of varningar) console.warn('VARNING ' + v);
if (fel.length) throw new Error('app/www går inte att bygga:\n  ' + fel.join('\n  '));

const antal = (function räkna(dir) { let k = 0; for (const e of fs.readdirSync(dir, { withFileTypes: true })) k += e.isDirectory() ? räkna(path.join(dir, e.name)) : 1; return k; })(WWW);
const ver = fs.readFileSync(path.join(ROOT, 'js', 'version.js'), 'utf8').match(/VERSION = '([^']+)'/)?.[1];
console.log(`app/www: Computer Store Tycoon v${ver} – Datorbutiken i 2D, ${antal} filer, typsnitten lokalt, ${markenBytta} märkesnamn bytta i ${markenFiler} filer, ${varningar.length} varningar`);

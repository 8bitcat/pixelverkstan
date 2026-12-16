// Lägger in verkstadens miljöslingor i spelet (LJUDVAL 16 dec). KÖRS FÖRST NÄR CARL HAR TRYCKT OK på slingorna
// på ljudsidan (App Store-läget 16 dec: «BARA slingor Carl tryckt OK på får släppas»). Fram till dess spelar verkstaden
// den gamla musiken (assets/audio/musik/verkstad.m4a).
//
//   node tools/ljud/aktivera-miljo.mjs smaverkstad-1 smaverkstad-2     kopiera de godkända slingorna och skriv manifestet
//   node tools/ljud/aktivera-miljo.mjs --visa                          visa vad som finns i biblioteket, ändra inget
//
// Slingorna hämtas ur det delade biblioteket D:\GamesProjects\miljoljud\inspelat (källor: KALLOR-verkstad.md) och
// läggs i assets/audio/miljo/. Manifestets «verkstad» blir { filer, miljo: true, gain: 0.25 }: ljud.js spelar den på
// miljöbussen (knappen Miljöljud i Inställningarna) och slumpar slinga och startpunkt. Den gamla verkstadslåten tas bort.
// Efteråt: node tools/ljud-test.mjs <url> och node tools/app-test.mjs, commit, självuppdatering (HANDOVER.md).
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BIB = 'D:/GamesProjects/miljoljud/inspelat';
const LJUD = path.join(ROT, 'assets', 'audio');
const GAIN = 0.25;   // BESLUT.md 16 dec: alla effekter ≥ 11 dB över slingan (tools/ljud/mixprov.py)
const args = process.argv.slice(2);

if (args.includes('--visa') || !args.length) {
  for (const f of fs.readdirSync(BIB).filter((f) => /^smaverkstad-\d+\.m4a$/.test(f))) console.log(`${BIB}/${f}`);
  console.log('\nAnge de slingor Carl godkänt, t.ex.: node tools/ljud/aktivera-miljo.mjs smaverkstad-1 smaverkstad-2');
  process.exit(0);
}
const sek = (f) => Math.round(parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()) * 100) / 100;
fs.mkdirSync(path.join(LJUD, 'miljo'), { recursive: true });
const filer = [];
let langst = 0;
for (const namn of args) {
  const kalla = path.join(BIB, `${namn}.m4a`);
  if (!fs.existsSync(kalla)) throw new Error(`finns inte: ${kalla}`);
  fs.copyFileSync(kalla, path.join(LJUD, 'miljo', `${namn}.m4a`));
  filer.push(`miljo/${namn}.m4a`);
  langst = Math.max(langst, sek(kalla));
  console.log(`kopierad: ${namn}.m4a (${sek(kalla)} s)`);
}
const mp = path.join(LJUD, 'manifest.json');
const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
m.musik.verkstad = { fil: filer[0], filer, sek: langst, slinga: true, miljo: true, gain: GAIN };
fs.writeFileSync(mp, JSON.stringify(m, null, 1) + '\n');
const gammal = path.join(LJUD, 'musik', 'verkstad.m4a');
if (fs.existsSync(gammal)) { fs.rmSync(gammal); console.log('borttagen: musik/verkstad.m4a (den gamla verkstadslåten)'); }
console.log(`manifestet: verkstad = ${JSON.stringify(m.musik.verkstad)}`);

// Årtiondenas kapitel (Carl 2026-12-13: «tydliga progressioner så man arbetar sig igenom flera årtionden»).
// Sex kapitel, ett per årtionde (30-talet kom med Framtiden i 1.1), med sex tidstypiska mål vardera. Varje mål ger en belöning, och ett helt
// kapitel ger en stor belöning och en pokal som ställs på fönsterbrädan i skyltfönstret (floor-scene.js).
// Logiken ligger i core/artionden.js. Målen är data som både spelet och tools/artionden.mjs förstår:
//   typ 'bygg'      n färdiga kundbyggen (tpl = ordermall, del = en del i bygget som ska matcha alla nycklar)
//   typ 'salj'      n sålda produkter över disk (product = id, cat, computer)
//   typ 'laga'      n lagade datorer (dator: true) eller konsoler (console = konsolform, fault = felets id)
//   typ 'lokal'     lokalen minst n · typ 'forbi' gå om konkurrenten rival i staden
//   typ 'storst'    störst i staden · typ 'filialer' minst n filialer · typ 'robot' en robotkollega anställd
// Bara det som händer medan kapitlet pågår räknas (från–till). Lägen (lokal, konkurrent, filialer) räknas när
// kapitlet pågår, även om man nådde dem tidigare.
import { $t } from '../../core/i18n.js';
export const KAPITEL = [
  {
    id: '80', name: $t('80-talet'), title: $t('PC-klonernas tid'), from: 1983, to: 1989, color: 0xc9323a, ikon: '📼',
    intro: $t('Disketter, grön skärm och de första hemdatorerna. Bygg upp butiken från källaren.'),
    mal: [
      { id: '80-klon', ikon: '🖥️', text: $t('Bygg 5 datorer åt kunder'), typ: 'bygg', n: 5 },
      { id: '80-hem', ikon: '🕹️', text: $t('Sälj 3 hemdatorer (Commodore eller Amiga)'), typ: 'salj', n: 3, computer: true },
      { id: '80-nes', ikon: '🎮', text: $t('Laga en NES på konsolbänken'), typ: 'laga', n: 1, console: 'nes' },
      { id: '80-386', ikon: '⚡', text: $t('Bygg en dator med en 386:a'), typ: 'bygg', n: 1, del: { cat: 'cpu', socket: 'S386' } },
      { id: '80-gatu', ikon: '🧹', text: $t('Flytta upp till Gatuplan'), typ: 'lokal', n: 2 },
      { id: '80-datahornan', ikon: '🏁', text: $t('Gå om Datahörnan i staden'), typ: 'forbi', rival: 'datahornan' },
    ],
  },
  {
    id: '90', name: $t('90-talet'), title: $t('Multimedia och DOOM'), from: 1990, to: 1999, color: 0x3a78d8, ikon: '💿',
    intro: $t('CD-ROM, Windows 95 och de första 3D-korten. Nu kommer kedjorna till stan.'),
    mal: [
      { id: '90-pentium', ikon: '💿', text: $t('Bygg en Pentium med CD-ROM'), typ: 'bygg', n: 1, del: [{ cat: 'cpu', name: 'Pentium' }, { cat: 'media', kind: 'cdrom' }] },   // i18n-ok
      { id: '90-win95', ikon: '🪟', text: $t('Bygg 3 Windows 95-datorer'), typ: 'bygg', n: 3, tpl: 'win95' },
      { id: '90-doom', ikon: '👹', text: $t('Bygg en DOOM-dator'), typ: 'bygg', n: 1, tpl: 'doom' },
      { id: '90-kvarter', ikon: '🏗️', text: $t('Flytta till Kvartersbutiken'), typ: 'lokal', n: 3 },
      { id: '90-elektro', ikon: '🏁', text: $t('Gå om ElektroCity'), typ: 'forbi', rival: 'elektrocity' },
      { id: '90-ps', ikon: '🎮', text: $t('Sälj 5 PlayStation'), typ: 'salj', n: 5, product: 'k-playstation' },
    ],
  },
  {
    id: '00', name: $t('00-talet'), title: $t('Internet och Crysis'), from: 2000, to: 2009, color: 0x45b964, ikon: '🌐',
    intro: $t('Bredband, Counter-Strike och färdiga datorer i varuhusen. Hänger butiken med?'),
    mal: [
      { id: '00-fardig', ikon: '📦', text: $t('Sälj 8 färdigbyggda datorer'), typ: 'salj', n: 8, cat: 'fardig' },   // 20 hann ingen (tools/balans.mjs: ~10 på ett årtionde)
      { id: '00-cs', ikon: '🔫', text: $t('Bygg 3 Counter-Strike-datorer'), typ: 'bygg', n: 3, tpl: 'cs' },
      { id: '00-crysis', ikon: '🌴', text: $t('Bygg en dator som klarar Crysis'), typ: 'bygg', n: 1, tpl: 'crysis' },
      { id: '00-rrod', ikon: '🔴', text: $t('Laga 3 Xbox 360 med röda ringen'), typ: 'laga', n: 3, fault: 'rrod' },
      { id: '00-datorhus', ikon: '🏢', text: $t('Flytta till Datorhuset'), typ: 'lokal', n: 5 },
      { id: '00-kompletta', ikon: '🏁', text: $t('Gå om Kompletta.se'), typ: 'forbi', rival: 'kompletta' },
    ],
  },
  {
    id: '10', name: $t('10-talet'), title: $t('SSD, VR och kedjan'), from: 2010, to: 2019, color: 0x8a5ad8, ikon: '🥽',
    intro: $t('Allt går att beställa hem. Butiken vinner på service – och på att finnas överallt.'),
    mal: [
      { id: '10-ssd', ikon: '⚡', text: $t('Bygg 5 datorer med SSD'), typ: 'bygg', n: 5, del: { cat: 'storage', kind: ['ssd', 'nvme'] } },
      { id: '10-vr', ikon: '🥽', text: $t('Bygg en VR-dator'), typ: 'bygg', n: 1, tpl: 'vr' },
      { id: '10-konsol', ikon: '🎮', text: $t('Laga 10 konsoler'), typ: 'laga', n: 10, console: '*' },
      { id: '10-mega', ikon: '🏬', text: $t('Flytta till Megastore'), typ: 'lokal', n: 6 },
      { id: '10-megamarknad', ikon: '🏁', text: $t('Gå om MegaMarknad'), typ: 'forbi', rival: 'megamarknad' },
      { id: '10-filial', ikon: '🏙️', text: $t('Öppna din första filial'), typ: 'filialer', n: 1 },
    ],
  },
  {
    id: '20', name: $t('20-talet'), title: $t('AI och ray tracing'), from: 2020, to: 2029, color: 0x3fd0e0, ikon: '🤖',
    intro: $t('RTX, AI-arbetsstationer och ett imperium. Bli störst i staden.'),
    mal: [
      { id: '20-12v', ikon: '🔌', text: $t('Bygg med ett grafikkort med 12V-2x6-kontakt'), typ: 'bygg', n: 1, del: { cat: 'gpu', pwr: '12vhpwr' } },
      { id: '20-ai', ikon: '🤖', text: $t('Bygg en AI-arbetsstation'), typ: 'bygg', n: 1, tpl: 'ai' },
      { id: '20-ps5', ikon: '🎮', text: $t('Sälj en PS5'), typ: 'salj', n: 1, product: 'k-ps5' },
      { id: '20-varuhus', ikon: '🏢', text: $t('Flytta till Varuhuset'), typ: 'lokal', n: 7 },
      { id: '20-filialer', ikon: '🏙️', text: $t('Ha tre filialer'), typ: 'filialer', n: 3 },
      { id: '20-storst', ikon: '👑', text: $t('Bli störst i staden'), typ: 'storst' },
    ],
  },
  // Framtiden (1.1, docs/FRAMTIDEN.md): påhittade år med AI-assistenter, holoriggar, DDR6 och robotkollegor
  {
    id: '30', name: $t('30-talet'), title: $t('Framtiden'), from: 2030, to: 2036, color: 0xb58cff, ikon: '🛸',
    intro: $t('Delar som inte finns än, kunder med VR-visir och robotar bakom disken. Hur långt når butiken?'),
    mal: [
      { id: '30-ai', ikon: '🧠', text: $t('Bygg 3 AI-assistenter åt kunder'), typ: 'bygg', n: 3, tpl: 'aiassistent' },
      { id: '30-holo', ikon: '🥽', text: $t('Bygg en VR-/holorigg'), typ: 'bygg', n: 1, tpl: 'holorigg' },
      { id: '30-ddr6', ikon: '⚡', text: $t('Bygg en dator med DDR6-minne'), typ: 'bygg', n: 1, del: { cat: 'ram', type: 'DDR6' } },
      { id: '30-robot', ikon: '🦾', text: $t('Anställ en robotkollega'), typ: 'robot' },
      { id: '30-dronar', ikon: '🏁', text: $t('Gå om Drönarlagret'), typ: 'forbi', rival: 'dronarlagret' },
      { id: '30-imperiet', ikon: '👑', text: $t('Bygg upp Imperiet'), typ: 'lokal', n: 9 },
    ],
  },
];
export const KAP = Object.fromEntries(KAPITEL.map((k) => [k.id, k]));
export const MAL_BAS = 2000;      // belöning per mål, 1990 års kronor (skalas med året och lokalen)
export const KAPITEL_BAS = 12000; // belöning per kapitel
export const KAPITEL_STJARNOR = 6;

// texterna i Karriärens flik «Årtionden»
export const AT = {
  tab: $t('📚 Årtionden'),
  how: $t('Varje årtionde har sex mål. Klarar du alla får du en pokal som ställs i skyltfönstret – och en stor belöning.'),
  status: { fore: $t('Före din tid'), kommande: $t('Kommer'), aktiv: $t('Pågår nu'), klar: $t('Klart!'), stangd: $t('Missat') },
  malKlar: (t) => $t`🎯 Mål klart: ${t}`,
  kapKlar: (n) => $t`🏆 ${n} är klart!`,
  kapKlarText: (kr, st) => $t`Pokalen står i skyltfönstret. +${kr} kr och ${st} stjärnor till ryktet.`,
  unlocks: $t('Upplåses längs vägen'),
  nasta: (t, har, n) => `${t} (${har}/${n})`,
};

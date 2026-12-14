// Konkurrenterna i staden (Carl 2026-12-13: «att det finns konkurrerande datorbutiker»).
// Bara data och spelartext – logiken ligger i core/rival.js, rutan «🏙 Staden» i core/ui-staden.js.
// Alla namn är påhittade. Texterna är samlade här (TXT) så att de går att översätta på ett ställe.
//
// Varje butik:
//   id, name, short (skylten, högst ~12 tecken), kind (vad det är för ställe), profile (billig | kvalitet | snabb |
//   specialist), spec (specialistens område: en kategori för priskrig), from/until (öppnar år / lägger ner året innan
//   until – ingen until = finns kvar), base/peak (dragningskraft när de öppnar / när de vuxit klart, samma skala som
//   spelarens, se playerPull i rival.js), entry (öppnar de medan du spelar kommer de in med minst entry × din dragningskraft,
//   som klingar av), giant (svårare att slå ut), online (ingen butik på gatan), color, desc.
import { $t, $k } from '../../core/i18n.js';
export const RIVALS = [
  { id: 'datahornan', name: $t('Datahörnan'), short: $t('DATAHÖRNAN'), kind: $k('lokal butik'), profile: 'kvalitet', from: 1983, until: 2001, base: 1.4, peak: 1.8, color: '#f0e030', desc: $t('En liten butik två kvarter bort. Trevlig ägare, sämre sortiment.') },
  { id: 'radioragnars', name: 'Radio-Ragnars', short: 'RADIO-RAGNARS', kind: $k('radiohandel'), profile: 'specialist', spec: 'sound', from: 1983, until: 1998, base: 2.0, peak: 2.2, color: '#d8783a', desc: $t('Radio, TV och stereo – och längst in några hemdatorer bredvid kassettdäcken.') },
  { id: 'dataposten', name: 'DataPosten', short: 'DATAPOSTEN', kind: $k('postorderfirma'), profile: 'billig', from: 1983, until: 2005, base: 1.4, peak: 2.6, color: '#5fae4a', online: true, desc: $t('Katalog i brevlådan, beställ med kupong. Billigt – men det tar tre veckor och ingen hjälper dig.') },
  { id: 'kontorsberg', name: $t('Berg & Son Kontorsmaskiner'), short: $t('BERG KONTOR'), kind: $k('kontorsmaskinhandel'), profile: 'kvalitet', from: 1983, until: 1994, base: 1.7, peak: 1.9, color: '#8a8f98', desc: $t('Skrivmaskiner, kopiatorer och dyra kontorsdatorer till företagen i stan.') },
  { id: 'bitboden', name: $t('Bitboden'), short: $t('BITBODEN'), kind: $k('spel- och hobbybutik'), profile: 'specialist', spec: 'konsol', from: 1986, until: 2012, base: 1.3, peak: 2.6, entry: 0.8, color: '#b58cff', desc: $t('Spel, konsoler och tidningar. Ungarna hänger där efter skolan.') },
  { id: 'elektrocity', name: 'ElektroCity', short: 'ELEKTROCITY', kind: $k('datorkedja'), profile: 'billig', from: 1992, until: 2031, base: 2.8, peak: 4.2, entry: 1.15, color: '#e23b5a', desc: $t('Kedjan öppnar ett varuhus vid infarten. Lågpris, långa köer och ingen som kan något.') },
  { id: 'nova', name: $t('Varuhuset Nova'), short: 'NOVA', kind: $k('varuhusets elektronikavdelning'), profile: 'snabb', from: 1994, until: 2016, base: 2.2, peak: 3.2, entry: 0.9, color: '#3fb8c8', desc: $t('Elektronikavdelningen på tredje våningen. Man tar en dator på vägen ut från klädavdelningen.') },
  { id: 'kompletta', name: 'Kompletta.se', short: 'KOMPLETTA.SE', kind: $k('nätbutik'), profile: 'snabb', from: 2001, base: 3.0, peak: 4.6, entry: 1.2, color: '#3a78d8', online: true, desc: $t('Beställ på nätet, leverans i morgon. Ingen att prata med – men billigt.') },
  { id: 'megamarknad', name: 'MegaMarknad', short: 'MEGAMARKNAD', kind: $k('stormarknad'), profile: 'billig', from: 2004, until: 2021, base: 2.6, peak: 3.8, entry: 1.0, color: '#f07a1a', desc: $t('Datorer mellan blöjorna och grillkolet. Färdiga paket till kampanjpris.') },
  { id: 'amazonas', name: 'Amazonas', short: 'AMAZONAS', kind: $k('nätjätte'), profile: 'snabb', from: 2013, base: 3.8, peak: 5.4, entry: 1.4, color: '#f0b429', online: true, giant: true, desc: $t('Allt finns, alltid. Butiken vinner bara på service, rykte och sådant man inte kan beställa hem.') },   // i18n-ok
  { id: 'pixelarena', name: 'Pixel Arena', short: 'PIXEL ARENA', kind: $k('e-sportbutik'), profile: 'specialist', spec: 'gpu', from: 2016, base: 2.0, peak: 3.4, entry: 0.85, color: '#ff3fa4', desc: $t('RGB i taket, streamare i skyltfönstret och grafikkort till den som vill vinna.') },
  { id: 'byggbart', name: $t('Byggbart'), short: $t('BYGGBART'), kind: $k('bygg-själv-studio'), profile: 'kvalitet', from: 2019, base: 2.2, peak: 3.6, entry: 0.9, color: '#8be36b', desc: $t('Kunderna bygger själva med en coach bredvid. Dyrt, snyggt och mycket omtyckt.') },
  // Framtiden 2027–2036 (docs/FRAMTIDEN.md). ElektroCity lägger ner 2031 så att staden håller sig till högst sex butiker.
  { id: 'dronarlagret', name: $t('Drönarlagret'), short: $t('DRÖNARLAGRET'), kind: $k('drönarlager'), profile: 'snabb', from: 2029, base: 3.0, peak: 4.6, entry: 1.1, color: '#7ad0ff', online: true, desc: $t('Ett lager vid motorvägen och hundra drönare. Beställ före lunch – delen landar på balkongen innan kaffet kallnat.') },
  { id: 'holohornan', name: $t('HoloHörnan'), short: $t('HOLOHÖRNAN'), kind: $k('holobutik'), profile: 'specialist', spec: 'konsol', from: 2033, base: 2.2, peak: 3.4, entry: 0.9, color: '#c08aff', desc: $t('Hologram i taket, glasögon på hyllorna och en robot som visar runt. Det ser ut som framtiden – för det är det.') },
  // Reserver (reserv: true, core/rival.js MIN_OPEN): öppnar bara när staden har färre än fyra konkurrenter, så att nya
  // utmanare dyker upp när du har knäckt de gamla.
  { id: 'datakallaren', name: $t('Datakällaren'), short: $t('DATAKÄLLAREN'), kind: $k('hobbybutik'), profile: 'kvalitet', from: 1984, until: 2002, reserv: true, base: 1.2, peak: 1.9, entry: 0.8, color: '#c9a66b', desc: $t('Två datanördar i en källarlokal. De lödar, de kan allt – och de pratar gärna i en timme.') },
  { id: 'kretsen', name: 'Kretsen Data', short: 'KRETSEN DATA', kind: $k('datorbutik'), profile: 'billig', from: 1988, until: 2010, reserv: true, base: 1.6, peak: 2.6, entry: 0.9, color: '#6bc9a6', desc: $t('Grå lådor i staplar och handskrivna prislappar. Billigast i stan, säger skylten.') },
  { id: 'pclagret', name: $t('PC-Lagret'), short: $t('PC-LAGRET'), kind: $k('lagerbutik'), profile: 'billig', from: 1995, reserv: true, base: 2.0, peak: 3.0, entry: 0.95, color: '#d0d4dc', desc: $t('Ett lager med disk längst fram. Kartongerna står på pall och ingen hjälper dig bära.') },
  { id: 'klick', name: 'Klick.nu', short: 'KLICK.NU', kind: $k('nätbutik'), profile: 'snabb', from: 2003, reserv: true, base: 2.4, peak: 3.6, entry: 1.0, color: '#4ad0f0', online: true, desc: $t('Billig frakt och ett gult paket på trappan. Kundtjänsten svarar på mejl – ibland.') },   // i18n-ok
  { id: 'respawn', name: 'Respawn', short: 'RESPAWN', kind: $k('spelbutik'), profile: 'specialist', spec: 'konsol', from: 2010, reserv: true, base: 1.8, peak: 3.0, entry: 0.9, color: '#a0e040', desc: $t('Begagnade spel, konsoler och turneringar på lördagar.') },   // i18n-ok
  { id: 'techtorget', name: 'TechTorget', short: 'TECHTORGET', kind: $k('elektronikbutik'), profile: 'kvalitet', from: 2018, reserv: true, base: 2.2, peak: 3.4, entry: 0.9, color: '#e0a0f0', desc: $t('Ljusa ytor, demobord och personal i likadana tröjor.') },
];
export const RIVAL = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

// Profilerna: vad de är bra på, och hur ofta de gör varje sorts drag (vikter).
export const PROFILES = {
  billig: { name: $t('Lågpris'), icon: '🏷️', moves: { priskrig: 3, kampanj: 1, filial: 1, varvning: 1 } },
  kvalitet: { name: $t('Kvalitet'), icon: '💎', moves: { varvning: 3, kampanj: 1, priskrig: 1, filial: 1 } },
  snabb: { name: $t('Snabbhet'), icon: '⚡', moves: { filial: 2, kampanj: 2, priskrig: 1, varvning: 1 } },
  specialist: { name: $t('Specialist'), icon: '🎯', moves: { priskrig: 2, kampanj: 2, varvning: 1, filial: 1 } },
};
// vad ett priskrig gäller, per profil/specialitet: händelsens effektnyckel (se shops/dator/events.js)
//   cats → färre kunder vill ha just den delen från dig · hi/lo → färre dyra/billiga byggen · products → konsoler över disk
export const WAR = {
  billig: { key: 'lo', what: $t('billiga datorer') },
  kvalitet: { key: 'hi', what: $t('dyra datorer') },
  sound: { key: 'cats', cat: 'sound', what: 'ljudkort' },
  konsol: { key: 'products', what: $t('konsoler och spel') },
  gpu: { key: 'cats', cat: 'gpu', what: 'grafikkort' },
  ram: { key: 'cats', cat: 'ram', what: 'minne' },
  storage: { key: 'cats', cat: 'storage', what: $t('hårddiskar') },
  cpu: { key: 'cats', cat: 'cpu', what: 'processorer' },
};
export const SNABB_WAR = ['ram', 'storage', 'cpu'];

// Spelartexten. {name}, {what}, {cost}, {first}, {raise}, {n}, {rank} fylls i av fill().
export const TXT = {
  du: $t('Din butik'), duShort: $t('DU'),
  oppnar: { title: $t('{name} öppnar'), text: $t('{desc} Kunderna får ett alternativ – och du får en anledning att vara bättre.'), kampanj: $t('Möt dem med en kampanj ({cost} kr)'), kampanjText: $t('Flygblad i hela kvarteret: «Vi bygger – de bara säljer.»'), ok: $t('Låt dem komma'), okText: $t('Du fortsätter som vanligt och håller ett öga på dem.') },
  priskrig: { title: $t('{name} startar priskrig'), text: $t('{name} sänker priserna på {what}. Kunderna jämför – och några går dit i stället.'), matcha: $t('Matcha priserna ({cost} kr mindre per jobb i år)'), matchaText: $t('Marginalerna krymper, men kunderna stannar.'), sta: $t('Stå fast vid priset – satsa på service'), staText: $t('Färre frågar efter {what} hos dig i år. De som stannar berättar om dig.') },
  kampanj: { title: $t('{name} kör kampanj'), text: $t('{name} syns överallt – i tidningen, på bussarna, på nätet. Din butik försvinner i bruset.'), egen: $t('Egen kampanj ({cost} kr)'), egenText: $t('Du hörs igen.'), ignorera: $t('Ignorera dem'), ignoreraText: $t('Det blir tyst i butiken ett tag.') },
  filial: { title: $t('{name} öppnar filial mitt emot dig'), text: $t('{name} hyr lokalen på andra sidan gatan. Deras skylt lyser rakt in i ditt skyltfönster.'), kampanj: $t('Öppningskampanj hos dig ({cost} kr)'), kampanjText: $t('Kön ringlar utanför din dörr i stället.'), service: $t('Satsa på service – kunderna får vänta i lugn och ro'), serviceText: $t('Några går över gatan, men de som stannar har tålamod.') },
  varvning: { title: $t('{name} försöker värva {first}'), text: $t('{name} har ringt {first} och erbjudit mer i lön. {first} vill veta vad du säger.'), hoj: $t('Höj lönen 15 % ({raise} kr mer i månaden)'), hojText: $t('{first} stannar – med ett leende.'), lat: $t('Låt hen gå'), latText: $t('{full} tar sina verktyg och går till {name}.') },
  konkurs: { title: $t('{name} går i konkurs'), text: $t('Kunderna har valt dig i {n} kvartal i rad. {name} slår igen dörrarna – och deras kunder letar efter ett nytt ställe.'), register: $t('Köp deras kundregister ({cost} kr)'), registerText: $t('Du skickar ett välkomstbrev till alla deras gamla kunder.'), skylt: $t('Häng upp en skylt: «Välkommen hit!»'), skyltText: $t('Några av deras kunder hittar hit.') },
  nedlagd: $t('🏚️ {name} lägger ner – {kind} är inte vad kunderna vill ha längre.'),
  gattOm: $t('🏙 Du har gått om {name}! Du är nu {rank} i staden.'),
  forst: $t('👑 Du är störst i staden!'),
  logOppnar: $t('{name} öppnar'), logKonkurs: $t('{name} gick i konkurs'), logNedlagd: $t('{name} lade ner'), logGattOm: $t('Du gick om {name}'),
  logPriskrig: $t('{name}: priskrig på {what}'), logKampanj: $t('{name}: kampanj'), logFilial: $t('{name}: filial mitt emot'), logVarvning: $t('{name} värvade nästan {first}'),
};
export const fill = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

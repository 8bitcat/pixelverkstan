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
export const RIVALS = [
  { id: 'datahornan', name: 'Datahörnan', short: 'DATAHÖRNAN', kind: 'lokal butik', profile: 'kvalitet', from: 1983, until: 2001, base: 1.4, peak: 1.8, color: '#f0e030', desc: 'En liten butik två kvarter bort. Trevlig ägare, sämre sortiment.' },
  { id: 'radioragnars', name: 'Radio-Ragnars', short: 'RADIO-RAGNARS', kind: 'radiohandel', profile: 'specialist', spec: 'sound', from: 1983, until: 1998, base: 2.0, peak: 2.2, color: '#d8783a', desc: 'Radio, TV och stereo – och längst in några hemdatorer bredvid kassettdäcken.' },
  { id: 'dataposten', name: 'DataPosten', short: 'DATAPOSTEN', kind: 'postorderfirma', profile: 'billig', from: 1983, until: 2005, base: 1.4, peak: 2.6, color: '#5fae4a', online: true, desc: 'Katalog i brevlådan, beställ med kupong. Billigt – men det tar tre veckor och ingen hjälper dig.' },
  { id: 'kontorsberg', name: 'Berg & Son Kontorsmaskiner', short: 'BERG KONTOR', kind: 'kontorsmaskinhandel', profile: 'kvalitet', from: 1983, until: 1994, base: 1.7, peak: 1.9, color: '#8a8f98', desc: 'Skrivmaskiner, kopiatorer och dyra kontorsdatorer till företagen i stan.' },
  { id: 'bitboden', name: 'Bitboden', short: 'BITBODEN', kind: 'spel- och hobbybutik', profile: 'specialist', spec: 'konsol', from: 1986, until: 2012, base: 1.3, peak: 2.6, entry: 0.8, color: '#b58cff', desc: 'Spel, konsoler och tidningar. Ungarna hänger där efter skolan.' },
  { id: 'elektrocity', name: 'ElektroCity', short: 'ELEKTROCITY', kind: 'datorkedja', profile: 'billig', from: 1992, base: 2.8, peak: 4.2, entry: 1.15, color: '#e23b5a', desc: 'Kedjan öppnar ett varuhus vid infarten. Lågpris, långa köer och ingen som kan något.' },
  { id: 'nova', name: 'Varuhuset Nova', short: 'NOVA', kind: 'varuhusets elektronikavdelning', profile: 'snabb', from: 1994, until: 2016, base: 2.2, peak: 3.2, entry: 0.9, color: '#3fb8c8', desc: 'Elektronikavdelningen på tredje våningen. Man tar en dator på vägen ut från klädavdelningen.' },
  { id: 'kompletta', name: 'Kompletta.se', short: 'KOMPLETTA.SE', kind: 'nätbutik', profile: 'snabb', from: 2001, base: 3.0, peak: 4.6, entry: 1.2, color: '#3a78d8', online: true, desc: 'Beställ på nätet, leverans i morgon. Ingen att prata med – men billigt.' },
  { id: 'megamarknad', name: 'MegaMarknad', short: 'MEGAMARKNAD', kind: 'stormarknad', profile: 'billig', from: 2004, until: 2021, base: 2.6, peak: 3.8, entry: 1.0, color: '#f07a1a', desc: 'Datorer mellan blöjorna och grillkolet. Färdiga paket till kampanjpris.' },
  { id: 'amazonas', name: 'Amazonas', short: 'AMAZONAS', kind: 'nätjätte', profile: 'snabb', from: 2013, base: 3.8, peak: 5.4, entry: 1.4, color: '#f0b429', online: true, giant: true, desc: 'Allt finns, alltid. Butiken vinner bara på service, rykte och sådant man inte kan beställa hem.' },
  { id: 'pixelarena', name: 'Pixel Arena', short: 'PIXEL ARENA', kind: 'e-sportbutik', profile: 'specialist', spec: 'gpu', from: 2016, base: 2.0, peak: 3.4, entry: 0.85, color: '#ff3fa4', desc: 'RGB i taket, streamare i skyltfönstret och grafikkort till den som vill vinna.' },
  { id: 'byggbart', name: 'Byggbart', short: 'BYGGBART', kind: 'bygg-själv-studio', profile: 'kvalitet', from: 2019, base: 2.2, peak: 3.6, entry: 0.9, color: '#8be36b', desc: 'Kunderna bygger själva med en coach bredvid. Dyrt, snyggt och mycket omtyckt.' },
  // Reserver (reserv: true, core/rival.js MIN_OPEN): öppnar bara när staden har färre än fyra konkurrenter, så att nya
  // utmanare dyker upp när du har knäckt de gamla.
  { id: 'datakallaren', name: 'Datakällaren', short: 'DATAKÄLLAREN', kind: 'hobbybutik', profile: 'kvalitet', from: 1984, until: 2002, reserv: true, base: 1.2, peak: 1.9, entry: 0.8, color: '#c9a66b', desc: 'Två datanördar i en källarlokal. De lödar, de kan allt – och de pratar gärna i en timme.' },
  { id: 'kretsen', name: 'Kretsen Data', short: 'KRETSEN DATA', kind: 'datorbutik', profile: 'billig', from: 1988, until: 2010, reserv: true, base: 1.6, peak: 2.6, entry: 0.9, color: '#6bc9a6', desc: 'Grå lådor i staplar och handskrivna prislappar. Billigast i stan, säger skylten.' },
  { id: 'pclagret', name: 'PC-Lagret', short: 'PC-LAGRET', kind: 'lagerbutik', profile: 'billig', from: 1995, reserv: true, base: 2.0, peak: 3.0, entry: 0.95, color: '#d0d4dc', desc: 'Ett lager med disk längst fram. Kartongerna står på pall och ingen hjälper dig bära.' },
  { id: 'klick', name: 'Klick.nu', short: 'KLICK.NU', kind: 'nätbutik', profile: 'snabb', from: 2003, reserv: true, base: 2.4, peak: 3.6, entry: 1.0, color: '#4ad0f0', online: true, desc: 'Billig frakt och ett gult paket på trappan. Kundtjänsten svarar på mejl – ibland.' },
  { id: 'respawn', name: 'Respawn', short: 'RESPAWN', kind: 'spelbutik', profile: 'specialist', spec: 'konsol', from: 2010, reserv: true, base: 1.8, peak: 3.0, entry: 0.9, color: '#a0e040', desc: 'Begagnade spel, konsoler och turneringar på lördagar.' },
  { id: 'techtorget', name: 'TechTorget', short: 'TECHTORGET', kind: 'elektronikbutik', profile: 'kvalitet', from: 2018, reserv: true, base: 2.2, peak: 3.4, entry: 0.9, color: '#e0a0f0', desc: 'Ljusa ytor, demobord och personal i likadana tröjor.' },
];
export const RIVAL = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

// Profilerna: vad de är bra på, och hur ofta de gör varje sorts drag (vikter).
export const PROFILES = {
  billig: { name: 'Lågpris', icon: '🏷️', moves: { priskrig: 3, kampanj: 1, filial: 1, varvning: 1 } },
  kvalitet: { name: 'Kvalitet', icon: '💎', moves: { varvning: 3, kampanj: 1, priskrig: 1, filial: 1 } },
  snabb: { name: 'Snabbhet', icon: '⚡', moves: { filial: 2, kampanj: 2, priskrig: 1, varvning: 1 } },
  specialist: { name: 'Specialist', icon: '🎯', moves: { priskrig: 2, kampanj: 2, varvning: 1, filial: 1 } },
};
// vad ett priskrig gäller, per profil/specialitet: händelsens effektnyckel (se shops/dator/events.js)
//   cats → färre kunder vill ha just den delen från dig · hi/lo → färre dyra/billiga byggen · products → konsoler över disk
export const WAR = {
  billig: { key: 'lo', what: 'billiga datorer' },
  kvalitet: { key: 'hi', what: 'dyra datorer' },
  sound: { key: 'cats', cat: 'sound', what: 'ljudkort' },
  konsol: { key: 'products', what: 'konsoler och spel' },
  gpu: { key: 'cats', cat: 'gpu', what: 'grafikkort' },
  ram: { key: 'cats', cat: 'ram', what: 'minne' },
  storage: { key: 'cats', cat: 'storage', what: 'hårddiskar' },
  cpu: { key: 'cats', cat: 'cpu', what: 'processorer' },
};
export const SNABB_WAR = ['ram', 'storage', 'cpu'];

// Spelartexten. {name}, {what}, {cost}, {first}, {raise}, {n}, {rank} fylls i av fill().
export const TXT = {
  du: 'Din butik', duShort: 'DU',
  oppnar: { title: '{name} öppnar', text: '{desc} Kunderna får ett alternativ – och du får en anledning att vara bättre.', kampanj: 'Möt dem med en kampanj ({cost} kr)', kampanjText: 'Flygblad i hela kvarteret: «Vi bygger – de bara säljer.»', ok: 'Låt dem komma', okText: 'Du fortsätter som vanligt och håller ett öga på dem.' },
  priskrig: { title: '{name} startar priskrig', text: '{name} sänker priserna på {what}. Kunderna jämför – och några går dit i stället.', matcha: 'Matcha priserna ({cost} kr mindre per jobb i år)', matchaText: 'Marginalerna krymper, men kunderna stannar.', sta: 'Stå fast vid priset – satsa på service', staText: 'Färre frågar efter {what} hos dig i år. De som stannar berättar om dig.' },
  kampanj: { title: '{name} kör kampanj', text: '{name} syns överallt – i tidningen, på bussarna, på nätet. Din butik försvinner i bruset.', egen: 'Egen kampanj ({cost} kr)', egenText: 'Du hörs igen.', ignorera: 'Ignorera dem', ignoreraText: 'Det blir tyst i butiken ett tag.' },
  filial: { title: '{name} öppnar filial mitt emot dig', text: '{name} hyr lokalen på andra sidan gatan. Deras skylt lyser rakt in i ditt skyltfönster.', kampanj: 'Öppningskampanj hos dig ({cost} kr)', kampanjText: 'Kön ringlar utanför din dörr i stället.', service: 'Satsa på service – kunderna får vänta i lugn och ro', serviceText: 'Några går över gatan, men de som stannar har tålamod.' },
  varvning: { title: '{name} försöker värva {first}', text: '{name} har ringt {first} och erbjudit mer i lön. {first} vill veta vad du säger.', hoj: 'Höj lönen 15 % ({raise} kr mer i månaden)', hojText: '{first} stannar – med ett leende.', lat: 'Låt hen gå', latText: '{full} tar sina verktyg och går till {name}.' },
  konkurs: { title: '{name} går i konkurs', text: 'Kunderna har valt dig i {n} kvartal i rad. {name} slår igen dörrarna – och deras kunder letar efter ett nytt ställe.', register: 'Köp deras kundregister ({cost} kr)', registerText: 'Du skickar ett välkomstbrev till alla deras gamla kunder.', skylt: 'Häng upp en skylt: «Välkommen hit!»', skyltText: 'Några av deras kunder hittar hit.' },
  nedlagd: '🏚️ {name} lägger ner – {kind} är inte vad kunderna vill ha längre.',
  gattOm: '🏙 Du har gått om {name}! Du är nu {rank} i staden.',
  forst: '👑 Du är störst i staden!',
  logOppnar: '{name} öppnar', logKonkurs: '{name} gick i konkurs', logNedlagd: '{name} lade ner', logGattOm: 'Du gick om {name}',
  logPriskrig: '{name}: priskrig på {what}', logKampanj: '{name}: kampanj', logFilial: '{name}: filial mitt emot', logVarvning: '{name} värvade nästan {first}',
};
export const fill = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

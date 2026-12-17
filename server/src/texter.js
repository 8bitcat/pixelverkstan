// Serverns texter (notiser och inbjudningssidan), samlade här så de är lätta att översätta. Notisen skrivs på
// mottagarens språk (det appen senast skickade, /spelare), annars engelska. {namn} = kompisens namn (rentNamn).
export const APPNAMN = 'Computer Store Tycoon';
export const APPSTORE = 'https://apps.apple.com/app/id6846566603';
export const SCHEMA = 'computerstoretycoon';                     // djuplänken computerstoretycoon://kompis/<kod>

export const TEXTER = {
  sv: {
    spelar: '{namn} spelar Computer Store Tycoon nu – hjälp till i butiken',   // i18n-ok
    ny: '{namn} är nu din kompis i Computer Store Tycoon',   // i18n-ok
    sidaRubrik: 'Kompisinbjudan', sidaBjuder: '{namn} vill driva datorbutik med dig!', sidaKod: 'Kompiskod',   // i18n-ok
    sidaOppna: 'Öppna spelet', sidaHamta: 'Hämta i App Store',   // i18n-ok
    sidaHjalp: 'Har du spelet? Tryck «Öppna spelet». Annars: hämta det och skriv koden under Kompisar.',   // i18n-ok
    sidaOkand: 'Den här kompiskoden finns inte (längre).',   // i18n-ok
    nyVarldRubrik: '🛸 Ny värld öppen!',   // i18n-ok
    nyVarld: 'Framtiden 2027–2036 har kommit till Computer Store Tycoon: robotkollegor, prototyper och delar som inte finns än.',   // i18n-ok
    nyUtmRubrik: '🏁 Nya utmaningar!',   // i18n-ok
    order: '{namn} skickade en kund till din butik – öppna spelet så kommer kunden in',   // i18n-ok
    orderKlar: '{namn} har byggt datorn åt kunden du skickade – hämta din del i butiken',   // i18n-ok
    nyUtm: 'Tolv utmaningar har kommit till Computer Store Tycoon: medaljer på tid, en mästarpokal och tre legender att anställa.',   // i18n-ok
  },
  en: {
    spelar: '{namn} is playing Computer Store Tycoon now – help out in the store',
    ny: '{namn} is now your friend in Computer Store Tycoon',
    sidaRubrik: 'Friend invite', sidaBjuder: '{namn} wants to run a computer store with you!', sidaKod: 'Friend code',   // i18n-ok
    sidaOppna: 'Open the game', sidaHamta: 'Get it on the App Store',   // i18n-ok
    sidaHjalp: 'Have the game? Tap «Open the game». Otherwise: get it and enter the code under Friends.',
    sidaOkand: 'This friend code does not exist (anymore).',
    nyVarldRubrik: '🛸 A new world is open!',
    nyVarld: 'The Future 2027–2036 has arrived in Computer Store Tycoon: robot coworkers, prototypes and parts that don\'t exist yet.',
    nyUtmRubrik: '🏁 New challenges!',
    order: '{namn} sent a customer to your store – open the game and they will walk in',
    orderKlar: '{namn} built the computer for the customer you sent – collect your share in the store',
    nyUtm: 'Twelve challenges have arrived in Computer Store Tycoon: medals against the clock, a master trophy and three legends to hire.',
  },
};
export const SPRAKEN = ['sv', 'en', 'da', 'nb', 'de', 'nl', 'fr', 'es', 'it', 'pt', 'pl', 'tr', 'id', 'vi', 'ar'];

export function text(sprak, nyckel, varden = {}) {
  const s = TEXTER[sprak]?.[nyckel] ?? TEXTER.en[nyckel] ?? '';
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in varden ? String(varden[k]) : m));
}

// Serverns texter (notiser och inbjudningssidan), samlade här så de är lätta att översätta. Notisen skrivs på
// mottagarens språk (det appen senast skickade, /spelare), annars engelska. {namn} = kompisens namn (rentNamn).
export const APPNAMN = 'Computer Store Tycoon';
export const APPSTORE = 'https://apps.apple.com/app/id6846566603';
export const SCHEMA = 'computerstoretycoon';                     // djuplänken computerstoretycoon://kompis/<kod>

export const TEXTER = {
  sv: {
    spelar: '{namn} spelar Computer Store Tycoon nu – hjälp till i butiken',
    ny: '{namn} är nu din kompis i Computer Store Tycoon',
    sidaRubrik: 'Kompisinbjudan', sidaBjuder: '{namn} vill driva datorbutik med dig!', sidaKod: 'Kompiskod',
    sidaOppna: 'Öppna spelet', sidaHamta: 'Hämta i App Store',
    sidaHjalp: 'Har du spelet? Tryck «Öppna spelet». Annars: hämta det och skriv koden under Kompisar.',
    sidaOkand: 'Den här kompiskoden finns inte (längre).',
  },
  en: {
    spelar: '{namn} is playing Computer Store Tycoon now – help out in the store',
    ny: '{namn} is now your friend in Computer Store Tycoon',
    sidaRubrik: 'Friend invite', sidaBjuder: '{namn} wants to run a computer store with you!', sidaKod: 'Friend code',
    sidaOppna: 'Open the game', sidaHamta: 'Get it on the App Store',
    sidaHjalp: 'Have the game? Tap «Open the game». Otherwise: get it and enter the code under Friends.',
    sidaOkand: 'This friend code does not exist (anymore).',
  },
};
export const SPRAKEN = ['sv', 'en', 'da', 'nb', 'de', 'nl', 'fr', 'es', 'it', 'pt', 'pl', 'tr', 'id', 'vi', 'ar'];

export function text(sprak, nyckel, varden = {}) {
  const s = TEXTER[sprak]?.[nyckel] ?? TEXTER.en[nyckel] ?? '';
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in varden ? String(varden[k]) : m));
}
